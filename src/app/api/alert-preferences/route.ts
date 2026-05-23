import { NextResponse } from "next/server";

import {
  safeGetAlertPreferences,
  safeUpdateAlertPreferences,
} from "@/server/domains/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getAuthenticatedUser() {
  const { createSSRSupabase } = await import("@/lib/supabase-server");
  const authSupabase = await createSSRSupabase();
  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) return null;
  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
    }

    const result = await safeGetAlertPreferences({ userId: user.id });
    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[alert-preferences] GET failed", { error: message });
    return NextResponse.json({ data: null, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
    }

    const body: unknown = await request.json();
    const result = await safeUpdateAlertPreferences({ userId: user.id, body });
    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[alert-preferences] PATCH failed", { error: message });
    return NextResponse.json({ data: null, error: message }, { status: 500 });
  }
}
