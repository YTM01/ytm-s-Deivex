import { NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import {
  getAgentConfig,
  AGENT_SETUP_FIELDS,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import { createServerSupabase } from "@/lib/supabase";

const MODEL = "claude-sonnet-4-20250514";

const RequestSchema = z.object({
  projectId: z.string().uuid(),
  agentType: z.string(),
  message: z.string(),
  autoStart: z.boolean().optional(),
  setupData: z.record(z.string(), z.unknown()).optional(),
  selectedTrends: z.array(z.string()).optional(),
  previousMessages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .optional(),
});

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY");
    client = new Anthropic({ apiKey });
  }
  return client;
}

// ─── Build auto-start message with helpText context ─────────

function buildAutoStartMessage(
  project: {
    name: string;
    description: string | null;
    sector: string | null;
    target_audience: string | null;
  },
  setupData: Record<string, unknown>,
  agentType: string,
  trendsSummary: string[],
  reportsSummary: string[],
): string {
  const parts: string[] = ["[AUTO-START]", ""];

  // Project info
  parts.push(`Projet : ${project.name}`);
  if (project.description) parts.push(`Description : ${project.description}`);
  if (project.sector) parts.push(`Secteur : ${project.sector}`);
  if (project.target_audience) parts.push(`Cible : ${project.target_audience}`);
  parts.push("");

  // Setup fields with helpText
  const fields = AGENT_SETUP_FIELDS[agentType as StrategicAgentKey] ?? [];
  const setupEntries = Object.entries(setupData).filter(
    ([, v]) => v !== undefined && v !== "",
  );

  if (setupEntries.length > 0) {
    parts.push("Configuration de la session :");
    for (const [key, value] of setupEntries) {
      const field = fields.find((f) => f.name === key);
      const displayValue = Array.isArray(value) ? value.join(", ") : String(value);
      const helpSuffix = field?.helpText ? ` — ${field.helpText}` : "";
      parts.push(`- ${field?.label ?? key} : ${displayValue}${helpSuffix}`);
    }
    parts.push("");
  }

  // Notes libres
  const notes = setupData.notes;
  if (notes && typeof notes === "string" && notes.trim()) {
    parts.push(`Notes de l'utilisateur :`);
    parts.push(notes.trim());
    parts.push("");
  }

  // Trends
  if (trendsSummary.length > 0) {
    parts.push("Tendances sélectionnées :");
    parts.push(...trendsSummary);
    parts.push("");
  }

  // Previous reports
  if (reportsSummary.length > 0) {
    parts.push("Rapports des agents précédents :");
    parts.push(...reportsSummary);
    parts.push("");
  }

  parts.push("Démarre la conversation en te basant sur ces informations.");

  return parts.join("\n");
}

// ─── POST handler ───────────────────────────────────────────

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RequestSchema.parse(body);

    const config = getAgentConfig(
      parsed.agentType as StrategicAgentKey,
    );
    if (!config) {
      return NextResponse.json(
        { error: `Agent inconnu : ${parsed.agentType}` },
        { status: 400 },
      );
    }

    const supabase = createServerSupabase();

    // Load project info
    const { data: project } = await supabase
      .from("projects")
      .select("name, description, sector, target_audience")
      .eq("id", parsed.projectId)
      .single();

    // Load trends summaries
    const trendsSummary: string[] = [];
    if (parsed.selectedTrends && parsed.selectedTrends.length > 0) {
      const { data: trends } = await supabase
        .from("trends")
        .select("title, summary, category, score_pertinence")
        .in("id", parsed.selectedTrends);

      if (trends) {
        for (const t of trends) {
          trendsSummary.push(
            `- **${t.title}** (${t.category}, pertinence: ${t.score_pertinence}%) : ${t.summary}`,
          );
        }
      }
    }

    // Load previous agent reports
    const reportsSummary: string[] = [];
    const { data: deliverables } = await supabase
      .from("project_deliverables")
      .select("agent_type, title, content")
      .eq("project_id", parsed.projectId)
      .order("created_at", { ascending: true });

    if (deliverables && deliverables.length > 0) {
      for (const d of deliverables) {
        reportsSummary.push(
          `### Rapport ${d.agent_type} — ${d.title}\n${d.content}`,
        );
      }
    }

    // Build context block for system prompt
    const contextParts: string[] = [];

    if (project) {
      contextParts.push(
        `## Projet\n- Nom : ${project.name}\n- Description : ${project.description ?? "Non renseigné"}\n- Secteur : ${project.sector ?? "Non renseigné"}\n- Cible : ${project.target_audience ?? "Non renseigné"}`,
      );
    }

    if (parsed.setupData && Object.keys(parsed.setupData).length > 0) {
      const fields = AGENT_SETUP_FIELDS[parsed.agentType as StrategicAgentKey] ?? [];
      const setupLines = Object.entries(parsed.setupData)
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => {
          const field = fields.find((f) => f.name === k);
          return `- ${field?.label ?? k} : ${Array.isArray(v) ? v.join(", ") : v}`;
        });
      if (setupLines.length > 0) {
        contextParts.push(
          `## Configuration de la session\n${setupLines.join("\n")}`,
        );
      }
    }

    if (trendsSummary.length > 0) {
      contextParts.push(
        `## Tendances sélectionnées\n${trendsSummary.join("\n")}`,
      );
    }

    if (reportsSummary.length > 0) {
      contextParts.push(
        `## Rapports des agents précédents\n${reportsSummary.join("\n\n")}`,
      );
    }

    const contextBlock =
      contextParts.length > 0
        ? `\n\n---\n\n# CONTEXTE DU PROJET\n\n${contextParts.join("\n\n")}\n\n---\n\n`
        : "";

    const systemPrompt = config.systemPrompt + contextBlock;

    // Build messages array
    const messages: Anthropic.MessageParam[] = [];

    if (parsed.autoStart && project) {
      // Auto-start: inject rich context as first user message
      const autoMessage = buildAutoStartMessage(
        project,
        parsed.setupData ?? {},
        parsed.agentType,
        trendsSummary,
        reportsSummary,
      );
      messages.push({ role: "user", content: autoMessage });
    } else {
      // Regular chat: include history + new message
      if (parsed.previousMessages) {
        for (const msg of parsed.previousMessages) {
          messages.push({ role: msg.role, content: msg.content });
        }
      }
      messages.push({ role: "user", content: parsed.message });
    }

    const response = await getClient().messages.create({
      model: MODEL,
      max_tokens: 8192,
      temperature: 0.3,
      system: systemPrompt,
      messages,
    });

    console.log(
      `[Strategic Agent] ${parsed.agentType}${parsed.autoStart ? " (auto-start)" : ""} — input: ${response.usage.input_tokens}, output: ${response.usage.output_tokens}`,
    );

    const block = response.content[0];
    if (block.type !== "text") {
      return NextResponse.json(
        { error: "Réponse inattendue de Claude" },
        { status: 500 },
      );
    }

    return NextResponse.json({ response: block.text });
  } catch (error) {
    console.error("[Strategic Agent] Error:", error);
    const message =
      error instanceof Error ? error.message : "Erreur interne";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
