import "server-only";

import { z } from "zod";

export const USAGE_METERING_VERSION = "usage-metering-v1";
export const QUOTA_POLICY_VERSION = "quota-policy-v1";
export const BILLING_LEDGER_VERSION = "billing-ledger-v1";
export const ANALYTICS_EVENT_VERSION = 1;

export const usageQuotaPeriodSchema = z.enum([
  "rolling_10m",
  "daily",
  "monthly",
  "lifetime",
]);

export const usageQuotaStatusSchema = z.enum(["active", "archived"]);

export const billingLedgerTypeSchema = z.enum([
  "usage",
  "credit",
  "adjustment",
  "charge",
]);

export const billingLedgerStatusSchema = z.enum([
  "pending",
  "posted",
  "void",
]);

export const actorTypeSchema = z.enum([
  "system",
  "user",
  "admin",
  "agent",
  "service",
]);

export const usagePeriodSchema = z.enum(["today", "month"]).default("month");

const metadataSchema = z.record(z.string(), z.unknown()).default({});
const uuidSchema = z.string().uuid();
const keySchema = z.string().trim().min(1).max(120);

export const recordUsageInputSchema = z.object({
  workspace_id: uuidSchema.nullable().optional(),
  user_id: uuidSchema.nullable().optional(),
  feature_key: keySchema,
  meter_key: keySchema,
  quantity: z.coerce.number().min(0),
  unit: keySchema,
  event_origin: keySchema,
  event_name: z.string().trim().max(160).nullable().optional(),
  event_id: uuidSchema.nullable().optional(),
  metering_version: z.string().trim().min(1).default(USAGE_METERING_VERSION),
  quota_policy_version: z.string().trim().min(1).nullable().optional(),
  idempotency_key: z.string().trim().min(8).max(240).optional(),
  correlation_id: uuidSchema.optional(),
  causation_id: uuidSchema.nullable().optional(),
  source: keySchema.default("usage.metering"),
  occurred_at: z.string().datetime().optional(),
  metadata: metadataSchema,
});

export const checkQuotaInputSchema = z.object({
  workspace_id: uuidSchema.nullable().optional(),
  user_id: uuidSchema.nullable().optional(),
  plan_key: keySchema.default("free"),
  feature_key: keySchema,
  meter_key: keySchema,
  quota_period: usageQuotaPeriodSchema.default("monthly"),
  requested_quantity: z.coerce.number().min(0).default(1),
  unit: keySchema.optional(),
  correlation_id: uuidSchema.optional(),
  source: keySchema.default("usage.quota"),
});

export const recordAnalyticsInputSchema = z.object({
  workspace_id: uuidSchema.nullable().optional(),
  user_id: uuidSchema.nullable().optional(),
  name: keySchema,
  version: z.coerce.number().int().min(1).default(ANALYTICS_EVENT_VERSION),
  event_origin: keySchema,
  actor_type: actorTypeSchema.default("user"),
  actor_id: uuidSchema.nullable().optional(),
  session_id: z.string().trim().max(160).nullable().optional(),
  correlation_id: uuidSchema.optional(),
  causation_id: uuidSchema.nullable().optional(),
  source: keySchema.default("analytics.event"),
  properties: metadataSchema,
  metadata: metadataSchema,
  occurred_at: z.string().datetime().optional(),
});

export const recordBillingLedgerInputSchema = z.object({
  workspace_id: uuidSchema.nullable().optional(),
  user_id: uuidSchema.nullable().optional(),
  ledger_type: billingLedgerTypeSchema,
  status: billingLedgerStatusSchema.default("pending"),
  feature_key: keySchema.nullable().optional(),
  meter_key: keySchema.nullable().optional(),
  quantity: z.coerce.number().min(0).nullable().optional(),
  unit: keySchema.nullable().optional(),
  amount_cents: z.coerce.number().int().nullable().optional(),
  currency: z.string().trim().length(3).default("usd"),
  source_usage_event_id: uuidSchema.nullable().optional(),
  idempotency_key: z.string().trim().min(8).max(240).optional(),
  correlation_id: uuidSchema.optional(),
  source: keySchema.default("billing.ledger"),
  metadata: metadataSchema,
  occurred_at: z.string().datetime().optional(),
});

export const listUsageEventsInputSchema = z.object({
  user_id: uuidSchema,
  limit: z.coerce.number().int().min(1).max(100).default(50),
  feature_key: keySchema.optional(),
  meter_key: keySchema.optional(),
  event_origin: keySchema.optional(),
});

export const usageSummaryInputSchema = z.object({
  user_id: uuidSchema,
  period: usagePeriodSchema,
});

export type RecordUsageInput = z.output<typeof recordUsageInputSchema>;
export type CheckQuotaInput = z.output<typeof checkQuotaInputSchema>;
export type RecordAnalyticsInput = z.output<typeof recordAnalyticsInputSchema>;
export type RecordBillingLedgerInput = z.output<
  typeof recordBillingLedgerInputSchema
>;
export type ListUsageEventsInput = z.output<typeof listUsageEventsInputSchema>;
export type UsageSummaryInput = z.output<typeof usageSummaryInputSchema>;

