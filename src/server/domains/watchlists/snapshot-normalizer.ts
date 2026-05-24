import "server-only";

import { ok, type Result } from "@/server/core/result";
import {
  WATCHLIST_CAPTURE_VERSION,
  WATCHLIST_SNAPSHOT_VERSION,
  type CreateSnapshotInput,
} from "./watchlist.schemas";
import { stableHash } from "./watchlist-hashing";

export type NormalizedSnapshot = {
  snapshot_version: string;
  capture_version: string;
  input_hash: string;
  content_hash: string;
  normalized_hash: string;
  title: string | null;
  summary: string | null;
  raw_content: string;
  normalized_content: Record<string, unknown>;
  source_metadata: Record<string, unknown>;
  http_metadata: Record<string, unknown>;
};

export function normalizeSnapshotInput(input: CreateSnapshotInput): Result<NormalizedSnapshot, Error> {
  const compactContent = compactWhitespace(input.raw_content);
  const title = input.title?.trim() || inferTitle(compactContent);
  const summary = input.summary?.trim() || compactContent.slice(0, 500);
  const normalizedContent = {
    text: compactContent,
    text_length: compactContent.length,
    title,
    summary,
  };

  const contentHash = stableHash(compactContent, "competitor-content:v1");
  const normalizedHash = stableHash(normalizedContent, WATCHLIST_SNAPSHOT_VERSION);

  return ok({
    snapshot_version: WATCHLIST_SNAPSHOT_VERSION,
    capture_version: WATCHLIST_CAPTURE_VERSION,
    input_hash: stableHash(
      {
        contentHash,
        sourceUrl: input.source_url,
        sourceType: input.source_type,
        snapshotVersion: WATCHLIST_SNAPSHOT_VERSION,
      },
      "competitor-snapshot-input:v1"
    ),
    content_hash: contentHash,
    normalized_hash: normalizedHash,
    title,
    summary,
    raw_content: compactContent,
    normalized_content: normalizedContent,
    source_metadata: input.source_metadata,
    http_metadata: input.http_metadata,
  });
}

function compactWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function inferTitle(content: string) {
  const firstSentence = content.split(/[.!?]/)[0]?.trim();
  if (!firstSentence) return null;
  return firstSentence.slice(0, 160);
}
