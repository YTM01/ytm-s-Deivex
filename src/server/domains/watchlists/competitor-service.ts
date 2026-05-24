import "server-only";

import { z } from "zod";

import {
  AppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  archiveCompetitor,
  createCompetitor,
  fetchUserCompetitor,
  fetchUserCompetitors,
  updateCompetitor,
} from "./watchlist-repository";
import {
  createCompetitorSchema,
  updateCompetitorSchema,
} from "./watchlist.schemas";
import { emitWatchlistEvent } from "./watchlist-service";

const uuidSchema = z.string().uuid();

export async function safeListCompetitors(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await fetchUserCompetitors(input.userId);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateCompetitor(input: {
  userId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsed = createCompetitorSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Concurrent invalide"));

    const result = await createCompetitor({
      competitor: {
        user_id: input.userId,
        name: parsed.data.name,
        website_url: parsed.data.website_url ?? null,
        description: parsed.data.description ?? null,
        category: parsed.data.category ?? null,
        metadata: parsed.data.metadata,
      },
      sources: parsed.data.sources.map((source) => ({
        source_url: source.source_url,
        source_type: source.source_type,
        label: source.label ?? null,
      })),
    });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "competitor.created",
      userId: input.userId,
      payload: { competitor_id: result.data.id, name: result.data.name },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateCompetitor(input: {
  userId: string;
  competitorId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.competitorId);
    if (!parsedId.success) return err(new ValidationAppError("Concurrent invalide"));

    const parsed = updateCompetitorSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Mise a jour concurrent invalide"));

    const existing = await fetchUserCompetitor({ userId: input.userId, competitorId: parsedId.data });
    if (!existing.ok) return err(normalizeError(existing.error));
    if (!existing.data) return err(new NotFoundAppError("Concurrent introuvable"));

    const result = await updateCompetitor({
      userId: input.userId,
      competitorId: parsedId.data,
      patch: parsed.data,
    });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "competitor.updated",
      userId: input.userId,
      payload: { competitor_id: result.data.id, status: result.data.status },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveCompetitor(input: {
  userId: string;
  competitorId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.competitorId);
    if (!parsedId.success) return err(new ValidationAppError("Concurrent invalide"));

    const result = await archiveCompetitor({ userId: input.userId, competitorId: parsedId.data });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "competitor.updated",
      userId: input.userId,
      payload: { competitor_id: result.data.id, status: "archived" },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function toValidationError(error: z.ZodError, fallback: string) {
  return new ValidationAppError(error.issues[0]?.message ?? fallback, {
    issues: error.issues,
  });
}
