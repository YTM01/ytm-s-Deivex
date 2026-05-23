import "server-only";

import { Resend } from "resend";

import { ExternalServiceAppError } from "@/server/core/errors";

let resend: Resend | null = null;

export type AlertEmailResult = {
  id: string;
  provider: "resend";
  from: string;
  recipients: string[];
  response: Record<string, unknown> | null;
};

function getResend() {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new ExternalServiceAppError("Missing RESEND_API_KEY env var");
    }
    resend = new Resend(apiKey);
  }

  return resend;
}

function getAlertFrom() {
  const from = process.env.ALERT_FROM?.trim() || process.env.NEWSLETTER_FROM?.trim();
  if (!from) {
    throw new ExternalServiceAppError("Missing ALERT_FROM or NEWSLETTER_FROM env var");
  }
  return from;
}

function normalizeRecipients(recipients: string[]) {
  return Array.from(
    new Set(
      recipients
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0)
    )
  );
}

function sanitizeUnknown(value: unknown): Record<string, unknown> | null {
  if (!value) return null;

  try {
    return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  } catch {
    return { value: String(value) };
  }
}

export async function sendAlertEmail(input: {
  to: string[];
  subject: string;
  html: string;
}): Promise<AlertEmailResult> {
  const from = getAlertFrom();
  const recipients = normalizeRecipients(input.to);

  if (recipients.length === 0) {
    throw new ExternalServiceAppError("No active alert recipients configured");
  }

  const { data, error } = await getResend().emails.send({
    from,
    to: recipients,
    subject: input.subject,
    html: input.html,
  });

  if (error) {
    const response = sanitizeUnknown(error);
    console.error("[smart-alerts] Resend send failed", {
      message: error.message,
      fromDomain: from.split("@").at(-1),
      recipientsCount: recipients.length,
      response,
    });
    throw new ExternalServiceAppError(`Resend error: ${error.message}`, { response });
  }

  return {
    id: data?.id ?? "unknown",
    provider: "resend",
    from,
    recipients,
    response: sanitizeUnknown(data),
  };
}
