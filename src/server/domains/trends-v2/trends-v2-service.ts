import "server-only";

import { normalizeError, type AppError } from "@/server/core/errors";
import { logger } from "@/server/core/logger";
import { createRequestContext, type RequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import { safeCreateClusteringDecision } from "@/server/domains/trends-v2/trend-clustering";
import {
  persistSignalCluster,
  persistSignalClusterMemberships,
  type SignalClusterPersistResult,
  type SignalClusterMembershipRow,
} from "@/server/domains/trends-v2/trend-cluster-repository";
import type {
  NormalizedTrendV2SignalInput,
  SignalClusterMembershipInsertInput,
  TrendV2SignalInput,
} from "@/server/domains/trends-v2/trend-cluster.schemas";
import { trendV2SignalInputSchema } from "@/server/domains/trends-v2/trend-cluster.schemas";
import { safeCreateTrendSnapshotInput } from "@/server/domains/trends-v2/trend-snapshot";
import {
  persistTrendSnapshot,
  type TrendSnapshotPersistResult,
} from "@/server/domains/trends-v2/trend-snapshot-repository";
import { safeCalculateTrendScores } from "@/server/domains/trends-v2/trend-scoring";
import { persistTrendScores, type TrendScoreRow } from "@/server/domains/trends-v2/trend-score-repository";
import { safeCreateTrendLifecycleEvent } from "@/server/domains/trends-v2/trend-lifecycle";
import {
  persistTrendLifecycleEvent,
  type TrendLifecycleEventRow,
} from "@/server/domains/trends-v2/trend-lifecycle-repository";

export type TrendsV2ServiceContext = Partial<RequestContext>;

export type TrendsV2FoundationResult = {
  cluster: SignalClusterPersistResult;
  memberships: SignalClusterMembershipRow[];
  snapshot: TrendSnapshotPersistResult;
  scores: TrendScoreRow[];
  lifecycle_event: TrendLifecycleEventRow | null;
};

function createTrendsV2Context(input?: TrendsV2ServiceContext) {
  return createRequestContext({
    ...input,
    source: input?.source ?? "trends-v2.foundation",
  });
}

function normalizeSignals(signals: TrendV2SignalInput[]): Result<NormalizedTrendV2SignalInput[], AppError> {
  try {
    const normalized: NormalizedTrendV2SignalInput[] = [];
    for (const signal of signals) {
      const parsed = trendV2SignalInputSchema.safeParse(signal);
      if (!parsed.success) {
        return err(normalizeError(new Error("Invalid Trends V2 signal input")));
      }
      normalized.push(parsed.data);
    }
    return ok(normalized);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function emitTrendsV2Event(input: {
  name: "trend_v2.cluster.created" | "trend_v2.snapshot.created" | "trend_v2.scored";
  context: RequestContext;
  workspace_id: string | null;
  user_id: string | null;
  payload: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}) {
  await safeEmitEvent({
    name: input.name,
    actor_type: input.context.actorType,
    actor_id: input.context.actorId ?? null,
    correlation_id: input.context.correlationId,
    causation_id: input.context.causationId ?? null,
    workspace_id: input.workspace_id,
    user_id: input.user_id,
    source: input.context.source,
    payload: input.payload,
    metadata: {
      passive: true,
      deterministic: true,
      ...input.metadata,
    },
  });
}

export async function safeRunTrendsV2Foundation(
  signals: TrendV2SignalInput[],
  contextInput?: TrendsV2ServiceContext
): Promise<Result<TrendsV2FoundationResult, AppError>> {
  const context = createTrendsV2Context(contextInput);

  try {
    const normalizedSignals = normalizeSignals(signals);
    if (!normalizedSignals.ok) {
      logger.warn("Trends V2 signal normalization failed without throwing", {
        domain: "trends-v2",
        operation: "safeRunTrendsV2Foundation",
        correlationId: context.correlationId,
        metadata: {
          errorCode: normalizedSignals.error.code,
          errorMessage: normalizedSignals.error.message,
        },
      });
      return err(normalizedSignals.error);
    }

    const clustering = await safeCreateClusteringDecision(normalizedSignals.data);
    if (!clustering.ok) return err(clustering.error);

    const cluster = await persistSignalCluster(clustering.data.cluster);
    if (!cluster.ok) return err(cluster.error);

    const membershipsToPersist: SignalClusterMembershipInsertInput[] = clustering.data.memberships.map(
      (membership) => ({
        ...membership,
        signal_cluster_id: cluster.data.record.id,
      })
    );
    const memberships = await persistSignalClusterMemberships(membershipsToPersist);
    if (!memberships.ok) return err(memberships.error);

    await emitTrendsV2Event({
      name: "trend_v2.cluster.created",
      context,
      workspace_id: cluster.data.record.workspace_id,
      user_id: cluster.data.record.user_id,
      payload: {
        signal_cluster_id: cluster.data.record.id,
        cluster_hash: cluster.data.record.cluster_hash,
        input_hash: cluster.data.record.input_hash,
        created: cluster.data.created,
        duplicate: cluster.data.duplicate,
      },
      metadata: {
        signalCount: cluster.data.record.signal_count,
      },
    });

    const snapshotInput = await safeCreateTrendSnapshotInput({
      signal_cluster_id: cluster.data.record.id,
      cluster: clustering.data.cluster,
      signals: normalizedSignals.data,
    });
    if (!snapshotInput.ok) return err(snapshotInput.error);

    const snapshot = await persistTrendSnapshot(snapshotInput.data);
    if (!snapshot.ok) return err(snapshot.error);

    await emitTrendsV2Event({
      name: "trend_v2.snapshot.created",
      context,
      workspace_id: snapshot.data.record.workspace_id,
      user_id: snapshot.data.record.user_id,
      payload: {
        trend_snapshot_id: snapshot.data.record.id,
        signal_cluster_id: snapshot.data.record.signal_cluster_id,
        input_hash: snapshot.data.record.input_hash,
        created: snapshot.data.created,
        duplicate: snapshot.data.duplicate,
      },
      metadata: {
        signalCount: snapshot.data.record.signal_count,
        sourceCount: snapshot.data.record.source_count,
      },
    });

    const scoresInput = await safeCalculateTrendScores({
      snapshot_id: snapshot.data.record.id,
      snapshot: snapshotInput.data,
      signals: normalizedSignals.data,
    });
    if (!scoresInput.ok) return err(scoresInput.error);

    const scores = await persistTrendScores(scoresInput.data);
    if (!scores.ok) return err(scores.error);

    await emitTrendsV2Event({
      name: "trend_v2.scored",
      context,
      workspace_id: snapshot.data.record.workspace_id,
      user_id: snapshot.data.record.user_id,
      payload: {
        trend_snapshot_id: snapshot.data.record.id,
        score_count: scores.data.length,
        score_versions: [...new Set(scores.data.map((score) => score.score_version))],
      },
      metadata: {
        scoreNames: scores.data.map((score) => score.score_name),
      },
    });

    let lifecycleEvent: TrendLifecycleEventRow | null = null;
    const lifecycleInput = await safeCreateTrendLifecycleEvent({
      snapshot: snapshot.data.record,
      event_type: snapshot.data.created ? "created" : "scored",
      from_status: null,
      to_status: snapshot.data.record.status,
      reason: snapshot.data.created ? "snapshot_created" : "snapshot_reused_and_scored",
      metadata: {
        scoreCount: scores.data.length,
      },
    });

    if (lifecycleInput.ok) {
      const persistedLifecycle = await persistTrendLifecycleEvent(lifecycleInput.data);
      lifecycleEvent = persistedLifecycle.ok ? persistedLifecycle.data : null;
    }

    return ok({
      cluster: cluster.data,
      memberships: memberships.data,
      snapshot: snapshot.data,
      scores: scores.data,
      lifecycle_event: lifecycleEvent,
    });
  } catch (error) {
    const normalized = normalizeError(error);

    logger.warn("Trends V2 foundation failed without throwing", {
      domain: "trends-v2",
      operation: "safeRunTrendsV2Foundation",
      correlationId: context.correlationId,
      workspaceId: context.workspaceId,
      userId: context.userId,
      metadata: {
        errorCode: normalized.code,
        errorMessage: normalized.message,
      },
    });

    return err(normalized);
  }
}
