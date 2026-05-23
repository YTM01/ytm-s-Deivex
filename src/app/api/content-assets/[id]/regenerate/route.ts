import { NextResponse } from "next/server";
import { z } from "zod";

import { rateLimit } from "@/lib/rate-limit";
import { safeRegenerateContentAsset } from "@/server/domains/content-studio";

const paramsSchema = z.object({
  id: z.string().uuid(),
});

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

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const parsedParams = paramsSchema.safeParse(await context.params);
    if (!parsedParams.success) {
      return NextResponse.json(
        { data: null, error: "Content asset invalide" },
        { status: 400 }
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

    const body: unknown = await request.json().catch(() => ({}));
    const result = await safeRegenerateContentAsset({
      userId: user.id,
      assetId: parsedParams.data.id,
      body,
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
    console.error("[content-assets] POST regenerate failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
