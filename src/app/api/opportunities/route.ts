import { NextResponse } from "next/server";

import { safeListOpportunities } from "@/server/domains/opportunities";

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
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? undefined;
    const result = await safeListOpportunities({ userId: user.id, status });

    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[opportunities] GET failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
