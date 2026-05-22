import "server-only";

import { z } from "zod";

export const trendV2SnapshotStatusSchema = z.enum(["active", "stale", "archived", "error"]);

const nullableUuidSchema = z.string().uuid().nullable().optional().default(null);
const nullableTextSchema = z.string().trim().min(1).nullable().optional().default(null);
const jsonObjectSchema = z.record(z.string(), z.unknown());

export const trendSnapshotInsertSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  signal_cluster_id: z.string().uuid(),
  snapshot_version: z.string().trim().min(1),
  input_hash: z.string().trim().min(16),
  snapshot_date: z.string().date().optional().default(() => new Date().toISOString().slice(0, 10)),
  title: z.string().trim().min(1).max(240),
  summary: z.string().trim().min(1).max(2_000),
  category: nullableTextSchema,
  signal_count: z.number().int().min(0),
  source_count: z.number().int().min(0),
  first_seen_at: z.string().datetime(),
  last_seen_at: z.string().datetime(),
  status: trendV2SnapshotStatusSchema.default("active"),
  metadata: jsonObjectSchema.default({}),
});

export type TrendSnapshotInsertInput = z.output<typeof trendSnapshotInsertSchema>;
