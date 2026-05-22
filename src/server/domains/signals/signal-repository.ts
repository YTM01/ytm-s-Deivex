import "server-only";

import { ConflictAppError, DatabaseAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { SignalInsertInput } from "@/server/domains/signals/signal.schemas";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";

export type SignalRow = Tables<"signals">;

export type SignalPersistResult = {
  record: SignalRow;
  created: boolean;
  duplicate: boolean;
};

function mapDatabaseError(message: string, details?: Record<string, unknown>) {
  return new DatabaseAppError(message, details);
}

export async function findActiveSignalByDedupHash(
  dedupHash: string
): Promise<Result<SignalRow | null, AppError>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("signals")
      .select("*")
      .eq("dedup_hash", dedupHash)
      .in("status", ["active", "duplicate"])
      .maybeSingle();

    if (error) {
      return err(mapDatabaseError("Failed to query signal by dedup hash", { error }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function persistSignal(
  input: SignalInsertInput
): Promise<Result<SignalPersistResult, AppError>> {
  try {
    const existing = await findActiveSignalByDedupHash(input.dedup_hash);
    if (!existing.ok) return err(existing.error);

    if (existing.data) {
      return ok({
        record: existing.data,
        created: false,
        duplicate: true,
      });
    }

    const supabase = createServerSupabase();
    const insertData: InsertDto<"signals"> = input;
    const { data, error } = await supabase
      .from("signals")
      .insert(insertData)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        const conflicting = await findActiveSignalByDedupHash(input.dedup_hash);
        if (conflicting.ok && conflicting.data) {
          return ok({
            record: conflicting.data,
            created: false,
            duplicate: true,
          });
        }

        return err(
          new ConflictAppError("Signal already exists", {
            dedup_hash: input.dedup_hash,
            raw_item_id: input.raw_item_id,
          })
        );
      }

      return err(mapDatabaseError("Failed to persist signal", { error }));
    }

    return ok({
      record: data,
      created: true,
      duplicate: false,
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}
