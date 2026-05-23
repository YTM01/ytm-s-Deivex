import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { Tables } from "@/lib/supabase";
import { buildOpportunityInputHash } from "./opportunity-fingerprint";
import {
  OPPORTUNITY_SCORE_VERSION,
  OPPORTUNITY_SCORING_WEIGHTS,
  type OpportunityScoreName,
} from "./scoring-versions";

export type OpportunityScoreInsertInput = {
  workspace_id?: string | null;
  user_id?: string | null;
  opportunity_id: string;
  opportunity_version_id: string;
  score_name: OpportunityScoreName;
  score_version: string;
  score_value: number;
  factors: Record<string, number>;
  weights: Record<string, number>;
  reason_codes: string[];
  explanation: Record<string, unknown>;
  input_hash: string;
  computed_by: string;
};

type OpportunityFactors = {
  trendRelevance: number;
  franceSignal: number;
  sourceDiversity: number;
  tagSignal: number;
  categoryDemand: number;
  categoryFranceReadiness: number;
  recency: number;
  executionFit: number;
  executionComplexity: number;
  regulatoryRisk: number;
  uncertainty: number;
  competitionRisk: number;
};

const CATEGORY_DEMAND: Record<Tables<"trends">["category"], number> = {
  ai: 86,
  business_us: 78,
  emerging_trend: 72,
  marketing_growth: 82,
  productivity_tools: 80,
  ecommerce_retail: 74,
  finance_fintech: 76,
  creators_content: 73,
};

const CATEGORY_FRANCE_READINESS: Record<Tables<"trends">["category"], number> = {
  ai: 78,
  business_us: 74,
  emerging_trend: 68,
  marketing_growth: 82,
  productivity_tools: 84,
  ecommerce_retail: 76,
  finance_fintech: 70,
  creators_content: 80,
};

const EXECUTION_COMPLEXITY: Record<Tables<"trends">["category"], number> = {
  ai: 62,
  business_us: 50,
  emerging_trend: 68,
  marketing_growth: 36,
  productivity_tools: 46,
  ecommerce_retail: 54,
  finance_fintech: 78,
  creators_content: 32,
};

const REGULATORY_RISK: Record<Tables<"trends">["category"], number> = {
  ai: 56,
  business_us: 38,
  emerging_trend: 52,
  marketing_growth: 28,
  productivity_tools: 30,
  ecommerce_retail: 42,
  finance_fintech: 82,
  creators_content: 24,
};

export function calculateOpportunityScores(input: {
  trend: Tables<"trends">;
  opportunityId: string;
  opportunityVersionId: string;
  userId?: string | null;
  workspaceId?: string | null;
  inputHash: string;
}): Result<OpportunityScoreInsertInput[], AppError> {
  try {
    const factors = buildFactors(input.trend);
    const scoreInputHash = buildOpportunityInputHash(OPPORTUNITY_SCORE_VERSION, {
      trend_id: input.trend.id,
      opportunity_id: input.opportunityId,
      opportunity_version_id: input.opportunityVersionId,
      input_hash: input.inputHash,
      factors,
    });

    const scores = (Object.keys(OPPORTUNITY_SCORING_WEIGHTS) as OpportunityScoreName[]).map(
      (scoreName) => {
        const scoreValue = computeScore(scoreName, factors);
        return {
          workspace_id: input.workspaceId ?? null,
          user_id: input.userId ?? null,
          opportunity_id: input.opportunityId,
          opportunity_version_id: input.opportunityVersionId,
          score_name: scoreName,
          score_version: OPPORTUNITY_SCORE_VERSION,
          score_value: Number(scoreValue.toFixed(2)),
          factors,
          weights: OPPORTUNITY_SCORING_WEIGHTS[scoreName],
          reason_codes: [
            "deterministic_weighted_sum",
            `${scoreName}_weights_v1`,
            "no_llm_final_score",
          ],
          explanation: {
            formula: scoreName === "overall" ? "weighted_sum_with_inverted_risk" : "weighted_sum",
            deterministic: true,
            scoreVersion: OPPORTUNITY_SCORE_VERSION,
            source: {
              trend_id: input.trend.id,
              category: input.trend.category,
              score_pertinence: input.trend.score_pertinence,
              france_score: input.trend.france_score,
            },
          },
          input_hash: scoreInputHash,
          computed_by: "opportunity-radar.deterministic",
        };
      }
    );

    for (const score of scores) {
      if (score.score_value < 0 || score.score_value > 100) {
        return err(new ValidationAppError("Invalid opportunity score value"));
      }
    }

    return ok(scores);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function buildFactors(trend: Tables<"trends">): OpportunityFactors {
  const sourceNames = new Set(
    trend.sources.map((source) => source.source_name || source.url).filter(Boolean)
  );
  const tagCount = trend.tags.length;
  const complexity = EXECUTION_COMPLEXITY[trend.category];

  return {
    trendRelevance: clamp(trend.score_pertinence),
    franceSignal: clamp(trend.france_score),
    sourceDiversity: normalizeCount(sourceNames.size, 5),
    tagSignal: normalizeCount(tagCount, 8),
    categoryDemand: CATEGORY_DEMAND[trend.category],
    categoryFranceReadiness: CATEGORY_FRANCE_READINESS[trend.category],
    recency: recencyScore(trend.detected_at),
    executionFit: clamp(100 - complexity),
    executionComplexity: complexity,
    regulatoryRisk: REGULATORY_RISK[trend.category],
    uncertainty: uncertaintyScore(trend),
    competitionRisk: competitionRisk(trend),
  };
}

function computeScore(scoreName: OpportunityScoreName, factors: OpportunityFactors) {
  if (scoreName === "overall") {
    const businessPotential = weightedScore(factors, OPPORTUNITY_SCORING_WEIGHTS.business_potential);
    const timing = weightedScore(factors, OPPORTUNITY_SCORING_WEIGHTS.timing);
    const marketFit = weightedScore(factors, OPPORTUNITY_SCORING_WEIGHTS.market_fit);
    const franceFit = weightedScore(factors, OPPORTUNITY_SCORING_WEIGHTS.france_fit);
    const risk = weightedScore(factors, OPPORTUNITY_SCORING_WEIGHTS.risk);

    return weightedScore(
      {
        business_potential: businessPotential,
        timing,
        market_fit: marketFit,
        france_fit: franceFit,
        invertedRisk: 100 - risk,
      },
      OPPORTUNITY_SCORING_WEIGHTS.overall
    );
  }

  return weightedScore(factors, OPPORTUNITY_SCORING_WEIGHTS[scoreName]);
}

function weightedScore(
  factors: Record<string, number>,
  weights: Record<string, number>
) {
  return clamp(
    Object.entries(weights).reduce((sum, [key, weight]) => {
      return sum + (factors[key] ?? 0) * weight;
    }, 0)
  );
}

function normalizeCount(value: number, target: number) {
  if (target <= 0) return 0;
  return clamp((value / target) * 100);
}

function recencyScore(dateValue: string) {
  const time = new Date(dateValue).getTime();
  if (!Number.isFinite(time)) return 45;

  const ageDays = Math.max(0, (Date.now() - time) / 86_400_000);
  if (ageDays <= 3) return 100;
  if (ageDays <= 7) return 90;
  if (ageDays <= 14) return 75;
  if (ageDays <= 30) return 58;
  if (ageDays <= 60) return 42;
  return 25;
}

function uncertaintyScore(trend: Tables<"trends">) {
  const lowSourcePenalty = Math.max(0, 4 - trend.sources.length) * 10;
  const lowTagPenalty = trend.tags.length === 0 ? 12 : 0;
  return clamp(35 + lowSourcePenalty + lowTagPenalty);
}

function competitionRisk(trend: Tables<"trends">) {
  const highAttention = trend.score_pertinence >= 85 ? 18 : 0;
  const categoryBase = trend.category === "ai" || trend.category === "marketing_growth" ? 48 : 36;
  return clamp(categoryBase + highAttention);
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}
