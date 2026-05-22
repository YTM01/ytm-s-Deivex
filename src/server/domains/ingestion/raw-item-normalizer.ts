import "server-only";

import { ValidationAppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { createRawItemHashes } from "@/server/domains/ingestion/raw-item-hashing";
import {
  rawItemInputSchema,
  rawItemInsertSchema,
  type RawItemInput,
  type RawItemInsertInput,
} from "@/server/domains/ingestion/raw-item.schemas";

export function normalizeRawItemInput(
  input: RawItemInput
): Result<RawItemInsertInput, ValidationAppError> {
  const parsed = rawItemInputSchema.safeParse(input);

  if (!parsed.success) {
    return err(
      new ValidationAppError("Invalid raw item input", {
        issues: parsed.error.issues,
      })
    );
  }

  const hashes = createRawItemHashes(parsed.data);
  const insert = rawItemInsertSchema.safeParse({
    ...parsed.data,
    ...hashes,
  });

  if (!insert.success) {
    return err(
      new ValidationAppError("Invalid normalized raw item", {
        issues: insert.error.issues,
      })
    );
  }

  return ok(insert.data);
}
