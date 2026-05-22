import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase";

// ─── Validation schemas ─────────────────────────────────────

const toggleSchema = z.object({
  id: z.string().uuid(),
  is_active: z.boolean(),
});

const createSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  url: z.string().url("URL invalide"),
  type: z.enum(["web", "social", "rss"]),
});

const deleteSchema = z.object({
  id: z.string().uuid(),
});

// ─── GET — list all sources ─────────────────────────────────

export async function GET() {
  const supabase = createServerSupabase();

  try {
    const { data, error } = await supabase
      .from("sources")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch sources: ${error.message}`);
    }

    return NextResponse.json({ data: data ?? [], error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("GET /api/sources error:", message);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

// ─── PATCH — toggle source active/inactive ──────────────────

export async function PATCH(request: Request) {
  const supabase = createServerSupabase();

  try {
    const body: unknown = await request.json();
    const parsed = toggleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const { id, is_active } = parsed.data;

    const { data, error } = await supabase
      .from("sources")
      .update({ is_active })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update source: ${error.message}`);
    }

    return NextResponse.json({ data, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("PATCH /api/sources error:", message);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

// ─── POST — create a new source ─────────────────────────────

export async function POST(request: Request) {
  const supabase = createServerSupabase();

  try {
    const body: unknown = await request.json();
    const parsed = createSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const { name, url, type } = parsed.data;

    const { data, error } = await supabase
      .from("sources")
      .insert({ name, url, type })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create source: ${error.message}`);
    }

    return NextResponse.json({ data, error: null }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("POST /api/sources error:", message);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

// â”€â”€â”€ DELETE â€” delete a source â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export async function DELETE(request: Request) {
  const supabase = createServerSupabase();

  try {
    const body: unknown = await request.json();
    const parsed = deleteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: parsed.error.issues[0]?.message ?? "DonnÃ©es invalides" },
        { status: 400 }
      );
    }

    const { id } = parsed.data;

    const { error } = await supabase.from("sources").delete().eq("id", id);

    if (error) {
      throw new Error(`Failed to delete source: ${error.message}`);
    }

    return NextResponse.json({ data: { id }, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("DELETE /api/sources error:", message);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
