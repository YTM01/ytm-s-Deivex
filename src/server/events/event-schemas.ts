import "server-only";

import { z } from "zod";
import { actorTypeSchema } from "@/server/core/request-context";
import { EVENT_NAMES } from "@/server/events/event-names";

export const eventNameSchema = z.enum(EVENT_NAMES);

export const eventPayloadSchema = z.record(z.string(), z.unknown());

export const eventEnvelopeSchema = z.object({
  id: z.string().uuid(),
  name: eventNameSchema,
  version: z.number().int().positive().default(1),
  occurred_at: z.string().datetime({ offset: true }),
  workspace_id: z.string().uuid().nullable(),
  user_id: z.string().uuid().nullable(),
  actor_type: actorTypeSchema,
  actor_id: z.string().uuid().nullable(),
  correlation_id: z.string().uuid(),
  causation_id: z.string().uuid().nullable(),
  source: z.string().min(1),
  payload: eventPayloadSchema,
  metadata: eventPayloadSchema,
  created_at: z.string().datetime({ offset: true }),
});

export const emitEventInputSchema = eventEnvelopeSchema.omit({
  id: true,
  created_at: true,
}).extend({
  version: z.number().int().positive().default(1),
  occurred_at: z.string().datetime({ offset: true }).default(() => new Date().toISOString()),
  workspace_id: z.string().uuid().nullable().default(null),
  user_id: z.string().uuid().nullable().default(null),
  actor_id: z.string().uuid().nullable().default(null),
  causation_id: z.string().uuid().nullable().default(null),
  payload: eventPayloadSchema.default({}),
  metadata: eventPayloadSchema.default({}),
});

export type EventEnvelope = z.infer<typeof eventEnvelopeSchema>;
export type EmitEventInput = z.input<typeof emitEventInputSchema>;
export type NormalizedEmitEventInput = z.output<typeof emitEventInputSchema>;
