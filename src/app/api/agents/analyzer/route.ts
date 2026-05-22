import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase, type InsertDto, type UpdateDto } from "@/lib/supabase";
import { askClaude } from "@/lib/claude";
import { parseAiJson } from "@/lib/ai-json";
import { ANALYSIS_PROMPT, withDate } from "@/lib/prompts";
import { TREND_CATEGORY_VALUES } from "@/lib/trend-categories";

// ─── Zod schema pour valider la réponse Claude ──────────────

const trendSourceSchema = z.object({
  url: z.string(),
  title: z.string(),
  source_name: z.string(),
});

const trendSchema = z.object({
  title: z.string().max(120),
  summary: z.string(),
  full_analysis: z.string().min(50),
  category: z.enum(TREND_CATEGORY_VALUES),
  score_pertinence: z.number().min(0).max(100),
  france_score: z.number().min(0).max(100),
  tags: z.array(z.string()).min(1).max(10),
  sources: z.array(trendSourceSchema).min(1),
});

const analysisResponseSchema = z.array(trendSchema);

// ─── Route POST ─────────────────────────────────────────────

export async function POST(request: Request) {
  const supabase = createServerSupabase();
  const start = Date.now();
  let runId: string | null = null;

  try {
    // 1. Parser le body
    const body = await request.json();
    const webResults = body.webResults ?? [];
    const socialResults = body.socialResults ?? [];
    const parentRunId = body.parent_run_id ?? null;

    // 2. Créer l'agent_run
    const insertData: InsertDto<"agent_runs"> = {
      agent_type: "analysis",
      status: "running",
      parent_run_id: parentRunId,
    };
    const { data: run, error: runError } = await supabase
      .from("agent_runs")
      .insert(insertData)
      .select("id")
      .single();

    if (runError || !run) {
      throw new Error(`Failed to create agent_run: ${runError?.message}`);
    }
    runId = run.id;
    console.log(`[Analyzer] Run ${runId} started`);

    // 3. Vérifier qu'on a des données à analyser
    if (webResults.length === 0 && socialResults.length === 0) {
      console.log("[Analyzer] No input data to analyze");
      const emptyUpdate: UpdateDto<"agent_runs"> = {
        status: "success",
        duration_ms: Date.now() - start,
        result_data: { trends_count: 0 },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(emptyUpdate).eq("id", runId);
      return NextResponse.json({ data: [], error: null });
    }

    // 4. Combiner les résultats web + social
    const combinedContent = [
      `--- WEB RESEARCH RESULTS (${webResults.length} articles) ---`,
      JSON.stringify(webResults),
      "",
      `--- SOCIAL RESEARCH RESULTS (${socialResults.length} discussions) ---`,
      JSON.stringify(socialResults),
    ].join("\n");

    console.log(
      `[Analyzer] Analyzing ${webResults.length} web + ${socialResults.length} social results...`
    );

    // 5. Envoyer à Claude avec ANALYSIS_PROMPT
    const response = await askClaude(
      withDate(ANALYSIS_PROMPT),
      combinedContent,
      { json: true, maxTokens: 8192 }
    );

    // 6. Parser et valider avec Zod
    const parsed = parseAiJson<unknown>(response, "Analyzer response");
    const validated = analysisResponseSchema.parse(parsed);

    console.log(`[Analyzer] ${validated.length} trends validated by Zod`);

    // 7. Sauvegarder chaque tendance dans Supabase
    const trendsToInsert: InsertDto<"trends">[] = validated.map((trend) => ({
      title: trend.title,
      summary: trend.summary,
      full_analysis: trend.full_analysis,
      category: trend.category,
      score_pertinence: trend.score_pertinence,
      france_score: trend.france_score,
      tags: trend.tags,
      sources: trend.sources,
      status: "new" as const,
      detected_at: new Date().toISOString(),
    }));

    const { data: savedTrends, error: insertError } = await supabase
      .from("trends")
      .insert(trendsToInsert)
      .select("*");

    if (insertError) {
      throw new Error(`Failed to insert trends: ${insertError.message}`);
    }

    console.log(`[Analyzer] ${savedTrends?.length ?? 0} trends saved to database`);

    // 8. Update agent_run → success
    const durationMs = Date.now() - start;
    const successUpdate: UpdateDto<"agent_runs"> = {
      status: "success",
      duration_ms: durationMs,
      result_data: {
        trends_count: savedTrends?.length ?? 0,
        web_input: webResults.length,
        social_input: socialResults.length,
      },
      completed_at: new Date().toISOString(),
    };
    await supabase.from("agent_runs").update(successUpdate).eq("id", runId);

    console.log(`[Analyzer] Run ${runId} completed in ${durationMs}ms`);

    return NextResponse.json({ data: savedTrends, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Analyzer] Run ${runId} failed:`, message);

    if (runId) {
      const errorUpdate: UpdateDto<"agent_runs"> = {
        status: "error",
        duration_ms: Date.now() - start,
        error_message: message,
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(errorUpdate).eq("id", runId);
    }

    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

// GET alias pour tester dans le navigateur
export async function GET() {
  return NextResponse.json({
    message: "Analyzer requires POST with { webResults: [...], socialResults: [...] }",
  });
}
