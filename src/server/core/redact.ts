import "server-only";

const REDACTED = "[REDACTED]";

const DEFAULT_SENSITIVE_KEYS = [
  "authorization",
  "cookie",
  "email",
  "password",
  "provider_response",
  "recipient",
  "recipients",
  "secret",
  "token",
];

function isSensitiveKey(key: string) {
  const normalized = key.toLowerCase();
  return DEFAULT_SENSITIVE_KEYS.some((sensitiveKey) =>
    normalized.includes(sensitiveKey)
  );
}

export function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        isSensitiveKey(key) ? REDACTED : redactValue(nestedValue),
      ])
    );
  }

  return value;
}

export function redactRecord(
  metadata: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!metadata) return undefined;
  return redactValue(metadata) as Record<string, unknown>;
}

