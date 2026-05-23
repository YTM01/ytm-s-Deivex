import "server-only";

import { z } from "zod";

export const OPPORTUNITY_GENERATION_VERSION = "opportunity-radar-generation:v1";

export const opportunityStatusSchema = z.enum(["active", "archived", "dismissed"]);
export const opportunitySourceTypeSchema = z.enum(["trend", "trend_v2", "manual"]);
export const opportunityActionTypeSchema = z.enum([
  "saved",
  "opened",
  "dismissed",
  "archived",
]);

export const opportunityScoreNameSchema = z.enum([
  "business_potential",
  "timing",
  "market_fit",
  "france_fit",
  "risk",
  "overall",
]);

export const opportunityNextActionSchema = z.object({
  label: z.string().trim().min(3).max(120),
  description: z.string().trim().min(8).max(360),
  priority: z.enum(["high", "medium", "low"]),
  effort: z.enum(["low", "medium", "high"]),
});

export const opportunitySnapshotSchema = z.object({
  title: z.string().trim().min(3).max(180),
  summary: z.string().trim().min(10).max(900),
  problem_statement: z.string().trim().min(10).max(900),
  target_users: z.array(z.string().trim().min(2).max(100)).min(1).max(8),
  market_context: z.string().trim().min(10).max(900),
  why_now: z.string().trim().min(10).max(900),
  france_angle: z.string().trim().min(10).max(900),
  risk_summary: z.string().trim().min(10).max(900),
  next_actions: z.array(opportunityNextActionSchema).min(2).max(5),
  source_snapshot: z.record(z.string(), z.unknown()),
});

export const generateOpportunityInputSchema = z.object({
  trend_id: z.string().uuid(),
});

export const refreshOpportunityScoreInputSchema = z.object({
  id: z.string().uuid(),
});

export const opportunityActionInputSchema = z.object({
  action_type: opportunityActionTypeSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type OpportunityStatus = z.infer<typeof opportunityStatusSchema>;
export type OpportunityActionType = z.infer<typeof opportunityActionTypeSchema>;
export type OpportunityScoreName = z.infer<typeof opportunityScoreNameSchema>;
export type OpportunitySnapshot = z.infer<typeof opportunitySnapshotSchema>;
export type OpportunityNextAction = z.infer<typeof opportunityNextActionSchema>;
export type GenerateOpportunityInput = z.infer<typeof generateOpportunityInputSchema>;
