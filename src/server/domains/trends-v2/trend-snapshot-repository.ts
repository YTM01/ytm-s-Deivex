import "server-only";

import { ConflictAppError, DatabaseAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { TrendSnapshotInsertInput } from "@/server/domains/trends-v2/trend-snapshot.schemas";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";

export type TrendSnapshotRow = Tables<"trend_snapshots">;

export type TrendSnapshotPersistResult = {
  record: TrendSnapshotRow;
  created: boolean;
  duplicate: boolean;
};

function databaseError(message: string, details?: Record<string, unknown>) {
  return new DatabaseAppError(message, details);
}

export async function findTrendSnapshotByVersionHash(input: {
  signal_cluster_id: string;
  snapshot_version: string;
  input_hash: string;
}): Promise<Result<TrendSnapshotRow | null, AppError>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("trend_snapshots")
      .select("*")
      .eq("signal_cluster_id", input.signal_cluster_id)
      .eq("snapshot_version", input.snapshot_version)
      .eq("input_hash", input.input_hash)
      .maybeSingle();

    if (error) return err(databaseError("Failed to query trend snapshot", { error }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function persistTrendSnapshot(
  input: TrendSnapshotInsertInput
): Promise<Result<TrendSnapshotPersistResult, AppError>> {
  try {
    const existing = await findTrendSnapshotByVersionHash({
      signal_cluster_id: input.signal_cluster_id,
      snapshot_version: input.snapshot_version,
      input_hash: input.input_hash,
    });
    if (!existing.ok) return err(existing.error);

    if (existing.data) {
      return ok({ record: existing.data, created: false, duplicate: true });
    }

    const supabase = createServerSupabase();
    const insertData: InsertDto<"trend_snapshots"> = input;
    const { data, error } = await supabase
      .from("trend_snapshots")
      .insert(insertData)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        const conflict = await findTrendSnapshotByVersionHash({
          signal_cluster_id: input.signal_cluster_id,
          snapshot_version: input.snapshot_version,
          input_hash: input.input_hash,
        });
        if (conflict.ok && conflict.data) {
          return ok({ record: conflict.data, created: false, duplicate: true });
        }

        return err(new ConflictAppError("Trend snapshot already exists", { input_hash: input.input_hash }));
      }

      return err(databaseError("Failed to persist trend snapshot", { error }));
    }

    return ok({ record: data, created: true, duplicate: false });
  } catch (error) {
    return err(normalizeError(error));
  }
}
