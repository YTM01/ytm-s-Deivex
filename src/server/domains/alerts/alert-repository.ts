import "server-only";

import {
  createServerSupabase,
  type InsertDto,
  type Tables,
  type UpdateDto,
} from "@/lib/supabase";
import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";

export type AlertPreferenceRow = Tables<"alert_preferences">;
export type AlertRuleRow = Tables<"alert_rules">;
export type NotificationRow = Tables<"notifications">;
export type NotificationVersionRow = Tables<"notification_versions">;
export type AlertDigestBatchRow = Tables<"alert_digest_batches">;
export type AlertDeliveryRow = Tables<"alert_deliveries">;
export type TrendRow = Tables<"trends">;
export type OpportunityRow = Tables<"opportunities">;
export type OpportunityScoreRow = Tables<"opportunity_scores">;
export type OpportunityTrendLinkRow = Tables<"opportunity_trend_links">;

export type OpportunityAlertSource = OpportunityRow & {
  scores: OpportunityScoreRow[];
  trend_links: OpportunityTrendLinkRow[];
};

export async function fetchAlertPreference(
  userId: string
): Promise<Result<AlertPreferenceRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch alert preferences", { cause: error.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function upsertAlertPreference(input: {
  userId: string;
  preference: Omit<InsertDto<"alert_preferences">, "user_id">;
}): Promise<Result<AlertPreferenceRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_preferences")
      .upsert(
        {
          ...input.preference,
          user_id: input.userId,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    if (error || !data) {
      return err(
        new DatabaseAppError("Failed to upsert alert preferences", {
          cause: error?.message,
        })
      );
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserAlertRules(input: {
  userId: string;
  includeArchived?: boolean;
}): Promise<Result<AlertRuleRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("alert_rules")
      .select("*")
      .eq("user_id", input.userId)
      .order("updated_at", { ascending: false });

    if (!input.includeArchived) {
      query = query.is("deleted_at", null).neq("status", "archived");
    }

    const { data, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to fetch alert rules", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchActiveAlertRules(userId: string): Promise<Result<AlertRuleRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_rules")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });

    if (error) {
      return err(new DatabaseAppError("Failed to fetch active alert rules", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserAlertRule(input: {
  userId: string;
  ruleId: string;
}): Promise<Result<AlertRuleRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_rules")
      .select("*")
      .eq("id", input.ruleId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch alert rule", { cause: error.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createAlertRule(input: {
  userId: string;
  rule: Omit<InsertDto<"alert_rules">, "user_id">;
}): Promise<Result<AlertRuleRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_rules")
      .insert({ ...input.rule, user_id: input.userId })
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to create alert rule", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateAlertRule(input: {
  userId: string;
  ruleId: string;
  patch: UpdateDto<"alert_rules">;
}): Promise<Result<AlertRuleRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_rules")
      .update(input.patch)
      .eq("id", input.ruleId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to update alert rule", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function softArchiveAlertRule(input: {
  userId: string;
  ruleId: string;
}): Promise<Result<AlertRuleRow, Error>> {
  return updateAlertRule({
    userId: input.userId,
    ruleId: input.ruleId,
    patch: {
      status: "archived",
      deleted_at: new Date().toISOString(),
    },
  });
}

export async function fetchRecentTrends(limit: number): Promise<Result<TrendRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("trends")
      .select("*")
      .neq("status", "archived")
      .order("detected_at", { ascending: false })
      .limit(limit);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch trend alert sources", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchActiveOpportunities(input: {
  userId: string;
  limit: number;
}): Promise<Result<OpportunityAlertSource[], Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: opportunities, error } = await supabase
      .from("opportunities")
      .select("*")
      .eq("user_id", input.userId)
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(input.limit);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch opportunity alert sources", { cause: error.message }));
    }

    if (!opportunities || opportunities.length === 0) return ok([]);

    const opportunityIds = opportunities.map((opportunity) => opportunity.id);
    const [scoresResult, linksResult] = await Promise.all([
      supabase.from("opportunity_scores").select("*").in("opportunity_id", opportunityIds),
      supabase.from("opportunity_trend_links").select("*").in("opportunity_id", opportunityIds),
    ]);

    if (scoresResult.error) {
      return err(new DatabaseAppError("Failed to fetch opportunity alert scores", { cause: scoresResult.error.message }));
    }
    if (linksResult.error) {
      return err(new DatabaseAppError("Failed to fetch opportunity alert links", { cause: linksResult.error.message }));
    }

    const scoresByOpportunity = groupBy(scoresResult.data ?? [], "opportunity_id");
    const linksByOpportunity = groupBy(linksResult.data ?? [], "opportunity_id");

    return ok(
      opportunities.map((opportunity) => ({
        ...opportunity,
        scores: scoresByOpportunity.get(opportunity.id) ?? [],
        trend_links: linksByOpportunity.get(opportunity.id) ?? [],
      }))
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function countNotificationsToday(input: {
  userId: string;
  ruleId?: string;
}): Promise<Result<number, Error>> {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    let query = createServerSupabase()
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", input.userId)
      .gte("created_at", start.toISOString())
      .in("status", ["pending", "batched", "sent"]);

    if (input.ruleId) {
      query = query.eq("alert_rule_id", input.ruleId);
    }

    const { count, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to count alert notifications", { cause: error.message }));
    }

    return ok(count ?? 0);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createNotificationWithVersion(input: {
  notification: InsertDto<"notifications">;
  version: Omit<InsertDto<"notification_versions">, "notification_id" | "version_number">;
}): Promise<Result<NotificationRow | null, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: notification, error } = await supabase
      .from("notifications")
      .insert(input.notification)
      .select("*")
      .single();

    if (error) {
      if (isUniqueViolation(error)) return ok(null);
      return err(new DatabaseAppError("Failed to create notification", { cause: error.message }));
    }
    if (!notification) {
      return err(new DatabaseAppError("Failed to create notification"));
    }

    const { error: versionError } = await supabase.from("notification_versions").insert({
      ...input.version,
      notification_id: notification.id,
      version_number: 1,
    });

    if (versionError) {
      return err(new DatabaseAppError("Failed to create notification version", { cause: versionError.message }));
    }

    return ok(notification);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateAlertRuleEvaluation(input: {
  ruleId: string;
  triggered: boolean;
}): Promise<Result<null, Error>> {
  try {
    const patch: UpdateDto<"alert_rules"> = {
      last_evaluated_at: new Date().toISOString(),
      ...(input.triggered ? { last_triggered_at: new Date().toISOString() } : {}),
    };
    const { error } = await createServerSupabase()
      .from("alert_rules")
      .update(patch)
      .eq("id", input.ruleId);

    if (error) {
      return err(new DatabaseAppError("Failed to update alert rule evaluation", { cause: error.message }));
    }

    return ok(null);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserNotifications(input: {
  userId: string;
  status?: NotificationRow["status"];
  limit?: number;
}): Promise<Result<NotificationRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("notifications")
      .select("*")
      .eq("user_id", input.userId)
      .order("created_at", { ascending: false })
      .limit(input.limit ?? 50);

    if (input.status) {
      query = query.eq("status", input.status);
    }

    const { data, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to fetch notifications", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function markNotificationRead(input: {
  userId: string;
  notificationId: string;
}): Promise<Result<NotificationRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("notifications")
      .update({
        status: "read",
        read_at: new Date().toISOString(),
      })
      .eq("id", input.notificationId)
      .eq("user_id", input.userId)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to mark notification as read", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchDueNotifications(input: {
  userId: string;
  limit?: number;
}): Promise<Result<NotificationRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("notifications")
      .select("*")
      .eq("user_id", input.userId)
      .eq("status", "pending")
      .lte("scheduled_for", new Date().toISOString())
      .order("scheduled_for", { ascending: true })
      .limit(input.limit ?? 50);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch due notifications", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchNotification(input: {
  userId: string;
  notificationId: string;
}): Promise<Result<NotificationRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("notifications")
      .select("*")
      .eq("id", input.notificationId)
      .eq("user_id", input.userId)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch notification", { cause: error.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchRulesByIds(ruleIds: string[]): Promise<Result<Map<string, AlertRuleRow>, Error>> {
  try {
    if (ruleIds.length === 0) return ok(new Map());

    const { data, error } = await createServerSupabase()
      .from("alert_rules")
      .select("*")
      .in("id", ruleIds);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch alert rules by ids", { cause: error.message }));
    }

    return ok(new Map((data ?? []).map((rule) => [rule.id, rule])));
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createAlertDelivery(
  delivery: InsertDto<"alert_deliveries">
): Promise<Result<AlertDeliveryRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_deliveries")
      .insert(delivery)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to create alert delivery", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateAlertDelivery(input: {
  deliveryId: string;
  patch: UpdateDto<"alert_deliveries">;
}): Promise<Result<AlertDeliveryRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_deliveries")
      .update(input.patch)
      .eq("id", input.deliveryId)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to update alert delivery", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateNotificationStatus(input: {
  notificationId: string;
  userId: string;
  patch: UpdateDto<"notifications">;
}): Promise<Result<NotificationRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("notifications")
      .update(input.patch)
      .eq("id", input.notificationId)
      .eq("user_id", input.userId)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to update notification", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createDigestBatch(input: {
  batch: InsertDto<"alert_digest_batches">;
  notificationIds: string[];
}): Promise<Result<AlertDigestBatchRow, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: batch, error } = await supabase
      .from("alert_digest_batches")
      .insert(input.batch)
      .select("*")
      .single();

    if (error || !batch) {
      return err(new DatabaseAppError("Failed to create alert digest batch", { cause: error?.message }));
    }

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ status: "batched" })
      .in("id", input.notificationIds);

    if (updateError) {
      return err(new DatabaseAppError("Failed to mark notifications as batched", { cause: updateError.message }));
    }

    return ok(batch);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateDigestBatch(input: {
  batchId: string;
  patch: UpdateDto<"alert_digest_batches">;
}): Promise<Result<AlertDigestBatchRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_digest_batches")
      .update(input.patch)
      .eq("id", input.batchId)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to update alert digest batch", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchNotificationsByIds(input: {
  userId: string;
  notificationIds: string[];
}): Promise<Result<NotificationRow[], Error>> {
  try {
    if (input.notificationIds.length === 0) return ok([]);

    const { data, error } = await createServerSupabase()
      .from("notifications")
      .select("*")
      .eq("user_id", input.userId)
      .in("id", input.notificationIds);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch notifications by ids", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchDigestBatch(input: {
  userId: string;
  batchId: string;
}): Promise<Result<AlertDigestBatchRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_digest_batches")
      .select("*")
      .eq("id", input.batchId)
      .eq("user_id", input.userId)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch digest batch", { cause: error.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchActiveAlertRecipients(userId: string): Promise<Result<string[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("newsletter_recipients")
      .select("email")
      .eq("user_id", userId)
      .eq("is_active", true);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch alert email recipients", { cause: error.message }));
    }

    return ok(
      Array.from(
        new Set((data ?? []).map((row) => row.email.trim().toLowerCase()).filter(Boolean))
      )
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchRetryableDeliveries(input: {
  userId: string;
  limit?: number;
}): Promise<Result<AlertDeliveryRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("alert_deliveries")
      .select("*")
      .eq("user_id", input.userId)
      .eq("status", "retry_scheduled")
      .lte("next_retry_at", new Date().toISOString())
      .order("next_retry_at", { ascending: true })
      .limit(input.limit ?? 20);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch retryable alert deliveries", { cause: error.message }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function groupBy<T extends Record<K, string>, K extends keyof T>(items: T[], key: K) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const groupKey = item[key];
    map.set(groupKey, [...(map.get(groupKey) ?? []), item]);
  }
  return map;
}

function isUniqueViolation(error: { code?: string }) {
  return error.code === "23505";
}
