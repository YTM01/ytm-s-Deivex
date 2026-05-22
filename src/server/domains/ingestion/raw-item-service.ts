import "server-only";

import { normalizeError, type AppError } from "@/server/core/errors";
import { logger } from "@/server/core/logger";
import { createRequestContext, type RequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { normalizeRawItemInput } from "@/server/domains/ingestion/raw-item-normalizer";
import {
  persistRawItem,
  type RawItemPersistResult,
} from "@/server/domains/ingestion/raw-item-repository";
import type { RawItemInput } from "@/server/domains/ingestion/raw-item.schemas";
import { safeEmitEvent } from "@/server/events/emit-event";

export type ShadowServiceContext = Partial<RequestContext>;

function createRawItemContext(
  input: ShadowServiceContext | undefined,
  rawItem: Pick<RawItemInput, "workspace_id" | "user_id"> | null
) {
  return createRequestContext({
    ...input,
    source: input?.source ?? "shadow.raw-items",
    workspaceId: input?.workspaceId ?? rawItem?.workspace_id ?? null,
    userId: input?.userId ?? rawItem?.user_id ?? null,
  });
}

async function safeEmitRawItemEvent(
  name: "raw_item.captured" | "raw_item.duplicate_detected",
  result: RawItemPersistResult,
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
      raw_item_id: result.record.id,
      agent_run_id: result.record.agent_run_id,
      source_type: result.record.source_type,
      provider: result.record.provider,
      created: result.created,
      duplicate: result.duplicate,
    },
    metadata: {
      duplicateReason: result.duplicateReason,
      status: result.record.status,
    },
  });
}

export async function safeCaptureRawItem(
  input: RawItemInput,
  contextInput?: ShadowServiceContext
): Promise<Result<RawItemPersistResult, AppError>> {
  const context = createRawItemContext(contextInput, input);

  try {
    const normalized = normalizeRawItemInput(input);

    if (!normalized.ok) {
      logger.warn("Raw item rejected by validation", {
        domain: "shadow-ingestion",
        operation: "safeCaptureRawItem",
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

    const persisted = await persistRawItem(normalized.data);

    if (!persisted.ok) {
      logger.warn("Raw item persistence failed without blocking business flow", {
        domain: "shadow-ingestion",
        operation: "safeCaptureRawItem",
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

    await safeEmitRawItemEvent(
      persisted.data.duplicate ? "raw_item.duplicate_detected" : "raw_item.captured",
      persisted.data,
      context
    );

    return ok(persisted.data);
  } catch (error) {
    const normalized = normalizeError(error);

    logger.warn("Raw item capture failed without throwing", {
      domain: "shadow-ingestion",
      operation: "safeCaptureRawItem",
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
