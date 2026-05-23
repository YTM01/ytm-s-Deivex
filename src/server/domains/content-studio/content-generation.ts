import "server-only";

import Anthropic from "@anthropic-ai/sdk";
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

let client: Anthropic | null = null;

function getClient() {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new ExternalServiceAppError("Missing ANTHROPIC_API_KEY");
    }
    client = new Anthropic({ apiKey });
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
    const response = await getClient().messages.create({
      model: CONTENT_STUDIO_MODEL,
      max_tokens: 2400,
      temperature: 0.2,
      system,
      messages: [{ role: "user", content: user }],
    });

    const block = response.content[0];
    if (block.type !== "text") {
      return err(new ExternalServiceAppError(`Unexpected response type: ${block.type}`));
    }

    const parsedJson = parseAiJson<unknown>(block.text, "Content Studio response");
    const parsedOutput = contentAssetOutputSchema.safeParse(parsedJson);

    if (!parsedOutput.success) {
      return err(normalizeError(parsedOutput.error));
    }

    return ok({
      output: parsedOutput.data,
      rawOutput: block.text,
      inputHash: buildContentInputHash(input),
      generationMetadata: {
        token_usage: {
          input_tokens: response.usage.input_tokens,
          output_tokens: response.usage.output_tokens,
        },
        latency_ms: Date.now() - start,
        stop_reason: response.stop_reason,
        provider_response_id: response.id,
        generation_params: {
          model: CONTENT_STUDIO_MODEL,
          provider: CONTENT_STUDIO_PROVIDER,
          temperature: 0.2,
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
