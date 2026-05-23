import "server-only";

import { normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  ALERT_EVALUATION_VERSION,
  ALERT_RENDER_VERSION,
  type EvaluateAlertsInput,
} from "./alert.schemas";
import { stableHash } from "./alert-hashing";
import { renderNotificationEmailContent } from "./alert-email-renderer";
import {
  countNotificationsToday,
  createNotificationWithVersion,
  fetchActiveAlertRules,
  fetchActiveOpportunities,
  fetchAlertPreference,
  fetchRecentTrends,
  updateAlertRuleEvaluation,
  type AlertRuleRow,
  type OpportunityAlertSource,
  type TrendRow,
} from "./alert-repository";

export type EvaluateAlertsSummary = {
  evaluatedRules: number;
  matchedCandidates: number;
  createdNotifications: number;
  skipped: Array<{ reason: string; count: number }>;
};

type Candidate = {
  rule: AlertRuleRow;
  sourceType: "trend" | "opportunity";
  sourceId: string;
  title: string;
  summary: string;
  category: string | null;
  score: number;
  franceScore: number | null;
  opportunityScore: number | null;
  reason: string;
  severity: "low" | "medium" | "high";
  explanationData: Record<string, unknown>;
};

export async function safeEvaluateAlerts(input: {
  userId: string;
  options: EvaluateAlertsInput;
}): Promise<Result<EvaluateAlertsSummary, Error>> {
  try {
    const preference = await fetchAlertPreference(input.userId);
    if (!preference.ok) return err(preference.error);

    if (!preference.data?.email_enabled || !preference.data.alerts_enabled_at) {
      return ok({
        evaluatedRules: 0,
        matchedCandidates: 0,
        createdNotifications: 0,
        skipped: [{ reason: "alerts_consent_missing", count: 1 }],
      });
    }

    const rules = await fetchActiveAlertRules(input.userId);
    if (!rules.ok) return err(rules.error);

    const needsTrends = rules.data.some(
      (rule) => rule.source_type === "trend" || rule.source_type === "both"
    );
    const needsOpportunities = rules.data.some(
      (rule) => rule.source_type === "opportunity" || rule.source_type === "both"
    );

    const [trends, opportunities] = await Promise.all([
      needsTrends ? fetchRecentTrends(input.options.limit) : Promise.resolve(ok([])),
      needsOpportunities
        ? fetchActiveOpportunities({ userId: input.userId, limit: input.options.limit })
        : Promise.resolve(ok([])),
    ]);

    if (!trends.ok) return err(trends.error);
    if (!opportunities.ok) return err(opportunities.error);

    const skipped = new Map<string, number>();
    let matchedCandidates = 0;
    let createdNotifications = 0;

    const userDailyCount = await countNotificationsToday({ userId: input.userId });
    if (!userDailyCount.ok) return err(userDailyCount.error);
    let userNotificationsToday = userDailyCount.data;

    for (const rule of rules.data) {
      let ruleTriggered = false;

      if (isInCooldown(rule)) {
        increment(skipped, "rule_cooldown");
        await updateAlertRuleEvaluation({ ruleId: rule.id, triggered: false });
        continue;
      }

      const ruleDailyCount = await countNotificationsToday({
        userId: input.userId,
        ruleId: rule.id,
      });
      if (!ruleDailyCount.ok) return err(ruleDailyCount.error);
      let ruleNotificationsToday = ruleDailyCount.data;

      const candidates = [
        ...(rule.source_type === "trend" || rule.source_type === "both"
          ? trends.data.flatMap((trend) => buildTrendCandidate(rule, trend))
          : []),
        ...(rule.source_type === "opportunity" || rule.source_type === "both"
          ? opportunities.data.flatMap((opportunity) =>
              buildOpportunityCandidate(rule, opportunity)
            )
          : []),
      ];

      for (const candidate of candidates) {
        matchedCandidates += 1;

        if (userNotificationsToday >= preference.data.max_alerts_per_day) {
          increment(skipped, "user_daily_cap");
          continue;
        }
        if (ruleNotificationsToday >= rule.max_notifications_per_day) {
          increment(skipped, "rule_daily_cap");
          continue;
        }

        if (input.options.dry_run) {
          createdNotifications += 1;
          continue;
        }

        const scheduledFor = resolveScheduledFor({
          digestFrequency: rule.digest_frequency,
          quietHours: preference.data.quiet_hours,
        });
        const dedupHash = stableHash({
          user_id: input.userId,
          rule_id: rule.id,
          source_type: candidate.sourceType,
          source_id: candidate.sourceId,
          window: rule.digest_frequency === "immediate" ? "immediate" : scheduledFor,
        });
        const rendered = renderNotificationEmailContent(candidate);
        const inputHash = stableHash({
          candidate,
          render_version: ALERT_RENDER_VERSION,
          evaluation_version: ALERT_EVALUATION_VERSION,
        });

        const created = await createNotificationWithVersion({
          notification: {
            workspace_id: rule.workspace_id,
            user_id: input.userId,
            alert_rule_id: rule.id,
            source_type: candidate.sourceType,
            source_id: candidate.sourceId,
            title: candidate.title,
            summary: candidate.summary,
            reason: candidate.reason,
            severity: candidate.severity,
            status: "pending",
            explanation_data: candidate.explanationData,
            dedup_hash: dedupHash,
            idempotency_key: stableHash({ type: "notification", dedupHash }),
            scheduled_for: scheduledFor,
            metadata: {
              evaluation_version: ALERT_EVALUATION_VERSION,
              digest_frequency: rule.digest_frequency,
            },
          },
          version: {
            rendered_subject: rendered.subject,
            rendered_body: rendered.html,
            render_version: rendered.renderVersion,
            input_hash: inputHash,
          },
        });

        if (!created.ok) return err(created.error);
        if (created.data) {
          createdNotifications += 1;
          userNotificationsToday += 1;
          ruleNotificationsToday += 1;
          ruleTriggered = true;
        } else {
          increment(skipped, "duplicate");
        }
      }

      const updated = await updateAlertRuleEvaluation({
        ruleId: rule.id,
        triggered: ruleTriggered,
      });
      if (!updated.ok) return err(updated.error);
    }

    return ok({
      evaluatedRules: rules.data.length,
      matchedCandidates,
      createdNotifications,
      skipped: Array.from(skipped.entries()).map(([reason, count]) => ({ reason, count })),
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

function buildTrendCandidate(rule: AlertRuleRow, trend: TrendRow): Candidate[] {
  if (rule.categories.length > 0 && !rule.categories.includes(trend.category)) return [];
  if (rule.min_score !== null && trend.score_pertinence < rule.min_score) return [];
  if (rule.min_france_score !== null && trend.france_score < rule.min_france_score) return [];
  if (!keywordsMatch(rule.keywords, [trend.title, trend.summary, ...trend.tags])) return [];

  const reasonCodes = [
    rule.min_score !== null ? "score_threshold_matched" : null,
    rule.min_france_score !== null ? "france_score_threshold_matched" : null,
    rule.categories.length > 0 ? "category_matched" : null,
    rule.keywords.length > 0 ? "keyword_matched" : null,
  ].filter(Boolean);

  return [
    {
      rule,
      sourceType: "trend",
      sourceId: trend.id,
      title: trend.title,
      summary: trend.summary,
      category: trend.category,
      score: trend.score_pertinence,
      franceScore: trend.france_score,
      opportunityScore: null,
      reason: buildReason(rule, trend.score_pertinence, trend.category),
      severity: scoreToSeverity(Math.max(trend.score_pertinence, trend.france_score)),
      explanationData: {
        matched_rules: [{ id: rule.id, name: rule.name }],
        thresholds: {
          min_score: rule.min_score,
          min_france_score: rule.min_france_score,
          min_opportunity_score: rule.min_opportunity_score,
        },
        triggering_scores: {
          score: trend.score_pertinence,
          france_score: trend.france_score,
        },
        categories: [trend.category],
        reason_codes: reasonCodes,
        explanation_context: {
          source_type: "trend",
          detected_at: trend.detected_at,
        },
      },
    },
  ];
}

function buildOpportunityCandidate(
  rule: AlertRuleRow,
  opportunity: OpportunityAlertSource
): Candidate[] {
  const score = getOpportunityScore(opportunity, "overall");
  const category = getOpportunityCategory(opportunity);

  if (rule.categories.length > 0 && (!category || !rule.categories.includes(category))) return [];
  if (rule.min_opportunity_score !== null && score < rule.min_opportunity_score) return [];
  if (rule.min_score !== null && score < rule.min_score) return [];
  if (!keywordsMatch(rule.keywords, [opportunity.title, opportunity.summary, category ?? ""])) return [];

  return [
    {
      rule,
      sourceType: "opportunity",
      sourceId: opportunity.id,
      title: opportunity.title,
      summary: opportunity.summary,
      category,
      score,
      franceScore: getOpportunityScore(opportunity, "france_fit"),
      opportunityScore: score,
      reason: buildReason(rule, score, category),
      severity: scoreToSeverity(score),
      explanationData: {
        matched_rules: [{ id: rule.id, name: rule.name }],
        thresholds: {
          min_score: rule.min_score,
          min_france_score: rule.min_france_score,
          min_opportunity_score: rule.min_opportunity_score,
        },
        triggering_scores: {
          opportunity_score: score,
          france_fit: getOpportunityScore(opportunity, "france_fit"),
        },
        categories: category ? [category] : [],
        reason_codes: ["opportunity_score_threshold_matched"],
        explanation_context: {
          source_type: "opportunity",
          latest_version_id: opportunity.latest_version_id,
        },
      },
    },
  ];
}

function buildReason(rule: AlertRuleRow, score: number, category: string | null) {
  const categoryText = category ? ` dans ${category}` : "";
  return `La regle "${rule.name}" a detecte un signal avec un score de ${Math.round(score)}/100${categoryText}.`;
}

function keywordsMatch(keywords: string[], values: string[]) {
  if (keywords.length === 0) return true;
  const haystack = values.join(" ").toLowerCase();
  return keywords.some((keyword) => haystack.includes(keyword.toLowerCase()));
}

function scoreToSeverity(score: number): "low" | "medium" | "high" {
  if (score >= 85) return "high";
  if (score >= 70) return "medium";
  return "low";
}

function isInCooldown(rule: AlertRuleRow) {
  if (!rule.last_triggered_at || rule.cooldown_minutes <= 0) return false;
  const until = new Date(rule.last_triggered_at).getTime() + rule.cooldown_minutes * 60_000;
  return until > Date.now();
}

function resolveScheduledFor(input: {
  digestFrequency: AlertRuleRow["digest_frequency"];
  quietHours: Record<string, unknown>;
}) {
  const now = new Date();
  if (input.digestFrequency === "daily") {
    const scheduled = new Date(now);
    scheduled.setHours(8, 0, 0, 0);
    if (scheduled <= now) scheduled.setDate(scheduled.getDate() + 1);
    return scheduled.toISOString();
  }
  if (input.digestFrequency === "weekly") {
    const scheduled = new Date(now);
    scheduled.setDate(scheduled.getDate() + ((8 - scheduled.getDay()) % 7 || 7));
    scheduled.setHours(8, 0, 0, 0);
    return scheduled.toISOString();
  }

  if (isQuietHoursActive(now, input.quietHours)) {
    const scheduled = new Date(now);
    scheduled.setHours(8, 0, 0, 0);
    if (scheduled <= now) scheduled.setDate(scheduled.getDate() + 1);
    return scheduled.toISOString();
  }

  return now.toISOString();
}

function isQuietHoursActive(now: Date, quietHours: Record<string, unknown>) {
  if (quietHours.enabled !== true) return false;
  const start = typeof quietHours.start === "string" ? quietHours.start : "20:00";
  const end = typeof quietHours.end === "string" ? quietHours.end : "08:00";
  const minutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);

  if (startMinutes <= endMinutes) {
    return minutes >= startMinutes && minutes < endMinutes;
  }

  return minutes >= startMinutes || minutes < endMinutes;
}

function toMinutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return hour * 60 + minute;
}

function getOpportunityScore(opportunity: OpportunityAlertSource, scoreName: string) {
  const score = opportunity.scores.find((item) => item.score_name === scoreName);
  return Number(score?.score_value ?? 0);
}

function getOpportunityCategory(opportunity: OpportunityAlertSource) {
  const primary = opportunity.trend_links.find((link) => link.link_type === "primary");
  const snapshot = primary?.source_snapshot;
  const category = snapshot?.category;
  return typeof category === "string" ? category : null;
}

function increment(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}
