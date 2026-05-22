import "server-only";

import { logger } from "@/server/core/logger";
import type { RequestContext } from "@/server/core/request-context";
import { safeEmitEvent } from "@/server/events/emit-event";

export type AuditLogInput = {
  action: string;
  resourceType: string;
  resourceId?: string | null;
  context: RequestContext;
  metadata?: Record<string, unknown>;
};

export async function auditLog(input: AuditLogInput) {
  logger.info("Audit log recorded", {
    domain: "observability",
    operation: "auditLog",
    correlationId: input.context.correlationId,
    causationId: input.context.causationId ?? null,
    workspaceId: input.context.workspaceId ?? null,
    userId: input.context.userId ?? null,
    metadata: {
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      ...input.metadata,
    },
  });

  return safeEmitEvent({
    name: "audit.log.recorded",
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: input.context.workspaceId ?? null,
    user_id: input.context.userId ?? null,
    actor_type: input.context.actorType,
    actor_id: input.context.actorId ?? null,
    correlation_id: input.context.correlationId,
    causation_id: input.context.causationId ?? null,
    source: input.context.source,
    payload: {
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
    },
    metadata: input.metadata ?? {},
  });
}

