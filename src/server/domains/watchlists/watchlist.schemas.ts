import "server-only";

import { z } from "zod";

export const WATCHLIST_SNAPSHOT_VERSION = "competitor-snapshot:v1";
export const WATCHLIST_CAPTURE_VERSION = "manual-capture:v1";
export const WATCHLIST_CHANGE_VERSION = "competitor-change:v1";
export const COMPETITIVE_RESEARCH_GENERATION_VERSION = "competitive-research:v1";
export const COMPETITIVE_RESEARCH_PROMPT_VERSION = "competitive-research-prompt:v1";

export const watchlistStatusSchema = z.enum(["active", "paused", "archived"]);
export const watchlistVisibilitySchema = z.enum(["private", "workspace"]);
export const watchlistMatchTypeSchema = z.enum(["contains", "exact", "regex"]);
export const watchlistSourceTypeSchema = z.enum(["web", "rss", "social", "api", "manual"]);
export const competitorSourceTypeSchema = z.enum([
  "website",
  "pricing",
  "changelog",
  "blog",
  "docs",
  "social",
  "jobs",
  "other",
]);
export const competitorChangeTypeSchema = z.enum([
  "content",
  "pricing",
  "positioning",
  "feature",
  "availability",
  "metadata",
  "unknown",
]);
export const competitorChangeSeveritySchema = z.enum(["low", "medium", "high"]);
export const competitiveResearchScopeSchema = z.enum(["watchlist", "competitor", "market"]);

const metadataSchema = z.record(z.string(), z.unknown()).default({});
const nullableUrlSchema = z.string().trim().url().nullable().optional();

export const createWatchlistSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  visibility: watchlistVisibilitySchema.default("private"),
  keywords: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  sources: z.array(z.object({
    source_url: z.string().trim().url(),
    source_type: watchlistSourceTypeSchema.default("web"),
    label: z.string().trim().max(120).nullable().optional(),
  })).max(20).default([]),
  competitor_ids: z.array(z.string().uuid()).max(50).default([]),
  metadata: metadataSchema,
});

export const updateWatchlistSchema = createWatchlistSchema
  .omit({ keywords: true, sources: true, competitor_ids: true })
  .partial()
  .extend({
    status: watchlistStatusSchema.optional(),
  });

export const createCompetitorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  website_url: nullableUrlSchema,
  description: z.string().trim().max(800).nullable().optional(),
  category: z.string().trim().max(120).nullable().optional(),
  sources: z.array(z.object({
    source_url: z.string().trim().url(),
    source_type: competitorSourceTypeSchema.default("website"),
    label: z.string().trim().max(120).nullable().optional(),
  })).max(20).default([]),
  metadata: metadataSchema,
});

export const updateCompetitorSchema = createCompetitorSchema
  .omit({ sources: true })
  .partial()
  .extend({
    status: watchlistStatusSchema.optional(),
  });

export const monitorWatchlistSchema = z.object({
  dry_run: z.boolean().default(false),
  include_competitors: z.boolean().default(true),
  metadata: metadataSchema,
});

export const createSnapshotSchema = z.object({
  competitor_source_id: z.string().uuid().optional(),
  source_url: z.string().trim().url().optional(),
  source_type: competitorSourceTypeSchema.default("website"),
  title: z.string().trim().max(240).nullable().optional(),
  summary: z.string().trim().max(1000).nullable().optional(),
  raw_content: z.string().trim().min(1).max(150_000),
  http_metadata: metadataSchema,
  source_metadata: metadataSchema,
});

export const detectChangesSchema = z.object({
  competitor_source_id: z.string().uuid().optional(),
  current_snapshot_id: z.string().uuid().optional(),
  metadata: metadataSchema,
});

export const generateCompetitiveResearchSchema = z.object({
  watchlist_id: z.string().uuid().optional(),
  competitor_id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160).optional(),
  scope: competitiveResearchScopeSchema.default("watchlist"),
  metadata: metadataSchema,
}).refine((input) => input.watchlist_id || input.competitor_id, {
  message: "watchlist_id ou competitor_id est requis",
});

export type CreateWatchlistInput = z.output<typeof createWatchlistSchema>;
export type UpdateWatchlistInput = z.output<typeof updateWatchlistSchema>;
export type CreateCompetitorInput = z.output<typeof createCompetitorSchema>;
export type UpdateCompetitorInput = z.output<typeof updateCompetitorSchema>;
export type MonitorWatchlistInput = z.output<typeof monitorWatchlistSchema>;
export type CreateSnapshotInput = z.output<typeof createSnapshotSchema>;
export type DetectChangesInput = z.output<typeof detectChangesSchema>;
export type GenerateCompetitiveResearchInput = z.output<typeof generateCompetitiveResearchSchema>;
