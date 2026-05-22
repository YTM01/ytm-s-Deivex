-- YTM VEILLE - Newsletter email observability and retry support

ALTER TABLE newsletters
  ADD COLUMN IF NOT EXISTS email_error TEXT,
  ADD COLUMN IF NOT EXISTS email_provider_id TEXT,
  ADD COLUMN IF NOT EXISTS email_last_attempt_at TIMESTAMPTZ;

COMMENT ON COLUMN newsletters.email_error IS 'Last email sending error returned by the email provider or local validation';
COMMENT ON COLUMN newsletters.email_provider_id IS 'Last provider message id, for example Resend email id';
COMMENT ON COLUMN newsletters.email_last_attempt_at IS 'Timestamp of the last email sending attempt';

CREATE TABLE IF NOT EXISTS newsletter_email_logs (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  newsletter_id       UUID REFERENCES newsletters(id) ON DELETE SET NULL,
  provider            TEXT NOT NULL DEFAULT 'resend',
  status              newsletter_status NOT NULL,
  recipients          TEXT[] NOT NULL DEFAULT '{}',
  recipient_count     INTEGER NOT NULL DEFAULT 0,
  provider_message_id TEXT,
  error_message       TEXT,
  provider_response   JSONB,
  attempted_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE newsletter_email_logs IS 'Email sending attempts for generated newsletters';
COMMENT ON COLUMN newsletter_email_logs.status IS 'Email attempt outcome: sent, failed, or ready when skipped';
COMMENT ON COLUMN newsletter_email_logs.provider_response IS 'Sanitized provider response or error payload';

CREATE INDEX IF NOT EXISTS idx_newsletter_email_logs_newsletter_id
  ON newsletter_email_logs (newsletter_id, attempted_at DESC);

CREATE INDEX IF NOT EXISTS idx_newsletter_email_logs_status
  ON newsletter_email_logs (status);

CREATE INDEX IF NOT EXISTS idx_newsletter_email_logs_attempted_at
  ON newsletter_email_logs (attempted_at DESC);
