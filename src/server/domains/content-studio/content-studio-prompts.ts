import "server-only";

import type { Tables } from "@/lib/supabase";
import type {
  ContentFormat,
  GenerateContentAssetInput,
} from "./content-studio.schemas";
import { CONTENT_STUDIO_PROMPT_VERSION } from "./content-studio.schemas";

const FORMAT_INSTRUCTIONS: Record<ContentFormat, string> = {
  linkedin_post: `Retourne un objet JSON:
{
  "format": "linkedin_post",
  "title": "string",
  "hook": "string",
  "body": "string",
  "cta": "string",
  "hashtags": ["string"]
}`,
  x_thread: `Retourne un objet JSON:
{
  "format": "x_thread",
  "title": "string",
  "tweets": [{ "position": 1, "text": "string" }],
  "cta": "string"
}`,
  hooks: `Retourne un objet JSON:
{
  "format": "hooks",
  "title": "string",
  "hooks": [{ "text": "string", "angle": "string", "score": 0 }],
  "recommended_hook": "string"
}`,
  summary: `Retourne un objet JSON:
{
  "format": "summary",
  "title": "string",
  "summary": "string",
  "key_takeaways": ["string"],
  "angle": "string"
}`,
  script: `Retourne un objet JSON:
{
  "format": "script",
  "title": "string",
  "hook": "string",
  "scenes": [{ "position": 1, "narration": "string", "visual_hint": "string" }],
  "cta": "string"
}`,
  cta: `Retourne un objet JSON:
{
  "format": "cta",
  "title": "string",
  "ctas": [{ "text": "string", "intent": "string", "channel": "string" }],
  "recommended_cta": "string"
}`,
};

export function buildContentStudioPrompt(input: {
  trend: Tables<"trends">;
  params: GenerateContentAssetInput;
}) {
  const { trend, params } = input;

  const system = `Tu es Content Studio, un agent de transformation de tendances en contenus actionnables.

Version prompt: ${CONTENT_STUDIO_PROMPT_VERSION}

Contraintes:
- Reponds uniquement en JSON valide.
- N'invente pas de faits absents du contexte.
- Le contenu doit etre coherent avec la tendance source.
- Langue cible: ${params.language}.
- Ton: ${params.tone}.
- Audience: ${params.audience ?? "entrepreneurs, startups, createurs, marketeurs"}.
- Objectif: ${params.goal ?? "transformer une tendance en contenu utile et publiable"}.
- Pas de markdown hors JSON.
- Pas de texte avant ou apres le JSON.`;

  const user = `# Tendance source

Titre: ${trend.title}
Resume: ${trend.summary}
Analyse: ${trend.full_analysis ?? "Non disponible"}
Categorie: ${trend.category}
Score pertinence: ${trend.score_pertinence}/100
Score France: ${trend.france_score}/100
Tags: ${trend.tags.join(", ")}
Sources: ${trend.sources
    .map((source) => `${source.source_name}: ${source.title} (${source.url})`)
    .join("\n")}

# Format demande

${FORMAT_INSTRUCTIONS[params.format]}`;

  return { system, user };
}
