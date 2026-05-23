import "server-only";

import { z } from "zod";

import { createServerSupabase, type Tables } from "@/lib/supabase";
import {
  AppError,
  DatabaseAppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import { mapTrendToOpportunity } from "./opportunity-mapper";
import { calculateOpportunityScores } from "./opportunity-scoring";
import {
  OPPORTUNITY_GENERATION_VERSION,
  generateOpportunityInputSchema,
  opportunityActionInputSchema,
  opportunityStatusSchema,
} from "./opportunity.schemas";
import {
  appendOpportunityScores,
  createOpportunityFromTrend,
  fetchUserOpportunities,
  fetchUserOpportunity,
  recordOpportunityAction,
  updateOpportunityStatus,
  type OpportunityWithDetails,
} from "./opportunity-repository";

const uuidSchema = z.string().uuid();

export async function safeListOpportunities(input: {
  userId: string;
  status?: unknown;
}): Promise<Result<OpportunityWithDetails[], AppError>> {
  try {
    const parsedStatus = input.status
      ? opportunityStatusSchema.safeParse(input.status)
      : null;

    if (parsedStatus && !parsedStatus.success) {
      return err(new ValidationAppError("Statut opportunite invalide"));
    }

    const result = await fetchUserOpportunities({
      userId: input.userId,
      status: parsedStatus?.data,
    });
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGenerateOpportunity(input: {
  userId: string;
  body: unknown;
}): Promise<Result<OpportunityWithDetails, AppError>> {
  try {
    const parsed = generateOpportunityInputSchema.safeParse(input.body);
    if (!parsed.success) {
      return err(toValidationError(parsed.error, "Parametres opportunite invalides"));
    }

    const trend = await fetchTrend(parsed.data.trend_id);
    if (!trend.ok) return err(trend.error);

    const mapped = mapTrendToOpportunity(trend.data);
    if (!mapped.ok) {
      await emitOpportunityFailed({
        userId: input.userId,
        trendId: parsed.data.trend_id,
        error: mapped.error,
      });
      return err(mapped.error);
    }

    const created = await createOpportunityFromTrend({
      userId: input.userId,
      opportunity: {
        user_id: input.userId,
        status: "active",
        source_type: "trend",
        title: mapped.data.snapshot.title,
        summary: mapped.data.snapshot.summary,
        problem_statement: mapped.data.snapshot.problem_statement,
        target_users: mapped.data.snapshot.target_users,
        market_context: mapped.data.snapshot.market_context,
        why_now: mapped.data.snapshot.why_now,
        france_angle: mapped.data.snapshot.france_angle,
        risk_summary: mapped.data.snapshot.risk_summary,
        next_actions: mapped.data.snapshot.next_actions,
        metadata: {
          generation_version: OPPORTUNITY_GENERATION_VERSION,
          deterministic: true,
        },
      },
      version: {
        generation_version: OPPORTUNITY_GENERATION_VERSION,
        input_hash: mapped.data.inputHash,
        snapshot_data: mapped.data.snapshot,
      },
      trendLink: {
        user_id: input.userId,
        trend_id: trend.data.id,
        link_type: "primary",
        source_snapshot: mapped.data.snapshot.source_snapshot,
      },
      buildScores: ({ opportunityId, opportunityVersionId }) =>
        calculateOpportunityScores({
          trend: trend.data,
          opportunityId,
          opportunityVersionId,
          userId: input.userId,
          inputHash: mapped.data.inputHash,
        }),
    });

    if (!created.ok) return err(normalizeError(created.error));

    await emitOpportunityEvent({
      name: "opportunity.created",
      userId: input.userId,
      opportunity: created.data,
      trendId: trend.data.id,
      inputHash: mapped.data.inputHash,
    });
    await emitOpportunityEvent({
      name: "opportunity.scored",
      userId: input.userId,
      opportunity: created.data,
      trendId: trend.data.id,
      inputHash: mapped.data.inputHash,
    });

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRefreshOpportunityScore(input: {
  userId: string;
  opportunityId: string;
}): Promise<Result<OpportunityWithDetails, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.opportunityId);
    if (!parsedId.success) return err(new ValidationAppError("Opportunite invalide"));

    const opportunity = await fetchUserOpportunity({
      userId: input.userId,
      opportunityId: parsedId.data,
    });
    if (!opportunity.ok) return err(normalizeError(opportunity.error));
    if (!opportunity.data) return err(new NotFoundAppError("Opportunite introuvable"));

    const primaryTrendId = opportunity.data.trend_links.find(
      (link) => link.link_type === "primary"
    )?.trend_id;
    if (!primaryTrendId) return err(new ValidationAppError("Opportunite sans trend source"));

    const trend = await fetchTrend(primaryTrendId);
    if (!trend.ok) return err(trend.error);

    const mapped = mapTrendToOpportunity(trend.data);
    if (!mapped.ok) return err(mapped.error);

    const updated = await appendOpportunityScores({
      userId: input.userId,
      opportunity: opportunity.data,
      version: {
        generation_version: OPPORTUNITY_GENERATION_VERSION,
        input_hash: mapped.data.inputHash,
        snapshot_data: mapped.data.snapshot,
      },
      buildScores: ({ opportunityId, opportunityVersionId }) =>
        calculateOpportunityScores({
          trend: trend.data,
          opportunityId,
          opportunityVersionId,
          userId: input.userId,
          inputHash: mapped.data.inputHash,
        }),
    });

    if (!updated.ok) return err(normalizeError(updated.error));

    await emitOpportunityEvent({
      name: "opportunity.scored",
      userId: input.userId,
      opportunity: updated.data,
      trendId: trend.data.id,
      inputHash: mapped.data.inputHash,
    });

    return ok(updated.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRecordOpportunityAction(input: {
  userId: string;
  opportunityId: string;
  body: unknown;
}): Promise<Result<OpportunityWithDetails, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.opportunityId);
    if (!parsedId.success) return err(new ValidationAppError("Opportunite invalide"));

    const parsed = opportunityActionInputSchema.safeParse(input.body);
    if (!parsed.success) {
      return err(toValidationError(parsed.error, "Action opportunite invalide"));
    }

    const opportunity = await fetchUserOpportunity({
      userId: input.userId,
      opportunityId: parsedId.data,
    });
    if (!opportunity.ok) return err(normalizeError(opportunity.error));
    if (!opportunity.data) return err(new NotFoundAppError("Opportunite introuvable"));

    const action = await recordOpportunityAction({
      userId: input.userId,
      opportunityId: parsedId.data,
      actionType: parsed.data.action_type,
      metadata: parsed.data.metadata,
    });
    if (!action.ok) return err(normalizeError(action.error));

    const statusAction =
      parsed.data.action_type === "archived" || parsed.data.action_type === "dismissed"
        ? parsed.data.action_type
        : null;

    const updated = statusAction
      ? await updateOpportunityStatus({
          userId: input.userId,
          opportunityId: parsedId.data,
          status: statusAction,
        })
      : await fetchUserOpportunity({
          userId: input.userId,
          opportunityId: parsedId.data,
        });

    if (!updated.ok) return err(normalizeError(updated.error));
    if (!updated.data) return err(new NotFoundAppError("Opportunite introuvable"));

    await emitOpportunityEvent({
      name: "opportunity.action.recorded",
      userId: input.userId,
      opportunity: updated.data,
      trendId: updated.data.trend_links[0]?.trend_id ?? null,
      inputHash: updated.data.latest_version?.input_hash ?? updated.data.id,
      metadata: {
        action_type: parsed.data.action_type,
      },
    });

    return ok(updated.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function fetchTrend(trendId: string): Promise<Result<Tables<"trends">, AppError>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("trends")
      .select("*")
      .eq("id", trendId)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Impossible de charger la tendance source", { cause: error.message }));
    }
    if (!data) return err(new NotFoundAppError("Tendance source introuvable"));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function toValidationError(error: z.ZodError, fallback: string) {
  return new ValidationAppError(error.issues[0]?.message ?? fallback, {
    issues: error.issues,
  });
}

async function emitOpportunityEvent(input: {
  name: "opportunity.created" | "opportunity.scored" | "opportunity.action.recorded";
  userId: string;
  opportunity: OpportunityWithDetails;
  trendId: string | null;
  inputHash: string;
  metadata?: Record<string, unknown>;
}) {
  const context = createRequestContext({
    source: "opportunity-radar",
    userId: input.userId,
    actorType: "user",
    actorId: input.userId,
  });

  await safeEmitEvent({
    name: input.name,
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: null,
    user_id: input.userId,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    source: context.source,
    payload: {
      opportunity_id: input.opportunity.id,
      latest_version_id: input.opportunity.latest_version_id,
      trend_id: input.trendId,
      input_hash: input.inputHash,
    },
    metadata: {
      generation_version: OPPORTUNITY_GENERATION_VERSION,
      ...(input.metadata ?? {}),
    },
  });
}

async function emitOpportunityFailed(input: {
  userId: string;
  trendId: string;
  error: AppError;
}) {
  const context = createRequestContext({
    source: "opportunity-radar",
    userId: input.userId,
    actorType: "user",
    actorId: input.userId,
  });

  await safeEmitEvent({
    name: "opportunity.generation.failed",
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: null,
    user_id: input.userId,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    source: context.source,
    payload: {
      trend_id: input.trendId,
      error_code: input.error.code,
      error_message: input.error.message,
    },
    metadata: {
      generation_version: OPPORTUNITY_GENERATION_VERSION,
      retryable: input.error.retryable,
    },
  });
}
