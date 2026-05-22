import "server-only";

import { z } from "zod";
import { TRENDS_V2_SCORING_WEIGHTS } from "@/server/domains/trends-v2/scoring-versions";

export const trendV2ScoreNameSchema = z.enum([
  "relevance",
  "confidence",
  "momentum",
  "novelty",
  "sourceQuality",
  "businessSignal",
]);

const nullableUuidSchema = z.string().uuid().nullable().optional().default(null);
const jsonObjectSchema = z.record(z.string(), z.unknown());
const scoreSchema = z.coerce.number().min(0).max(1);

export const trendScoreFactorsSchema = z.object({
  signalConfidence: scoreSchema.default(0),
  signalRelevance: scoreSchema.default(0),
  signalNovelty: scoreSchema.default(0),
  signalCount: scoreSchema.default(0),
  signalVolume: scoreSchema.default(0),
  sourceDiversity: scoreSchema.default(0),
  sourceCompleteness: scoreSchema.default(0),
  recency: scoreSchema.default(0),
  clusterStability: scoreSchema.default(0),
});

export const trendScoreInsertSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  trend_snapshot_id: z.string().uuid(),
  score_name: trendV2ScoreNameSchema,
  score_version: z.string().trim().min(1),
  input_hash: z.string().trim().min(16),
  score_value: scoreSchema,
  factors: trendScoreFactorsSchema,
  weights: z.record(z.string(), z.number()).default({}),
  reason_codes: z.array(z.string().trim().min(1)).default([]),
  explanation: jsonObjectSchema.default({}),
  computed_by: z.string().trim().min(1).default("trends-v2.deterministic"),
  computed_at: z.string().datetime().default(() => new Date().toISOString()),
  metadata: jsonObjectSchema.default({}),
});

export type TrendScoreName = z.infer<typeof trendV2ScoreNameSchema>;
export type TrendScoreFactors = z.output<typeof trendScoreFactorsSchema>;
export type TrendScoreInsertInput = z.output<typeof trendScoreInsertSchema>;

export const trendScoreWeightSchemas = TRENDS_V2_SCORING_WEIGHTS;
