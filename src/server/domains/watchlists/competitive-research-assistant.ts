import "server-only";

import { z } from "zod";

import {
  AppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { stableHash } from "./watchlist-hashing";
import {
  createResearchReportWithVersion,
  fetchCompetitorChanges,
  fetchResearchReport,
  fetchResearchReports,
  fetchUserCompetitor,
  fetchUserWatchlist,
} from "./watchlist-repository";
import {
  COMPETITIVE_RESEARCH_GENERATION_VERSION,
  COMPETITIVE_RESEARCH_PROMPT_VERSION,
  generateCompetitiveResearchSchema,
} from "./watchlist.schemas";
import { emitWatchlistEvent } from "./watchlist-service";

const uuidSchema = z.string().uuid();

export async function safeListCompetitiveResearchReports(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await fetchResearchReports({ userId: input.userId });
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGetCompetitiveResearchReport(input: {
  userId: string;
  reportId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.reportId);
    if (!parsedId.success) return err(new ValidationAppError("Rapport invalide"));

    const result = await fetchResearchReport({ userId: input.userId, reportId: parsedId.data });
    if (!result.ok) return err(normalizeError(result.error));
    if (!result.data) return err(new NotFoundAppError("Rapport introuvable"));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGenerateCompetitiveResearchReport(input: {
  userId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsed = generateCompetitiveResearchSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Generation rapport invalide"));

    const target = await resolveTarget({ userId: input.userId, body: parsed.data });
    if (!target.ok) return err(normalizeError(target.error));

    const changes = parsed.data.competitor_id
      ? await fetchCompetitorChanges({
          userId: input.userId,
          competitorId: parsed.data.competitor_id,
          limit: 25,
        })
      : await fetchCompetitorChanges({ userId: input.userId, limit: 25 });
    if (!changes.ok) return err(normalizeError(changes.error));

    const reportSnapshot = buildReportSnapshot({
      target: target.data,
      changes: changes.data,
      scope: parsed.data.scope,
    });
    const inputHash = stableHash(
      {
        target: target.data,
        changes: changes.data.map((change) => ({
          id: change.id,
          change_hash: change.change_hash,
          detected_at: change.detected_at,
        })),
        generationVersion: COMPETITIVE_RESEARCH_GENERATION_VERSION,
      },
      "competitive-research-input:v1"
    );

    const result = await createResearchReportWithVersion({
      report: {
        user_id: input.userId,
        watchlist_id: parsed.data.watchlist_id ?? null,
        competitor_id: parsed.data.competitor_id ?? null,
        title: parsed.data.title ?? reportSnapshot.title,
        scope: parsed.data.scope,
        status: "draft",
        metadata: parsed.data.metadata,
      },
      version: {
        generation_version: COMPETITIVE_RESEARCH_GENERATION_VERSION,
        prompt_version: COMPETITIVE_RESEARCH_PROMPT_VERSION,
        input_hash: inputHash,
        status: "generated",
        report_snapshot: reportSnapshot,
        rendered_markdown: renderReportMarkdown(reportSnapshot),
        generation_metadata: {
          mode: "deterministic",
          provider: "none",
          change_count: changes.data.length,
          generated_at: new Date().toISOString(),
        },
      },
    });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "competitive_research.generated",
      userId: input.userId,
      payload: {
        report_id: result.data.id,
        latest_version_id: result.data.latest_version_id,
        input_hash: inputHash,
      },
    });

    return ok(result.data);
  } catch (error) {
    await emitWatchlistEvent({
      name: "competitive_research.generation.failed",
      userId: input.userId,
      payload: { error: error instanceof Error ? error.message : String(error) },
    });
    return err(normalizeError(error));
  }
}

async function resolveTarget(input: {
  userId: string;
  body: { watchlist_id?: string; competitor_id?: string; scope: string };
}) {
  if (input.body.competitor_id) {
    const competitor = await fetchUserCompetitor({
      userId: input.userId,
      competitorId: input.body.competitor_id,
    });
    if (!competitor.ok) return competitor;
    if (!competitor.data) return err(new NotFoundAppError("Concurrent introuvable"));
    return ok({ type: "competitor" as const, record: competitor.data });
  }

  if (input.body.watchlist_id) {
    const watchlist = await fetchUserWatchlist({
      userId: input.userId,
      watchlistId: input.body.watchlist_id,
    });
    if (!watchlist.ok) return watchlist;
    if (!watchlist.data) return err(new NotFoundAppError("Watchlist introuvable"));
    return ok({ type: "watchlist" as const, record: watchlist.data });
  }

  return err(new ValidationAppError("watchlist_id ou competitor_id est requis"));
}

function buildReportSnapshot(input: {
  target: { type: "watchlist" | "competitor"; record: { id: string; name: string } };
  changes: Array<{
    id: string;
    title: string;
    summary: string;
    severity: string;
    change_type: string;
    detected_at: string;
  }>;
  scope: string;
}) {
  const highSeverityCount = input.changes.filter((change) => change.severity === "high").length;
  const changeTypes = Array.from(new Set(input.changes.map((change) => change.change_type)));

  return {
    title: `Competitive Research - ${input.target.record.name}`,
    scope: input.scope,
    target_type: input.target.type,
    target_id: input.target.record.id,
    executive_summary:
      input.changes.length === 0
        ? "Aucun changement concurrentiel actif n'a ete detecte pour ce perimetre."
        : `${input.changes.length} changements actifs detectes, dont ${highSeverityCount} a severite haute.`,
    key_findings: input.changes.slice(0, 8).map((change) => ({
      title: change.title,
      summary: change.summary,
      severity: change.severity,
      change_type: change.change_type,
      detected_at: change.detected_at,
    })),
    change_types: changeTypes,
    recommended_actions:
      input.changes.length === 0
        ? ["Maintenir la surveillance passive", "Ajouter des sources concurrentes plus specifiques"]
        : [
            "Qualifier les changements a severite haute",
            "Comparer le messaging avec votre positionnement",
            "Creer une alerte future depuis les changements critiques",
          ],
  };
}

function renderReportMarkdown(report: ReturnType<typeof buildReportSnapshot>) {
  const findings = report.key_findings
    .map((finding, index) => `${index + 1}. **${finding.title}** - ${finding.summary}`)
    .join("\n");

  return [
    `# ${report.title}`,
    "",
    `## Executive Summary`,
    report.executive_summary,
    "",
    "## Key Findings",
    findings || "Aucun finding actif.",
    "",
    "## Recommended Actions",
    report.recommended_actions.map((action) => `- ${action}`).join("\n"),
  ].join("\n");
}

function toValidationError(error: z.ZodError, fallback: string) {
  return new ValidationAppError(error.issues[0]?.message ?? fallback, {
    issues: error.issues,
  });
}
