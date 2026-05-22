import { sendNewsletter, EmailSendError } from "@/lib/email";
import { normalizeEmail } from "@/lib/newsletter-recipients";
import type { TypedSupabaseClient, UpdateDto } from "@/lib/supabase";
import type { Newsletter, NewsletterStatus } from "@/types";

type NewsletterEmailAttempt = {
  status: Extract<NewsletterStatus, "ready" | "sent" | "failed">;
  recipients: string[];
  emailId: string | null;
  emailError: string | null;
  providerResponse: Record<string, unknown> | null;
  attemptedAt: string;
  sentAt: string | null;
};

export async function resolveNewsletterRecipients(
  supabase: TypedSupabaseClient,
  userId?: string
) {
  let query = supabase
    .from("newsletter_recipients")
    .select("email")
    .eq("is_active", true);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch newsletter recipients: ${error.message}`);
  }

  return Array.from(
    new Set(
      (data ?? [])
        .map((row) => normalizeEmail(row.email))
        .filter(Boolean)
    )
  );
}

async function recordNewsletterEmailAttempt({
  supabase,
  newsletterId,
  attempt,
}: {
  supabase: TypedSupabaseClient;
  newsletterId: string;
  attempt: NewsletterEmailAttempt;
}) {
  const { error } = await supabase.from("newsletter_email_logs").insert({
    newsletter_id: newsletterId,
    provider: "resend",
    status: attempt.status,
    recipients: attempt.recipients,
    recipient_count: attempt.recipients.length,
    provider_message_id: attempt.emailId,
    error_message: attempt.emailError,
    provider_response: attempt.providerResponse,
    attempted_at: attempt.attemptedAt,
  });

  if (error) {
    console.error("[newsletter-email] Failed to persist email attempt", {
      newsletterId,
      status: attempt.status,
      error: error.message,
    });
  }
}

export async function sendAndRecordNewsletterEmail({
  supabase,
  newsletter,
  userId,
}: {
  supabase: TypedSupabaseClient;
  newsletter: Pick<Newsletter, "id" | "title" | "html_content">;
  userId?: string;
}) {
  const attemptedAt = new Date().toISOString();
  const recipients = await resolveNewsletterRecipients(supabase, userId);

  let attempt: NewsletterEmailAttempt;

  if (recipients.length === 0) {
    attempt = {
      status: "ready",
      recipients,
      emailId: null,
      emailError: "No active newsletter recipients configured.",
      providerResponse: null,
      attemptedAt,
      sentAt: null,
    };
  } else {
    try {
      const result = await sendNewsletter(
        recipients,
        newsletter.title,
        newsletter.html_content
      );
      attempt = {
        status: "sent",
        recipients: result.recipients,
        emailId: result.id,
        emailError: null,
        providerResponse: result.response,
        attemptedAt,
        sentAt: new Date().toISOString(),
      };
    } catch (error) {
      const emailError =
        error instanceof Error ? error.message : String(error);
      attempt = {
        status: "failed",
        recipients,
        emailId: null,
        emailError,
        providerResponse:
          error instanceof EmailSendError ? error.response : null,
        attemptedAt,
        sentAt: null,
      };
    }
  }

  await recordNewsletterEmailAttempt({
    supabase,
    newsletterId: newsletter.id,
    attempt,
  });

  const update: UpdateDto<"newsletters"> = {
    status: attempt.status,
    sent_at: attempt.sentAt,
    sent_to: attempt.recipients,
    email_error: attempt.emailError,
    email_provider_id: attempt.emailId,
    email_last_attempt_at: attempt.attemptedAt,
  };

  const { data, error } = await supabase
    .from("newsletters")
    .update(update)
    .eq("id", newsletter.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update newsletter email status: ${error.message}`);
  }

  console.log("[newsletter-email] Attempt completed", {
    newsletterId: newsletter.id,
    status: attempt.status,
    recipientsCount: attempt.recipients.length,
    emailId: attempt.emailId,
    error: attempt.emailError,
  });

  return {
    newsletter: data as Newsletter,
    attempt,
  };
}
