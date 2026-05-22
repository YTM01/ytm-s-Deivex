import { NextResponse } from "next/server";
import { z } from "zod";

import { createSSRSupabase } from "@/lib/supabase-server";
import { createServerSupabase } from "@/lib/supabase";
import { isAdminUser } from "@/lib/newsletter-recipients";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().optional().default(""),
  status: z.enum(["all", "active", "inactive"]).default("all"),
});

const deleteSchema = z.object({
  id: z.string().uuid(),
});

async function getAuthenticatedUser() {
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

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return NextResponse.json(
      { data: null, error: "Non authentifie" },
      { status: 401 }
    );
  }

  if (!isAdminUser(user)) {
    return NextResponse.json(
      { data: null, error: "Acces admin requis" },
      { status: 403 }
    );
  }

  const searchParams = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse(searchParams);

  if (!parsed.success) {
    return NextResponse.json(
      {
        data: null,
        error: parsed.error.issues[0]?.message ?? "Parametres invalides",
      },
      { status: 400 }
    );
  }

  const { page, limit, q, status } = parsed.data;
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  const supabase = createServerSupabase();

  try {
    let query = supabase
      .from("newsletter_recipients")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (status === "active") {
      query = query.eq("is_active", true);
    }

    if (status === "inactive") {
      query = query.eq("is_active", false);
    }

    if (q) {
      query = query.ilike("email", `%${q}%`);
    }

    const { data, count, error } = await query.range(from, to);

    if (error) {
      throw new Error(`Failed to fetch admin recipients: ${error.message}`);
    }

    const items = await Promise.all(
      (data ?? []).map(async (recipient) => {
        const { data: owner } = await supabase.auth.admin.getUserById(
          recipient.user_id
        );

        return {
          ...recipient,
          owner_email: owner.user?.email ?? null,
        };
      })
    );

    return NextResponse.json({
      data: {
        items,
        total: count ?? 0,
        page,
        limit,
      },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return NextResponse.json(
      { data: null, error: "Non authentifie" },
      { status: 401 }
    );
  }

  if (!isAdminUser(user)) {
    return NextResponse.json(
      { data: null, error: "Acces admin requis" },
      { status: 403 }
    );
  }

  const supabase = createServerSupabase();

  try {
    const body: unknown = await request.json();
    const parsed = deleteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: parsed.error.issues[0]?.message ?? "Donnees invalides",
        },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("newsletter_recipients")
      .update({ is_active: false })
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to remove admin recipient: ${error.message}`);
    }

    if (!data) {
      throw new Error("Recipient not found");
    }

    return NextResponse.json({
      data: { ...data, owner_email: null },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
