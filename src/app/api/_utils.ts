import { NextResponse } from "next/server";

import type { AppError } from "@/server/core/errors";

export async function getAuthenticatedUser() {
  const { createSSRSupabase } = await import("@/lib/supabase-server");
  const authSupabase = await createSSRSupabase();
  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) return null;
  return user;
}

export async function safeJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function unauthorizedJson() {
  return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
}

export function resultJson<T>(result: { ok: true; data: T } | { ok: false; error: AppError }, status = 200) {
  if (!result.ok) {
    return NextResponse.json(
      { data: null, error: result.error.message },
      { status: result.error.status }
    );
  }

  return NextResponse.json({ data: result.data, error: null }, { status });
}

export function errorJson(scope: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(scope, { error: message });
  return NextResponse.json({ data: null, error: message }, { status: 500 });
}
