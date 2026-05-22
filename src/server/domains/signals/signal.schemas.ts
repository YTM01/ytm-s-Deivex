import "server-only";

import { z } from "zod";

export const SIGNAL_TYPES = [
  "trend_candidate",
  "market_signal",
  "product_signal",
  "social_signal",
  "competitor_signal",
  "funding_signal",
  "regulatory_signal",
  "technology_signal",
  "content_signal",
  "other",
] as const;

export const SIGNAL_STATUSES = ["active", "duplicate", "rejected", "error"] as const;

export const signalTypeSchema = z.enum(SIGNAL_TYPES);
export const signalStatusSchema = z.enum(SIGNAL_STATUSES);

const nullableUuidSchema = z.string().uuid().nullable().optional().default(null);
const nullableTextSchema = z.string().trim().min(1).nullable().optional().default(null);
const jsonObjectSchema = z.record(z.string(), z.unknown());
const scoreSchema = z.coerce.number().min(0).max(1).default(0);

export const signalCandidateSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  raw_item_id: z.string().uuid(),
  agent_run_id: z.string().uuid(),
  prompt_version: z.string().trim().min(1).max(120),
  signal_type: signalTypeSchema,
  title: z.string().trim().min(1).max(240),
  summary: z.string().trim().min(1).max(2_000),
  normalized_text: z.string().trim().min(1),
  category: nullableTextSchema,
  entities: z.array(jsonObjectSchema).default([]),
  keywords: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  source_metadata: jsonObjectSchema.default({}),
  confidence_score: scoreSchema,
  relevance_score: scoreSchema,
  novelty_score: scoreSchema,
  status: signalStatusSchema.default("active"),
});

export const signalInsertSchema = signalCandidateSchema.extend({
  dedup_hash: z.string().trim().min(16),
  duplicate_of: z.string().uuid().nullable().optional().default(null),
  error_message: nullableTextSchema,
  scored_at: z.string().datetime().nullable().optional().default(null),
});

export const signalScoreSchema = z.object({
  confidence_score: scoreSchema,
  relevance_score: scoreSchema,
  novelty_score: scoreSchema,
  scored_at: z.string().datetime().default(() => new Date().toISOString()),
});

export type SignalType = z.infer<typeof signalTypeSchema>;
export type SignalStatus = z.infer<typeof signalStatusSchema>;
export type SignalCandidateInput = z.input<typeof signalCandidateSchema>;
export type NormalizedSignalCandidate = z.output<typeof signalCandidateSchema>;
export type SignalInsertInput = z.output<typeof signalInsertSchema>;
export type SignalScore = z.output<typeof signalScoreSchema>;
