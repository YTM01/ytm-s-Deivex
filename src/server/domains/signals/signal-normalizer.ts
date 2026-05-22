import "server-only";

import { ValidationAppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { buildSignalDedupHash } from "@/server/domains/signals/signal-deduper";
import {
  signalCandidateSchema,
  signalInsertSchema,
  type SignalCandidateInput,
  type SignalInsertInput,
} from "@/server/domains/signals/signal.schemas";

export function normalizeSignalCandidate(
  input: SignalCandidateInput
): Result<SignalInsertInput, ValidationAppError> {
  const parsed = signalCandidateSchema.safeParse(input);

  if (!parsed.success) {
    return err(
      new ValidationAppError("Invalid signal candidate input", {
        issues: parsed.error.issues,
      })
    );
  }

  const dedupHash = buildSignalDedupHash(parsed.data);
  const insert = signalInsertSchema.safeParse({
    ...parsed.data,
    dedup_hash: dedupHash,
    scored_at: new Date().toISOString(),
  });

  if (!insert.success) {
    return err(
      new ValidationAppError("Invalid normalized signal", {
        issues: insert.error.issues,
      })
    );
  }

  return ok(insert.data);
}
