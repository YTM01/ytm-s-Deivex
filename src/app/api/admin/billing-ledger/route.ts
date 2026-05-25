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
  status: z.enum(["pending", "posted", "void"]).optional(),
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

    const { limit, user_id, status } = parsed.data;

    let query = createServerSupabase()
      .from("billing_ledger_entries")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (user_id) query = query.eq("user_id", user_id);
    if (status) query = query.eq("status", status);

    const { data, count, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch billing ledger: ${error.message}`);
    }

    return NextResponse.json({
      data: {
        items: data ?? [],
        total: count ?? 0,
      },
      error: null,
    });
  } catch (error) {
    return errorJson("[admin.billing-ledger] GET failed", error);
  }
}

