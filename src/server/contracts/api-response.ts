import "server-only";

import { z } from "zod";

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export type ApiErrorContract = z.infer<typeof apiErrorSchema>;

export type ApiResponseContract<T> =
  | { data: T; error: null }
  | { data: null; error: string | ApiErrorContract };

export function apiSuccess<T>(data: T): ApiResponseContract<T> {
  return { data, error: null };
}

export function apiFailure<T = never>(
  error: string | ApiErrorContract
): ApiResponseContract<T> {
  return { data: null, error };
}

