import { NextResponse } from "next/server";
import { z } from "zod";

import {
  errorJson,
  getAuthenticatedUser,
  unauthorizedJson,
} from "@/app/api/_utils";
import { isAdminUser } from "@/lib/newsletter-recipients";
import { createServerSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  user_id: z.string().uuid().optional(),
  event_origin: z.string().trim().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    if (!isAdminUser(user)) {
      return NextResponse.json(
        { data: null, error: "Acces admin requis" },
        { status: 403 },
      );
    }

    const parsed = querySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: parsed.error.issues[0]?.message ?? "Parametres invalides",
        },
        { status: 400 },
      );
    }

    const { limit, user_id, event_origin } = parsed.data;
    const supabase = createServerSupabase();

    let query = supabase
      .from("usage_metering_events")
      .select("*", { count: "exact" })
      .order("occurred_at", { ascending: false })
      .limit(limit);

    if (user_id) query = query.eq("user_id", user_id);
    if (event_origin) query = query.eq("event_origin", event_origin);

    const [{ data: events, count, error }, { data: rollups, error: rollupError }] =
      await Promise.all([
        query,
        supabase
          .from("usage_rollups_daily")
          .select("*")
          .order("usage_date", { ascending: false })
          .limit(100),
      ]);

    if (error) throw new Error(`Failed to fetch usage events: ${error.message}`);
    if (rollupError) {
      throw new Error(`Failed to fetch usage rollups: ${rollupError.message}`);
    }

    return NextResponse.json({
      data: {
        events: events ?? [],
        rollups: rollups ?? [],
        total: count ?? 0,
      },
      error: null,
    });
  } catch (error) {
    return errorJson("[admin.usage] GET failed", error);
  }
}

