import { NextResponse } from "next/server";

import {
  safeArchiveAlertRule,
  safeUpdateAlertRule,
} from "@/server/domains/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
    }

    const { id } = await context.params;
    const body: unknown = await request.json();
    const result = await safeUpdateAlertRule({ userId: user.id, ruleId: id, body });
    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[alert-rules] PATCH failed", { error: message });
    return NextResponse.json({ data: null, error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
    }

    const { id } = await context.params;
    const result = await safeArchiveAlertRule({ userId: user.id, ruleId: id });
    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[alert-rules] DELETE failed", { error: message });
    return NextResponse.json({ data: null, error: message }, { status: 500 });
  }
}
