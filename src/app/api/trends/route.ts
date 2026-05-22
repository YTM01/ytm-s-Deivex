import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase";
import { TREND_CATEGORY_VALUES } from "@/lib/trend-categories";
import type { TrendCategory } from "@/types";

const VALID_CATEGORIES: readonly TrendCategory[] = TREND_CATEGORY_VALUES;

export async function GET(request: Request) {
  const supabase = createServerSupabase();
  const { searchParams } = new URL(request.url);

  const id = searchParams.get("id");
  const category = searchParams.get("category") as TrendCategory | null;

  try {
    // Single trend by ID
    if (id) {
      const { data, error } = await supabase
        .from("trends")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        return NextResponse.json(
          { data: null, error: `Trend not found: ${error.message}` },
          { status: 404 }
        );
      }

      return NextResponse.json({ data, error: null });
    }

    // List trends (optionally filtered by category)
    let query = supabase
      .from("trends")
      .select("*")
      .order("score_pertinence", { ascending: false });

    if (category && VALID_CATEGORIES.includes(category)) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch trends: ${error.message}`);
    }

    return NextResponse.json({ data: data ?? [], error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}
