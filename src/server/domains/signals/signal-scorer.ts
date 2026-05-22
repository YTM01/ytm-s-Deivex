import "server-only";

import { normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  signalCandidateSchema,
  signalScoreSchema,
  type SignalCandidateInput,
  type SignalScore,
} from "@/server/domains/signals/signal.schemas";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function keywordDensityScore(keywords: string[]) {
  return clamp01(keywords.length / 12);
}

function textCompletenessScore(input: { title: string; summary: string; normalized_text: string }) {
  const textLength = input.normalized_text.length;
  const summaryLength = input.summary.length;

  return clamp01((textLength >= 240 ? 0.45 : textLength / 540) + (summaryLength >= 80 ? 0.35 : summaryLength / 230) + 0.2);
}

export function calculateSignalScore(input: SignalCandidateInput): Result<SignalScore, AppError> {
  const parsed = signalCandidateSchema.safeParse(input);

  if (!parsed.success) {
    return err(
      normalizeError(
        new Error(`Invalid signal score input: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`)
      )
    );
  }

  const candidate = parsed.data;
  const completeness = textCompletenessScore(candidate);
  const keywordScore = keywordDensityScore(candidate.keywords);

  const scored = signalScoreSchema.safeParse({
    confidence_score: Math.max(candidate.confidence_score, clamp01(completeness * 0.7 + keywordScore * 0.3)),
    relevance_score: Math.max(candidate.relevance_score, clamp01(completeness * 0.6 + keywordScore * 0.4)),
    novelty_score: candidate.novelty_score,
    scored_at: new Date().toISOString(),
  });

  if (!scored.success) {
    return err(normalizeError(new Error("Invalid signal score output")));
  }

  return ok(scored.data);
}

export async function safeScoreSignal(input: SignalCandidateInput): Promise<Result<SignalScore, AppError>> {
  try {
    return calculateSignalScore(input);
  } catch (error) {
    return err(normalizeError(error));
  }
}
