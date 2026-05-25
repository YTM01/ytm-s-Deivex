import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase, type InsertDto, type UpdateDto } from "@/lib/supabase";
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

const candidateSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  category: z.enum(TREND_CATEGORY_VALUES),
  score_pertinence: z.coerce.number().min(0).max(100),
  france_score: z.coerce.number().min(0).max(100),
  tags: z.array(z.string()).optional().default([]),
  source_url: z.string().min(1),
  source_title: z.string().optional(),
  source_name: z.string().optional(),
});

type ResearchCandidate = z.infer<typeof candidateSchema>;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 3).trim()}...`;
}

function parseCandidates(input: unknown[]): ResearchCandidate[] {
  return input.flatMap((item) => {
    const result = candidateSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });
}

function buildDeterministicTrends(
  webResults: unknown[],
  socialResults: unknown[]
): z.infer<typeof trendSchema>[] {
  const candidates = [...parseCandidates(webResults), ...parseCandidates(socialResults)]
    .filter((candidate) => candidate.score_pertinence >= 30)
    .filter((candidate) => candidate.source_url.trim().length > 0);

  const deduped = new Map<string, ResearchCandidate>();
  for (const candidate of candidates) {
    const directKey = `${normalizeText(candidate.title)}|${candidate.source_url.trim().toLowerCase()}`;
    const current = deduped.get(directKey);
    if (!current || candidate.score_pertinence > current.score_pertinence) {
      deduped.set(directKey, candidate);
    }
  }

  const ranked = Array.from(deduped.values()).sort((a, b) => {
    const scoreDelta = b.score_pertinence - a.score_pertinence;
    if (scoreDelta !== 0) return scoreDelta;
    return b.france_score - a.france_score;
  });

  const selected: ResearchCandidate[] = [];
  const categoryCounts = new Map<string, number>();
  const softCategoryCap = 8;

  for (const candidate of ranked) {
    const count = categoryCounts.get(candidate.category) ?? 0;
    if (count >= softCategoryCap && selected.length < 24) continue;
    selected.push(candidate);
    categoryCounts.set(candidate.category, count + 1);
    if (selected.length >= 30) break;
  }

  if (selected.length < Math.min(24, ranked.length)) {
    for (const candidate of ranked) {
      if (selected.includes(candidate)) continue;
      selected.push(candidate);
      if (selected.length >= Math.min(30, ranked.length)) break;
    }
  }

  return selected.slice(0, 30).map((candidate) => {
    const summary = truncate(candidate.summary.trim(), 500);
    const sourceName = candidate.source_name?.trim() || "Source";
    const sourceTitle = candidate.source_title?.trim() || candidate.title;
    const tags = candidate.tags
      .map((tag) => normalizeText(tag).replace(/\s+/g, "-"))
      .filter(Boolean)
      .slice(0, 10);

    return {
      title: truncate(candidate.title.trim(), 120),
      summary,
      full_analysis: truncate(
        `${summary} Signal identifie via ${sourceName}. Pertinence France estimee a ${candidate.france_score}/100.`,
        260
      ),
      category: candidate.category,
      score_pertinence: candidate.score_pertinence,
      france_score: candidate.france_score,
      tags: tags.length > 0 ? tags : ["trend"],
      sources: [
        {
          url: candidate.source_url,
          title: sourceTitle,
          source_name: sourceName,
        },
      ],
    };
  });
}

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
        result_data: {
          web_input: webResults.length,
          social_input: socialResults.length,
          input_total: webResults.length + socialResults.length,
          candidates_generated: 0,
          trends_count: 0,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(emptyUpdate).eq("id", runId);
      return NextResponse.json({ data: [], error: null });
    }

    console.log(
      `[Analyzer] Analyzing ${webResults.length} web + ${socialResults.length} social results...`
    );

    // 4. Consolidation deterministe : doublons directs uniquement, sans inventer.
    const validated = analysisResponseSchema.parse(
      buildDeterministicTrends(webResults, socialResults)
    );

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
        input_total: webResults.length + socialResults.length,
        candidates_generated: validated.length,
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
