import { NextResponse } from "next/server";

import { generateTodayBriefIfNeeded } from "@/server/domains/daily-brief";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getAuthenticatedUser() {
  const { createSSRSupabase } = await import("@/lib/supabase-server");
  const authSupabase = await createSSRSupabase();
  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

export async function POST() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const limit = rateLimit({
      key: `daily-brief:generate:${user.id}`,
      limit: 6,
      windowMs: 60_000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        {
          data: null,
          error: `Trop de tentatives. Reessayez dans ${limit.retryAfter}s.`,
        },
        { status: 429 }
      );
    }

    const result = await generateTodayBriefIfNeeded({ userId: user.id });

    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: result.data, error: null }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[daily-brief] POST generate failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
