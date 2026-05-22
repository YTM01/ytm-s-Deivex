import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase";

export async function GET() {
  const supabase = createServerSupabase();

  try {
    const { data, error } = await supabase
      .from("agent_runs")
      .select("*")
      .order("started_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch agent runs: ${error.message}`);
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
