import "server-only";

import { createHash } from "node:crypto";
import type { NormalizedSignalCandidate } from "@/server/domains/signals/signal.schemas";

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function normalizeSignalText(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSignalDedupHash(
  input: Pick<
    NormalizedSignalCandidate,
    "signal_type" | "title" | "normalized_text" | "category" | "entities" | "keywords"
  >
) {
  const entityFingerprint = input.entities
    .map((entity) => JSON.stringify(entity))
    .sort()
    .join("|");

  const keywordFingerprint = [...input.keywords]
    .map(normalizeSignalText)
    .sort()
    .join("|");

  const identity = [
    input.signal_type,
    normalizeSignalText(input.category),
    normalizeSignalText(input.title),
    normalizeSignalText(input.normalized_text).slice(0, 2_000),
    entityFingerprint,
    keywordFingerprint,
  ].join("|");

  return sha256(identity);
}
