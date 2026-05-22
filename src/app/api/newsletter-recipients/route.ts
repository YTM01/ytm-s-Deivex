import { NextResponse } from "next/server";
import { z } from "zod";

import {
  MAX_NEWSLETTER_RECIPIENTS,
  normalizeEmail,
} from "@/lib/newsletter-recipients";
import { rateLimit } from "@/lib/rate-limit";

const createRecipientSchema = z.object({
  email: z.email("Adresse email invalide").transform(normalizeEmail),
});

const deleteRecipientSchema = z.object({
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

  if (error || !user) {
    return null;
  }

  return user;
}

async function getServiceSupabase() {
  const { createServerSupabase } = await import("@/lib/supabase");
  return createServerSupabase();
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const supabase = await getServiceSupabase();
    const { data, error } = await supabase
      .from("newsletter_recipients")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch newsletter recipients: ${error.message}`);
    }

    return NextResponse.json({ data: data ?? [], error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[newsletter-recipients] GET failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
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
      key: `newsletter-recipient:create:${user.id}`,
      limit: 10,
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

    const supabase = await getServiceSupabase();
    const body: unknown = await request.json();
    const parsed = createRecipientSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: parsed.error.issues[0]?.message ?? "Donnees invalides",
        },
        { status: 400 }
      );
    }

    const { email } = parsed.data;

    const { data: existingActive, error: duplicateError } = await supabase
      .from("newsletter_recipients")
      .select("*")
      .eq("user_id", user.id)
      .eq("email", email)
      .eq("is_active", true)
      .maybeSingle();

    if (duplicateError) {
      throw new Error(`Failed to check recipient: ${duplicateError.message}`);
    }

    if (existingActive) {
      return NextResponse.json(
        { data: null, error: "Cet email existe deja" },
        { status: 409 }
      );
    }

    const { count, error: countError } = await supabase
      .from("newsletter_recipients")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_active", true);

    if (countError) {
      throw new Error(`Failed to count recipients: ${countError.message}`);
    }

    if ((count ?? 0) >= MAX_NEWSLETTER_RECIPIENTS) {
      return NextResponse.json(
        {
          data: null,
          error: `${MAX_NEWSLETTER_RECIPIENTS} emails maximum par compte`,
        },
        { status: 409 }
      );
    }

    const { data: inactiveMatch, error: inactiveError } = await supabase
      .from("newsletter_recipients")
      .select("*")
      .eq("user_id", user.id)
      .eq("email", email)
      .eq("is_active", false)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (inactiveError) {
      throw new Error(`Failed to find inactive recipient: ${inactiveError.message}`);
    }

    const mutation = inactiveMatch
      ? supabase
          .from("newsletter_recipients")
          .update({ is_active: true, email })
          .eq("id", inactiveMatch.id)
          .eq("user_id", user.id)
          .select("*")
          .single()
      : supabase
          .from("newsletter_recipients")
          .insert({ user_id: user.id, email })
          .select("*")
          .single();

    const { data, error } = await mutation;

    if (error) {
      throw new Error(`Failed to save recipient: ${error.message}`);
    }

    return NextResponse.json({ data, error: null }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[newsletter-recipients] POST failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const supabase = await getServiceSupabase();
    const body: unknown = await request.json();
    const parsed = deleteRecipientSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: parsed.error.issues[0]?.message ?? "Donnees invalides",
        },
        { status: 400 }
      );
    }

    const { id } = parsed.data;
    const { data, error } = await supabase
      .from("newsletter_recipients")
      .update({ is_active: false })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("is_active", true)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to remove recipient: ${error.message}`);
    }

    return NextResponse.json({ data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[newsletter-recipients] DELETE failed", { error: message });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
