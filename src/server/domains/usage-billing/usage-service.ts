import "server-only";

import type { InsertDto } from "@/lib/supabase";
import {
  AppError,
  DatabaseAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import type {
  UsageQuotaCheck,
  UsageQuotaPeriod,
  UsageSummary,
  UsageSummaryItem,
} from "@/types";
import {
  insertAnalyticsEvent,
  insertBillingLedgerEntry,
  insertUsageMeteringEvent,
  listQuotaOverrides,
  listQuotaPolicies,
  listUsageEventsSince,
  listUsageMeteringEvents,
  listUsageRollupsDaily,
  type AnalyticsEventRow,
  type BillingLedgerEntryRow,
  type UsageMeteringEventRow,
  type UsageQuotaOverrideRow,
  type UsageQuotaPolicyRow,
} from "./usage-repository";
import {
  BILLING_LEDGER_VERSION,
  checkQuotaInputSchema,
  listUsageEventsInputSchema,
  recordAnalyticsInputSchema,
  recordBillingLedgerInputSchema,
  recordUsageInputSchema,
  usageSummaryInputSchema,
  type CheckQuotaInput,
  type RecordBillingLedgerInput,
  type RecordUsageInput,
} from "./usage.schemas";

export async function safeRecordUsage(
  input: unknown,
): Promise<Result<UsageMeteringEventRow, AppError>> {
  try {
    const parsed = recordUsageInputSchema.safeParse(input);
    if (!parsed.success) {
      return err(new ValidationAppError("Invalid usage metering input", { issues: parsed.error.issues }));
    }

    const value = parsed.data;
    const idempotencyKey =
      value.idempotency_key ?? buildUsageIdempotencyKey(value);
    const correlationId = value.correlation_id ?? crypto.randomUUID();
    const occurredAt = value.occurred_at ?? new Date().toISOString();

    const row: InsertDto<"usage_metering_events"> = {
      workspace_id: value.workspace_id ?? null,
      user_id: value.user_id ?? null,
      feature_key: value.feature_key,
      meter_key: value.meter_key,
      quantity: value.quantity,
      unit: value.unit,
      event_origin: value.event_origin,
      event_name: value.event_name ?? null,
      event_id: value.event_id ?? null,
      metering_version: value.metering_version,
      quota_policy_version: value.quota_policy_version ?? null,
      idempotency_key: idempotencyKey,
      correlation_id: correlationId,
      causation_id: value.causation_id ?? null,
      source: value.source,
      occurred_at: occurredAt,
      metadata: value.metadata,
    };

    const inserted = await insertUsageMeteringEvent(row);
    if (!inserted.ok) return err(normalizeError(inserted.error));

    await safeEmitEvent({
      name: "usage.metered",
      version: 1,
      occurred_at: occurredAt,
      workspace_id: row.workspace_id ?? null,
      user_id: row.user_id ?? null,
      actor_type: row.user_id ? "user" : "system",
      actor_id: row.user_id ?? null,
      correlation_id: correlationId,
      causation_id: row.causation_id ?? null,
      source: row.source,
      payload: {
        usage_event_id: inserted.data.id,
        feature_key: row.feature_key,
        meter_key: row.meter_key,
        quantity: row.quantity,
        unit: row.unit,
        event_origin: row.event_origin,
        metering_version: row.metering_version,
        quota_policy_version: row.quota_policy_version,
      },
      metadata: row.metadata,
    });

    return ok(inserted.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeListUsageEvents(
  input: unknown,
): Promise<Result<UsageMeteringEventRow[], AppError>> {
  try {
    const parsed = listUsageEventsInputSchema.safeParse(input);
    if (!parsed.success) {
      return err(new ValidationAppError("Invalid usage events query", { issues: parsed.error.issues }));
    }

    const value = parsed.data;
    const result = await listUsageMeteringEvents({
      userId: value.user_id,
      limit: value.limit,
      featureKey: value.feature_key,
      meterKey: value.meter_key,
      eventOrigin: value.event_origin,
    });

    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCheckQuota(
  input: unknown,
): Promise<Result<UsageQuotaCheck, AppError>> {
  try {
    const parsed = checkQuotaInputSchema.safeParse(input);
    if (!parsed.success) {
      return err(new ValidationAppError("Invalid quota check input", { issues: parsed.error.issues }));
    }

    const value = parsed.data;
    const policyResult = await findEffectiveQuotaPolicy(value);
    if (!policyResult.ok) return err(policyResult.error);

    const policy = policyResult.data;
    if (!policy) {
      return ok({
        allowed: true,
        feature_key: value.feature_key,
        meter_key: value.meter_key,
        quota_period: value.quota_period,
        limit_quantity: 0,
        used_quantity: 0,
        remaining_quantity: 0,
        unit: value.unit ?? "unit",
        reset_at: null,
        policy_version: null,
        reason: "no_policy",
      });
    }

    const windowStart = getQuotaWindowStart(value.quota_period);
    const usage = value.user_id
      ? await listUsageEventsSince({
          userId: value.user_id,
          since: windowStart ?? "1970-01-01T00:00:00.000Z",
          featureKey: value.feature_key,
          meterKey: value.meter_key,
        })
      : ok([]);

    if (!usage.ok) return err(normalizeError(usage.error));

    const usedQuantity = sumUsageQuantity(usage.data);
    const remainingBeforeRequest = Math.max(policy.limit_quantity - usedQuantity, 0);
    const allowed = usedQuantity + value.requested_quantity <= policy.limit_quantity;
    const quotaCheck: UsageQuotaCheck = {
      allowed,
      feature_key: value.feature_key,
      meter_key: value.meter_key,
      quota_period: value.quota_period,
      limit_quantity: policy.limit_quantity,
      used_quantity: usedQuantity,
      remaining_quantity: allowed
        ? Math.max(remainingBeforeRequest - value.requested_quantity, 0)
        : remainingBeforeRequest,
      unit: policy.unit,
      reset_at: getQuotaResetAt(value.quota_period),
      policy_version: policy.version,
      reason: allowed ? null : "quota_exceeded",
    };

    const correlationId = value.correlation_id ?? crypto.randomUUID();
    await safeEmitEvent({
      name: allowed ? "usage.quota.checked" : "usage.quota.exceeded",
      version: 1,
      occurred_at: new Date().toISOString(),
      workspace_id: value.workspace_id ?? null,
      user_id: value.user_id ?? null,
      actor_type: value.user_id ? "user" : "system",
      actor_id: value.user_id ?? null,
      correlation_id: correlationId,
      causation_id: null,
      source: value.source,
      payload: quotaCheck,
      metadata: {
        quota_policy_id: policy.id,
        quota_policy_version: policy.version,
      },
    });

    return ok(quotaCheck);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGetUsageSummary(
  input: unknown,
): Promise<Result<UsageSummary, AppError>> {
  try {
    const parsed = usageSummaryInputSchema.safeParse(input);
    if (!parsed.success) {
      return err(new ValidationAppError("Invalid usage summary input", { issues: parsed.error.issues }));
    }

    const value = parsed.data;
    const since = value.period === "today" ? startOfToday() : startOfMonth();
    const sinceDate = since.slice(0, 10);

    const [events, rollups, policies, overrides] = await Promise.all([
      listUsageMeteringEvents({ userId: value.user_id, limit: 25 }),
      listUsageRollupsDaily({ userId: value.user_id, sinceDate }),
      listQuotaPolicies({ planKey: "free" }),
      listQuotaOverrides({ userId: value.user_id }),
    ]);

    if (!events.ok) return err(normalizeError(events.error));
    if (!rollups.ok) return err(normalizeError(rollups.error));
    if (!policies.ok) return err(normalizeError(policies.error));
    if (!overrides.ok) return err(normalizeError(overrides.error));

    const liveEvents = await listUsageEventsSince({
      userId: value.user_id,
      since,
    });
    if (!liveEvents.ok) return err(normalizeError(liveEvents.error));

    const totals = aggregateUsage(liveEvents.data);
    const quotaChecks = await Promise.all(
      resolveQuotaSubjects(policies.data, overrides.data).map((subject) =>
        safeCheckQuota({
          user_id: value.user_id,
          plan_key: "free",
          feature_key: subject.feature_key,
          meter_key: subject.meter_key,
          quota_period: subject.quota_period,
          requested_quantity: 0,
          unit: subject.unit,
          source: "usage.summary",
        }),
      ),
    );

    const failedQuota = quotaChecks.find((check) => !check.ok);
    if (failedQuota && !failedQuota.ok) return err(failedQuota.error);

    return ok({
      period: value.period,
      totals,
      quotas: quotaChecks
        .filter((check): check is { ok: true; data: UsageQuotaCheck } => check.ok)
        .map((check) => check.data),
      recent_events: events.data,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRecordAnalyticsEvent(
  input: unknown,
): Promise<Result<AnalyticsEventRow, AppError>> {
  try {
    const parsed = recordAnalyticsInputSchema.safeParse(input);
    if (!parsed.success) {
      return err(new ValidationAppError("Invalid analytics event input", { issues: parsed.error.issues }));
    }

    const value = parsed.data;
    const occurredAt = value.occurred_at ?? new Date().toISOString();
    const correlationId = value.correlation_id ?? crypto.randomUUID();
    const row: InsertDto<"analytics_events"> = {
      workspace_id: value.workspace_id ?? null,
      user_id: value.user_id ?? null,
      name: value.name,
      version: value.version,
      event_origin: value.event_origin,
      actor_type: value.actor_type,
      actor_id: value.actor_id ?? null,
      session_id: value.session_id ?? null,
      correlation_id: correlationId,
      causation_id: value.causation_id ?? null,
      source: value.source,
      properties: value.properties,
      metadata: value.metadata,
      occurred_at: occurredAt,
    };

    const inserted = await insertAnalyticsEvent(row);
    if (!inserted.ok) return err(normalizeError(inserted.error));

    await safeEmitEvent({
      name: "analytics.event.recorded",
      version: 1,
      occurred_at: occurredAt,
      workspace_id: row.workspace_id ?? null,
      user_id: row.user_id ?? null,
      actor_type: value.actor_type,
      actor_id: row.actor_id ?? null,
      correlation_id: row.correlation_id,
      causation_id: row.causation_id ?? null,
      source: row.source,
      payload: {
        analytics_event_id: inserted.data.id,
        name: row.name,
        event_origin: row.event_origin,
      },
      metadata: row.metadata,
    });

    return ok(inserted.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRecordBillingLedgerEntry(
  input: unknown,
): Promise<Result<BillingLedgerEntryRow, AppError>> {
  try {
    const parsed = recordBillingLedgerInputSchema.safeParse(input);
    if (!parsed.success) {
      return err(new ValidationAppError("Invalid billing ledger input", { issues: parsed.error.issues }));
    }

    const value = parsed.data;
    const correlationId = value.correlation_id ?? crypto.randomUUID();
    const occurredAt = value.occurred_at ?? new Date().toISOString();
    const row: InsertDto<"billing_ledger_entries"> = {
      workspace_id: value.workspace_id ?? null,
      user_id: value.user_id ?? null,
      ledger_type: value.ledger_type,
      status: value.status,
      feature_key: value.feature_key ?? null,
      meter_key: value.meter_key ?? null,
      quantity: value.quantity ?? null,
      unit: value.unit ?? null,
      amount_cents: value.amount_cents ?? null,
      currency: value.currency.toLowerCase(),
      source_usage_event_id: value.source_usage_event_id ?? null,
      idempotency_key: value.idempotency_key ?? buildLedgerIdempotencyKey(value),
      correlation_id: correlationId,
      source: value.source,
      metadata: {
        ...value.metadata,
        billing_ledger_version: BILLING_LEDGER_VERSION,
      },
      occurred_at: occurredAt,
    };

    const inserted = await insertBillingLedgerEntry(row);
    if (!inserted.ok) return err(normalizeError(inserted.error));

    await safeEmitEvent({
      name: "billing.ledger.recorded",
      version: 1,
      occurred_at: occurredAt,
      workspace_id: row.workspace_id ?? null,
      user_id: row.user_id ?? null,
      actor_type: row.user_id ? "user" : "system",
      actor_id: row.user_id ?? null,
      correlation_id: row.correlation_id,
      causation_id: null,
      source: row.source,
      payload: {
        billing_ledger_entry_id: inserted.data.id,
        ledger_type: row.ledger_type,
        status: row.status,
        feature_key: row.feature_key,
        meter_key: row.meter_key,
        quantity: row.quantity,
        unit: row.unit,
      },
      metadata: row.metadata,
    });

    return ok(inserted.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function findEffectiveQuotaPolicy(
  input: CheckQuotaInput,
): Promise<Result<UsageQuotaPolicyRow | null, AppError>> {
  if (!input.user_id) return ok(null);

  const [policies, overrides] = await Promise.all([
    listQuotaPolicies({
      planKey: input.plan_key,
      quotaPeriod: input.quota_period,
    }),
    listQuotaOverrides({
      userId: input.user_id,
      quotaPeriod: input.quota_period,
    }),
  ]);

  if (!policies.ok) return err(new DatabaseAppError(policies.error.message));
  if (!overrides.ok) return err(new DatabaseAppError(overrides.error.message));

  const override = overrides.data.find(
    (item) =>
      item.feature_key === input.feature_key &&
      item.meter_key === input.meter_key &&
      item.quota_period === input.quota_period,
  );

  if (override) {
    return ok({
      id: override.id,
      workspace_id: override.workspace_id,
      plan_key: input.plan_key,
      feature_key: override.feature_key,
      meter_key: override.meter_key,
      quota_period: override.quota_period,
      limit_quantity: override.limit_quantity,
      unit: override.unit,
      version: override.version,
      status: override.status,
      effective_from: override.effective_from,
      effective_until: override.effective_until,
      metadata: override.metadata,
      created_at: override.created_at,
      updated_at: override.updated_at,
    });
  }

  return ok(
    policies.data.find(
      (item) =>
        item.feature_key === input.feature_key &&
        item.meter_key === input.meter_key &&
        item.quota_period === input.quota_period,
    ) ?? null,
  );
}

function buildUsageIdempotencyKey(input: RecordUsageInput) {
  return [
    input.user_id ?? "system",
    input.feature_key,
    input.meter_key,
    input.event_origin,
    input.occurred_at ?? new Date().toISOString(),
    crypto.randomUUID(),
  ].join(":");
}

function buildLedgerIdempotencyKey(input: RecordBillingLedgerInput) {
  return [
    input.user_id ?? "system",
    input.ledger_type,
    input.feature_key ?? "none",
    input.meter_key ?? "none",
    input.occurred_at ?? new Date().toISOString(),
    crypto.randomUUID(),
  ].join(":");
}

function getQuotaWindowStart(period: UsageQuotaPeriod) {
  if (period === "lifetime") return null;
  if (period === "rolling_10m") {
    return new Date(Date.now() - 10 * 60 * 1000).toISOString();
  }
  if (period === "daily") return startOfToday();
  return startOfMonth();
}

function getQuotaResetAt(period: UsageQuotaPeriod) {
  if (period === "lifetime") return null;
  const date = new Date();
  if (period === "rolling_10m") {
    return new Date(Date.now() + 10 * 60 * 1000).toISOString();
  }
  if (period === "daily") {
    date.setUTCHours(24, 0, 0, 0);
    return date.toISOString();
  }
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)).toISOString();
}

function startOfToday() {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString();
}

function startOfMonth() {
  const date = new Date();
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).toISOString();
}

function sumUsageQuantity(events: UsageMeteringEventRow[]) {
  return events.reduce((sum, event) => sum + Number(event.quantity), 0);
}

function aggregateUsage(events: UsageMeteringEventRow[]): UsageSummaryItem[] {
  const map = new Map<string, UsageSummaryItem>();

  for (const event of events) {
    const key = [
      event.feature_key,
      event.meter_key,
      event.event_origin,
      event.unit,
    ].join(":");

    const current = map.get(key) ?? {
      feature_key: event.feature_key,
      meter_key: event.meter_key,
      event_origin: event.event_origin,
      quantity: 0,
      unit: event.unit,
    };

    current.quantity += Number(event.quantity);
    map.set(key, current);
  }

  return Array.from(map.values()).sort((a, b) => b.quantity - a.quantity);
}

function resolveQuotaSubjects(
  policies: UsageQuotaPolicyRow[],
  overrides: UsageQuotaOverrideRow[],
) {
  const map = new Map<
    string,
    {
      feature_key: string;
      meter_key: string;
      quota_period: UsageQuotaPeriod;
      unit: string;
    }
  >();

  for (const item of [...policies, ...overrides]) {
    map.set(`${item.feature_key}:${item.meter_key}:${item.quota_period}`, {
      feature_key: item.feature_key,
      meter_key: item.meter_key,
      quota_period: item.quota_period,
      unit: item.unit,
    });
  }

  return Array.from(map.values());
}
