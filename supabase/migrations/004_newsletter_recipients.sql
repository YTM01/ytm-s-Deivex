-- YTM VEILLE - Newsletter recipients management

CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE IF NOT EXISTS newsletter_recipients (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email       CITEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE newsletter_recipients IS 'Email recipients configured by dashboard users for automatic newsletters';
COMMENT ON COLUMN newsletter_recipients.email IS 'Case-insensitive recipient email address';
COMMENT ON COLUMN newsletter_recipients.is_active IS 'Soft-delete flag used to keep admin history';

CREATE UNIQUE INDEX IF NOT EXISTS idx_newsletter_recipients_user_email_active
  ON newsletter_recipients (user_id, lower(email::text))
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_newsletter_recipients_user_active
  ON newsletter_recipients (user_id, is_active, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_newsletter_recipients_created_at
  ON newsletter_recipients (created_at DESC);

CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_newsletter_recipients_updated_at ON newsletter_recipients;
CREATE TRIGGER trg_newsletter_recipients_updated_at
  BEFORE UPDATE ON newsletter_recipients
  FOR EACH ROW
  EXECUTE FUNCTION fn_set_updated_at();

CREATE OR REPLACE FUNCTION fn_enforce_newsletter_recipient_limit()
RETURNS TRIGGER AS $$
DECLARE
  active_count INTEGER;
BEGIN
  IF NEW.is_active THEN
    SELECT count(*)
    INTO active_count
    FROM newsletter_recipients
    WHERE user_id = NEW.user_id
      AND is_active = true
      AND id <> NEW.id;

    IF active_count >= 6 THEN
      RAISE EXCEPTION 'Maximum 6 active newsletter recipients allowed';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_newsletter_recipients_limit ON newsletter_recipients;
CREATE TRIGGER trg_newsletter_recipients_limit
  BEFORE INSERT OR UPDATE OF is_active, user_id ON newsletter_recipients
  FOR EACH ROW
  EXECUTE FUNCTION fn_enforce_newsletter_recipient_limit();

ALTER TABLE newsletter_recipients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their own newsletter recipients" ON newsletter_recipients;
CREATE POLICY "Users can read their own newsletter recipients"
  ON newsletter_recipients
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own newsletter recipients" ON newsletter_recipients;
CREATE POLICY "Users can insert their own newsletter recipients"
  ON newsletter_recipients
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own newsletter recipients" ON newsletter_recipients;
CREATE POLICY "Users can update their own newsletter recipients"
  ON newsletter_recipients
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
