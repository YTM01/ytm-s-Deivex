import Anthropic from "@anthropic-ai/sdk";
import { parseAiJson } from "@/lib/ai-json";

const MODEL = "claude-sonnet-4-20250514";
const MAX_RETRIES = 1;

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY");
    client = new Anthropic({ apiKey });
  }
  return client;
}

export async function askClaude(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number; temperature?: number; json?: boolean }
): Promise<string> {
  const wantJson = options?.json === true;

  // Forcer la réponse JSON en ajoutant une instruction au system prompt
  const finalSystemPrompt = wantJson
    ? `${systemPrompt}\n\nIMPORTANT: Tu DOIS répondre UNIQUEMENT avec du JSON valide. Pas de texte avant ou après le JSON.`
    : systemPrompt;

  // Température plus basse pour le JSON (déterministe)
  const temperature = options?.temperature ?? (wantJson ? 0 : 0.3);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        const delay = Math.pow(2, attempt) * 1000;
        console.log(`[Claude] Retry ${attempt}/${MAX_RETRIES} after ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      const response = await getClient().messages.create({
        model: MODEL,
        max_tokens: options?.maxTokens ?? 4096,
        temperature,
        system: finalSystemPrompt,
        messages: [{ role: "user", content: userMessage }],
      });

      // Log token usage
      console.log(
        `[Claude] Tokens — input: ${response.usage.input_tokens}, output: ${response.usage.output_tokens}, total: ${response.usage.input_tokens + response.usage.output_tokens}`
      );

      const block = response.content[0];
      if (block.type !== "text") {
        throw new Error(`Unexpected response type: ${block.type}`);
      }

      // Valider le JSON si demandé — sinon retry
      if (wantJson) {
        parseAiJson<unknown>(block.text, "Claude response");
      }

      return block.text;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`[Claude] Attempt ${attempt + 1} failed:`, lastError.message);

      // Ne pas retry sur les erreurs d'authentification ou de validation
      if (
        lastError.message.includes("401") ||
        lastError.message.includes("403") ||
        lastError.message.includes("invalid_api_key")
      ) {
        throw lastError;
      }
    }
  }

  throw lastError ?? new Error("askClaude failed after retries");
}
