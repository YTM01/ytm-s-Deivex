import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { buildGenericInputHash } from "@/server/domains/trends-v2/trend-fingerprint";
import { TRENDS_V2_SNAPSHOT_VERSION } from "@/server/domains/trends-v2/scoring-versions";
import type { SignalClusterInsertInput } from "@/server/domains/trends-v2/trend-cluster.schemas";
import type { NormalizedTrendV2SignalInput } from "@/server/domains/trends-v2/trend-cluster.schemas";
import {
  trendSnapshotInsertSchema,
  type TrendSnapshotInsertInput,
} from "@/server/domains/trends-v2/trend-snapshot.schemas";

function sourceKey(signal: NormalizedTrendV2SignalInput) {
  const metadata = signal.source_metadata;
  const url = typeof metadata.url === "string" ? metadata.url : null;
  const provider = typeof metadata.provider === "string" ? metadata.provider : null;
  const sourceName = typeof metadata.source_name === "string" ? metadata.source_name : null;
  return url ?? sourceName ?? provider ?? signal.id;
}

function chooseCategory(signals: NormalizedTrendV2SignalInput[]) {
  const counts = new Map<string, number>();
  for (const signal of signals) {
    if (!signal.category) continue;
    counts.set(signal.category, (counts.get(signal.category) ?? 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
}

export function createTrendSnapshotInput(input: {
  signal_cluster_id: string;
  cluster: SignalClusterInsertInput;
  signals: NormalizedTrendV2SignalInput[];
}): Result<TrendSnapshotInsertInput, AppError> {
  try {
    if (input.signals.length === 0) {
      return err(new ValidationAppError("At least one signal is required to create a trend snapshot"));
    }

    const sortedSignals = [...input.signals].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const sourceCount = new Set(sortedSignals.map(sourceKey)).size;
    const snapshotPayload = {
      clusterHash: input.cluster.cluster_hash,
      clusterInputHash: input.cluster.input_hash,
      signalIds: sortedSignals.map((signal) => signal.id),
      signalCount: sortedSignals.length,
      snapshotVersion: TRENDS_V2_SNAPSHOT_VERSION,
    };

    const parsed = trendSnapshotInsertSchema.safeParse({
      workspace_id: input.cluster.workspace_id,
      user_id: input.cluster.user_id,
      signal_cluster_id: input.signal_cluster_id,
      snapshot_version: TRENDS_V2_SNAPSHOT_VERSION,
      input_hash: buildGenericInputHash(TRENDS_V2_SNAPSHOT_VERSION, snapshotPayload),
      title: input.cluster.title,
      summary: input.cluster.summary ?? sortedSignals[0].summary,
      category: chooseCategory(sortedSignals),
      signal_count: sortedSignals.length,
      source_count: sourceCount,
      first_seen_at: sortedSignals[0].created_at,
      last_seen_at: sortedSignals[sortedSignals.length - 1].created_at,
      status: "active",
      metadata: {
        clusterHash: input.cluster.cluster_hash,
        clusterInputHash: input.cluster.input_hash,
        signalIds: sortedSignals.map((signal) => signal.id),
        deterministic: true,
      },
    });

    if (!parsed.success) {
      return err(
        new ValidationAppError("Invalid Trends V2 snapshot input", {
          issues: parsed.error.issues,
        })
      );
    }

    return ok(parsed.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateTrendSnapshotInput(input: {
  signal_cluster_id: string;
  cluster: SignalClusterInsertInput;
  signals: NormalizedTrendV2SignalInput[];
}): Promise<Result<TrendSnapshotInsertInput, AppError>> {
  try {
    return createTrendSnapshotInput(input);
  } catch (error) {
    return err(normalizeError(error));
  }
}
