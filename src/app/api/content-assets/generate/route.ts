import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import { safeGenerateContentAsset } from "@/server/domains/content-studio";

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

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const limit = rateLimit({
      key: `content-studio:generate:${user.id}`,
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        {
          data: null,
          error: `Limite atteinte: 5 generations / 10 minutes. Reessayez dans ${limit.retryAfter}s.`,
        },
        { status: 429 }
      );
    }

    const body: unknown = await request.json();
    const result = await safeGenerateContentAsset({ userId: user.id, body });

    if (!result.ok) {
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status: result.error.status }
      );
    }

    return NextResponse.json({ data: result.data, error: null }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[content-assets] POST generate failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
