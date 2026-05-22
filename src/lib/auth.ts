import { z } from "zod";
import { createBrowserSupabase } from "./supabase-browser";

// ─── Validation schemas ─────────────────────────────────────

const emailSchema = z.email("Adresse email invalide");
const passwordSchema = z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères");

// ─── Client-side auth functions ─────────────────────────────

export async function signIn(email: string, password: string) {
  emailSchema.parse(email);
  passwordSchema.parse(password);

  const supabase = createBrowserSupabase();
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUp(email: string, password: string, fullName?: string) {
  emailSchema.parse(email);
  passwordSchema.parse(password);

  const supabase = createBrowserSupabase();
  return supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: {
        full_name: fullName ?? "",
      },
    },
  });
}

export async function signInWithGoogle() {
  const supabase = createBrowserSupabase();
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
}

export async function signOut() {
  const supabase = createBrowserSupabase();
  return supabase.auth.signOut();
}

export async function resetPassword(email: string) {
  emailSchema.parse(email);

  const supabase = createBrowserSupabase();
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/callback?redirectTo=/reset-password`,
  });
}

export async function updatePassword(newPassword: string) {
  passwordSchema.parse(newPassword);

  const supabase = createBrowserSupabase();
  return supabase.auth.updateUser({ password: newPassword });
}
