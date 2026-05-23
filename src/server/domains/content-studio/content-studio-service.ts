import "server-only";

import { z } from "zod";

import { createServerSupabase, type Tables } from "@/lib/supabase";
import {
  AppError,
  DatabaseAppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import {
  appendGeneratedContentAssetVersion,
  createGeneratedContentAsset,
  fetchUserContentAsset,
  fetchUserContentAssets,
  type ContentAssetWithLatest,
  type ContentAssetWithVersions,
} from "./content-asset-repository";
import { generateContentOutput } from "./content-generation";
import {
  CONTENT_STUDIO_GENERATION_VERSION,
  CONTENT_STUDIO_MODEL,
  CONTENT_STUDIO_PROMPT_VERSION,
  CONTENT_STUDIO_PROVIDER,
  generateContentAssetInputSchema,
  regenerateContentAssetInputSchema,
  type GenerateContentAssetInput,
} from "./content-studio.schemas";

const uuidSchema = z.string().uuid();

export type ContentStudioAsset = ContentAssetWithLatest | ContentAssetWithVersions;

export async function safeListContentAssets(input: {
  userId: string;
  limit?: number;
}): Promise<Result<ContentAssetWithLatest[], AppError>> {
  try {
    const result = await fetchUserContentAssets(input);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGenerateContentAsset(input: {
  userId: string;
  body: unknown;
}): Promise<Result<ContentAssetWithVersions, AppError>> {
  try {
    const parsed = generateContentAssetInputSchema.safeParse(input.body);
    if (!parsed.success) {
      return err(toValidationError(parsed.error, "Parametres de generation invalides"));
    }

    if (parsed.data.source_type === "opportunity") {
      return err(new ValidationAppError("Les opportunites ne sont pas encore branchees au Content Studio MVP"));
    }

    const trendResult = await fetchTrendForGeneration(parsed.data);
    if (!trendResult.ok) return err(trendResult.error);

    const generation = await generateContentOutput({
      trend: trendResult.data,
      params: parsed.data,
    });

    if (!generation.ok) {
      await emitGenerationFailed({
        userId: input.userId,
        input: parsed.data,
        error: normalizeError(generation.error),
      });
      return err(normalizeError(generation.error));
    }

    const persisted = await createGeneratedContentAsset({
      asset: {
        user_id: input.userId,
        source_type: parsed.data.source_type,
        trend_id: parsed.data.trend_id ?? null,
        opportunity_id: parsed.data.opportunity_id ?? null,
        format: parsed.data.format,
        status: "generated",
        title: generation.data.output.title,
        metadata: {
          source_snapshot: buildTrendSnapshot(trendResult.data),
          generation_flow: "source-format-preview-generate-version-history",
        },
      },
      version: {
        status: "generated",
        generation_version: CONTENT_STUDIO_GENERATION_VERSION,
        prompt_version: CONTENT_STUDIO_PROMPT_VERSION,
        input_hash: generation.data.inputHash,
        model: CONTENT_STUDIO_MODEL,
        provider: CONTENT_STUDIO_PROVIDER,
        language: parsed.data.language,
        output: generation.data.output,
        raw_output: generation.data.rawOutput,
        generation_metadata: generation.data.generationMetadata,
      },
    });

    if (!persisted.ok) return err(normalizeError(persisted.error));

    await emitContentEvent({
      name: "content.generated",
      userId: input.userId,
      asset: persisted.data,
      input: parsed.data,
      inputHash: generation.data.inputHash,
    });

    return ok(persisted.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeRegenerateContentAsset(input: {
  userId: string;
  assetId: string;
  body: unknown;
}): Promise<Result<ContentAssetWithVersions, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.assetId);
    if (!parsedId.success) {
      return err(new ValidationAppError("Content asset invalide"));
    }

    const options = regenerateContentAssetInputSchema.safeParse(input.body ?? {});
    if (!options.success) {
      return err(toValidationError(options.error, "Options de regeneration invalides"));
    }

    const assetResult = await fetchUserContentAsset({
      userId: input.userId,
      assetId: parsedId.data,
    });

    if (!assetResult.ok) return err(normalizeError(assetResult.error));
    if (!assetResult.data) return err(new NotFoundAppError("Content asset introuvable"));

    const asset = assetResult.data;
    if (asset.source_type === "opportunity") {
      return err(new ValidationAppError("Les opportunites ne sont pas encore branchees au Content Studio MVP"));
    }

    const params: GenerateContentAssetInput = {
      source_type: asset.source_type,
      trend_id: asset.trend_id ?? undefined,
      opportunity_id: asset.opportunity_id ?? undefined,
      format: asset.format,
      language: options.data.language ?? asset.latest_version?.language ?? "fr",
      tone: options.data.tone ?? readAssetOption(asset, "tone") ?? "professionnel, clair",
      audience: options.data.audience ?? readAssetOption(asset, "audience"),
      goal: options.data.goal ?? readAssetOption(asset, "goal"),
    };

    const parsedParams = generateContentAssetInputSchema.safeParse(params);
    if (!parsedParams.success) {
      return err(toValidationError(parsedParams.error, "Parametres de regeneration invalides"));
    }

    const trendResult = await fetchTrendForGeneration(parsedParams.data);
    if (!trendResult.ok) return err(trendResult.error);

    const generation = await generateContentOutput({
      trend: trendResult.data,
      params: parsedParams.data,
    });

    if (!generation.ok) {
      await emitGenerationFailed({
        userId: input.userId,
        input: parsedParams.data,
        assetId: asset.id,
        error: normalizeError(generation.error),
      });
      return err(normalizeError(generation.error));
    }

    const persisted = await appendGeneratedContentAssetVersion({
      asset,
      version: {
        status: "generated",
        generation_version: CONTENT_STUDIO_GENERATION_VERSION,
        prompt_version: CONTENT_STUDIO_PROMPT_VERSION,
        input_hash: generation.data.inputHash,
        model: CONTENT_STUDIO_MODEL,
        provider: CONTENT_STUDIO_PROVIDER,
        language: parsedParams.data.language,
        output: generation.data.output,
        raw_output: generation.data.rawOutput,
        generation_metadata: generation.data.generationMetadata,
      },
    });

    if (!persisted.ok) return err(normalizeError(persisted.error));

    await emitContentEvent({
      name: "content.regenerated",
      userId: input.userId,
      asset: persisted.data,
      input: parsedParams.data,
      inputHash: generation.data.inputHash,
    });

    return ok(persisted.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function fetchTrendForGeneration(
  input: GenerateContentAssetInput
): Promise<Result<Tables<"trends">, AppError>> {
  if (!input.trend_id) {
    return err(new ValidationAppError("trend_id est requis"));
  }

  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("trends")
      .select("*")
      .eq("id", input.trend_id)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Impossible de charger la tendance source", { cause: error.message }));
    }

    if (!data) return err(new NotFoundAppError("Tendance source introuvable"));

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function buildTrendSnapshot(trend: Tables<"trends">) {
  return {
    id: trend.id,
    title: trend.title,
    category: trend.category,
    score_pertinence: trend.score_pertinence,
    france_score: trend.france_score,
    detected_at: trend.detected_at,
  };
}

function readAssetOption(
  asset: ContentAssetWithVersions,
  key: "tone" | "audience" | "goal"
) {
  const params = asset.latest_version?.generation_metadata.generation_params;
  if (!params || typeof params !== "object" || Array.isArray(params)) return undefined;

  const value = (params as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

function toValidationError(error: z.ZodError, fallback: string) {
  return new ValidationAppError(error.issues[0]?.message ?? fallback, {
    issues: error.issues,
  });
}

async function emitContentEvent(input: {
  name: "content.generated" | "content.regenerated";
  userId: string;
  asset: ContentAssetWithVersions;
  input: GenerateContentAssetInput;
  inputHash: string;
}) {
  const context = createRequestContext({
    source: "content-studio",
    userId: input.userId,
    actorType: "user",
    actorId: input.userId,
  });

  await safeEmitEvent({
    name: input.name,
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: null,
    user_id: input.userId,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    source: context.source,
    payload: {
      content_asset_id: input.asset.id,
      latest_version_id: input.asset.latest_version_id,
      trend_id: input.input.trend_id ?? null,
      format: input.input.format,
      input_hash: input.inputHash,
    },
    metadata: {
      generation_version: CONTENT_STUDIO_GENERATION_VERSION,
      prompt_version: CONTENT_STUDIO_PROMPT_VERSION,
    },
  });
}

async function emitGenerationFailed(input: {
  userId: string;
  input: GenerateContentAssetInput;
  error: AppError;
  assetId?: string;
}) {
  const context = createRequestContext({
    source: "content-studio",
    userId: input.userId,
    actorType: "user",
    actorId: input.userId,
  });

  await safeEmitEvent({
    name: "content.generation.failed",
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: null,
    user_id: input.userId,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    source: context.source,
    payload: {
      content_asset_id: input.assetId ?? null,
      trend_id: input.input.trend_id ?? null,
      format: input.input.format,
      error_code: input.error.code,
      error_message: input.error.message,
    },
    metadata: {
      generation_version: CONTENT_STUDIO_GENERATION_VERSION,
      prompt_version: CONTENT_STUDIO_PROMPT_VERSION,
      retryable: input.error.retryable,
    },
  });
}
