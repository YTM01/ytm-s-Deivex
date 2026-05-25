import "server-only";

import {
  createServerSupabase,
  type InsertDto,
  type Tables,
} from "@/lib/supabase";
import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { UsageQuotaPeriod } from "@/types";

export type UsageMeteringEventRow = Tables<"usage_metering_events">;
export type UsageQuotaPolicyRow = Tables<"usage_quota_policies">;
export type UsageQuotaOverrideRow = Tables<"usage_quota_overrides">;
export type UsageRollupDailyRow = Tables<"usage_rollups_daily">;
export type BillingLedgerEntryRow = Tables<"billing_ledger_entries">;
export type AnalyticsEventRow = Tables<"analytics_events">;

export async function insertUsageMeteringEvent(
  row: InsertDto<"usage_metering_events">,
): Promise<Result<UsageMeteringEventRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("usage_metering_events")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to record usage metering event", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function insertAnalyticsEvent(
  row: InsertDto<"analytics_events">,
): Promise<Result<AnalyticsEventRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("analytics_events")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to record analytics event", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function insertBillingLedgerEntry(
  row: InsertDto<"billing_ledger_entries">,
): Promise<Result<BillingLedgerEntryRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("billing_ledger_entries")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to record billing ledger entry", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listUsageMeteringEvents(input: {
  userId: string;
  limit: number;
  featureKey?: string;
  meterKey?: string;
  eventOrigin?: string;
}): Promise<Result<UsageMeteringEventRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("usage_metering_events")
      .select("*")
      .eq("user_id", input.userId)
      .order("occurred_at", { ascending: false })
      .limit(input.limit);

    if (input.featureKey) query = query.eq("feature_key", input.featureKey);
    if (input.meterKey) query = query.eq("meter_key", input.meterKey);
    if (input.eventOrigin) query = query.eq("event_origin", input.eventOrigin);

    const { data, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to list usage metering events", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listUsageEventsSince(input: {
  userId: string;
  since: string;
  featureKey?: string;
  meterKey?: string;
}): Promise<Result<UsageMeteringEventRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("usage_metering_events")
      .select("*")
      .eq("user_id", input.userId)
      .gte("occurred_at", input.since)
      .order("occurred_at", { ascending: false })
      .limit(1000);

    if (input.featureKey) query = query.eq("feature_key", input.featureKey);
    if (input.meterKey) query = query.eq("meter_key", input.meterKey);

    const { data, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to aggregate usage events", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listQuotaPolicies(input: {
  planKey: string;
  quotaPeriod?: UsageQuotaPeriod;
}): Promise<Result<UsageQuotaPolicyRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("usage_quota_policies")
      .select("*")
      .eq("plan_key", input.planKey)
      .eq("status", "active")
      .lte("effective_from", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (input.quotaPeriod) query = query.eq("quota_period", input.quotaPeriod);

    const { data, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to list usage quota policies", { cause: error.message }));
    }

    const now = Date.now();
    return ok(
      (data ?? []).filter(
        (policy) => !policy.effective_until || Date.parse(policy.effective_until) > now,
      ),
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listQuotaOverrides(input: {
  userId: string;
  quotaPeriod?: UsageQuotaPeriod;
}): Promise<Result<UsageQuotaOverrideRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("usage_quota_overrides")
      .select("*")
      .eq("user_id", input.userId)
      .eq("status", "active")
      .lte("effective_from", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (input.quotaPeriod) query = query.eq("quota_period", input.quotaPeriod);

    const { data, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to list usage quota overrides", { cause: error.message }));
    }

    const now = Date.now();
    return ok(
      (data ?? []).filter(
        (override) => !override.effective_until || Date.parse(override.effective_until) > now,
      ),
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function upsertUsageRollupDaily(
  row: InsertDto<"usage_rollups_daily">,
): Promise<Result<UsageRollupDailyRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("usage_rollups_daily")
      .upsert(row, {
        onConflict:
          "workspace_id,user_id,usage_date,feature_key,meter_key,event_origin,unit,metering_version",
      })
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to upsert usage rollup", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listUsageRollupsDaily(input: {
  userId: string;
  sinceDate: string;
}): Promise<Result<UsageRollupDailyRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("usage_rollups_daily")
      .select("*")
      .eq("user_id", input.userId)
      .gte("usage_date", input.sinceDate)
      .order("usage_date", { ascending: false });

    if (error) {
      return err(new DatabaseAppError("Failed to list usage rollups", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

