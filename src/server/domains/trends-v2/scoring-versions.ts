import "server-only";

export const TRENDS_V2_CLUSTERING_VERSION = "trends-v2-clustering:v1";
export const TRENDS_V2_SNAPSHOT_VERSION = "trends-v2-snapshot:v1";
export const TRENDS_V2_LIFECYCLE_VERSION = "trends-v2-lifecycle:v1";

export const TRENDS_V2_SCORE_VERSION = "trends-v2-score:v1";

export const TRENDS_V2_SCORING_WEIGHTS = {
  relevance: {
    signalConfidence: 0.35,
    signalRelevance: 0.3,
    sourceDiversity: 0.2,
    recency: 0.15,
  },
  confidence: {
    signalCount: 0.25,
    sourceDiversity: 0.25,
    averageSignalConfidence: 0.35,
    clusterStability: 0.15,
  },
  momentum: {
    recency: 0.45,
    signalVolume: 0.3,
    novelty: 0.25,
  },
  novelty: {
    averageSignalNovelty: 0.55,
    sourceDiversity: 0.2,
    recency: 0.25,
  },
  sourceQuality: {
    sourceDiversity: 0.45,
    sourceCompleteness: 0.35,
    signalCount: 0.2,
  },
  businessSignal: {
    relevance: 0.35,
    confidence: 0.25,
    momentum: 0.2,
    novelty: 0.2,
  },
} as const;

export type TrendsV2ScoreName = keyof typeof TRENDS_V2_SCORING_WEIGHTS;
