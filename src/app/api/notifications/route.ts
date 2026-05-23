import { NextResponse } from "next/server";

import { safeListNotifications } from "@/server/domains/alerts";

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

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
    }

    const url = new URL(request.url);
    const result = await safeListNotifications({
      userId: user.id,
      status: url.searchParams.get("status") ?? undefined,
    });
    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[notifications] GET failed", { error: message });
    return NextResponse.json({ data: null, error: message }, { status: 500 });
  }
}
