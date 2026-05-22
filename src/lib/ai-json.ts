export class AiJsonParseError extends Error {
  preview: string;

  constructor(label: string, cause: unknown, raw: string) {
    const causeMessage = cause instanceof Error ? cause.message : String(cause);
    const preview = raw.replace(/\s+/g, " ").slice(0, 500);

    super(`${label} returned invalid JSON: ${causeMessage}. Preview: ${preview}`);
    this.name = "AiJsonParseError";
    this.preview = preview;
  }
}

function stripCodeFence(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1]?.trim() ?? trimmed;
}

function extractBalancedJson(text: string) {
  const start = text.search(/[\[{]/);
  if (start === -1) return text.trim();

  const opening = text[start];
  const closing = opening === "[" ? "]" : "}";
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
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
    } else if (char === opening) {
      depth += 1;
    } else if (char === closing) {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, index + 1).trim();
      }
    }
  }

  return text.slice(start).trim();
}

export function parseAiJson<T>(raw: string, label: string): T {
  const cleaned = extractBalancedJson(stripCodeFence(raw));

  try {
    return JSON.parse(cleaned) as T;
  } catch (error) {
    throw new AiJsonParseError(label, error, raw);
  }
}
