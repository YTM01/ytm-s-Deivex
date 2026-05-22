import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import { buildGenericInputHash } from "@/server/domains/trends-v2/trend-fingerprint";
import { TRENDS_V2_LIFECYCLE_VERSION } from "@/server/domains/trends-v2/scoring-versions";
import {
  trendLifecycleEventInsertSchema,
  type TrendLifecycleEventInsertInput,
} from "@/server/domains/trends-v2/trend-lifecycle.schemas";
import type { TrendSnapshotRow } from "@/server/domains/trends-v2/trend-snapshot-repository";

export function createTrendLifecycleEvent(input: {
  snapshot: TrendSnapshotRow;
  event_type: TrendLifecycleEventInsertInput["event_type"];
  from_status?: string | null;
  to_status: string;
  reason: string;
  metadata?: Record<string, unknown>;
}): Result<TrendLifecycleEventInsertInput, AppError> {
  try {
    const inputHash = buildGenericInputHash(TRENDS_V2_LIFECYCLE_VERSION, {
      snapshotId: input.snapshot.id,
      snapshotInputHash: input.snapshot.input_hash,
      eventType: input.event_type,
      fromStatus: input.from_status ?? null,
      toStatus: input.to_status,
      reason: input.reason,
    });

    const parsed = trendLifecycleEventInsertSchema.safeParse({
      workspace_id: input.snapshot.workspace_id,
      user_id: input.snapshot.user_id,
      trend_snapshot_id: input.snapshot.id,
      event_type: input.event_type,
      from_status: input.from_status ?? null,
      to_status: input.to_status,
      input_hash: inputHash,
      reason: input.reason,
      metadata: {
        lifecycleVersion: TRENDS_V2_LIFECYCLE_VERSION,
        deterministic: true,
        ...input.metadata,
      },
    });

    if (!parsed.success) {
      return err(
        new ValidationAppError("Invalid Trends V2 lifecycle event", {
          issues: parsed.error.issues,
        })
      );
    }

    return ok(parsed.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateTrendLifecycleEvent(input: {
  snapshot: TrendSnapshotRow;
  event_type: TrendLifecycleEventInsertInput["event_type"];
  from_status?: string | null;
  to_status: string;
  reason: string;
  metadata?: Record<string, unknown>;
}): Promise<Result<TrendLifecycleEventInsertInput, AppError>> {
  try {
    return createTrendLifecycleEvent(input);
  } catch (error) {
    return err(normalizeError(error));
  }
}
