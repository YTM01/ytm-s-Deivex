import "server-only";

import OpenAI from "openai";
import { createHash } from "node:crypto";

import { parseAiJson } from "@/lib/ai-json";
import { ExternalServiceAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { Tables } from "@/lib/supabase";
import { buildContentStudioPrompt } from "./content-studio-prompts";
import {
  CONTENT_STUDIO_GENERATION_VERSION,
  CONTENT_STUDIO_MODEL,
  CONTENT_STUDIO_PROMPT_VERSION,
  CONTENT_STUDIO_PROVIDER,
  contentAssetOutputSchema,
  type ContentAssetOutput,
  type GenerateContentAssetInput,
} from "./content-studio.schemas";

let client: OpenAI | null = null;

function getClient() {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ExternalServiceAppError("Missing OPENAI_API_KEY");
    }
    client = new OpenAI({ apiKey });
  }

  return client;
}

export function buildContentInputHash(input: {
  trend: Tables<"trends">;
  params: GenerateContentAssetInput;
}) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        prompt_version: CONTENT_STUDIO_PROMPT_VERSION,
        generation_version: CONTENT_STUDIO_GENERATION_VERSION,
        trend_id: input.trend.id,
        trend_updated_at: input.trend.created_at,
        params: input.params,
      })
    )
    .digest("hex");
}

export async function generateContentOutput(input: {
  trend: Tables<"trends">;
  params: GenerateContentAssetInput;
}): Promise<
  Result<
    {
      output: ContentAssetOutput;
      rawOutput: string;
      inputHash: string;
      generationMetadata: Record<string, unknown>;
    },
    Error
  >
> {
  const start = Date.now();

  try {
    const { system, user } = buildContentStudioPrompt(input);
    const response = await getClient().responses.create({
      model: CONTENT_STUDIO_MODEL,
      max_output_tokens: 2400,
      input: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      text: { format: { type: "json_object" } },
    });

    const text = response.output_text;
    if (!text) {
      return err(new ExternalServiceAppError("Unexpected empty OpenAI response"));
    }

    const parsedJson = parseAiJson<unknown>(text, "Content Studio response");
    const parsedOutput = contentAssetOutputSchema.safeParse(parsedJson);

    if (!parsedOutput.success) {
      return err(normalizeError(parsedOutput.error));
    }

    return ok({
      output: parsedOutput.data,
      rawOutput: text,
      inputHash: buildContentInputHash(input),
      generationMetadata: {
        token_usage: {
          input_tokens: response.usage?.input_tokens ?? 0,
          output_tokens: response.usage?.output_tokens ?? 0,
        },
        latency_ms: Date.now() - start,
        stop_reason: response.status,
        provider_response_id: response.id,
        generation_params: {
          model: CONTENT_STUDIO_MODEL,
          provider: CONTENT_STUDIO_PROVIDER,
          temperature: null,
          max_tokens: 2400,
          prompt_version: CONTENT_STUDIO_PROMPT_VERSION,
          generation_version: CONTENT_STUDIO_GENERATION_VERSION,
          format: input.params.format,
          language: input.params.language,
          tone: input.params.tone,
          audience: input.params.audience ?? null,
          goal: input.params.goal ?? null,
        },
      },
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}
