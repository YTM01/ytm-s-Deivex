import "server-only";

import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  createServerSupabase,
  type InsertDto,
  type Tables,
} from "@/lib/supabase";
import { DAILY_BRIEF_GENERATION_VERSION } from "./daily-brief.schemas";
import type { DailyBriefActionType } from "./daily-brief.schemas";

export type DailyBriefItemWithActions = Tables<"daily_brief_items"> & {
  user_actions: DailyBriefActionType[];
};

export type DailyBriefWithItems = Tables<"daily_briefs"> & {
  items: DailyBriefItemWithActions[];
};

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getDailyBriefForUser(input: {
  userId: string;
  briefDate?: string;
  generationVersion?: string;
}): Promise<Result<DailyBriefWithItems | null, Error>> {
  try {
    const supabase = createServerSupabase();
    const briefDate = input.briefDate ?? todayIsoDate();
    const generationVersion =
      input.generationVersion ?? DAILY_BRIEF_GENERATION_VERSION;

    const { data: brief, error: briefError } = await supabase
      .from("daily_briefs")
      .select("*")
      .eq("user_id", input.userId)
      .eq("brief_date", briefDate)
      .eq("generation_version", generationVersion)
      .neq("status", "archived")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (briefError) {
      return err(
        new DatabaseAppError("Failed to fetch daily brief", {
          cause: briefError.message,
        })
      );
    }

    if (!brief) {
      return ok(null);
    }

    const itemsResult = await getDailyBriefItemsWithActions({
      briefId: brief.id,
      userId: input.userId,
    });

    if (!itemsResult.ok) {
      return err(itemsResult.error);
    }

    return ok({ ...brief, items: itemsResult.data });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createDailyBrief(input: {
  brief: InsertDto<"daily_briefs">;
  items: Array<Omit<InsertDto<"daily_brief_items">, "daily_brief_id">>;
  userId: string;
}): Promise<Result<DailyBriefWithItems, Error>> {
  try {
    const supabase = createServerSupabase();

    const { data: brief, error: briefError } = await supabase
      .from("daily_briefs")
      .insert(input.brief)
      .select("*")
      .single();

    if (briefError) {
      return err(
        new DatabaseAppError("Failed to create daily brief", {
          cause: briefError.message,
        })
      );
    }

    if (input.items.length > 0) {
      const { error: itemsError } = await supabase
        .from("daily_brief_items")
        .insert(
          input.items.map((item) => ({
            ...item,
            daily_brief_id: brief.id,
          }))
        );

      if (itemsError) {
        return err(
          new DatabaseAppError("Failed to create daily brief items", {
            cause: itemsError.message,
          })
        );
      }
    }

    const result = await getDailyBriefForUser({
      userId: input.userId,
      briefDate: brief.brief_date,
      generationVersion: brief.generation_version,
    });

    if (!result.ok) {
      return err(result.error);
    }

    if (!result.data) {
      return err(new DatabaseAppError("Daily brief was created but not found"));
    }

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function getDailyBriefItem(input: {
  itemId: string;
  userId: string;
}): Promise<Result<Tables<"daily_brief_items"> | null, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("daily_brief_items")
      .select("*, daily_briefs!inner(user_id)")
      .eq("id", input.itemId)
      .eq("daily_briefs.user_id", input.userId)
      .maybeSingle();

    if (error) {
      return err(
        new DatabaseAppError("Failed to fetch daily brief item", {
          cause: error.message,
        })
      );
    }

    return ok(data as Tables<"daily_brief_items"> | null);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function getDailyBriefItemsWithActions(input: {
  briefId: string;
  userId: string;
}): Promise<Result<DailyBriefItemWithActions[], Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: items, error: itemsError } = await supabase
      .from("daily_brief_items")
      .select("*")
      .eq("daily_brief_id", input.briefId)
      .order("position", { ascending: true });

    if (itemsError) {
      return err(
        new DatabaseAppError("Failed to fetch daily brief items", {
          cause: itemsError.message,
        })
      );
    }

    const itemIds = (items ?? []).map((item) => item.id);

    if (itemIds.length === 0) {
      return ok([]);
    }

    const { data: actions, error: actionsError } = await supabase
      .from("daily_brief_item_actions")
      .select("daily_brief_item_id, action_type")
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .in("daily_brief_item_id", itemIds);

    if (actionsError) {
      return err(
        new DatabaseAppError("Failed to fetch daily brief item actions", {
          cause: actionsError.message,
        })
      );
    }

    const actionsByItem = new Map<string, DailyBriefActionType[]>();
    for (const action of actions ?? []) {
      const current = actionsByItem.get(action.daily_brief_item_id) ?? [];
      current.push(action.action_type as DailyBriefActionType);
      actionsByItem.set(action.daily_brief_item_id, current);
    }

    return ok(
      (items ?? []).map((item) => ({
        ...item,
        user_actions: actionsByItem.get(item.id) ?? [],
      }))
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}
