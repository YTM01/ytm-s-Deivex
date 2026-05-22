import "server-only";

export type RetryPolicy = {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  jitterRatio: number;
  retryableStatusCodes: number[];
};

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  baseDelayMs: 1_000,
  maxDelayMs: 30_000,
  jitterRatio: 0.2,
  retryableStatusCodes: [408, 425, 429, 500, 502, 503, 504],
};

export function isRetryableStatusCode(
  statusCode: number,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY
) {
  return policy.retryableStatusCodes.includes(statusCode);
}

export function calculateRetryDelayMs(
  attempt: number,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY
) {
  const exponentialDelay = Math.min(
    policy.baseDelayMs * 2 ** Math.max(attempt - 1, 0),
    policy.maxDelayMs
  );
  const jitter = exponentialDelay * policy.jitterRatio * Math.random();
  return Math.round(exponentialDelay + jitter);
}

