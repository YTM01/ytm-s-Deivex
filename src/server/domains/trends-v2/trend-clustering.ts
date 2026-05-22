import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  buildClusterHash,
  buildClusterInputHash,
  buildClusterKey,
  buildGenericInputHash,
  extractTokenSet,
} from "@/server/domains/trends-v2/trend-fingerprint";
import {
  clusteringDecisionSchema,
  trendV2SignalInputSchema,
  type ClusteringDecision,
  type NormalizedTrendV2SignalInput,
  type TrendV2SignalInput,
} from "@/server/domains/trends-v2/trend-cluster.schemas";
import { TRENDS_V2_CLUSTERING_VERSION } from "@/server/domains/trends-v2/scoring-versions";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function jaccardScore(left: string[], right: string[]) {
  const a = new Set(left);
  const b = new Set(right);
  const intersection = [...a].filter((token) => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

function membershipScore(signal: NormalizedTrendV2SignalInput, allSignals: NormalizedTrendV2SignalInput[]) {
  const signalTokens = extractTokenSet(signal);
  const clusterTokens = [...new Set(allSignals.flatMap(extractTokenSet))];
  const keywordOverlap = jaccardScore(signal.keywords, clusterTokens);
  const textOverlap = jaccardScore(signalTokens, clusterTokens);

  return clamp01(textOverlap * 0.75 + keywordOverlap * 0.25);
}

function chooseCategory(signals: NormalizedTrendV2SignalInput[]) {
  const counts = new Map<string, number>();
  for (const signal of signals) {
    if (!signal.category) continue;
    counts.set(signal.category, (counts.get(signal.category) ?? 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
}

export function createClusteringDecision(
  inputs: TrendV2SignalInput[]
): Result<ClusteringDecision, AppError> {
  try {
    const parsedSignals: NormalizedTrendV2SignalInput[] = [];

    for (const input of inputs) {
      const parsed = trendV2SignalInputSchema.safeParse(input);
      if (!parsed.success) {
        return err(
          new ValidationAppError("Invalid Trends V2 signal input", {
            issues: parsed.error.issues,
          })
        );
      }
      parsedSignals.push(parsed.data);
    }

    if (parsedSignals.length === 0) {
      return err(new ValidationAppError("At least one signal is required for clustering"));
    }

    const sortedSignals = [...parsedSignals].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const clusterKey = buildClusterKey(sortedSignals);
    const inputHash = buildClusterInputHash(sortedSignals);
    const clusterHash = buildClusterHash(clusterKey);
    const representative = sortedSignals
      .slice()
      .sort((a, b) => b.relevance_score - a.relevance_score || b.confidence_score - a.confidence_score)[0];
    const category = chooseCategory(sortedSignals);
    const firstSeen = sortedSignals[0].created_at;
    const lastSeen = sortedSignals[sortedSignals.length - 1].created_at;

    const decision = clusteringDecisionSchema.safeParse({
      cluster: {
        workspace_id: representative.workspace_id,
        user_id: representative.user_id,
        cluster_key: clusterKey || representative.id,
        cluster_hash: clusterHash,
        input_hash: inputHash,
        title: representative.title,
        summary: representative.summary,
        status: "active",
        signal_count: sortedSignals.length,
        first_seen_at: firstSeen,
        last_seen_at: lastSeen,
        metadata: {
          category,
          clusteringVersion: TRENDS_V2_CLUSTERING_VERSION,
          signalIds: sortedSignals.map((signal) => signal.id),
        },
      },
      memberships: sortedSignals.map((signal) => ({
        workspace_id: signal.workspace_id,
        user_id: signal.user_id,
        signal_id: signal.id,
        membership_version: TRENDS_V2_CLUSTERING_VERSION,
        input_hash: buildGenericInputHash(TRENDS_V2_CLUSTERING_VERSION, {
          clusterHash,
          signalId: signal.id,
          inputHash,
        }),
        membership_score: membershipScore(signal, sortedSignals),
        reason_codes: ["token_overlap", "keyword_overlap", "deterministic_v1"],
        metadata: {
          clusterHash,
        },
      })),
      reason_codes: ["deterministic_fingerprint", "lexical_similarity"],
    });

    if (!decision.success) {
      return err(
        new ValidationAppError("Invalid Trends V2 clustering decision", {
          issues: decision.error.issues,
        })
      );
    }

    return ok(decision.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateClusteringDecision(
  inputs: TrendV2SignalInput[]
): Promise<Result<ClusteringDecision, AppError>> {
  try {
    return createClusteringDecision(inputs);
  } catch (error) {
    return err(normalizeError(error));
  }
}
