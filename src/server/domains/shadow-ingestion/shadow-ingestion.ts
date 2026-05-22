import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { logger } from "@/server/core/logger";
import { createRequestContext, type RequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeCaptureRawItem } from "@/server/domains/ingestion/raw-item-service";
import {
  rawItemInputSchema,
  type RawItemInput,
} from "@/server/domains/ingestion/raw-item.schemas";
import { safeCreateSignal } from "@/server/domains/signals/signal-service";
import {
  signalCandidateSchema,
  type SignalCandidateInput,
} from "@/server/domains/signals/signal.schemas";
import type { RawItemPersistResult } from "@/server/domains/ingestion/raw-item-repository";
import type { SignalPersistResult } from "@/server/domains/signals/signal-repository";
import { z } from "zod";

const shadowSignalDraftSchema = signalCandidateSchema.omit({
  workspace_id: true,
  user_id: true,
  raw_item_id: true,
  agent_run_id: true,
  prompt_version: true,
});

export const shadowIngestionInputSchema = z.object({
  raw_item: rawItemInputSchema,
  signals: z.array(shadowSignalDraftSchema).default([]),
});

export type ShadowSignalDraftInput = z.input<typeof shadowSignalDraftSchema>;
export type ShadowIngestionInput = {
  raw_item: RawItemInput;
  signals?: ShadowSignalDraftInput[];
};

export type ShadowIngestionResult = {
  raw_item: RawItemPersistResult;
  signals: SignalPersistResult[];
  signal_errors: AppError[];
};

function createShadowContext(input?: Partial<RequestContext>) {
  return createRequestContext({
    ...input,
    source: input?.source ?? "shadow.ingestion",
  });
}

function buildSignalCandidate(
  draft: z.output<typeof shadowSignalDraftSchema>,
  rawItem: RawItemPersistResult
): SignalCandidateInput {
  return {
    ...draft,
    workspace_id: rawItem.record.workspace_id,
    user_id: rawItem.record.user_id,
    raw_item_id: rawItem.record.id,
    agent_run_id: rawItem.record.agent_run_id,
    prompt_version: rawItem.record.prompt_version,
  };
}

export async function safeRunShadowIngestion(
  input: ShadowIngestionInput,
  contextInput?: Partial<RequestContext>
): Promise<Result<ShadowIngestionResult, AppError>> {
  const context = createShadowContext(contextInput);

  try {
    const parsed = shadowIngestionInputSchema.safeParse(input);

    if (!parsed.success) {
      return err(
        new ValidationAppError("Invalid shadow ingestion input", {
          issues: parsed.error.issues,
        })
      );
    }

    const rawItem = await safeCaptureRawItem(parsed.data.raw_item, context);

    if (!rawItem.ok) {
      return err(rawItem.error);
    }

    const signals: SignalPersistResult[] = [];
    const signalErrors: AppError[] = [];

    for (const draft of parsed.data.signals) {
      const signal = await safeCreateSignal(buildSignalCandidate(draft, rawItem.data), context);

      if (signal.ok) {
        signals.push(signal.data);
      } else {
        signalErrors.push(signal.error);
      }
    }

    return ok({
      raw_item: rawItem.data,
      signals,
      signal_errors: signalErrors,
    });
  } catch (error) {
    const normalized = normalizeError(error);

    logger.warn("Shadow ingestion failed without throwing", {
      domain: "shadow-ingestion",
      operation: "safeRunShadowIngestion",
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
