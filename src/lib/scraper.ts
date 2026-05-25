import FirecrawlApp from "@mendable/firecrawl-js";
import * as cheerio from "cheerio";
import type { Source } from "@/types";
import { askClaude } from "./claude";

// ═══════════════════════════════════════════════════════════════
// YTM VEILLE — Scraper multi-sources
// Firecrawl (primary) → Cheerio (fallback) + Reddit + HN + X
// ═══════════════════════════════════════════════════════════════

// ─── Types ───────────────────────────────────────────────────

export type RedditPost = {
  title: string;
  selftext: string;
  url: string;
  score: number;
  num_comments: number;
  created_utc: number;
};

export type HNPost = {
  title: string;
  url: string;
  score: number;
  descendants: number;
  time: number;
};

export type Tweet = {
  text: string;
  date: string;
  engagement_score: number;
  url: string;
};

export type SocialResult = RedditPost | HNPost | Tweet;

// ─── Firecrawl singleton ─────────────────────────────────────

let firecrawl: FirecrawlApp | null = null;

function getFirecrawl(): FirecrawlApp {
  if (!firecrawl) {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) throw new Error("Missing FIRECRAWL_API_KEY");
    firecrawl = new FirecrawlApp({ apiKey });
  }
  return firecrawl;
}

// ─── Prompt interne pour parser les tweets ───────────────────

const TWITTER_PARSE_PROMPT = `Tu es un extracteur de tweets. Analyse le contenu markdown d'un profil X/Twitter et extrais les tweets récents.

Retourne un JSON array avec pour chaque tweet :
- "text": le contenu du tweet
- "date": la date du tweet (format ISO si possible, sinon le texte brut)
- "likes": nombre de likes (0 si inconnu)
- "retweets": nombre de retweets (0 si inconnu)
- "url": l'URL du tweet si disponible, sinon ""
- "engagement_score": likes + retweets * 2

Ne retourne que les tweets des dernières 48h si les dates sont disponibles.
Retourne un array vide [] si aucun tweet n'est trouvable.`;

// ─── 1. Firecrawl (source principale) ────────────────────────

export async function scrapeWithFirecrawl(url: string): Promise<string> {
  const result = await getFirecrawl().scrape(url, {
    formats: ["markdown"],
    timeout: 30000,
  });

  return result.markdown ?? "";
}

// ─── 2. Cheerio (fallback gratuit) ───────────────────────────

export async function scrapeWithCheerio(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; YTMVeille/1.0)",
    },
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Fetch failed for ${url}: ${response.status}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  $("script, style, nav, footer, header, aside, [role='banner'], [role='navigation']").remove();

  return $("article, main, .post-content, .entry-content, body")
    .first()
    .text()
    .replace(/\s+/g, " ")
    .trim();
}

// ─── 3. scrapeSource (Firecrawl → Cheerio fallback) ──────────

export async function scrapeSource(source: Source): Promise<string> {
  try {
    // Product Hunt = SPA → toujours Firecrawl, pas de fallback Cheerio
    if (source.url.includes("producthunt.com")) {
      return await scrapeWithFirecrawl(source.url);
    }

    // Web standard : Firecrawl d'abord, Cheerio en fallback
    try {
      return await scrapeWithFirecrawl(source.url);
    } catch (firecrawlError) {
      console.error(
        `[Scraper] Firecrawl failed for ${source.name}, falling back to Cheerio:`,
        firecrawlError
      );
      return await scrapeWithCheerio(source.url);
    }
  } catch (error) {
    console.error(`[Scraper] scrapeSource failed for ${source.name}:`, error);
    return "";
  }
}

// ─── 4. Reddit ───────────────────────────────────────────────

export async function scrapeReddit(
  subredditUrl: string,
  limit = 25,
  windowHours = 48
): Promise<RedditPost[]> {
  try {
    // Normalise l'URL et ajoute .json
    const cleanUrl = subredditUrl.replace(/\/+$/, "");
    const jsonUrl = `${cleanUrl}/hot.json?limit=${limit}`;

    const response = await fetch(jsonUrl, {
      headers: { "User-Agent": "YTMVeille/1.0" },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`Reddit fetch failed: ${response.status}`);
    }

    const data = await response.json();
    const now = Date.now() / 1000;
    const windowStart = now - windowHours * 3600;

    return data.data.children
      .map(
        (child: {
          data: {
            title: string;
            selftext: string;
            url: string;
            score: number;
            num_comments: number;
            created_utc: number;
          };
        }) => ({
          title: child.data.title,
          selftext: child.data.selftext.slice(0, 500),
          url: child.data.url,
          score: child.data.score,
          num_comments: child.data.num_comments,
          created_utc: child.data.created_utc,
        })
      )
      .filter((post: RedditPost) => post.created_utc > windowStart);
  } catch (error) {
    console.error(`[Scraper] scrapeReddit failed for ${subredditUrl}:`, error);
    return [];
  }
}

// ─── 5. Hacker News ─────────────────────────────────────────

export async function scrapeHackerNews(limit = 30): Promise<HNPost[]> {
  try {
    const topIds: number[] = await fetch(
      "https://hacker-news.firebaseio.com/v0/topstories.json",
      { signal: AbortSignal.timeout(10_000) }
    ).then((r) => r.json());

    const ids = topIds.slice(0, limit);

    // Batch par 10 pour éviter de surcharger l'API (pattern Promise.all)
    const stories: HNPost[] = [];
    const batchSize = 10;

    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map((id) =>
          fetch(
            `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
            { signal: AbortSignal.timeout(10_000) }
          ).then((r) => r.json())
        )
      );

      for (const s of results) {
        if (s) {
          stories.push({
            title: s.title,
            url: s.url ?? `https://news.ycombinator.com/item?id=${s.id}`,
            score: s.score,
            descendants: s.descendants ?? 0,
            time: s.time,
          });
        }
      }
    }

    return stories;
  } catch (error) {
    console.error("[Scraper] scrapeHackerNews failed:", error);
    return [];
  }
}

// ─── 6. X / Twitter ─────────────────────────────────────────

export async function scrapeTwitter(profileUrl: string): Promise<Tweet[]> {
  try {
    const markdown = await scrapeWithFirecrawl(profileUrl);

    if (!markdown || markdown.trim().length < 50) {
      console.warn(`[Scraper] X profile empty for ${profileUrl}`);
      return [];
    }

    const response = await askClaude(TWITTER_PARSE_PROMPT, markdown, {
      json: true,
      maxTokens: 2048,
    });

    const parsed = JSON.parse(response) as Array<{
      text: string;
      date: string;
      likes: number;
      retweets: number;
      url: string;
      engagement_score: number;
    }>;

    return parsed.map((t) => ({
      text: t.text,
      date: t.date,
      engagement_score: t.engagement_score ?? (t.likes + t.retweets * 2),
      url: t.url ?? "",
    }));
  } catch (error) {
    console.error(`[Scraper] scrapeTwitter failed for ${profileUrl}:`, error);
    return [];
  }
}

// ─── 7. Router social ───────────────────────────────────────

export async function scrapeSocialSource(
  source: Source
): Promise<SocialResult[]> {
  const platform = source.scrape_config.platform as string | undefined;

  switch (platform) {
    case "reddit":
      return scrapeReddit(source.url);
    case "hackernews":
      return scrapeHackerNews();
    case "x":
      return scrapeTwitter(source.url);
    default:
      console.warn(`[Scraper] Unknown social platform "${platform}" for ${source.name}`);
      return [];
  }
}
