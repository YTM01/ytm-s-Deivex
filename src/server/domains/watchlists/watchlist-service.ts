import "server-only";

import { z } from "zod";

import {
  AppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import {
  archiveWatchlist,
  createWatchlist,
  fetchUserWatchlist,
  fetchUserWatchlists,
  updateWatchlist,
} from "./watchlist-repository";
import {
  createWatchlistSchema,
  updateWatchlistSchema,
} from "./watchlist.schemas";

const uuidSchema = z.string().uuid();

export async function safeListWatchlists(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const result = await fetchUserWatchlists(input.userId);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateWatchlist(input: {
  userId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsed = createWatchlistSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Watchlist invalide"));

    const result = await createWatchlist({
      watchlist: {
        user_id: input.userId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        visibility: parsed.data.visibility,
        metadata: parsed.data.metadata,
      },
      keywords: parsed.data.keywords.map((keyword) => ({ keyword })),
      sources: parsed.data.sources.map((source) => ({
        source_url: source.source_url,
        source_type: source.source_type,
        label: source.label ?? null,
      })),
      competitorIds: parsed.data.competitor_ids,
    });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "watchlist.created",
      userId: input.userId,
      payload: { watchlist_id: result.data.id, name: result.data.name },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateWatchlist(input: {
  userId: string;
  watchlistId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.watchlistId);
    if (!parsedId.success) return err(new ValidationAppError("Watchlist invalide"));

    const parsed = updateWatchlistSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Mise a jour watchlist invalide"));

    const existing = await fetchUserWatchlist({ userId: input.userId, watchlistId: parsedId.data });
    if (!existing.ok) return err(normalizeError(existing.error));
    if (!existing.data) return err(new NotFoundAppError("Watchlist introuvable"));

    const result = await updateWatchlist({
      userId: input.userId,
      watchlistId: parsedId.data,
      patch: parsed.data,
    });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "watchlist.updated",
      userId: input.userId,
      payload: { watchlist_id: result.data.id, status: result.data.status },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveWatchlist(input: {
  userId: string;
  watchlistId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.watchlistId);
    if (!parsedId.success) return err(new ValidationAppError("Watchlist invalide"));

    const result = await archiveWatchlist({ userId: input.userId, watchlistId: parsedId.data });
    if (!result.ok) return err(normalizeError(result.error));

    await emitWatchlistEvent({
      name: "watchlist.updated",
      userId: input.userId,
      payload: { watchlist_id: result.data.id, status: "archived" },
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

export async function emitWatchlistEvent(input: {
  name:
    | "watchlist.created"
    | "watchlist.updated"
    | "watchlist.monitored"
    | "competitor.created"
    | "competitor.updated"
    | "competitor.snapshot.created"
    | "competitor.change.detected"
    | "competitive_research.generated"
    | "competitive_research.generation.failed";
  userId: string;
  payload: Record<string, unknown>;
}) {
  const context = createRequestContext({
    source: "watchlists",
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
    payload: input.payload,
    metadata: {},
  });
}
