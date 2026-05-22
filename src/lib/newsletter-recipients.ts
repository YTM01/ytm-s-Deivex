import type { User } from "@supabase/supabase-js";

export const MAX_NEWSLETTER_RECIPIENTS = 6;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function getAdminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);
}

export function isAdminUser(user: User | null) {
  if (!user) return false;

  const role = user.app_metadata?.role;
  const email = user.email ? normalizeEmail(user.email) : null;

  return role === "admin" || (email ? getAdminEmails().includes(email) : false);
}
