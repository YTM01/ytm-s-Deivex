import "server-only";

import { createHash } from "node:crypto";
import type { NormalizedTrendV2SignalInput } from "@/server/domains/trends-v2/trend-cluster.schemas";
import { TRENDS_V2_CLUSTERING_VERSION } from "@/server/domains/trends-v2/scoring-versions";

export function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function normalizeFingerprintText(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function uniqueSorted(values: string[]) {
  return [...new Set(values.map(normalizeFingerprintText).filter(Boolean))].sort();
}

export function extractTokenSet(signal: NormalizedTrendV2SignalInput) {
  const textTokens = normalizeFingerprintText(
    `${signal.title} ${signal.summary} ${signal.normalized_text}`
  )
    .split(" ")
    .filter((token) => token.length >= 3);

  return uniqueSorted([...textTokens, ...signal.keywords]);
}

export function buildClusterKey(signals: NormalizedTrendV2SignalInput[]) {
  const tokens = uniqueSorted(signals.flatMap(extractTokenSet));
  return tokens.slice(0, 12).join("-");
}

export function buildClusterInputHash(signals: NormalizedTrendV2SignalInput[]) {
  const payload = signals
    .map((signal) => ({
      id: signal.id,
      title: normalizeFingerprintText(signal.title),
      normalized_text: normalizeFingerprintText(signal.normalized_text),
      keywords: uniqueSorted(signal.keywords),
      entities: signal.entities.map((entity) => JSON.stringify(entity)).sort(),
      version: TRENDS_V2_CLUSTERING_VERSION,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  return sha256(JSON.stringify(payload));
}

export function buildClusterHash(clusterKey: string) {
  return sha256(`${TRENDS_V2_CLUSTERING_VERSION}|${normalizeFingerprintText(clusterKey)}`);
}

export function buildGenericInputHash(version: string, payload: unknown) {
  return sha256(`${version}|${JSON.stringify(payload)}`);
}
