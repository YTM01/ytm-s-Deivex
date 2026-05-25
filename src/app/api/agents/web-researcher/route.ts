import { NextResponse } from "next/server";
import { createServerSupabase, type InsertDto, type UpdateDto } from "@/lib/supabase";
import { scrapeSource } from "@/lib/scraper";
import { askClaude } from "@/lib/claude";
import { parseAiJson } from "@/lib/ai-json";
import { WEB_RESEARCH_BATCH_PROMPT, withDate } from "@/lib/prompts";
import type { Source } from "@/types";

const BATCH_SIZE = 8;
const LLM_BATCH_CONCURRENCY = 2;
const MAX_FINAL_CANDIDATES = 30;
const MIN_QUALITY_SCORE = 40;
const SOURCE_CONTENT_LIMIT = 2_500;
const WEB_RESEARCH_TIME_BUDGET_MS = 35_000;
const LLM_BATCH_TIMEOUT_MS = 55_000;

type WebCandidate = {
  title: string;
  summary: string;
  category: string;
  score_pertinence: number;
  france_score: number;
  tags: string[];
  source_url: string;
  source_title: string;
  source_name: string;
};

type ScrapedSource = {
  source: Source;
  content: string;
};

type BatchResult = {
  candidates: WebCandidate[];
  successfulScrapes: ScrapedSource[];
  sourcesEmpty: number;
  sourcesFailed: number;
  batchFailed: boolean;
};

function chunkSources(sources: Source[], batchSize = BATCH_SIZE): Source[][] {
  const chunks: Source[][] = [];
  for (let index = 0; index < sources.length; index += batchSize) {
    chunks.push(sources.slice(index, index + batchSize));
  }
  return chunks;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function inferCategory(text: string): string {
  const normalized = normalizeText(text);
  if (/\b(marketing|seo|ads|growth|brand|content)\b/.test(normalized)) {
    return "marketing_growth";
  }
  if (/\b(ecommerce|retail|shop|commerce|checkout|marketplace)\b/.test(normalized)) {
    return "ecommerce_retail";
  }
  if (/\b(finance|fintech|bank|crypto|payment|funding|vc)\b/.test(normalized)) {
    return "finance_fintech";
  }
  if (/\b(creator|video|youtube|podcast|newsletter|media)\b/.test(normalized)) {
    return "creators_content";
  }
  if (/\b(productivity|workflow|nocode|no code|automation|tool)\b/.test(normalized)) {
    return "productivity_tools";
  }
  if (/\b(startup|business|market|revenue|pricing|enterprise)\b/.test(normalized)) {
    return "business_us";
  }
  if (/\b(ai|llm|agent|openai|model|claude|google|anthropic)\b/.test(normalized)) {
    return "ai";
  }
  return "emerging_trend";
}

function cleanContentLine(line: string): string {
  return line
    .replace(/^#+\s*/, "")
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function fallbackCandidatesFromScrapes(scrapes: ScrapedSource[]): WebCandidate[] {
  return scrapes.flatMap(({ source, content }) => {
    const lines = content
      .split(/\r?\n|(?<=[.!?])\s+|\s{2,}/)
      .map(cleanContentLine)
      .filter((candidateLine) => {
        const normalized = normalizeText(candidateLine);
        return (
          candidateLine.length >= 30 &&
          candidateLine.length <= 320 &&
          !/\b(cookie|privacy|subscribe|login|sign up|advertisement)\b/.test(normalized)
        );
      })
      .slice(0, 2);

    if (lines.length === 0) return [];

    return lines.map((line) => ({
        title: line.slice(0, 80),
        summary: `Signal detecte depuis ${source.name}: ${line.slice(0, 220)}`,
        category: inferCategory(`${source.name} ${line}`),
        score_pertinence: 45,
        france_score: 50,
        tags: ["web-signal"],
        source_url: source.url,
        source_title: line,
        source_name: source.name,
    }));
  });
}

async function scrapeSourceBatch(batch: Source[]): Promise<{
  successfulScrapes: ScrapedSource[];
  sourcesEmpty: number;
  sourcesFailed: number;
}> {
  const scrapeResults = await Promise.allSettled(
    batch.map(async (source) => {
      const content = await scrapeSource(source);
      return { source, content };
    })
  );

  const successfulScrapes: ScrapedSource[] = [];
  let sourcesEmpty = 0;
  let sourcesFailed = 0;

  for (const result of scrapeResults) {
    if (result.status === "fulfilled" && result.value.content) {
      successfulScrapes.push(result.value);
    } else if (result.status === "fulfilled") {
      sourcesEmpty += 1;
    } else {
      sourcesFailed += 1;
      console.error("[WebResearcher] Scrape failed:", result.reason);
    }
  }

  return { successfulScrapes, sourcesEmpty, sourcesFailed };
}

async function extractCandidatesFromBatch(
  successfulScrapes: ScrapedSource[],
  batchIndex: number
): Promise<WebCandidate[]> {
  if (successfulScrapes.length === 0) return [];

  const batchContent = successfulScrapes
    .map(({ source, content }) => {
      const trimmedContent = content.slice(0, SOURCE_CONTENT_LIMIT);
      return `--- Source: ${source.name} (${source.url}) ---\n${trimmedContent}`;
    })
    .join("\n\n");

  const response = await withTimeout(
    askClaude(
      withDate(WEB_RESEARCH_BATCH_PROMPT),
      batchContent,
      { json: true, maxTokens: 2200 }
    ),
    LLM_BATCH_TIMEOUT_MS,
    `Batch ${batchIndex + 1} timed out after ${LLM_BATCH_TIMEOUT_MS}ms`
  );

  const candidates = parseAiJson<WebCandidate[]>(
    response,
    `Web researcher batch ${batchIndex + 1} response`
  );

  return candidates.filter(
    (candidate) =>
      candidate &&
      typeof candidate.title === "string" &&
      typeof candidate.source_url === "string" &&
      candidate.source_url.trim().length > 0 &&
      Number(candidate.score_pertinence) >= MIN_QUALITY_SCORE
  );
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string
): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

function mergeCandidates(batchResults: BatchResult[]): WebCandidate[] {
  return batchResults.flatMap((result) => result.candidates);
}

function dedupeCandidates(candidates: WebCandidate[]): {
  candidates: WebCandidate[];
  duplicatesRemoved: number;
} {
  const byPrimaryKey = new Map<string, WebCandidate>();

  for (const candidate of candidates) {
    const primaryKey = `${normalizeText(candidate.title)}|${candidate.source_url.trim().toLowerCase()}`;
    const current = byPrimaryKey.get(primaryKey);
    if (!current || candidate.score_pertinence > current.score_pertinence) {
      byPrimaryKey.set(primaryKey, candidate);
    }
  }

  const byTitle = new Map<string, WebCandidate>();
  for (const candidate of byPrimaryKey.values()) {
    const titleKey = normalizeText(candidate.title);
    const current = byTitle.get(titleKey);
    if (!current || candidate.score_pertinence > current.score_pertinence) {
      byTitle.set(titleKey, candidate);
    }
  }

  const deduped = Array.from(byTitle.values());
  return {
    candidates: deduped,
    duplicatesRemoved: candidates.length - deduped.length,
  };
}

function rankCandidates(candidates: WebCandidate[]): WebCandidate[] {
  const ranked = [...candidates].sort((a, b) => {
    const scoreDelta = Number(b.score_pertinence) - Number(a.score_pertinence);
    if (scoreDelta !== 0) return scoreDelta;
    return Number(b.france_score) - Number(a.france_score);
  });

  const selected: WebCandidate[] = [];
  const categoryCounts = new Map<string, number>();
  const sourceCounts = new Map<string, number>();
  const softCategoryCap = 8;
  const softSourceCap = 4;

  for (const candidate of ranked) {
    const categoryCount = categoryCounts.get(candidate.category) ?? 0;
    const sourceCount = sourceCounts.get(candidate.source_name) ?? 0;

    if (
      selected.length < 20 &&
      (categoryCount >= softCategoryCap || sourceCount >= softSourceCap)
    ) {
      continue;
    }

    selected.push(candidate);
    categoryCounts.set(candidate.category, categoryCount + 1);
    sourceCounts.set(candidate.source_name, sourceCount + 1);

    if (selected.length >= MAX_FINAL_CANDIDATES) break;
  }

  if (selected.length < Math.min(20, ranked.length)) {
    for (const candidate of ranked) {
      if (selected.includes(candidate)) continue;
      selected.push(candidate);
      if (selected.length >= Math.min(MAX_FINAL_CANDIDATES, ranked.length)) break;
    }
  }

  return selected.slice(0, MAX_FINAL_CANDIDATES);
}

async function processSourceBatch(
  batch: Source[],
  batchIndex: number
): Promise<BatchResult> {
  const scrapeResult = await scrapeSourceBatch(batch);

  try {
    const candidates = await extractCandidatesFromBatch(
      scrapeResult.successfulScrapes,
      batchIndex
    );

    return {
      candidates,
      successfulScrapes: scrapeResult.successfulScrapes,
      sourcesEmpty: scrapeResult.sourcesEmpty,
      sourcesFailed: scrapeResult.sourcesFailed,
      batchFailed: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[WebResearcher] Batch ${batchIndex + 1} extraction failed:`, message);
    const fallbackCandidates = fallbackCandidatesFromScrapes(scrapeResult.successfulScrapes);
    return {
      candidates: fallbackCandidates,
      successfulScrapes: scrapeResult.successfulScrapes,
      sourcesEmpty: scrapeResult.sourcesEmpty,
      sourcesFailed: scrapeResult.sourcesFailed,
      batchFailed: true,
    };
  }
}

async function runBatchExtraction(batches: Source[][]): Promise<BatchResult[]> {
  const results: BatchResult[] = [];
  let nextIndex = 0;
  const deadline = Date.now() + WEB_RESEARCH_TIME_BUDGET_MS;

  async function worker() {
    while (nextIndex < batches.length) {
      if (Date.now() >= deadline) {
        console.warn("[WebResearcher] Batch time budget reached, returning partial candidates");
        return;
      }

      const batchIndex = nextIndex;
      nextIndex += 1;
      const batch = batches[batchIndex];
      results[batchIndex] = await processSourceBatch(batch, batchIndex);
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(LLM_BATCH_CONCURRENCY, batches.length) },
      () => worker()
    )
  );

  return results.filter(Boolean);
}

export async function POST(request: Request) {
  const supabase = createServerSupabase();
  const start = Date.now();
  let runId: string | null = null;

  try {
    let parentRunId: string | null = null;
    try {
      const body = await request.json();
      parentRunId = body.parent_run_id ?? null;
    } catch {
      // Empty body, standalone call.
    }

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
          batches_total: 0,
          batches_successful: 0,
          batches_failed: 0,
          batch_size: BATCH_SIZE,
          raw_candidates_generated: 0,
          duplicates_removed: 0,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(emptyUpdate).eq("id", runId);

      return NextResponse.json({ data: [], error: null });
    }

    const typedSources = sources as Source[];
    const sourceBatches = chunkSources(typedSources, BATCH_SIZE);

    console.log(
      `[WebResearcher] Processing ${typedSources.length} web sources in ${sourceBatches.length} batches...`
    );

    const batchResults = await runBatchExtraction(sourceBatches);
    const successfulScrapes = batchResults.flatMap((result) => result.successfulScrapes);
    const sourcesEmpty = batchResults.reduce((sum, result) => sum + result.sourcesEmpty, 0);
    const sourcesFailed = batchResults.reduce((sum, result) => sum + result.sourcesFailed, 0);
    const batchesProcessed = batchResults.length;
    const batchesNotStarted = sourceBatches.length - batchesProcessed;
    const batchesSuccessful = batchResults.filter(
      (result) => result.candidates && result.candidates.length > 0
    ).length;
    const batchesFailed =
      batchResults.filter(
        (result) => !result.candidates || result.candidates.length === 0
      ).length + batchesNotStarted;
    const rawCandidates = mergeCandidates(batchResults);
    const { candidates: dedupedCandidates, duplicatesRemoved } = dedupeCandidates(rawCandidates);
    const articles = rankCandidates(dedupedCandidates);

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
          batches_total: sourceBatches.length,
          batches_successful: batchesSuccessful,
          batches_failed: batchesFailed,
          batch_size: BATCH_SIZE,
          raw_candidates_generated: rawCandidates.length,
          duplicates_removed: duplicatesRemoved,
        },
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(noScrapesUpdate).eq("id", runId);

      return NextResponse.json({ data: [], error: null });
    }

    console.log(
      `[WebResearcher] ${rawCandidates.length} raw candidates, ${duplicatesRemoved} duplicates removed, ${articles.length} final candidates`
    );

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
        batches_total: sourceBatches.length,
        batches_successful: batchesSuccessful,
        batches_failed: batchesFailed,
        batch_size: BATCH_SIZE,
        raw_candidates_generated: rawCandidates.length,
        duplicates_removed: duplicatesRemoved,
      },
      completed_at: new Date().toISOString(),
    };
    await supabase.from("agent_runs").update(successUpdate).eq("id", runId);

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

export async function GET() {
  const fakeRequest = new Request("http://localhost", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  return POST(fakeRequest);
}
