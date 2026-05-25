import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase, type InsertDto, type UpdateDto } from "@/lib/supabase";
import { scrapeReddit, scrapeHackerNews, scrapeTwitter } from "@/lib/scraper";
import { askClaude } from "@/lib/claude";
import { parseAiJson } from "@/lib/ai-json";
import { SOCIAL_RESEARCH_PROMPT, withDate } from "@/lib/prompts";
import { TREND_CATEGORY_VALUES } from "@/lib/trend-categories";
import type { Source } from "@/types";

const socialDiscussionSchema = z.object({
  title: z.string().max(120),
  summary: z.string().max(600),
  category: z.enum(TREND_CATEGORY_VALUES),
  score_pertinence: z.coerce.number().min(0).max(100),
  france_score: z.coerce.number().min(0).max(100),
  tags: z.array(z.string()).min(1).max(10),
  source_url: z.string(),
  source_title: z.string(),
  source_name: z.string(),
  platform: z.enum(["reddit", "hackernews", "x"]),
  engagement: z.object({
    score: z.coerce.number().min(0),
    comments: z.coerce.number().min(0),
  }),
});

const socialResponseSchema = z.array(socialDiscussionSchema);

function getWindowHours(source: Source): number {
  const value = (source.scrape_config as { window_hours?: unknown }).window_hours;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 48;
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
      agent_type: "social_research",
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
    console.log(`[SocialResearcher] Run ${runId} started`);

    // 2. Récupérer les sources social actives
    const { data: sources, error: sourcesError } = await supabase
      .from("sources")
      .select("*")
      .eq("type", "social")
      .eq("is_active", true);

    if (sourcesError) {
      throw new Error(`Failed to fetch sources: ${sourcesError.message}`);
    }

    if (!sources || sources.length === 0) {
      console.log("[SocialResearcher] No active social sources found");
      const emptyUpdate: UpdateDto<"agent_runs"> = {
        status: "success",
        duration_ms: Date.now() - start,
        result_data: {
          discussions_count: 0,
          sources_scraped: 0,
          sources_attempted: 0,
          sources_successful: 0,
          sources_with_content: 0,
          sources_empty: 0,
          sources_failed: 0,
          candidates_generated: 0,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(emptyUpdate).eq("id", runId);
      return NextResponse.json({ data: [], error: null });
    }

    // 3. Grouper les sources par plateforme
    const typedSources = sources as Source[];
    const redditSources = typedSources.filter((s) => s.scrape_config.platform === "reddit");
    const hnSources = typedSources.filter((s) => s.scrape_config.platform === "hackernews");
    const xSources = typedSources.filter((s) => s.scrape_config.platform === "x");

    console.log(
      `[SocialResearcher] Sources: ${redditSources.length} Reddit, ${hnSources.length} HN, ${xSources.length} X`
    );

    // 4. Scrape en parallèle par plateforme
    const scrapedSources: Source[] = [];
    const contentParts: string[] = [];
    let sourcesSuccessful = 0;
    let sourcesWithContent = 0;
    let sourcesEmpty = 0;
    let sourcesFailed = 0;

    // Reddit — un appel par subreddit
    const redditResults = await Promise.allSettled(
      redditSources.map(async (source) => {
        const posts = await scrapeReddit(source.url, 25, getWindowHours(source));
        return { source, posts };
      })
    );
    for (const result of redditResults) {
      if (result.status === "fulfilled") {
        sourcesSuccessful += 1;
        if (result.value.posts.length > 0) {
          sourcesWithContent += 1;
          scrapedSources.push(result.value.source);
          contentParts.push(
            `--- Reddit: ${result.value.source.name} ---\n${JSON.stringify(result.value.posts)}`
          );
        } else {
          sourcesEmpty += 1;
        }
      } else if (result.status === "rejected") {
        sourcesFailed += 1;
        console.error("[SocialResearcher] Reddit scrape failed:", result.reason);
      }
    }

    // Hacker News — un seul appel
    if (hnSources.length > 0) {
      try {
        const stories = await scrapeHackerNews();
        sourcesSuccessful += hnSources.length;
        if (stories.length > 0) {
          sourcesWithContent += 1;
          sourcesEmpty += Math.max(0, hnSources.length - 1);
          scrapedSources.push(hnSources[0]);
          contentParts.push(
            `--- Hacker News: Top Stories ---\n${JSON.stringify(stories)}`
          );
        } else {
          sourcesEmpty += hnSources.length;
        }
      } catch (error) {
        sourcesFailed += hnSources.length;
        console.error("[SocialResearcher] HN scrape failed:", error);
      }
    }

    // X/Twitter — un appel par profil
    const xResults = await Promise.allSettled(
      xSources.map(async (source) => {
        const tweets = await scrapeTwitter(source.url);
        return { source, tweets };
      })
    );
    for (const result of xResults) {
      if (result.status === "fulfilled") {
        sourcesSuccessful += 1;
        if (result.value.tweets.length > 0) {
          sourcesWithContent += 1;
          scrapedSources.push(result.value.source);
          contentParts.push(
            `--- X/Twitter: ${result.value.source.name} ---\n${JSON.stringify(result.value.tweets)}`
          );
        } else {
          sourcesEmpty += 1;
        }
      } else if (result.status === "rejected") {
        sourcesFailed += 1;
        console.error("[SocialResearcher] X scrape failed:", result.reason);
      }
    }

    if (contentParts.length === 0) {
      console.warn("[SocialResearcher] All scrapes returned empty");
      const noDataUpdate: UpdateDto<"agent_runs"> = {
        status: "success",
        duration_ms: Date.now() - start,
        result_data: {
          discussions_count: 0,
          sources_scraped: sourcesWithContent,
          sources_attempted: typedSources.length,
          sources_successful: sourcesSuccessful,
          sources_with_content: sourcesWithContent,
          sources_empty: sourcesEmpty,
          sources_failed: sourcesFailed,
          candidates_generated: 0,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(noDataUpdate).eq("id", runId);
      return NextResponse.json({ data: [], error: null });
    }

    const combinedContent = contentParts.join("\n\n");

    console.log(
      `[SocialResearcher] ${scrapedSources.length}/${typedSources.length} sources scraped, sending to Claude...`
    );

    // 5. Envoyer à Claude avec le prompt social research
    const response = await askClaude(
      withDate(SOCIAL_RESEARCH_PROMPT),
      combinedContent,
      { json: true, maxTokens: 8192 }
    );

    // 6. Parser la réponse JSON
    const parsed = parseAiJson<unknown>(response, "Social researcher response");
    const discussions = socialResponseSchema.parse(parsed);

    console.log(`[SocialResearcher] ${discussions.length} discussions identified`);

    // 7. Update agent_run → success
    const durationMs = Date.now() - start;
    const successUpdate: UpdateDto<"agent_runs"> = {
      status: "success",
      duration_ms: durationMs,
      result_data: {
        discussions_count: discussions.length,
        sources_scraped: sourcesWithContent,
        sources_attempted: typedSources.length,
        sources_successful: sourcesSuccessful,
        sources_with_content: sourcesWithContent,
        sources_empty: sourcesEmpty,
        sources_failed: sourcesFailed,
        candidates_generated: discussions.length,
        platforms: {
          reddit: redditResults.filter((r) => r.status === "fulfilled").length,
          hackernews: hnSources.length > 0 ? 1 : 0,
          x: xResults.filter((r) => r.status === "fulfilled").length,
        },
      },
      completed_at: new Date().toISOString(),
    };
    await supabase.from("agent_runs").update(successUpdate).eq("id", runId);

    // 8. Update last_scraped_at pour les sources scrapées
    const now = new Date().toISOString();
    await Promise.all(
      scrapedSources.map((source) =>
        supabase
          .from("sources")
          .update({ last_scraped_at: now })
          .eq("id", source.id)
      )
    );

    console.log(`[SocialResearcher] Run ${runId} completed in ${durationMs}ms`);

    return NextResponse.json({ data: discussions, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[SocialResearcher] Run ${runId} failed:`, message);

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
