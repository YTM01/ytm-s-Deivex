import "server-only";

import { z } from "zod";

export const CONTENT_STUDIO_PROMPT_VERSION = "content-studio-prompt:v1";
export const CONTENT_STUDIO_GENERATION_VERSION = "content-studio-generation:v1";
export const CONTENT_STUDIO_PROVIDER = "anthropic";
export const CONTENT_STUDIO_MODEL = "claude-sonnet-4-20250514";

export const contentAssetSourceTypeSchema = z.enum(["trend", "opportunity"]);

export const contentFormatSchema = z.enum([
  "linkedin_post",
  "x_thread",
  "hooks",
  "summary",
  "script",
  "cta",
]);

export const contentAssetStatusSchema = z.enum([
  "draft",
  "generated",
  "failed",
  "archived",
]);

export const contentAssetVersionStatusSchema = z.enum([
  "pending",
  "generated",
  "failed",
]);

export const generationOptionsSchema = z.object({
  language: z.string().trim().min(2).max(12).default("fr"),
  tone: z.string().trim().min(2).max(80).default("professionnel, clair"),
  audience: z.string().trim().max(160).optional(),
  goal: z.string().trim().max(180).optional(),
});

export const generateContentAssetInputSchema = generationOptionsSchema
  .extend({
    source_type: contentAssetSourceTypeSchema.default("trend"),
    trend_id: z.string().uuid().optional(),
    opportunity_id: z.string().uuid().optional(),
    format: contentFormatSchema,
  })
  .superRefine((value, ctx) => {
    if (value.source_type === "trend" && !value.trend_id) {
      ctx.addIssue({
        code: "custom",
        path: ["trend_id"],
        message: "trend_id is required for trend content generation",
      });
    }

    if (value.source_type === "opportunity" && !value.opportunity_id) {
      ctx.addIssue({
        code: "custom",
        path: ["opportunity_id"],
        message: "opportunity_id is required for opportunity content generation",
      });
    }
  });

export const regenerateContentAssetInputSchema = generationOptionsSchema.partial();

const titleSchema = z.string().trim().min(3).max(120);
const shortTextSchema = z.string().trim().min(3).max(280);
const mediumTextSchema = z.string().trim().min(10).max(2400);

export const linkedInPostOutputSchema = z.object({
  format: z.literal("linkedin_post"),
  title: titleSchema,
  hook: shortTextSchema,
  body: mediumTextSchema,
  cta: shortTextSchema,
  hashtags: z.array(z.string().trim().min(2).max(40)).min(2).max(8),
});

export const xThreadOutputSchema = z.object({
  format: z.literal("x_thread"),
  title: titleSchema,
  tweets: z
    .array(
      z.object({
        position: z.number().int().positive(),
        text: z.string().trim().min(5).max(280),
      })
    )
    .min(3)
    .max(8),
  cta: shortTextSchema,
});

export const hooksOutputSchema = z.object({
  format: z.literal("hooks"),
  title: titleSchema,
  hooks: z
    .array(
      z.object({
        text: shortTextSchema,
        angle: z.string().trim().min(3).max(120),
        score: z.number().int().min(0).max(100),
      })
    )
    .min(5)
    .max(12),
  recommended_hook: shortTextSchema,
});

export const summaryOutputSchema = z.object({
  format: z.literal("summary"),
  title: titleSchema,
  summary: z.string().trim().min(20).max(900),
  key_takeaways: z.array(z.string().trim().min(5).max(180)).min(3).max(6),
  angle: z.string().trim().min(5).max(180),
});

export const scriptOutputSchema = z.object({
  format: z.literal("script"),
  title: titleSchema,
  hook: shortTextSchema,
  scenes: z
    .array(
      z.object({
        position: z.number().int().positive(),
        narration: z.string().trim().min(10).max(600),
        visual_hint: z.string().trim().min(3).max(180),
      })
    )
    .min(3)
    .max(8),
  cta: shortTextSchema,
});

export const ctaOutputSchema = z.object({
  format: z.literal("cta"),
  title: titleSchema,
  ctas: z
    .array(
      z.object({
        text: shortTextSchema,
        intent: z.string().trim().min(3).max(80),
        channel: z.string().trim().min(2).max(40),
      })
    )
    .min(5)
    .max(12),
  recommended_cta: shortTextSchema,
});

export const contentAssetOutputSchema = z.discriminatedUnion("format", [
  linkedInPostOutputSchema,
  xThreadOutputSchema,
  hooksOutputSchema,
  summaryOutputSchema,
  scriptOutputSchema,
  ctaOutputSchema,
]);

export type ContentAssetSourceType = z.infer<typeof contentAssetSourceTypeSchema>;
export type ContentFormat = z.infer<typeof contentFormatSchema>;
export type ContentAssetStatus = z.infer<typeof contentAssetStatusSchema>;
export type ContentAssetVersionStatus = z.infer<
  typeof contentAssetVersionStatusSchema
>;
export type GenerateContentAssetInput = z.infer<
  typeof generateContentAssetInputSchema
>;
export type RegenerateContentAssetInput = z.infer<
  typeof regenerateContentAssetInputSchema
>;
export type ContentAssetOutput = z.infer<typeof contentAssetOutputSchema>;
