import "server-only";

import { normalizeError, type AppError } from "@/server/core/errors";
import { logger } from "@/server/core/logger";
import { createRequestContext, type RequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { normalizeSignalCandidate } from "@/server/domains/signals/signal-normalizer";
import { persistSignal, type SignalPersistResult } from "@/server/domains/signals/signal-repository";
import type { SignalCandidateInput } from "@/server/domains/signals/signal.schemas";
import { safeScoreSignal } from "@/server/domains/signals/signal-scorer";
import { safeEmitEvent } from "@/server/events/emit-event";

export type SignalServiceContext = Partial<RequestContext>;

function createSignalContext(
  input: SignalServiceContext | undefined,
  signal: Pick<SignalCandidateInput, "workspace_id" | "user_id"> | null
) {
  return createRequestContext({
    ...input,
    source: input?.source ?? "shadow.signals",
    workspaceId: input?.workspaceId ?? signal?.workspace_id ?? null,
    userId: input?.userId ?? signal?.user_id ?? null,
  });
}

async function safeEmitSignalEvent(
  name: "signal.created" | "signal.duplicate_detected" | "signal.scored",
  result: SignalPersistResult,
  context: RequestContext
) {
  await safeEmitEvent({
    name,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    workspace_id: result.record.workspace_id,
    user_id: result.record.user_id,
    source: context.source,
    payload: {
      signal_id: result.record.id,
      raw_item_id: result.record.raw_item_id,
      agent_run_id: result.record.agent_run_id,
      signal_type: result.record.signal_type,
      created: result.created,
      duplicate: result.duplicate,
    },
    metadata: {
      status: result.record.status,
      confidenceScore: result.record.confidence_score,
      relevanceScore: result.record.relevance_score,
      noveltyScore: result.record.novelty_score,
    },
  });
}

export async function safeCreateSignal(
  input: SignalCandidateInput,
  contextInput?: SignalServiceContext
): Promise<Result<SignalPersistResult, AppError>> {
  const context = createSignalContext(contextInput, input);

  try {
    const score = await safeScoreSignal(input);
    const scoredInput = score.ok
      ? {
          ...input,
          confidence_score: score.data.confidence_score,
          relevance_score: score.data.relevance_score,
          novelty_score: score.data.novelty_score,
        }
      : input;

    if (!score.ok) {
      logger.warn("Signal scoring failed without blocking persistence", {
        domain: "shadow-signals",
        operation: "safeCreateSignal",
        correlationId: context.correlationId,
        workspaceId: context.workspaceId,
        userId: context.userId,
        metadata: {
          errorCode: score.error.code,
          errorMessage: score.error.message,
        },
      });
    }

    const normalized = normalizeSignalCandidate(scoredInput);

    if (!normalized.ok) {
      logger.warn("Signal rejected by validation", {
        domain: "shadow-signals",
        operation: "safeCreateSignal",
        correlationId: context.correlationId,
        workspaceId: context.workspaceId,
        userId: context.userId,
        metadata: {
          errorCode: normalized.error.code,
          errorMessage: normalized.error.message,
        },
      });

      return err(normalized.error);
    }

    const persisted = await persistSignal(normalized.data);

    if (!persisted.ok) {
      logger.warn("Signal persistence failed without blocking business flow", {
        domain: "shadow-signals",
        operation: "safeCreateSignal",
        correlationId: context.correlationId,
        workspaceId: context.workspaceId,
        userId: context.userId,
        metadata: {
          errorCode: persisted.error.code,
          errorMessage: persisted.error.message,
        },
      });

      return err(persisted.error);
    }

    await safeEmitSignalEvent(
      persisted.data.duplicate ? "signal.duplicate_detected" : "signal.created",
      persisted.data,
      context
    );

    if (persisted.data.created) {
      await safeEmitSignalEvent("signal.scored", persisted.data, context);
    }

    return ok(persisted.data);
  } catch (error) {
    const normalized = normalizeError(error);

    logger.warn("Signal creation failed without throwing", {
      domain: "shadow-signals",
      operation: "safeCreateSignal",
      correlationId: context.correlationId,
      workspaceId: context.workspaceId,
      userId: context.userId,
      metadata: {
        errorCode: normalized.code,
        errorMessage: normalized.message,
      },
    });

    return err(normalized);
  }
}
