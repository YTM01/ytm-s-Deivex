import "server-only";

import type { RawItemInput } from "@/server/domains/ingestion/raw-item.schemas";
import type { ShadowIngestionInput, ShadowSignalDraftInput } from "@/server/domains/shadow-ingestion/shadow-ingestion";

export function createShadowRawItemFixture(
  overrides: Partial<RawItemInput> & Pick<RawItemInput, "agent_run_id"> = {
    agent_run_id: crypto.randomUUID(),
  }
): RawItemInput {
  return {
    agent_run_id: overrides.agent_run_id,
    prompt_version: overrides.prompt_version ?? "shadow-ingestion:test:v1",
    source_type: overrides.source_type ?? "web",
    provider: overrides.provider ?? "test",
    title: overrides.title ?? "Example AI infrastructure signal",
    content:
      overrides.content ??
      "A new AI infrastructure product is gaining traction across technical communities.",
    workspace_id: overrides.workspace_id ?? null,
    user_id: overrides.user_id ?? null,
    source_id: overrides.source_id ?? null,
    external_id: overrides.external_id ?? "test-external-id",
    url: overrides.url ?? "https://example.com/ai-infrastructure-signal",
    summary: overrides.summary ?? "Fixture raw item for shadow ingestion tests.",
    language: overrides.language ?? "en",
    author: overrides.author ?? null,
    published_at: overrides.published_at ?? new Date().toISOString(),
    collected_at: overrides.collected_at ?? new Date().toISOString(),
    raw_payload: overrides.raw_payload ?? {},
    metadata: overrides.metadata ?? {},
    status: overrides.status ?? "active",
  };
}

export function createShadowSignalFixture(
  overrides: Partial<ShadowSignalDraftInput> = {}
): ShadowSignalDraftInput {
  return {
    signal_type: overrides.signal_type ?? "trend_candidate",
    title: overrides.title ?? "AI infrastructure demand is increasing",
    summary:
      overrides.summary ??
      "Multiple sources indicate rising demand for practical AI infrastructure tooling.",
    normalized_text:
      overrides.normalized_text ??
      "ai infrastructure demand practical tooling developer adoption",
    category: overrides.category ?? "ai",
    entities: overrides.entities ?? [],
    keywords: overrides.keywords ?? ["ai", "infrastructure", "developer-tools"],
    source_metadata: overrides.source_metadata ?? {},
    confidence_score: overrides.confidence_score ?? 0.75,
    relevance_score: overrides.relevance_score ?? 0.7,
    novelty_score: overrides.novelty_score ?? 0.5,
    status: overrides.status ?? "active",
  };
}

export function createShadowIngestionFixture(
  rawOverrides?: Partial<RawItemInput> & Pick<RawItemInput, "agent_run_id">,
  signalOverrides?: Partial<ShadowSignalDraftInput>
): ShadowIngestionInput {
  return {
    raw_item: createShadowRawItemFixture(rawOverrides),
    signals: [createShadowSignalFixture(signalOverrides)],
  };
}
