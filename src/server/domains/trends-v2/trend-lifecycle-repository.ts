import "server-only";

import { DatabaseAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { TrendLifecycleEventInsertInput } from "@/server/domains/trends-v2/trend-lifecycle.schemas";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";

export type TrendLifecycleEventRow = Tables<"trend_lifecycle_events">;

function databaseError(message: string, details?: Record<string, unknown>) {
  return new DatabaseAppError(message, details);
}

export async function persistTrendLifecycleEvent(
  input: TrendLifecycleEventInsertInput
): Promise<Result<TrendLifecycleEventRow, AppError>> {
  try {
    const supabase = createServerSupabase();
    const insertData: InsertDto<"trend_lifecycle_events"> = input;
    const { data, error } = await supabase
      .from("trend_lifecycle_events")
      .insert(insertData)
      .select("*")
      .single();

    if (error) {
      return err(databaseError("Failed to persist trend lifecycle event", { error }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}
