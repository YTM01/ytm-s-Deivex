import "server-only";

import { ConflictAppError, DatabaseAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { RawItemInsertInput } from "@/server/domains/ingestion/raw-item.schemas";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";

export type RawItemRow = Tables<"raw_items">;

export type RawItemPersistResult = {
  record: RawItemRow;
  created: boolean;
  duplicate: boolean;
  duplicateReason: "canonical_hash" | "source_external_id" | null;
};

function mapDatabaseError(message: string, details?: Record<string, unknown>) {
  return new DatabaseAppError(message, details);
}

export async function findActiveRawItemByCanonicalHash(
  canonicalHash: string
): Promise<Result<RawItemRow | null, AppError>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("raw_items")
      .select("*")
      .eq("canonical_hash", canonicalHash)
      .in("status", ["active", "duplicate"])
      .maybeSingle();

    if (error) {
      return err(mapDatabaseError("Failed to query raw item by canonical hash", { error }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function findActiveRawItemBySourceExternalId(input: {
  source_id: string;
  external_id: string;
}): Promise<Result<RawItemRow | null, AppError>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("raw_items")
      .select("*")
      .eq("source_id", input.source_id)
      .eq("external_id", input.external_id)
      .in("status", ["active", "duplicate"])
      .maybeSingle();

    if (error) {
      return err(mapDatabaseError("Failed to query raw item by source external id", { error }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function persistRawItem(
  input: RawItemInsertInput
): Promise<Result<RawItemPersistResult, AppError>> {
  try {
    const byCanonicalHash = await findActiveRawItemByCanonicalHash(input.canonical_hash);
    if (!byCanonicalHash.ok) return err(byCanonicalHash.error);

    if (byCanonicalHash.data) {
      return ok({
        record: byCanonicalHash.data,
        created: false,
        duplicate: true,
        duplicateReason: "canonical_hash",
      });
    }

    if (input.source_id && input.external_id) {
      const byExternalId = await findActiveRawItemBySourceExternalId({
        source_id: input.source_id,
        external_id: input.external_id,
      });
      if (!byExternalId.ok) return err(byExternalId.error);

      if (byExternalId.data) {
        return ok({
          record: byExternalId.data,
          created: false,
          duplicate: true,
          duplicateReason: "source_external_id",
        });
      }
    }

    const supabase = createServerSupabase();
    const insertData: InsertDto<"raw_items"> = input;
    const { data, error } = await supabase
      .from("raw_items")
      .insert(insertData)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        const conflictingByHash = await findActiveRawItemByCanonicalHash(input.canonical_hash);
        if (conflictingByHash.ok && conflictingByHash.data) {
          return ok({
            record: conflictingByHash.data,
            created: false,
            duplicate: true,
            duplicateReason: "canonical_hash",
          });
        }

        if (input.source_id && input.external_id) {
          const conflictingByExternalId = await findActiveRawItemBySourceExternalId({
            source_id: input.source_id,
            external_id: input.external_id,
          });

          if (conflictingByExternalId.ok && conflictingByExternalId.data) {
            return ok({
              record: conflictingByExternalId.data,
              created: false,
              duplicate: true,
              duplicateReason: "source_external_id",
            });
          }
        }

        return err(
          new ConflictAppError("Raw item already exists", {
            canonical_hash: input.canonical_hash,
            source_id: input.source_id,
            external_id: input.external_id,
          })
        );
      }

      return err(mapDatabaseError("Failed to persist raw item", { error }));
    }

    return ok({
      record: data,
      created: true,
      duplicate: false,
      duplicateReason: null,
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}
