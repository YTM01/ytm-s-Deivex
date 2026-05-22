import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  TRENDS_V2_SCORE_VERSION,
  TRENDS_V2_SCORING_WEIGHTS,
  type TrendsV2ScoreName,
} from "@/server/domains/trends-v2/scoring-versions";
import {
  trendScoreFactorsSchema,
  trendScoreInsertSchema,
  type TrendScoreFactors,
  type TrendScoreInsertInput,
} from "@/server/domains/trends-v2/trend-score.schemas";
import type { TrendSnapshotInsertInput } from "@/server/domains/trends-v2/trend-snapshot.schemas";
import type { NormalizedTrendV2SignalInput } from "@/server/domains/trends-v2/trend-cluster.schemas";
import { buildGenericInputHash } from "@/server/domains/trends-v2/trend-fingerprint";
import { normalizeCount, recencyScore, weightedScore } from "@/server/domains/trends-v2/trend-confidence";

export type TrendScoringInput = {
  snapshot_id: string;
  snapshot: TrendSnapshotInsertInput;
  signals: NormalizedTrendV2SignalInput[];
};

function average(values: number[]) {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sourceKey(signal: NormalizedTrendV2SignalInput) {
  const metadata = signal.source_metadata;
  const url = typeof metadata.url === "string" ? metadata.url : null;
  const provider = typeof metadata.provider === "string" ? metadata.provider : null;
  const sourceName = typeof metadata.source_name === "string" ? metadata.source_name : null;
  return url ?? sourceName ?? provider ?? signal.id;
}

export function buildTrendScoreFactors(input: TrendScoringInput): Result<TrendScoreFactors, AppError> {
  try {
    const sourceCount = new Set(input.signals.map(sourceKey)).size;
    const signalCount = input.signals.length;
    const factors = trendScoreFactorsSchema.safeParse({
      signalConfidence: average(input.signals.map((signal) => signal.confidence_score)),
      signalRelevance: average(input.signals.map((signal) => signal.relevance_score)),
      signalNovelty: average(input.signals.map((signal) => signal.novelty_score)),
      signalCount: normalizeCount(signalCount, 8),
      signalVolume: normalizeCount(signalCount, 12),
      sourceDiversity: normalizeCount(sourceCount, 5),
      sourceCompleteness: normalizeCount(input.snapshot.source_count, 5),
      recency: recencyScore(input.snapshot.last_seen_at),
      clusterStability: signalCount > 1 ? normalizeCount(signalCount, 6) : 0.25,
    });

    if (!factors.success) {
      return err(
        new ValidationAppError("Invalid Trends V2 score factors", {
          issues: factors.error.issues,
        })
      );
    }

    return ok(factors.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function computeSingleScore(
  scoreName: TrendsV2ScoreName,
  factors: TrendScoreFactors
) {
  const weights = TRENDS_V2_SCORING_WEIGHTS[scoreName];

  if (scoreName === "businessSignal") {
    const relevance = weightedScore(factors, TRENDS_V2_SCORING_WEIGHTS.relevance);
    const confidence = weightedScore(factors, TRENDS_V2_SCORING_WEIGHTS.confidence);
    const momentum = weightedScore(factors, TRENDS_V2_SCORING_WEIGHTS.momentum);
    const novelty = weightedScore(factors, TRENDS_V2_SCORING_WEIGHTS.novelty);
    return weightedScore({ relevance, confidence, momentum, novelty }, weights);
  }

  return weightedScore(factors, weights);
}

export function calculateTrendScores(input: TrendScoringInput): Result<TrendScoreInsertInput[], AppError> {
  try {
    const factors = buildTrendScoreFactors(input);
    if (!factors.ok) return err(factors.error);

    const scoreNames = Object.keys(TRENDS_V2_SCORING_WEIGHTS) as TrendsV2ScoreName[];
    const scoreInputHash = buildGenericInputHash(TRENDS_V2_SCORE_VERSION, {
      snapshot: input.snapshot,
      signalIds: input.signals.map((signal) => signal.id).sort(),
      factors: factors.data,
    });

    const scores: TrendScoreInsertInput[] = [];

    for (const scoreName of scoreNames) {
      const scoreValue = computeSingleScore(scoreName, factors.data);
      const parsed = trendScoreInsertSchema.safeParse({
        workspace_id: input.snapshot.workspace_id,
        user_id: input.snapshot.user_id,
        trend_snapshot_id: input.snapshot_id,
        score_name: scoreName,
        score_version: TRENDS_V2_SCORE_VERSION,
        input_hash: scoreInputHash,
        score_value: Number(scoreValue.toFixed(4)),
        factors: factors.data,
        weights: TRENDS_V2_SCORING_WEIGHTS[scoreName],
        reason_codes: [
          "deterministic_weighted_sum",
          `${scoreName}_weights_v1`,
          "no_llm_score",
        ],
        explanation: {
          formula: "weighted_sum",
          deterministic: true,
          scoreVersion: TRENDS_V2_SCORE_VERSION,
          inputs: {
            signalCount: input.signals.length,
            snapshotInputHash: input.snapshot.input_hash,
          },
        },
        computed_by: "trends-v2.deterministic",
      });

      if (!parsed.success) {
        return err(
          new ValidationAppError("Invalid Trends V2 score output", {
            issues: parsed.error.issues,
          })
        );
      }

      scores.push(parsed.data);
    }

    return ok(scores);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCalculateTrendScores(
  input: TrendScoringInput
): Promise<Result<TrendScoreInsertInput[], AppError>> {
  try {
    return calculateTrendScores(input);
  } catch (error) {
    return err(normalizeError(error));
  }
}
