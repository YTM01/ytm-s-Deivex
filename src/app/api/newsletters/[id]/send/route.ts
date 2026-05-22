import { NextResponse } from "next/server";
import { z } from "zod";

import { sendAndRecordNewsletterEmail } from "@/lib/newsletter-email";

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

async function getServiceSupabase() {
  const { createServerSupabase } = await import("@/lib/supabase");
  return createServerSupabase();
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  let newsletterId: string | null = null;

  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { data: null, error: "Non authentifie" },
        { status: 401 }
      );
    }

    const parsed = paramsSchema.safeParse(await context.params);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: parsed.error.issues[0]?.message ?? "Newsletter invalide",
        },
        { status: 400 }
      );
    }

    newsletterId = parsed.data.id;
    const supabase = await getServiceSupabase();
    const { data: newsletter, error } = await supabase
      .from("newsletters")
      .select("*")
      .eq("id", newsletterId)
      .single();

    if (error || !newsletter) {
      throw new Error(`Newsletter introuvable: ${error?.message ?? newsletterId}`);
    }

    const result = await sendAndRecordNewsletterEmail({
      supabase,
      newsletter,
      userId: user.id,
    });

    return NextResponse.json({
      data: {
        newsletter: result.newsletter,
        attempt: result.attempt,
      },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[Newsletter Send] Retry failed", {
      newsletterId,
      error: message,
    });
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
