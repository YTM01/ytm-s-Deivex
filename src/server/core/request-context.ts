import "server-only";

import { z } from "zod";

export const actorTypeSchema = z.enum([
  "system",
  "user",
  "admin",
  "agent",
  "service",
]);

export type ActorType = z.infer<typeof actorTypeSchema>;

export type RequestContext = {
  correlationId: string;
  causationId?: string | null;
  workspaceId?: string | null;
  userId?: string | null;
  actorType: ActorType;
  actorId?: string | null;
  source: string;
};

export function createRequestContext(
  input: Partial<RequestContext> & Pick<RequestContext, "source">
): RequestContext {
  return {
    correlationId: input.correlationId ?? crypto.randomUUID(),
    causationId: input.causationId ?? null,
    workspaceId: input.workspaceId ?? null,
    userId: input.userId ?? null,
    actorType: input.actorType ?? "system",
    actorId: input.actorId ?? null,
    source: input.source,
  };
}

