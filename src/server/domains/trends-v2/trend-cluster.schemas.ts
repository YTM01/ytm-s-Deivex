import "server-only";

import { z } from "zod";

export const trendV2ClusterStatusSchema = z.enum(["active", "merged", "archived", "error"]);

const nullableUuidSchema = z.string().uuid().nullable().optional().default(null);
const nullableTextSchema = z.string().trim().min(1).nullable().optional().default(null);
const jsonObjectSchema = z.record(z.string(), z.unknown());
const scoreSchema = z.coerce.number().min(0).max(1);

export const trendV2SignalInputSchema = z.object({
  id: z.string().uuid(),
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  signal_type: z.string().trim().min(1),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  normalized_text: z.string().trim().min(1),
  category: nullableTextSchema,
  keywords: z.array(z.string().trim().min(1)).default([]),
  entities: z.array(jsonObjectSchema).default([]),
  source_metadata: jsonObjectSchema.default({}),
  confidence_score: scoreSchema.default(0),
  relevance_score: scoreSchema.default(0),
  novelty_score: scoreSchema.default(0),
  created_at: z.string().datetime(),
});

export const signalClusterInsertSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  cluster_key: z.string().trim().min(1),
  cluster_hash: z.string().trim().min(16),
  input_hash: z.string().trim().min(16),
  title: z.string().trim().min(1).max(240),
  summary: nullableTextSchema,
  status: trendV2ClusterStatusSchema.default("active"),
  signal_count: z.number().int().min(0).default(0),
  first_seen_at: z.string().datetime(),
  last_seen_at: z.string().datetime(),
  metadata: jsonObjectSchema.default({}),
});

export const signalClusterMembershipInsertSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  signal_cluster_id: z.string().uuid(),
  signal_id: z.string().uuid(),
  membership_version: z.string().trim().min(1),
  input_hash: z.string().trim().min(16),
  membership_score: scoreSchema.default(0),
  reason_codes: z.array(z.string().trim().min(1)).default([]),
  metadata: jsonObjectSchema.default({}),
});

export const clusteringDecisionSchema = z.object({
  cluster: signalClusterInsertSchema,
  memberships: z.array(signalClusterMembershipInsertSchema.omit({ signal_cluster_id: true })),
  reason_codes: z.array(z.string()).default([]),
});

export type TrendV2SignalInput = z.input<typeof trendV2SignalInputSchema>;
export type NormalizedTrendV2SignalInput = z.output<typeof trendV2SignalInputSchema>;
export type SignalClusterInsertInput = z.output<typeof signalClusterInsertSchema>;
export type SignalClusterMembershipInsertInput = z.output<typeof signalClusterMembershipInsertSchema>;
export type ClusteringDecision = z.output<typeof clusteringDecisionSchema>;
