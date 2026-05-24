import "server-only";

import { z } from "zod";

import {
  AppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import {
  createAlertRule,
  fetchAlertPreference,
  fetchUserAlertRule,
  fetchUserAlertRules,
  fetchUserNotifications,
  markNotificationRead,
  softArchiveAlertRule,
  updateAlertRule,
  upsertAlertPreference,
} from "./alert-repository";
import {
  evaluateAlertsInputSchema,
  createAlertRuleSchema,
  updateAlertPreferencesSchema,
  updateAlertRuleSchema,
  type CreateAlertRuleInput,
  type UpdateAlertRuleInput,
} from "./alert.schemas";
import {
  safeDeliverDueDigests,
  safeDeliverDueImmediateAlerts,
  safeRetryAlertDeliveries,
} from "./alert-delivery";
import { safeEvaluateAlerts } from "./alert-evaluator";

const uuidSchema = z.string().uuid();

export async function safeListAlertRules(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await fetchUserAlertRules({ userId: input.userId });
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateAlertRule(input: {
  userId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsed = createAlertRuleSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Regle alerte invalide"));

    const result = await createAlertRule({
      userId: input.userId,
      rule: normalizeCreateAlertRuleInput(parsed.data),
    });
    if (!result.ok) return err(normalizeError(result.error));

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateAlertRule(input: {
  userId: string;
  ruleId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.ruleId);
    if (!parsedId.success) return err(new ValidationAppError("Regle alerte invalide"));

    const parsed = updateAlertRuleSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Mise a jour alerte invalide"));

    const existing = await fetchUserAlertRule({
      userId: input.userId,
      ruleId: parsedId.data,
    });
    if (!existing.ok) return err(normalizeError(existing.error));
    if (!existing.data) return err(new NotFoundAppError("Regle alerte introuvable"));

    const result = await updateAlertRule({
      userId: input.userId,
      ruleId: parsedId.data,
      patch: normalizeUpdateAlertRuleInput(parsed.data),
    });
    if (!result.ok) return err(normalizeError(result.error));

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveAlertRule(input: {
  userId: string;
  ruleId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.ruleId);
    if (!parsedId.success) return err(new ValidationAppError("Regle alerte invalide"));

    const result = await softArchiveAlertRule({
      userId: input.userId,
      ruleId: parsedId.data,
    });
    if (!result.ok) return err(normalizeError(result.error));

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGetAlertPreferences(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const existing = await fetchAlertPreference(input.userId);
    if (!existing.ok) return err(normalizeError(existing.error));
    if (existing.data) return ok(existing.data);

    const created = await upsertAlertPreference({
      userId: input.userId,
      preference: {
        email_enabled: false,
        alerts_enabled_at: null,
      },
    });
    if (!created.ok) return err(normalizeError(created.error));

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateAlertPreferences(input: {
  userId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsed = updateAlertPreferencesSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Preferences alertes invalides"));

    const existing = await fetchAlertPreference(input.userId);
    if (!existing.ok) return err(normalizeError(existing.error));

    const emailEnabled = parsed.data.email_enabled ?? existing.data?.email_enabled ?? false;
    const alertsEnabledAt =
      emailEnabled && !existing.data?.alerts_enabled_at
        ? new Date().toISOString()
        : emailEnabled
          ? existing.data?.alerts_enabled_at ?? new Date().toISOString()
          : null;

    const result = await upsertAlertPreference({
      userId: input.userId,
      preference: {
        ...(existing.data ?? {}),
        ...parsed.data,
        email_enabled: emailEnabled,
        alerts_enabled_at: alertsEnabledAt,
      },
    });
    if (!result.ok) return err(normalizeError(result.error));

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeListNotifications(input: {
  userId: string;
  status?: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const status = typeof input.status === "string" ? input.status : undefined;
    const result = await fetchUserNotifications({
      userId: input.userId,
      status: status as never,
    });
    if (!result.ok) return err(normalizeError(result.error));

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeMarkNotificationRead(input: {
  userId: string;
  notificationId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.notificationId);
    if (!parsedId.success) return err(new ValidationAppError("Notification invalide"));

    const result = await markNotificationRead({
      userId: input.userId,
      notificationId: parsedId.data,
    });
    if (!result.ok) return err(normalizeError(result.error));

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeEvaluateSmartAlerts(input: {
  userId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsed = evaluateAlertsInputSchema.safeParse(input.body ?? {});
    if (!parsed.success) return err(toValidationError(parsed.error, "Evaluation alertes invalide"));

    const result = await safeEvaluateAlerts({
      userId: input.userId,
      options: parsed.data,
    });
    if (!result.ok) return err(normalizeError(result.error));

    const immediateDelivery = await safeDeliverDueImmediateAlerts({ userId: input.userId });
    if (!immediateDelivery.ok) return err(normalizeError(immediateDelivery.error));

    await emitAlertEvent({
      name: "alert.triggered",
      userId: input.userId,
      payload: result.data,
    });

    return ok({
      status: resolveEvaluationStatus(result.data, immediateDelivery.data),
      evaluation: result.data,
      immediate_delivery: immediateDelivery.data,
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeDeliverImmediateSmartAlerts(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await safeDeliverDueImmediateAlerts({ userId: input.userId });
    if (!result.ok) return err(normalizeError(result.error));

    await emitAlertEvent({
      name: result.data.sent > 0 ? "notification.sent" : "notification.failed",
      userId: input.userId,
      payload: result.data,
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeDeliverDigestSmartAlerts(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await safeDeliverDueDigests({ userId: input.userId });
    if (!result.ok) return err(normalizeError(result.error));

    await emitAlertEvent({
      name: result.data.sent > 0 ? "notification.sent" : "notification.failed",
      userId: input.userId,
      payload: result.data,
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRetrySmartAlertDeliveries(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await safeRetryAlertDeliveries({ userId: input.userId });
    if (!result.ok) return err(normalizeError(result.error));

    await emitAlertEvent({
      name: result.data.sent > 0 ? "notification.sent" : "notification.failed",
      userId: input.userId,
      payload: result.data,
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function normalizeCreateAlertRuleInput(input: CreateAlertRuleInput) {
  const sourceType = input.source_type ?? input.source ?? "both";
  return {
    ...input,
    source: sourceType,
    source_type: sourceType,
  };
}

function normalizeUpdateAlertRuleInput(input: UpdateAlertRuleInput) {
  const sourceType = input.source_type ?? input.source;
  if (!sourceType) return input;

  return {
    ...input,
    source: sourceType,
    source_type: sourceType,
  };
}

function resolveEvaluationStatus(
  evaluation: { createdNotifications: number; skipped: Array<{ reason: string; count: number }> },
  delivery: { sent: number; failed: number; suppressed: number }
) {
  if (delivery.failed > 0) return "failed";
  if (delivery.sent > 0) return "success";
  if (delivery.suppressed > 0) return "suppressed";
  if (evaluation.createdNotifications > 0) return "success";
  if (evaluation.skipped.length > 0) return "suppressed";
  return "success";
}

function toValidationError(error: z.ZodError, fallback: string) {
  return new ValidationAppError(error.issues[0]?.message ?? fallback, {
    issues: error.issues,
  });
}

async function emitAlertEvent(input: {
  name: "alert.triggered" | "notification.sent" | "notification.failed";
  userId: string;
  payload: Record<string, unknown>;
}) {
  const context = createRequestContext({
    source: "smart-alerts",
    userId: input.userId,
    actorType: "user",
    actorId: input.userId,
  });

  await safeEmitEvent({
    name: input.name,
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: null,
    user_id: input.userId,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    source: context.source,
    payload: input.payload,
    metadata: {},
  });
}
