import { NextResponse } from "next/server";

import { safeEvaluateSmartAlerts } from "@/server/domains/alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const EVALUATE_TIMEOUT_MS = 25_000;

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

async function safeJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ data: null, error: "Non authentifie" }, { status: 401 });
    }

    const result = await withTimeout(
      safeEvaluateSmartAlerts({
        userId: user.id,
        body: await safeJson(request),
      }),
      EVALUATE_TIMEOUT_MS
    );
    if (!result.ok) {
      return NextResponse.json(
        {
          data: {
            status: "failed",
            evaluation: null,
            immediate_delivery: null,
            error: result.error.message,
          },
          error: result.error.message,
        },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[alerts] POST evaluate failed", { error: message });
    return NextResponse.json(
      {
        data: {
          status: "failed",
          evaluation: null,
          immediate_delivery: null,
          error: message,
        },
        error: message,
      },
      { status: message.includes("timed out") ? 504 : 500 }
    );
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error(`Smart Alerts evaluation timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
