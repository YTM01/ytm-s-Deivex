import "server-only";

import { z } from "zod";

export const cursorPaginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().optional(),
});

export type CursorPaginationInput = z.infer<typeof cursorPaginationSchema>;

export type CursorPaginatedResult<T> = {
  items: T[];
  nextCursor: string | null;
};

