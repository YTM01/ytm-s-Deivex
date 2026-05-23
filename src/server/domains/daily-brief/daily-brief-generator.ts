import "server-only";

import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";
import {
  DAILY_BRIEF_GENERATION_VERSION,
  generateDailyBriefInputSchema,
  type GenerateDailyBriefInput,
} from "./daily-brief.schemas";
import {
  createDailyBrief,
  getDailyBriefForUser,
  todayIsoDate,
  type DailyBriefWithItems,
} from "./daily-brief-repository";

const MAX_BRIEF_ITEMS = 5;

type TrendRow = Tables<"trends">;

export async function generateTodayBriefIfNeeded(
  input: GenerateDailyBriefInput
): Promise<Result<DailyBriefWithItems, Error>> {
  const parsed = generateDailyBriefInputSchema.safeParse(input);

  if (!parsed.success) {
    return err(normalizeError(parsed.error));
  }

  const { userId, workspaceId = null } = parsed.data;
  const briefDate = parsed.data.briefDate ?? todayIsoDate();
  const context = createRequestContext({
    source: "daily-brief.generate",
    userId,
    workspaceId,
    actorType: "user",
    actorId: userId,
  });

  try {
    const existing = await getDailyBriefForUser({
      userId,
      briefDate,
      generationVersion: DAILY_BRIEF_GENERATION_VERSION,
    });

    if (!existing.ok) {
      return err(existing.error);
    }

    if (existing.data) {
      return ok(existing.data);
    }

    const trendsResult = await fetchCandidateTrends();
    if (!trendsResult.ok) {
      await safeEmitEvent({
        name: "daily_brief.generation.failed",
        version: 1,
        workspace_id: workspaceId,
        user_id: userId,
        actor_type: "user",
        actor_id: userId,
        correlation_id: context.correlationId,
        causation_id: context.causationId ?? null,
        source: context.source,
        payload: { briefDate, generationVersion: DAILY_BRIEF_GENERATION_VERSION },
        metadata: { error: trendsResult.error.message },
      });

      return err(trendsResult.error);
    }

    const selectedTrends = selectBriefTrends(trendsResult.data);
    const briefInsert: InsertDto<"daily_briefs"> = {
      workspace_id: workspaceId,
      user_id: userId,
      brief_date: briefDate,
      title: "Today Brief",
      summary: buildBriefSummary(selectedTrends),
      status: "generated",
      generation_version: DAILY_BRIEF_GENERATION_VERSION,
      source: "deterministic",
      expires_at: null,
      metadata: {
        candidate_count: trendsResult.data.length,
        selected_count: selectedTrends.length,
      },
    };

    const itemInserts: Array<Omit<InsertDto<"daily_brief_items">, "daily_brief_id">> =
      selectedTrends.map((trend, index) => ({
        trend_id: trend.id,
        position: index + 1,
        generation_version: DAILY_BRIEF_GENERATION_VERSION,
        title: trend.title,
        summary: trend.summary,
        why_it_matters: buildWhyItMatters(trend),
        quick_action_label: buildQuickActionLabel(trend),
        score: computeBriefScore(trend),
        metadata: {
          category: trend.category,
          detected_at: trend.detected_at,
          tags: trend.tags,
          score_pertinence: trend.score_pertinence,
          france_score: trend.france_score,
        },
      }));

    const created = await createDailyBrief({
      brief: briefInsert,
      items: itemInserts,
      userId,
    });

    if (!created.ok) {
      await safeEmitEvent({
        name: "daily_brief.generation.failed",
        version: 1,
        workspace_id: workspaceId,
        user_id: userId,
        actor_type: "user",
        actor_id: userId,
        correlation_id: context.correlationId,
        causation_id: context.causationId ?? null,
        source: context.source,
        payload: { briefDate, generationVersion: DAILY_BRIEF_GENERATION_VERSION },
        metadata: { error: created.error.message },
      });

      return err(created.error);
    }

    await safeEmitEvent({
      name: "daily_brief.generated",
      version: 1,
      workspace_id: workspaceId,
      user_id: userId,
      actor_type: "user",
      actor_id: userId,
      correlation_id: context.correlationId,
      causation_id: context.causationId ?? null,
      source: context.source,
      payload: {
        daily_brief_id: created.data.id,
        brief_date: briefDate,
        item_count: created.data.items.length,
        generation_version: DAILY_BRIEF_GENERATION_VERSION,
      },
      metadata: { mode: "explicit_generate" },
    });

    return ok(created.data);
  } catch (error) {
    const normalized = normalizeError(error);

    await safeEmitEvent({
      name: "daily_brief.generation.failed",
      version: 1,
      workspace_id: workspaceId,
      user_id: userId,
      actor_type: "user",
      actor_id: userId,
      correlation_id: context.correlationId,
      causation_id: context.causationId ?? null,
      source: context.source,
      payload: { briefDate, generationVersion: DAILY_BRIEF_GENERATION_VERSION },
      metadata: { error: normalized.message },
    });

    return err(normalized);
  }
}

async function fetchCandidateTrends(): Promise<Result<TrendRow[], Error>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("trends")
      .select("*")
      .neq("status", "archived")
      .order("detected_at", { ascending: false })
      .limit(30);

    if (error) {
      return err(
        new DatabaseAppError("Failed to fetch trends for daily brief", {
          cause: error.message,
        })
      );
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function selectBriefTrends(trends: TrendRow[]): TrendRow[] {
  const sorted = [...trends].sort((a, b) => {
    const scoreDelta = computeBriefScore(b) - computeBriefScore(a);
    if (scoreDelta !== 0) return scoreDelta;
    return b.detected_at.localeCompare(a.detected_at);
  });

  const selected: TrendRow[] = [];
  const categoryCount = new Map<string, number>();

  for (const trend of sorted) {
    const count = categoryCount.get(trend.category) ?? 0;
    if (count >= 2 && selected.length < MAX_BRIEF_ITEMS - 1) continue;

    selected.push(trend);
    categoryCount.set(trend.category, count + 1);

    if (selected.length === MAX_BRIEF_ITEMS) break;
  }

  return selected;
}

function computeBriefScore(trend: TrendRow): number {
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(trend.score_pertinence * 0.65 + trend.france_score * 0.35)
    )
  );
}

function buildBriefSummary(trends: TrendRow[]): string {
  if (trends.length === 0) {
    return "Aucun signal prioritaire disponible pour ce brief.";
  }

  const averageScore = Math.round(
    trends.reduce((total, trend) => total + computeBriefScore(trend), 0) /
      trends.length
  );

  return `${trends.length} signaux prioritaires, score moyen ${averageScore}/100.`;
}

function buildWhyItMatters(trend: TrendRow): string {
  const score = computeBriefScore(trend);

  if (score >= 80) {
    return "Signal prioritaire avec forte pertinence business et traction marche.";
  }

  if (trend.france_score >= 75) {
    return "Signal interessant pour une adaptation rapide au marche francais.";
  }

  return "Signal a surveiller pour capter le momentum avant saturation.";
}

function buildQuickActionLabel(trend: TrendRow): string {
  if (trend.score_pertinence >= 85) return "Transformer en opportunite";
  if (trend.france_score >= 80) return "Evaluer le fit France";
  return "Sauvegarder pour suivi";
}
