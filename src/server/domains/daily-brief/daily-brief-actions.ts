import "server-only";

import { DatabaseAppError, NotFoundAppError, normalizeError } from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";
import { createServerSupabase, type Tables } from "@/lib/supabase";
import {
  recordDailyBriefActionInputSchema,
  type RecordDailyBriefActionInput,
} from "./daily-brief.schemas";
import { getDailyBriefItem } from "./daily-brief-repository";

export async function recordDailyBriefAction(input: {
  userId: string;
  workspaceId?: string | null;
  action: RecordDailyBriefActionInput;
}): Promise<Result<Tables<"daily_brief_item_actions">, Error>> {
  const parsed = recordDailyBriefActionInputSchema.safeParse(input.action);

  if (!parsed.success) {
    return err(normalizeError(parsed.error));
  }

  const context = createRequestContext({
    source: "daily-brief.actions",
    userId: input.userId,
    workspaceId: input.workspaceId ?? null,
    actorType: "user",
    actorId: input.userId,
  });

  try {
    const itemResult = await getDailyBriefItem({
      itemId: parsed.data.daily_brief_item_id,
      userId: input.userId,
    });

    if (!itemResult.ok) {
      return err(itemResult.error);
    }

    if (!itemResult.data) {
      return err(new NotFoundAppError("Daily brief item not found"));
    }

    const supabase = createServerSupabase();
    const { data: existing, error: existingError } = await supabase
      .from("daily_brief_item_actions")
      .select("*")
      .eq("daily_brief_item_id", itemResult.data.id)
      .eq("user_id", input.userId)
      .eq("action_type", parsed.data.action_type)
      .is("deleted_at", null)
      .maybeSingle();

    if (existingError) {
      return err(
        new DatabaseAppError("Failed to check daily brief action", {
          cause: existingError.message,
        })
      );
    }

    if (existing) {
      return ok(existing);
    }

    const { data, error } = await supabase
      .from("daily_brief_item_actions")
      .insert({
        daily_brief_item_id: itemResult.data.id,
        trend_id: itemResult.data.trend_id,
        user_id: input.userId,
        action_type: parsed.data.action_type,
        generation_version: itemResult.data.generation_version,
        metadata: parsed.data.metadata ?? {},
      })
      .select("*")
      .single();

    if (error) {
      return err(
        new DatabaseAppError("Failed to record daily brief action", {
          cause: error.message,
        })
      );
    }

    await safeEmitEvent({
      name: "daily_brief.action.recorded",
      version: 1,
      workspace_id: input.workspaceId ?? null,
      user_id: input.userId,
      actor_type: "user",
      actor_id: input.userId,
      correlation_id: context.correlationId,
      causation_id: context.causationId ?? null,
      source: context.source,
      payload: {
        daily_brief_item_id: itemResult.data.id,
        trend_id: itemResult.data.trend_id,
        action_type: parsed.data.action_type,
        generation_version: itemResult.data.generation_version,
      },
      metadata: parsed.data.metadata ?? {},
    });

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}
