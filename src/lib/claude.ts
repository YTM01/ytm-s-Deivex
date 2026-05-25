import OpenAI from "openai";

import { parseAiJson } from "@/lib/ai-json";

const MODEL = "gpt-5-mini";
const MAX_RETRIES = 1;

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Missing OPENAI_API_KEY");
    client = new OpenAI({ apiKey });
  }

  return client;
}

function normalizeJsonText(text: string): string {
  let normalized = "";
  let inString = false;
  let escaped = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      normalized += char;
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === "\"") {
        inString = false;
      }
      continue;
    }

    if (char === "\"") {
      inString = true;
      normalized += char;
      continue;
    }

    if (char === ",") {
      const nextNonWhitespace = text.slice(index + 1).match(/\S/);
      if (nextNonWhitespace?.[0] === "}" || nextNonWhitespace?.[0] === "]") {
        continue;
      }
    }

    normalized += char;
  }

  return normalized;
}

export async function askClaude(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number; temperature?: number; json?: boolean },
): Promise<string> {
  const wantJson = options?.json === true;
  const finalSystemPrompt = wantJson
    ? `${systemPrompt}\n\nIMPORTANT: Tu DOIS repondre UNIQUEMENT avec du JSON valide qui respecte exactement la forme demandee, y compris si la racine est un tableau. Pas de texte avant ou apres le JSON.`
    : systemPrompt;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        const delay = Math.pow(2, attempt) * 1000;
        console.log(`[OpenAI] Retry ${attempt}/${MAX_RETRIES} after ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      const response = await getClient().responses.create({
        model: MODEL,
        max_output_tokens: options?.maxTokens ?? 4096,
        input: [
          { role: "system", content: finalSystemPrompt },
          { role: "user", content: userMessage },
        ],
      });

      console.log(
        `[OpenAI] Tokens - input: ${response.usage?.input_tokens ?? 0}, output: ${response.usage?.output_tokens ?? 0}, total: ${response.usage?.total_tokens ?? 0}`,
      );

      const text = response.output_text;
      if (!text) {
        throw new Error("Unexpected empty OpenAI response");
      }

      if (wantJson) {
        try {
          parseAiJson<unknown>(text, "OpenAI response");
        } catch {
          const normalized = normalizeJsonText(text);
          parseAiJson<unknown>(normalized, "OpenAI response");
          return normalized;
        }
      }

      return text;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`[OpenAI] Attempt ${attempt + 1} failed:`, lastError.message);

      if (
        lastError.message.includes("401") ||
        lastError.message.includes("403") ||
        lastError.message.includes("invalid_api_key") ||
        lastError.message.includes("Missing OPENAI_API_KEY")
      ) {
        throw lastError;
      }
    }
  }

  throw lastError ?? new Error("askClaude failed after OpenAI retries");
}
