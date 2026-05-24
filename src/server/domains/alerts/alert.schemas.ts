import "server-only";

import { z } from "zod";

export const ALERT_RENDER_VERSION = "alert-email-render-v1";
export const ALERT_EVALUATION_VERSION = "smart-alerts-evaluator-v1";
export const ALERT_RETRY_POLICY_VERSION = "alerts-email-retry-v1";
export const ALERT_MAX_EMAIL_ATTEMPTS = 3;

export const alertRuleStatusSchema = z.enum(["active", "paused", "archived"]);
export const alertSourceTypeSchema = z.enum(["trend", "opportunity", "both"]);
export const alertDigestFrequencySchema = z.enum(["immediate", "daily", "weekly"]);
export const notificationSourceTypeSchema = z.enum(["trend", "opportunity"]);
export const notificationSeveritySchema = z.enum(["low", "medium", "high"]);
export const notificationStatusSchema = z.enum([
  "pending",
  "batched",
  "sent",
  "failed",
  "suppressed",
  "read",
]);

const scoreSchema = z.number().min(0).max(100).nullable().optional();

export const quietHoursSchema = z.object({
  enabled: z.boolean().default(false),
  start: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  end: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const createAlertRuleSchema = z.object({
  name: z.string().trim().min(2).max(120),
  source: alertSourceTypeSchema.optional(),
  source_type: alertSourceTypeSchema.default("both"),
  categories: z.array(z.string().trim().min(1)).max(20).default([]),
  keywords: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  min_score: scoreSchema,
  min_france_score: scoreSchema,
  min_opportunity_score: scoreSchema,
  digest_frequency: alertDigestFrequencySchema.default("daily"),
  channels: z.array(z.literal("email")).min(1).max(1).default(["email"]),
  cooldown_minutes: z.number().int().min(0).max(10080).default(1440),
  max_notifications_per_day: z.number().int().min(0).max(50).default(3),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const updateAlertRuleSchema = createAlertRuleSchema.partial().extend({
  status: alertRuleStatusSchema.optional(),
});

export const updateAlertPreferencesSchema = z.object({
  email_enabled: z.boolean().optional(),
  default_digest_frequency: alertDigestFrequencySchema.optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  quiet_hours: quietHoursSchema.optional(),
  max_alerts_per_day: z.number().int().min(0).max(50).optional(),
  min_interval_minutes: z.number().int().min(0).max(10080).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const evaluateAlertsInputSchema = z.object({
  dry_run: z.boolean().default(false),
  limit: z.number().int().min(1).max(100).default(50),
});

export type CreateAlertRuleInput = z.output<typeof createAlertRuleSchema>;
export type UpdateAlertRuleInput = z.output<typeof updateAlertRuleSchema>;
export type UpdateAlertPreferencesInput = z.output<typeof updateAlertPreferencesSchema>;
export type EvaluateAlertsInput = z.output<typeof evaluateAlertsInputSchema>;
