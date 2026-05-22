import "server-only";

import { normalizeError } from "@/server/core/errors";
import { logger } from "@/server/core/logger";
import { err, ok, type Result } from "@/server/core/result";
import { persistEvent } from "@/server/events/event-store";
import type { EventEnvelope, EmitEventInput } from "@/server/events/event-schemas";

export async function emitEvent(input: EmitEventInput): Promise<EventEnvelope> {
  return persistEvent(input);
}

export async function safeEmitEvent(
  input: EmitEventInput
): Promise<Result<EventEnvelope, Error>> {
  try {
    const event = await emitEvent(input);
    return ok(event);
  } catch (error) {
    const normalized = normalizeError(error);

    logger.warn("Event persistence failed without blocking business flow", {
      domain: "events",
      operation: "safeEmitEvent",
      correlationId: input.correlation_id,
      causationId: input.causation_id ?? null,
      workspaceId: input.workspace_id ?? null,
      userId: input.user_id ?? null,
      metadata: {
        eventName: input.name,
        errorCode: normalized.code,
        errorMessage: normalized.message,
      },
    });

    return err(normalized);
  }
}

