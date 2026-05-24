import "server-only";

import { z } from "zod";

import {
  AppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
} from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { detectSnapshotChange } from "./change-detector";
import { normalizeSnapshotInput } from "./snapshot-normalizer";
import { stableHash } from "./watchlist-hashing";
import {
  createCompetitorChange,
  createCompetitorSnapshot,
  createCompetitorSource,
  createMonitoringJob,
  createMonitoringRun,
  fetchCompetitorSource,
  fetchCompetitorSources,
  fetchCompetitorChanges,
  fetchLatestSnapshots,
  fetchMonitoringRuns,
  fetchSnapshot,
  fetchUserCompetitor,
  fetchUserWatchlist,
  updateMonitoringRun,
} from "./watchlist-repository";
import {
  createSnapshotSchema,
  detectChangesSchema,
  monitorWatchlistSchema,
} from "./watchlist.schemas";
import { emitWatchlistEvent } from "./watchlist-service";

const uuidSchema = z.string().uuid();

export async function safeMonitorWatchlist(input: {
  userId: string;
  watchlistId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedId = uuidSchema.safeParse(input.watchlistId);
    if (!parsedId.success) return err(new ValidationAppError("Watchlist invalide"));

    const parsed = monitorWatchlistSchema.safeParse(input.body ?? {});
    if (!parsed.success) return err(toValidationError(parsed.error, "Monitoring invalide"));

    const watchlist = await fetchUserWatchlist({ userId: input.userId, watchlistId: parsedId.data });
    if (!watchlist.ok) return err(normalizeError(watchlist.error));
    if (!watchlist.data) return err(new NotFoundAppError("Watchlist introuvable"));

    const inputHash = stableHash(
      { watchlistId: parsedId.data, options: parsed.data },
      "watchlist-monitor-input:v1"
    );
    const job = await createMonitoringJob({
      user_id: input.userId,
      watchlist_id: parsedId.data,
      job_type: "manual_monitor",
      status: "completed",
      input_hash: inputHash,
      job_lock_key: `watchlist:${parsedId.data}:${inputHash}`,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      execution_metadata: parsed.data.metadata,
      result_summary: {
        mode: "passive",
        dry_run: parsed.data.dry_run,
        message: "Manual passive monitoring recorded; no worker or scraping was started.",
      },
    });
    if (!job.ok) return err(normalizeError(job.error));

    const run = await createMonitoringRun({
      user_id: input.userId,
      monitoring_job_id: job.data.id,
      watchlist_id: parsedId.data,
      run_type: "manual_monitor",
      status: "completed",
      triggered_by: "user",
      idempotency_key: `watchlist-monitor:${parsedId.data}:${inputHash}`,
      input_hash: inputHash,
      execution_metadata: parsed.data.metadata,
      result_summary: job.data.result_summary,
      completed_at: new Date().toISOString(),
      duration_ms: 0,
    });
    if (!run.ok) return err(normalizeError(run.error));

    await emitWatchlistEvent({
      name: "watchlist.monitored",
      userId: input.userId,
      payload: {
        watchlist_id: parsedId.data,
        monitoring_job_id: job.data.id,
        monitoring_run_id: run.data.id,
        mode: "passive",
      },
    });

    return ok({ job: job.data, run: run.data });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateCompetitorSnapshot(input: {
  userId: string;
  competitorId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedCompetitorId = uuidSchema.safeParse(input.competitorId);
    if (!parsedCompetitorId.success) return err(new ValidationAppError("Concurrent invalide"));

    const parsed = createSnapshotSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error, "Snapshot invalide"));

    const competitor = await fetchUserCompetitor({
      userId: input.userId,
      competitorId: parsedCompetitorId.data,
    });
    if (!competitor.ok) return err(normalizeError(competitor.error));
    if (!competitor.data) return err(new NotFoundAppError("Concurrent introuvable"));

    const source = await resolveCompetitorSource({
      userId: input.userId,
      competitorId: parsedCompetitorId.data,
      body: parsed.data,
    });
    if (!source.ok) return err(normalizeError(source.error));
    if (!source.data) return err(new NotFoundAppError("Source concurrent introuvable"));

    const normalized = normalizeSnapshotInput(parsed.data);
    if (!normalized.ok) return err(normalizeError(normalized.error));

    const run = await createMonitoringRun({
      user_id: input.userId,
      competitor_id: parsedCompetitorId.data,
      run_type: "snapshot",
      status: "running",
      triggered_by: "user",
      idempotency_key: `snapshot:${source.data.id}:${normalized.data.input_hash}`,
      input_hash: normalized.data.input_hash,
      execution_metadata: { source_url: source.data.source_url },
    });
    if (!run.ok) return err(normalizeError(run.error));

    const snapshot = await createCompetitorSnapshot({
      user_id: input.userId,
      workspace_id: competitor.data.workspace_id,
      competitor_id: parsedCompetitorId.data,
      competitor_source_id: source.data.id,
      monitoring_run_id: run.data.id,
      snapshot_version: normalized.data.snapshot_version,
      capture_version: normalized.data.capture_version,
      input_hash: normalized.data.input_hash,
      content_hash: normalized.data.content_hash,
      normalized_hash: normalized.data.normalized_hash,
      title: normalized.data.title,
      summary: normalized.data.summary,
      raw_content: normalized.data.raw_content,
      normalized_content: normalized.data.normalized_content,
      source_metadata: normalized.data.source_metadata,
      http_metadata: normalized.data.http_metadata,
      capture_status: "captured",
    });
    if (!snapshot.ok) return err(normalizeError(snapshot.error));

    const completed = await updateMonitoringRun({
      runId: run.data.id,
      patch: {
        status: "completed",
        completed_at: new Date().toISOString(),
        duration_ms: elapsed(run.data.started_at),
        result_summary: {
          snapshot_id: snapshot.data.id,
          competitor_source_id: source.data.id,
          content_hash: snapshot.data.content_hash,
        },
      },
    });
    if (!completed.ok) return err(normalizeError(completed.error));

    await emitWatchlistEvent({
      name: "competitor.snapshot.created",
      userId: input.userId,
      payload: {
        competitor_id: parsedCompetitorId.data,
        competitor_source_id: source.data.id,
        snapshot_id: snapshot.data.id,
        input_hash: snapshot.data.input_hash,
      },
    });

    return ok({ snapshot: snapshot.data, run: completed.data });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeDetectCompetitorChanges(input: {
  userId: string;
  competitorId: string;
  body: unknown;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedCompetitorId = uuidSchema.safeParse(input.competitorId);
    if (!parsedCompetitorId.success) return err(new ValidationAppError("Concurrent invalide"));

    const parsed = detectChangesSchema.safeParse(input.body ?? {});
    if (!parsed.success) return err(toValidationError(parsed.error, "Detection invalide"));

    const competitor = await fetchUserCompetitor({
      userId: input.userId,
      competitorId: parsedCompetitorId.data,
    });
    if (!competitor.ok) return err(normalizeError(competitor.error));
    if (!competitor.data) return err(new NotFoundAppError("Concurrent introuvable"));

    const snapshots = parsed.data.current_snapshot_id
      ? await resolveSnapshotsFromCurrent({
          userId: input.userId,
          competitorId: parsedCompetitorId.data,
          snapshotId: parsed.data.current_snapshot_id,
        })
      : await fetchLatestSnapshots({
          userId: input.userId,
          competitorId: parsedCompetitorId.data,
          competitorSourceId: parsed.data.competitor_source_id,
          limit: 2,
        });
    if (!snapshots.ok) return err(normalizeError(snapshots.error));

    const [current, previous] = snapshots.data;
    if (!current) {
      return ok({ status: "suppressed", reason: "no_snapshot_available", change: null });
    }

    const inputHash = stableHash(
      { current: current.id, previous: previous?.id ?? null },
      "competitor-change-run:v1"
    );
    const run = await createMonitoringRun({
      user_id: input.userId,
      competitor_id: parsedCompetitorId.data,
      run_type: "change_detection",
      status: "running",
      triggered_by: "user",
      idempotency_key: `change-detection:${parsedCompetitorId.data}:${inputHash}`,
      input_hash: inputHash,
      execution_metadata: parsed.data.metadata,
    });
    if (!run.ok) return err(normalizeError(run.error));

    const detected = detectSnapshotChange({ previous: previous ?? null, current });
    if (!detected.ok) return err(normalizeError(detected.error));
    if (!detected.data) {
      const completed = await updateMonitoringRun({
        runId: run.data.id,
        patch: {
          status: "completed",
          completed_at: new Date().toISOString(),
          duration_ms: elapsed(run.data.started_at),
          result_summary: { status: "suppressed", reason: "no_material_change" },
        },
      });
      if (!completed.ok) return err(normalizeError(completed.error));
      return ok({ status: "suppressed", reason: "no_material_change", run: completed.data });
    }

    const change = await createCompetitorChange({
      user_id: input.userId,
      workspace_id: competitor.data.workspace_id,
      competitor_id: parsedCompetitorId.data,
      competitor_source_id: current.competitor_source_id,
      previous_snapshot_id: previous?.id ?? null,
      current_snapshot_id: current.id,
      ...detected.data,
      metadata: parsed.data.metadata,
    });
    if (!change.ok) return err(normalizeError(change.error));

    const completed = await updateMonitoringRun({
      runId: run.data.id,
      patch: {
        status: "completed",
        completed_at: new Date().toISOString(),
        duration_ms: elapsed(run.data.started_at),
        result_summary: {
          status: change.data ? "success" : "duplicate",
          change_id: change.data?.id ?? null,
          change_hash: detected.data.change_hash,
        },
      },
    });
    if (!completed.ok) return err(normalizeError(completed.error));

    if (change.data) {
      await emitWatchlistEvent({
        name: "competitor.change.detected",
        userId: input.userId,
        payload: {
          competitor_id: parsedCompetitorId.data,
          change_id: change.data.id,
          severity: change.data.severity,
          change_type: change.data.change_type,
        },
      });
    }

    return ok({
      status: change.data ? "success" : "suppressed",
      reason: change.data ? null : "duplicate_change",
      change: change.data,
      run: completed.data,
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeListMonitoringRuns(input: {
  userId: string;
}): Promise<Result<unknown, AppError>> {
  try {
    const runs = await fetchMonitoringRuns({ userId: input.userId });
    if (!runs.ok) return err(normalizeError(runs.error));
    return ok(runs.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeListCompetitorChanges(input: {
  userId: string;
  competitorId?: string | null;
}): Promise<Result<unknown, AppError>> {
  try {
    const parsedCompetitorId = input.competitorId
      ? uuidSchema.safeParse(input.competitorId)
      : null;
    if (parsedCompetitorId && !parsedCompetitorId.success) {
      return err(new ValidationAppError("Concurrent invalide"));
    }

    const changes = await fetchCompetitorChanges({
      userId: input.userId,
      competitorId: parsedCompetitorId?.data,
    });
    if (!changes.ok) return err(normalizeError(changes.error));
    return ok(changes.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function resolveCompetitorSource(input: {
  userId: string;
  competitorId: string;
  body: { competitor_source_id?: string; source_url?: string; source_type: string };
}) {
  if (input.body.competitor_source_id) {
    const source = await fetchCompetitorSource({
      userId: input.userId,
      competitorSourceId: input.body.competitor_source_id,
    });
    if (!source.ok) return source;
    if (!source.data) return err(new NotFoundAppError("Source concurrent introuvable"));
    return source;
  }

  const existing = await fetchCompetitorSources({
    userId: input.userId,
    competitorId: input.competitorId,
  });
  if (!existing.ok) return existing;

  const matched = existing.data.find((source) => source.source_url === input.body.source_url);
  if (matched) return ok(matched);

  if (!input.body.source_url) return err(new ValidationAppError("source_url est requis"));

  return createCompetitorSource({
    user_id: input.userId,
    competitor_id: input.competitorId,
    source_url: input.body.source_url,
    source_type: input.body.source_type as never,
  });
}

async function resolveSnapshotsFromCurrent(input: {
  userId: string;
  competitorId: string;
  snapshotId: string;
}) {
  const current = await fetchSnapshot({ userId: input.userId, snapshotId: input.snapshotId });
  if (!current.ok) return current;
  if (!current.data) return err(new NotFoundAppError("Snapshot introuvable"));

  const latest = await fetchLatestSnapshots({
    userId: input.userId,
    competitorId: input.competitorId,
    competitorSourceId: current.data.competitor_source_id,
    limit: 10,
  });
  if (!latest.ok) return latest;

  const previous = latest.data.find((snapshot) => snapshot.id !== current.data?.id) ?? null;
  return ok([current.data, previous].filter(Boolean));
}

function elapsed(startedAt: string) {
  return Math.max(0, Date.now() - new Date(startedAt).getTime());
}

function toValidationError(error: z.ZodError, fallback: string) {
  return new ValidationAppError(error.issues[0]?.message ?? fallback, {
    issues: error.issues,
  });
}
