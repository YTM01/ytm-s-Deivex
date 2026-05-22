import { createSSRSupabase } from "./supabase-server";

export async function getUser() {
  try {
    const supabase = await createSSRSupabase();
    const { data, error } = await supabase.auth.getUser();
    if (error) return null;
    return data.user;
  } catch {
    return null;
  }
}

export async function getSession() {
  try {
    const supabase = await createSSRSupabase();
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session;
  } catch {
    return null;
  }
}
