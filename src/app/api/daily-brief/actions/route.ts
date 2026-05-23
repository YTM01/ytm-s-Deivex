import { NextResponse } from "next/server";

import {
  recordDailyBriefAction,
  recordDailyBriefActionInputSchema,
} from "@/server/domains/daily-brief";
import { AppError } from "@/server/core/errors";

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

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = recordDailyBriefActionInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: parsed.error.issues[0]?.message ?? "Donnees invalides",
        },
        { status: 400 }
      );
    }

    const result = await recordDailyBriefAction({
      userId: user.id,
      action: parsed.data,
    });

    if (!result.ok) {
      const status = result.error instanceof AppError ? result.error.status : 500;
      return NextResponse.json(
        { data: null, error: result.error.message },
        { status }
      );
    }

    return NextResponse.json({ data: result.data, error: null }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[daily-brief] POST action failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
