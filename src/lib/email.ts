import { Resend } from "resend";

let resend: Resend | null = null;

export type EmailSendResult = {
  id: string;
  provider: "resend";
  from: string;
  recipients: string[];
  response: Record<string, unknown> | null;
};

export class EmailSendError extends Error {
  provider: "resend";
  response: Record<string, unknown> | null;

  constructor(message: string, response?: Record<string, unknown> | null) {
    super(message);
    this.name = "EmailSendError";
    this.provider = "resend";
    this.response = response ?? null;
  }
}

function getResend(): Resend {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new EmailSendError("Missing RESEND_API_KEY env var");
    }
    resend = new Resend(apiKey);
  }
  return resend;
}

function sanitizeUnknown(value: unknown): Record<string, unknown> | null {
  if (!value) return null;

  try {
    return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  } catch {
    return { value: String(value) };
  }
}

function normalizeRecipients(to: string[]) {
  return Array.from(
    new Set(
      to
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0)
    )
  );
}

export async function sendNewsletter(
  to: string[],
  subject: string,
  htmlContent: string
): Promise<EmailSendResult> {
  const from = process.env.NEWSLETTER_FROM?.trim();
  if (!from) {
    throw new EmailSendError("Missing NEWSLETTER_FROM env var");
  }

  const recipients = normalizeRecipients(to);

  if (recipients.length === 0) {
    throw new EmailSendError("No newsletter recipients configured");
  }

  const { data, error } = await getResend().emails.send({
    from,
    to: recipients,
    subject,
    html: htmlContent,
  });

  if (error) {
    const response = sanitizeUnknown(error);
    console.error("[email] Resend send failed", {
      message: error.message,
      fromDomain: from.split("@").at(-1),
      recipientsCount: recipients.length,
      response,
    });
    throw new EmailSendError(`Resend error: ${error.message}`, response);
  }

  const response = sanitizeUnknown(data);
  console.log("[email] Newsletter sent", {
    provider: "resend",
    id: data?.id,
    fromDomain: from.split("@").at(-1),
    recipientsCount: recipients.length,
  });

  return {
    id: data?.id ?? "unknown",
    provider: "resend",
    from,
    recipients,
    response,
  };
}
