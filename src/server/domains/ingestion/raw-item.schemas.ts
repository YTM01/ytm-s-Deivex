import "server-only";

import { z } from "zod";

export const RAW_ITEM_SOURCE_TYPES = ["web", "social", "rss", "api"] as const;
export const RAW_ITEM_STATUSES = ["active", "duplicate", "rejected", "error"] as const;

export const rawItemSourceTypeSchema = z.enum(RAW_ITEM_SOURCE_TYPES);
export const rawItemStatusSchema = z.enum(RAW_ITEM_STATUSES);

const nullableUuidSchema = z.string().uuid().nullable().optional().default(null);
const nullableTextSchema = z.string().trim().min(1).nullable().optional().default(null);
const jsonObjectSchema = z.record(z.string(), z.unknown());

export const rawItemInputSchema = z.object({
  workspace_id: nullableUuidSchema,
  user_id: nullableUuidSchema,
  source_id: nullableUuidSchema,
  agent_run_id: z.string().uuid(),
  prompt_version: z.string().trim().min(1).max(120),
  source_type: rawItemSourceTypeSchema,
  provider: z.string().trim().min(1).max(120),
  external_id: nullableTextSchema,
  url: nullableTextSchema,
  title: nullableTextSchema,
  content: z.string().trim().min(1),
  summary: nullableTextSchema,
  language: z.string().trim().min(2).max(16).nullable().optional().default(null),
  author: nullableTextSchema,
  published_at: z.string().datetime().nullable().optional().default(null),
  collected_at: z.string().datetime().optional().default(() => new Date().toISOString()),
  raw_payload: jsonObjectSchema.default({}),
  metadata: jsonObjectSchema.default({}),
  status: rawItemStatusSchema.default("active"),
});

export const rawItemInsertSchema = rawItemInputSchema.extend({
  content_hash: z.string().trim().min(16),
  canonical_hash: z.string().trim().min(16),
  duplicate_of: z.string().uuid().nullable().optional().default(null),
  error_message: nullableTextSchema,
});

export const webRawItemInputSchema = rawItemInputSchema.extend({
  source_type: z.literal("web"),
});

export const socialRawItemInputSchema = rawItemInputSchema.extend({
  source_type: z.literal("social"),
});

export const rssRawItemInputSchema = rawItemInputSchema.extend({
  source_type: z.literal("rss"),
});

export const apiRawItemInputSchema = rawItemInputSchema.extend({
  source_type: z.literal("api"),
});

export type RawItemSourceType = z.infer<typeof rawItemSourceTypeSchema>;
export type RawItemStatus = z.infer<typeof rawItemStatusSchema>;
export type RawItemInput = z.input<typeof rawItemInputSchema>;
export type NormalizedRawItemInput = z.output<typeof rawItemInputSchema>;
export type RawItemInsertInput = z.output<typeof rawItemInsertSchema>;
