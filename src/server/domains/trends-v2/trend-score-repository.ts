import "server-only";

import { DatabaseAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { TrendScoreInsertInput } from "@/server/domains/trends-v2/trend-score.schemas";
import { createServerSupabase, type InsertDto, type Tables } from "@/lib/supabase";

export type TrendScoreRow = Tables<"trend_scores">;

function databaseError(message: string, details?: Record<string, unknown>) {
  return new DatabaseAppError(message, details);
}

export async function persistTrendScores(
  inputs: TrendScoreInsertInput[]
): Promise<Result<TrendScoreRow[], AppError>> {
  try {
    if (inputs.length === 0) return ok([]);

    const supabase = createServerSupabase();
    const insertData: InsertDto<"trend_scores">[] = inputs;
    const { data, error } = await supabase
      .from("trend_scores")
      .upsert(insertData, {
        onConflict: "trend_snapshot_id,score_name,score_version,input_hash",
        ignoreDuplicates: false,
      })
      .select("*");

    if (error) {
      return err(databaseError("Failed to persist trend scores", { error }));
    }

    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}
