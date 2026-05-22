import "server-only";

import { createHash } from "node:crypto";
import type { NormalizedRawItemInput } from "@/server/domains/ingestion/raw-item.schemas";

export type RawItemHashes = {
  content_hash: string;
  canonical_hash: string;
};

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function normalizeTextForHash(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function canonicalizeUrl(url: string | null | undefined) {
  if (!url) return "";

  try {
    const parsed = new URL(url);
    parsed.hash = "";

    for (const key of [...parsed.searchParams.keys()]) {
      if (
        key.toLowerCase().startsWith("utm_") ||
        ["fbclid", "gclid", "mc_cid", "mc_eid"].includes(key.toLowerCase())
      ) {
        parsed.searchParams.delete(key);
      }
    }

    parsed.hostname = parsed.hostname.toLowerCase();
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return normalizeTextForHash(url);
  }
}

export function buildContentHash(input: Pick<NormalizedRawItemInput, "content">) {
  return sha256(normalizeTextForHash(input.content));
}

export function buildCanonicalHash(
  input: Pick<
    NormalizedRawItemInput,
    "source_type" | "provider" | "source_id" | "external_id" | "url" | "title" | "content"
  >
) {
  const identity = [
    input.source_type,
    normalizeTextForHash(input.provider),
    input.source_id ?? "",
    normalizeTextForHash(input.external_id),
    canonicalizeUrl(input.url),
    normalizeTextForHash(input.title),
    normalizeTextForHash(input.content).slice(0, 2_000),
  ].join("|");

  return sha256(identity);
}

export function createRawItemHashes(input: NormalizedRawItemInput): RawItemHashes {
  return {
    content_hash: buildContentHash(input),
    canonical_hash: buildCanonicalHash(input),
  };
}
