import "server-only";

export const OPPORTUNITY_SCORE_VERSION = "opportunity-radar-score:v1";

export const OPPORTUNITY_SCORING_WEIGHTS = {
  business_potential: {
    trendRelevance: 0.35,
    categoryDemand: 0.25,
    sourceDiversity: 0.15,
    tagSignal: 0.15,
    franceSignal: 0.1,
  },
  timing: {
    recency: 0.45,
    trendRelevance: 0.25,
    sourceDiversity: 0.15,
    tagSignal: 0.15,
  },
  market_fit: {
    categoryDemand: 0.35,
    trendRelevance: 0.25,
    sourceDiversity: 0.2,
    executionFit: 0.2,
  },
  france_fit: {
    franceSignal: 0.55,
    categoryFranceReadiness: 0.25,
    trendRelevance: 0.2,
  },
  risk: {
    regulatoryRisk: 0.35,
    executionComplexity: 0.3,
    uncertainty: 0.2,
    competitionRisk: 0.15,
  },
  overall: {
    business_potential: 0.28,
    timing: 0.2,
    market_fit: 0.2,
    france_fit: 0.2,
    invertedRisk: 0.12,
  },
} as const;

export type OpportunityScoreName = keyof typeof OPPORTUNITY_SCORING_WEIGHTS;
