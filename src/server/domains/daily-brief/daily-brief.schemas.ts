import "server-only";

import { z } from "zod";

export const DAILY_BRIEF_GENERATION_VERSION = "daily-brief:v1";

export const dailyBriefStatusSchema = z.enum([
  "draft",
  "generated",
  "archived",
  "failed",
]);

export const dailyBriefActionTypeSchema = z.enum([
  "saved",
  "archived",
  "opened",
]);

export const generateDailyBriefInputSchema = z.object({
  userId: z.string().uuid(),
  workspaceId: z.string().uuid().nullable().optional(),
  briefDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const recordDailyBriefActionInputSchema = z.object({
  daily_brief_item_id: z.string().uuid(),
  action_type: dailyBriefActionTypeSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type DailyBriefStatus = z.infer<typeof dailyBriefStatusSchema>;
export type DailyBriefActionType = z.infer<typeof dailyBriefActionTypeSchema>;
export type GenerateDailyBriefInput = z.infer<typeof generateDailyBriefInputSchema>;
export type RecordDailyBriefActionInput = z.infer<
  typeof recordDailyBriefActionInputSchema
>;
