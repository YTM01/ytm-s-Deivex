import "server-only";

import { z } from "zod";

export const trendLifecycleEventTypeSchema = z.enum([
  "created",
  "scored",
  "stale",
  "archived",
  "reactivated",
]);

const nullableUuidSchema = z.string().uuid().nullable().optional().default(null);
const nullableTextSchema = z.string().trim().min(1).nullable().optional().default(null);
const jsonObjectSchema = z.record(z.string(), z.unknown());

export const trendLifecycleEventInsertSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  trend_snapshot_id: z.string().uuid(),
  event_type: trendLifecycleEventTypeSchema,
  from_status: nullableTextSchema,
  to_status: z.string().trim().min(1),
  input_hash: z.string().trim().min(16),
  reason: z.string().trim().min(1),
  metadata: jsonObjectSchema.default({}),
});

export type TrendLifecycleEventInsertInput = z.output<typeof trendLifecycleEventInsertSchema>;
