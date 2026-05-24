import "server-only";

import type { Tables } from "@/lib/supabase";
import { ok, type Result } from "@/server/core/result";
import { WATCHLIST_CHANGE_VERSION } from "./watchlist.schemas";
import { stableHash } from "./watchlist-hashing";

export type DetectedChange = {
  change_version: string;
  input_hash: string;
  change_hash: string;
  change_type: "content" | "pricing" | "positioning" | "feature" | "availability" | "metadata" | "unknown";
  severity: "low" | "medium" | "high";
  title: string;
  summary: string;
  diff_data: Record<string, unknown>;
  reason_codes: string[];
};

export function detectSnapshotChange(input: {
  previous: Tables<"competitor_snapshots"> | null;
  current: Tables<"competitor_snapshots">;
}): Result<DetectedChange | null, Error> {
  if (!input.previous) return ok(null);
  if (input.previous.normalized_hash === input.current.normalized_hash) return ok(null);

  const previousText = extractText(input.previous.normalized_content);
  const currentText = extractText(input.current.normalized_content);
  const lengthDelta = currentText.length - previousText.length;
  const relativeDelta = previousText.length === 0 ? 1 : Math.abs(lengthDelta) / previousText.length;
  const reasonCodes = buildReasonCodes(previousText, currentText, relativeDelta);
  const severity = relativeDelta > 0.35 ? "high" : relativeDelta > 0.12 ? "medium" : "low";
  const changeType = inferChangeType(currentText);
  const diffData = {
    previous_snapshot_id: input.previous.id,
    current_snapshot_id: input.current.id,
    previous_length: previousText.length,
    current_length: currentText.length,
    length_delta: lengthDelta,
    relative_delta: relativeDelta,
    previous_excerpt: previousText.slice(0, 600),
    current_excerpt: currentText.slice(0, 600),
  };
  const inputHash = stableHash(
    {
      previous: input.previous.normalized_hash,
      current: input.current.normalized_hash,
      version: WATCHLIST_CHANGE_VERSION,
    },
    "competitor-change-input:v1"
  );

  return ok({
    change_version: WATCHLIST_CHANGE_VERSION,
    input_hash: inputHash,
    change_hash: stableHash(diffData, WATCHLIST_CHANGE_VERSION),
    change_type: changeType,
    severity,
    title: `Changement ${changeType} detecte`,
    summary: buildSummary(changeType, severity, lengthDelta),
    diff_data: diffData,
    reason_codes: reasonCodes,
  });
}

function extractText(content: Record<string, unknown>) {
  return typeof content.text === "string" ? content.text : JSON.stringify(content);
}

function inferChangeType(text: string): DetectedChange["change_type"] {
  const lower = text.toLowerCase();
  if (/\b(price|pricing|plan|starter|pro|enterprise|€|\$)\b/.test(lower)) return "pricing";
  if (/\b(feature|launch|release|new|beta)\b/.test(lower)) return "feature";
  if (/\b(positioning|mission|for teams|for companies)\b/.test(lower)) return "positioning";
  return "content";
}

function buildReasonCodes(previousText: string, currentText: string, relativeDelta: number) {
  const codes = ["content_hash_changed"];
  if (relativeDelta > 0.35) codes.push("large_content_delta");
  if (currentText.length > previousText.length) codes.push("content_expanded");
  if (currentText.length < previousText.length) codes.push("content_reduced");
  return codes;
}

function buildSummary(changeType: string, severity: string, lengthDelta: number) {
  const direction = lengthDelta >= 0 ? "augmentation" : "reduction";
  return `Modification ${changeType} avec severite ${severity}; ${direction} de ${Math.abs(lengthDelta)} caracteres.`;
}
