import { NextResponse } from "next/server";
import { createServerSupabase, type InsertDto, type UpdateDto } from "@/lib/supabase";
import { scrapeSource } from "@/lib/scraper";
import { askClaude } from "@/lib/claude";
import { parseAiJson } from "@/lib/ai-json";
import { WEB_RESEARCH_PROMPT, withDate } from "@/lib/prompts";
import type { Source } from "@/types";

export async function POST(request: Request) {
  const supabase = createServerSupabase();
  const start = Date.now();
  let runId: string | null = null;

  try {
    // 0. Lire parent_run_id si appelé par l'orchestrateur
    let parentRunId: string | null = null;
    try {
      const body = await request.json();
      parentRunId = body.parent_run_id ?? null;
    } catch { /* body vide — appel standalone */ }

    // 1. Créer l'agent_run (status: running)
    const insertData: InsertDto<"agent_runs"> = {
      agent_type: "web_research",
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
    console.log(`[WebResearcher] Run ${runId} started`);

    // 2. Récupérer les sources web actives
    const { data: sources, error: sourcesError } = await supabase
      .from("sources")
      .select("*")
      .eq("type", "web")
      .eq("is_active", true);

    if (sourcesError) {
      throw new Error(`Failed to fetch sources: ${sourcesError.message}`);
    }

    if (!sources || sources.length === 0) {
      console.log("[WebResearcher] No active web sources found");
      const emptyUpdate: UpdateDto<"agent_runs"> = {
        status: "success",
        duration_ms: Date.now() - start,
        result_data: {
          articles_count: 0,
          sources_scraped: 0,
          sources_attempted: 0,
          sources_successful: 0,
          sources_empty: 0,
          sources_failed: 0,
          candidates_generated: 0,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(emptyUpdate).eq("id", runId);

      return NextResponse.json({ data: [], error: null });
    }

    console.log(`[WebResearcher] Scraping ${sources.length} web sources...`);

    // 3. Scrape en parallèle avec Promise.allSettled
    const scrapeResults = await Promise.allSettled(
      (sources as Source[]).map(async (source) => {
        const content = await scrapeSource(source);
        return { source, content };
      })
    );

    // Collecter les résultats et combiner le contenu
    const successfulScrapes: { source: Source; content: string }[] = [];
    let sourcesEmpty = 0;
    let sourcesFailed = 0;
    for (const result of scrapeResults) {
      if (result.status === "fulfilled" && result.value.content) {
        successfulScrapes.push(result.value);
      } else if (result.status === "fulfilled") {
        sourcesEmpty += 1;
      } else if (result.status === "rejected") {
        sourcesFailed += 1;
        console.error("[WebResearcher] Scrape failed:", result.reason);
      }
    }

    if (successfulScrapes.length === 0) {
      console.warn("[WebResearcher] All scrapes failed");
      const noScrapesUpdate: UpdateDto<"agent_runs"> = {
        status: "success",
        duration_ms: Date.now() - start,
        result_data: {
          articles_count: 0,
          sources_scraped: 0,
          sources_attempted: sources.length,
          sources_successful: 0,
          sources_empty: sourcesEmpty,
          sources_failed: sourcesFailed,
          candidates_generated: 0,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(noScrapesUpdate).eq("id", runId);

      return NextResponse.json({ data: [], error: null });
    }

    const combinedContent = successfulScrapes
      .map(
        ({ source, content }) =>
          `--- Source: ${source.name} (${source.url}) ---\n${content}`
      )
      .join("\n\n");

    console.log(
      `[WebResearcher] ${successfulScrapes.length}/${sources.length} sources scraped, sending to Claude...`
    );

    // 4. Envoyer à Claude avec le prompt web research
    const response = await askClaude(
      withDate(WEB_RESEARCH_PROMPT),
      combinedContent,
      { json: true, maxTokens: 8192 }
    );

    // 5. Parser la réponse JSON
    const articles = parseAiJson<Array<{
      title: string;
      summary: string;
      category: string;
      score_pertinence: number;
      france_score: number;
      tags: string[];
      source_url: string;
      source_title: string;
      source_name: string;
    }>>(response, "Web researcher response");

    console.log(`[WebResearcher] ${articles.length} articles identified`);

    // 6. Update agent_run → success
    const durationMs = Date.now() - start;
    const successUpdate: UpdateDto<"agent_runs"> = {
      status: "success",
      duration_ms: durationMs,
      result_data: {
        articles_count: articles.length,
        sources_scraped: successfulScrapes.length,
        sources_attempted: sources.length,
        sources_successful: successfulScrapes.length,
        sources_empty: sourcesEmpty,
        sources_failed: sourcesFailed,
        candidates_generated: articles.length,
      },
      completed_at: new Date().toISOString(),
    };
    await supabase.from("agent_runs").update(successUpdate).eq("id", runId);

    // 7. Update last_scraped_at pour les sources scrapées
    const now = new Date().toISOString();
    await Promise.all(
      successfulScrapes.map(({ source }) =>
        supabase
          .from("sources")
          .update({ last_scraped_at: now })
          .eq("id", source.id)
      )
    );

    console.log(`[WebResearcher] Run ${runId} completed in ${durationMs}ms`);

    return NextResponse.json({ data: articles, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[WebResearcher] Run ${runId} failed:`, message);

    // Update agent_run → error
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
  const fakeRequest = new Request("http://localhost", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  return POST(fakeRequest);
}
