import "server-only";

import { z } from "zod";
import { DEFAULT_RETRY_POLICY } from "@/server/queue/retry-policy";

export const jobStatusSchema = z.enum([
  "pending",
  "processing",
  "succeeded",
  "failed",
  "dead",
]);

export const queueJobSchema = z.object({
  id: z.string().uuid(),
  type: z.string().min(1),
  status: jobStatusSchema,
  payload: z.record(z.string(), z.unknown()).default({}),
  attempts: z.number().int().min(0).default(0),
  max_attempts: z.number().int().min(1).default(DEFAULT_RETRY_POLICY.maxAttempts),
  correlation_id: z.string().uuid(),
  causation_id: z.string().uuid().nullable().default(null),
  scheduled_at: z.string().datetime(),
  started_at: z.string().datetime().nullable().default(null),
  completed_at: z.string().datetime().nullable().default(null),
  last_error: z.string().nullable().default(null),
});

export type QueueJobStatus = z.infer<typeof jobStatusSchema>;
export type QueueJobContract = z.infer<typeof queueJobSchema>;

