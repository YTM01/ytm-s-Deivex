import "server-only";

import { NotFoundAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { calculateRetryDelayMs } from "@/server/queue/retry-policy";
import {
  ALERT_MAX_EMAIL_ATTEMPTS,
  ALERT_RETRY_POLICY_VERSION,
} from "./alert.schemas";
import { stableHash } from "./alert-hashing";
import { renderDigestEmail, renderNotificationEmail } from "./alert-email-renderer";
import { sendAlertEmail } from "./alert-email-provider";
import {
  createAlertDelivery,
  createDigestBatch,
  fetchActiveAlertRecipients,
  fetchAlertPreference,
  fetchDigestBatch,
  fetchDueNotifications,
  fetchNotification,
  fetchNotificationsByIds,
  fetchRetryableDeliveries,
  fetchRulesByIds,
  updateAlertDelivery,
  updateDigestBatch,
  updateNotificationStatus,
  type AlertDeliveryRow,
  type NotificationRow,
} from "./alert-repository";

export type DeliverySummary = {
  attempted: number;
  sent: number;
  failed: number;
  suppressed: number;
};

export async function safeDeliverDueImmediateAlerts(input: {
  userId: string;
}): Promise<Result<DeliverySummary, Error>> {
  try {
    const notifications = await fetchDueNotifications({ userId: input.userId });
    if (!notifications.ok) return err(notifications.error);

    const rules = await fetchRulesByIds(
      notifications.data
        .map((notification) => notification.alert_rule_id)
        .filter((id): id is string => Boolean(id))
    );
    if (!rules.ok) return err(rules.error);

    const immediate = notifications.data.filter((notification) => {
      const rule = notification.alert_rule_id
        ? rules.data.get(notification.alert_rule_id)
        : null;
      return rule?.digest_frequency === "immediate";
    });

    return deliverNotifications({ userId: input.userId, notifications: immediate });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeDeliverDueDigests(input: {
  userId: string;
}): Promise<Result<DeliverySummary, Error>> {
  try {
    const notifications = await fetchDueNotifications({ userId: input.userId, limit: 100 });
    if (!notifications.ok) return err(notifications.error);

    const rules = await fetchRulesByIds(
      notifications.data
        .map((notification) => notification.alert_rule_id)
        .filter((id): id is string => Boolean(id))
    );
    if (!rules.ok) return err(rules.error);

    const digestGroups = new Map<"daily" | "weekly", NotificationRow[]>();
    for (const notification of notifications.data) {
      const rule = notification.alert_rule_id
        ? rules.data.get(notification.alert_rule_id)
        : null;
      if (!rule || rule.digest_frequency === "immediate") continue;
      const group = digestGroups.get(rule.digest_frequency) ?? [];
      digestGroups.set(rule.digest_frequency, [...group, notification]);
    }

    const summary: DeliverySummary = {
      attempted: 0,
      sent: 0,
      failed: 0,
      suppressed: 0,
    };

    for (const [frequency, group] of digestGroups) {
      const result = await deliverDigest({
        userId: input.userId,
        frequency,
        notifications: group.slice(0, 10),
      });
      if (!result.ok) return err(result.error);

      summary.attempted += result.data.attempted;
      summary.sent += result.data.sent;
      summary.failed += result.data.failed;
      summary.suppressed += result.data.suppressed;
    }

    return ok(summary);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRetryAlertDeliveries(input: {
  userId: string;
}): Promise<Result<DeliverySummary, Error>> {
  try {
    const deliveries = await fetchRetryableDeliveries({ userId: input.userId });
    if (!deliveries.ok) return err(deliveries.error);

    const summary: DeliverySummary = {
      attempted: 0,
      sent: 0,
      failed: 0,
      suppressed: 0,
    };

    for (const delivery of deliveries.data) {
      const result = await retryDelivery(input.userId, delivery);
      if (!result.ok) return err(result.error);

      summary.attempted += result.data.attempted;
      summary.sent += result.data.sent;
      summary.failed += result.data.failed;
      summary.suppressed += result.data.suppressed;
    }

    return ok(summary);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function deliverNotifications(input: {
  userId: string;
  notifications: NotificationRow[];
}): Promise<Result<DeliverySummary, Error>> {
  const summary: DeliverySummary = {
    attempted: 0,
    sent: 0,
    failed: 0,
    suppressed: 0,
  };

  for (const notification of input.notifications) {
    const result = await deliverSingleNotification({
      userId: input.userId,
      notification,
      previousDelivery: null,
    });
    if (!result.ok) return err(result.error);

    summary.attempted += result.data.attempted;
    summary.sent += result.data.sent;
    summary.failed += result.data.failed;
    summary.suppressed += result.data.suppressed;
  }

  return ok(summary);
}

async function deliverSingleNotification(input: {
  userId: string;
  notification: NotificationRow;
  previousDelivery: AlertDeliveryRow | null;
}): Promise<Result<DeliverySummary, Error>> {
  const preference = await fetchAlertPreference(input.userId);
  if (!preference.ok) return err(preference.error);

  const consented = Boolean(preference.data?.email_enabled && preference.data.alerts_enabled_at);
  const recipients = consented ? await fetchActiveAlertRecipients(input.userId) : ok([]);
  if (!recipients.ok) return err(recipients.error);

  const baseDelivery = {
    workspace_id: input.notification.workspace_id,
    user_id: input.userId,
    alert_rule_id: input.notification.alert_rule_id,
    notification_id: input.notification.id,
    digest_batch_id: null,
    channel: "email" as const,
    recipients: recipients.data,
    recipient_count: recipients.data.length,
    attempt_count: (input.previousDelivery?.attempt_count ?? 0) + 1,
    max_attempts: ALERT_MAX_EMAIL_ATTEMPTS,
    retry_policy_version: ALERT_RETRY_POLICY_VERSION,
    idempotency_key:
      input.previousDelivery?.idempotency_key ??
      stableHash({ type: "alert_delivery", notification_id: input.notification.id }),
    attempted_at: new Date().toISOString(),
  };

  const delivery = input.previousDelivery
    ? await updateAlertDelivery({
        deliveryId: input.previousDelivery.id,
        patch: {
          ...baseDelivery,
          status: "pending",
          retry_reason: null,
          next_retry_at: null,
          error_message: null,
        },
      })
    : await createAlertDelivery(baseDelivery);

  if (!delivery.ok) return err(delivery.error);

  if (!consented || recipients.data.length === 0) {
    await updateAlertDelivery({
      deliveryId: delivery.data.id,
      patch: {
        status: "suppressed",
        retry_reason: consented ? "no_recipients" : "alerts_consent_missing",
        error_message: consented
          ? "No active alert recipients configured"
          : "Alert email consent missing",
      },
    });
    await updateNotificationStatus({
      userId: input.userId,
      notificationId: input.notification.id,
      patch: { status: "suppressed" },
    });
    return ok({ attempted: 1, sent: 0, failed: 0, suppressed: 1 });
  }

  try {
    const rendered = renderNotificationEmail(input.notification);
    const result = await sendAlertEmail({
      to: recipients.data,
      subject: rendered.subject,
      html: rendered.html,
    });
    const sentAt = new Date().toISOString();

    await updateAlertDelivery({
      deliveryId: delivery.data.id,
      patch: {
        status: "sent",
        provider_message_id: result.id,
        provider_response: result.response,
        recipients: result.recipients,
        recipient_count: result.recipients.length,
        sent_at: sentAt,
        error_message: null,
      },
    });
    await updateNotificationStatus({
      userId: input.userId,
      notificationId: input.notification.id,
      patch: { status: "sent", sent_at: sentAt },
    });

    return ok({ attempted: 1, sent: 1, failed: 0, suppressed: 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const attemptCount = delivery.data.attempt_count;
    const canRetry = attemptCount < ALERT_MAX_EMAIL_ATTEMPTS;
    const nextRetryAt = canRetry
      ? new Date(Date.now() + calculateRetryDelayMs(attemptCount)).toISOString()
      : null;

    await updateAlertDelivery({
      deliveryId: delivery.data.id,
      patch: {
        status: canRetry ? "retry_scheduled" : "failed",
        retry_reason: message,
        next_retry_at: nextRetryAt,
        error_message: message,
      },
    });

    if (!canRetry) {
      await updateNotificationStatus({
        userId: input.userId,
        notificationId: input.notification.id,
        patch: { status: "failed" },
      });
    }

    return ok({ attempted: 1, sent: 0, failed: 1, suppressed: 0 });
  }
}

async function deliverDigest(input: {
  userId: string;
  frequency: "daily" | "weekly";
  notifications: NotificationRow[];
}): Promise<Result<DeliverySummary, Error>> {
  if (input.notifications.length === 0) {
    return ok({ attempted: 0, sent: 0, failed: 0, suppressed: 0 });
  }

  const preference = await fetchAlertPreference(input.userId);
  if (!preference.ok) return err(preference.error);

  const consented = Boolean(preference.data?.email_enabled && preference.data.alerts_enabled_at);
  const recipients = consented ? await fetchActiveAlertRecipients(input.userId) : ok([]);
  if (!recipients.ok) return err(recipients.error);

  const now = new Date();
  const batch = await createDigestBatch({
    batch: {
      workspace_id: input.notifications[0]?.workspace_id ?? null,
      user_id: input.userId,
      digest_frequency: input.frequency,
      window_start: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      window_end: now.toISOString(),
      notification_ids: input.notifications.map((notification) => notification.id),
      scheduled_for: now.toISOString(),
      metadata: {
        notification_count: input.notifications.length,
      },
    },
    notificationIds: input.notifications.map((notification) => notification.id),
  });

  if (!batch.ok) return err(batch.error);

  const delivery = await createAlertDelivery({
    workspace_id: batch.data.workspace_id,
    user_id: input.userId,
    alert_rule_id: null,
    notification_id: null,
    digest_batch_id: batch.data.id,
    channel: "email",
    recipients: recipients.data,
    recipient_count: recipients.data.length,
    attempt_count: 1,
    max_attempts: ALERT_MAX_EMAIL_ATTEMPTS,
    retry_policy_version: ALERT_RETRY_POLICY_VERSION,
    idempotency_key: stableHash({ type: "alert_digest_delivery", batch_id: batch.data.id }),
    attempted_at: now.toISOString(),
  });

  if (!delivery.ok) return err(delivery.error);

  if (!consented || recipients.data.length === 0) {
    await updateAlertDelivery({
      deliveryId: delivery.data.id,
      patch: {
        status: "suppressed",
        retry_reason: consented ? "no_recipients" : "alerts_consent_missing",
        error_message: consented
          ? "No active alert recipients configured"
          : "Alert email consent missing",
      },
    });
    await updateDigestBatch({ batchId: batch.data.id, patch: { status: "failed" } });
    return ok({ attempted: 1, sent: 0, failed: 0, suppressed: 1 });
  }

  try {
    const rendered = renderDigestEmail({
      frequency: input.frequency,
      notifications: input.notifications,
    });
    const result = await sendAlertEmail({
      to: recipients.data,
      subject: rendered.subject,
      html: rendered.html,
    });
    const sentAt = new Date().toISOString();

    await updateAlertDelivery({
      deliveryId: delivery.data.id,
      patch: {
        status: "sent",
        provider_message_id: result.id,
        provider_response: result.response,
        recipients: result.recipients,
        recipient_count: result.recipients.length,
        sent_at: sentAt,
      },
    });
    await updateDigestBatch({
      batchId: batch.data.id,
      patch: { status: "sent", sent_at: sentAt },
    });

    await Promise.all(
      input.notifications.map((notification) =>
        updateNotificationStatus({
          userId: input.userId,
          notificationId: notification.id,
          patch: { status: "sent", sent_at: sentAt },
        })
      )
    );

    return ok({ attempted: 1, sent: 1, failed: 0, suppressed: 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateAlertDelivery({
      deliveryId: delivery.data.id,
      patch: {
        status: "retry_scheduled",
        retry_reason: message,
        next_retry_at: new Date(Date.now() + calculateRetryDelayMs(1)).toISOString(),
        error_message: message,
      },
    });
    await updateDigestBatch({ batchId: batch.data.id, patch: { status: "failed" } });
    return ok({ attempted: 1, sent: 0, failed: 1, suppressed: 0 });
  }
}

async function retryDelivery(
  userId: string,
  delivery: AlertDeliveryRow
): Promise<Result<DeliverySummary, Error>> {
  if (delivery.notification_id) {
    const notification = await fetchNotification({
      userId,
      notificationId: delivery.notification_id,
    });
    if (!notification.ok) return err(notification.error);
    if (!notification.data) return err(new NotFoundAppError("Notification introuvable"));

    return deliverSingleNotification({
      userId,
      notification: notification.data,
      previousDelivery: delivery,
    });
  }

  if (delivery.digest_batch_id) {
    const batch = await fetchDigestBatch({ userId, batchId: delivery.digest_batch_id });
    if (!batch.ok) return err(batch.error);
    if (!batch.data) return err(new NotFoundAppError("Digest introuvable"));

    const notifications = await fetchNotificationsByIds({
      userId,
      notificationIds: batch.data.notification_ids,
    });
    if (!notifications.ok) return err(notifications.error);

    return deliverExistingDigest({
      userId,
      delivery,
      batchId: batch.data.id,
      frequency: batch.data.digest_frequency,
      notifications: notifications.data,
    });
  }

  return err(new NotFoundAppError("Delivery sans notification ni digest"));
}

async function deliverExistingDigest(input: {
  userId: string;
  delivery: AlertDeliveryRow;
  batchId: string;
  frequency: "daily" | "weekly";
  notifications: NotificationRow[];
}): Promise<Result<DeliverySummary, Error>> {
  const preference = await fetchAlertPreference(input.userId);
  if (!preference.ok) return err(preference.error);

  const consented = Boolean(preference.data?.email_enabled && preference.data.alerts_enabled_at);
  const recipients = consented ? await fetchActiveAlertRecipients(input.userId) : ok([]);
  if (!recipients.ok) return err(recipients.error);

  const delivery = await updateAlertDelivery({
    deliveryId: input.delivery.id,
    patch: {
      status: "pending",
      recipients: recipients.data,
      recipient_count: recipients.data.length,
      attempt_count: input.delivery.attempt_count + 1,
      retry_reason: null,
      next_retry_at: null,
      error_message: null,
      attempted_at: new Date().toISOString(),
    },
  });
  if (!delivery.ok) return err(delivery.error);

  if (!consented || recipients.data.length === 0) {
    await updateAlertDelivery({
      deliveryId: input.delivery.id,
      patch: {
        status: "suppressed",
        retry_reason: consented ? "no_recipients" : "alerts_consent_missing",
        error_message: consented
          ? "No active alert recipients configured"
          : "Alert email consent missing",
      },
    });
    return ok({ attempted: 1, sent: 0, failed: 0, suppressed: 1 });
  }

  try {
    const rendered = renderDigestEmail({
      frequency: input.frequency,
      notifications: input.notifications,
    });
    const result = await sendAlertEmail({
      to: recipients.data,
      subject: rendered.subject,
      html: rendered.html,
    });
    const sentAt = new Date().toISOString();

    await updateAlertDelivery({
      deliveryId: input.delivery.id,
      patch: {
        status: "sent",
        provider_message_id: result.id,
        provider_response: result.response,
        recipients: result.recipients,
        recipient_count: result.recipients.length,
        sent_at: sentAt,
      },
    });
    await updateDigestBatch({
      batchId: input.batchId,
      patch: { status: "sent", sent_at: sentAt },
    });

    return ok({ attempted: 1, sent: 1, failed: 0, suppressed: 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const canRetry = delivery.data.attempt_count < ALERT_MAX_EMAIL_ATTEMPTS;

    await updateAlertDelivery({
      deliveryId: input.delivery.id,
      patch: {
        status: canRetry ? "retry_scheduled" : "failed",
        retry_reason: message,
        next_retry_at: canRetry
          ? new Date(Date.now() + calculateRetryDelayMs(delivery.data.attempt_count)).toISOString()
          : null,
        error_message: message,
      },
    });
    await updateDigestBatch({
      batchId: input.batchId,
      patch: { status: canRetry ? "failed" : "failed" },
    });

    return ok({ attempted: 1, sent: 0, failed: 1, suppressed: 0 });
  }
}
