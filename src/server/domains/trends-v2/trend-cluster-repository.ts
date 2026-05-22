import "server-only";

import { ConflictAppError, DatabaseAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type {
  SignalClusterInsertInput,
  SignalClusterMembershipInsertInput,
} from "@/server/domains/trends-v2/trend-cluster.schemas";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";

export type SignalClusterRow = Tables<"signal_clusters">;
export type SignalClusterMembershipRow = Tables<"signal_cluster_memberships">;

export type SignalClusterPersistResult = {
  record: SignalClusterRow;
  created: boolean;
  duplicate: boolean;
};

function databaseError(message: string, details?: Record<string, unknown>) {
  return new DatabaseAppError(message, details);
}

export async function findActiveSignalClusterByHash(
  clusterHash: string
): Promise<Result<SignalClusterRow | null, AppError>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("signal_clusters")
      .select("*")
      .eq("cluster_hash", clusterHash)
      .in("status", ["active", "merged"])
      .maybeSingle();

    if (error) return err(databaseError("Failed to query signal cluster", { error }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function persistSignalCluster(
  input: SignalClusterInsertInput
): Promise<Result<SignalClusterPersistResult, AppError>> {
  try {
    const existing = await findActiveSignalClusterByHash(input.cluster_hash);
    if (!existing.ok) return err(existing.error);

    if (existing.data) {
      return ok({ record: existing.data, created: false, duplicate: true });
    }

    const supabase = createServerSupabase();
    const insertData: InsertDto<"signal_clusters"> = input;
    const { data, error } = await supabase
      .from("signal_clusters")
      .insert(insertData)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        const conflict = await findActiveSignalClusterByHash(input.cluster_hash);
        if (conflict.ok && conflict.data) {
          return ok({ record: conflict.data, created: false, duplicate: true });
        }

        return err(new ConflictAppError("Signal cluster already exists", { cluster_hash: input.cluster_hash }));
      }

      return err(databaseError("Failed to persist signal cluster", { error }));
    }

    return ok({ record: data, created: true, duplicate: false });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function persistSignalClusterMemberships(
  inputs: SignalClusterMembershipInsertInput[]
): Promise<Result<SignalClusterMembershipRow[], AppError>> {
  try {
    if (inputs.length === 0) return ok([]);

    const supabase = createServerSupabase();
    const insertData: InsertDto<"signal_cluster_memberships">[] = inputs;
    const { data, error } = await supabase
      .from("signal_cluster_memberships")
      .upsert(insertData, {
        onConflict: "signal_id,signal_cluster_id,membership_version",
        ignoreDuplicates: false,
      })
      .select("*");

    if (error) {
      return err(databaseError("Failed to persist signal cluster memberships", { error }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}
