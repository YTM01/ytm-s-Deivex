import "server-only";

import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  createServerSupabase,
  type InsertDto,
  type Tables,
  type UpdateDto,
} from "@/lib/supabase";
import type { OpportunityScoreInsertInput } from "./opportunity-scoring";

export type OpportunityRow = Tables<"opportunities">;
export type OpportunityVersionRow = Tables<"opportunity_versions">;
export type OpportunityScoreRow = Tables<"opportunity_scores">;
export type OpportunityTrendLinkRow = Tables<"opportunity_trend_links">;
export type OpportunityActionRow = Tables<"opportunity_actions">;

export type OpportunityWithDetails = OpportunityRow & {
  latest_version: OpportunityVersionRow | null;
  scores: OpportunityScoreRow[];
  trend_links: OpportunityTrendLinkRow[];
  user_actions: Array<OpportunityActionRow["action_type"]>;
};

export async function fetchUserOpportunities(input: {
  userId: string;
  status?: OpportunityRow["status"];
  limit?: number;
}): Promise<Result<OpportunityWithDetails[], Error>> {
  try {
    const supabase = createServerSupabase();
    let query = supabase
      .from("opportunities")
      .select("*")
      .eq("user_id", input.userId)
      .order("updated_at", { ascending: false })
      .limit(input.limit ?? 50);

    if (input.status) {
      query = query.eq("status", input.status);
    }

    const { data: opportunities, error } = await query;

    if (error) {
      return err(new DatabaseAppError("Failed to fetch opportunities", { cause: error.message }));
    }

    return hydrateOpportunityDetails(opportunities ?? [], input.userId);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserOpportunity(input: {
  userId: string;
  opportunityId: string;
}): Promise<Result<OpportunityWithDetails | null, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: opportunity, error } = await supabase
      .from("opportunities")
      .select("*")
      .eq("id", input.opportunityId)
      .eq("user_id", input.userId)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch opportunity", { cause: error.message }));
    }

    if (!opportunity) return ok(null);

    const hydrated = await hydrateOpportunityDetails([opportunity], input.userId);
    if (!hydrated.ok) return err(hydrated.error);

    return ok(hydrated.data[0] ?? null);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createOpportunityFromTrend(input: {
  opportunity: InsertDto<"opportunities">;
  version: Omit<InsertDto<"opportunity_versions">, "opportunity_id" | "version_number">;
  trendLink: Omit<InsertDto<"opportunity_trend_links">, "opportunity_id">;
  buildScores: (ids: {
    opportunityId: string;
    opportunityVersionId: string;
  }) => Result<OpportunityScoreInsertInput[], Error>;
  userId: string;
}): Promise<Result<OpportunityWithDetails, Error>> {
  try {
    const supabase = createServerSupabase();

    const { data: opportunity, error: opportunityError } = await supabase
      .from("opportunities")
      .insert(input.opportunity)
      .select("*")
      .single();

    if (opportunityError || !opportunity) {
      return err(
        new DatabaseAppError("Failed to create opportunity", {
          cause: opportunityError?.message,
        })
      );
    }

    const { data: version, error: versionError } = await supabase
      .from("opportunity_versions")
      .insert({
        ...input.version,
        opportunity_id: opportunity.id,
        version_number: 1,
      })
      .select("*")
      .single();

    if (versionError || !version) {
      return err(
        new DatabaseAppError("Failed to create opportunity version", {
          cause: versionError?.message,
        })
      );
    }

    const { error: latestError } = await supabase
      .from("opportunities")
      .update({ latest_version_id: version.id })
      .eq("id", opportunity.id);

    if (latestError) {
      await cleanupOpportunity(opportunity.id);
      return err(
        new DatabaseAppError("Failed to attach opportunity latest version", {
          cause: latestError.message,
        })
      );
    }

    const { error: linkError } = await supabase.from("opportunity_trend_links").insert({
      ...input.trendLink,
      opportunity_id: opportunity.id,
    });

    if (linkError) {
      await cleanupOpportunity(opportunity.id);
      return err(
        new DatabaseAppError("Failed to link opportunity to trend", {
          cause: linkError.message,
        })
      );
    }

    const scores = input.buildScores({
      opportunityId: opportunity.id,
      opportunityVersionId: version.id,
    });
    if (!scores.ok) {
      await cleanupOpportunity(opportunity.id);
      return err(scores.error);
    }

    const { error: scoresError } = await supabase
      .from("opportunity_scores")
      .insert(scores.data);

    if (scoresError) {
      await cleanupOpportunity(opportunity.id);
      return err(
        new DatabaseAppError("Failed to create opportunity scores", {
          cause: scoresError.message,
        })
      );
    }

    const fetched = await fetchUserOpportunity({
      userId: input.userId,
      opportunityId: opportunity.id,
    });

    if (!fetched.ok) return err(fetched.error);
    if (!fetched.data) {
      return err(new DatabaseAppError("Created opportunity could not be reloaded"));
    }

    return ok(fetched.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function appendOpportunityScores(input: {
  userId: string;
  opportunity: OpportunityWithDetails;
  version: Omit<InsertDto<"opportunity_versions">, "opportunity_id" | "version_number">;
  buildScores: (ids: {
    opportunityId: string;
    opportunityVersionId: string;
  }) => Result<OpportunityScoreInsertInput[], Error>;
}): Promise<Result<OpportunityWithDetails, Error>> {
  try {
    const supabase = createServerSupabase();
    const nextVersion = (input.opportunity.latest_version?.version_number ?? 0) + 1;

    const { data: version, error: versionError } = await supabase
      .from("opportunity_versions")
      .insert({
        ...input.version,
        opportunity_id: input.opportunity.id,
        version_number: nextVersion,
      })
      .select("*")
      .single();

    if (versionError || !version) {
      return err(
        new DatabaseAppError("Failed to append opportunity version", {
          cause: versionError?.message,
        })
      );
    }

    const snapshot = input.version.snapshot_data as Record<string, unknown>;
    const { error: updateError } = await supabase
      .from("opportunities")
      .update({
        latest_version_id: version.id,
        title: typeof snapshot.title === "string" ? snapshot.title : input.opportunity.title,
        summary:
          typeof snapshot.summary === "string" ? snapshot.summary : input.opportunity.summary,
      })
      .eq("id", input.opportunity.id);

    if (updateError) {
      await cleanupOpportunityVersion(version.id);
      return err(
        new DatabaseAppError("Failed to update opportunity latest version", {
          cause: updateError.message,
        })
      );
    }

    const scores = input.buildScores({
      opportunityId: input.opportunity.id,
      opportunityVersionId: version.id,
    });
    if (!scores.ok) {
      await cleanupOpportunityVersion(version.id);
      return err(scores.error);
    }

    const { error: scoresError } = await supabase
      .from("opportunity_scores")
      .insert(scores.data);

    if (scoresError) {
      await cleanupOpportunityVersion(version.id);
      return err(
        new DatabaseAppError("Failed to append opportunity scores", {
          cause: scoresError.message,
        })
      );
    }

    const fetched = await fetchUserOpportunity({
      userId: input.userId,
      opportunityId: input.opportunity.id,
    });

    if (!fetched.ok) return err(fetched.error);
    if (!fetched.data) {
      return err(new DatabaseAppError("Updated opportunity could not be reloaded"));
    }

    return ok(fetched.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateOpportunityStatus(input: {
  userId: string;
  opportunityId: string;
  status: OpportunityRow["status"];
}): Promise<Result<OpportunityWithDetails, Error>> {
  try {
    const supabase = createServerSupabase();
    const { error } = await supabase
      .from("opportunities")
      .update({ status: input.status } satisfies UpdateDto<"opportunities">)
      .eq("id", input.opportunityId)
      .eq("user_id", input.userId);

    if (error) {
      return err(new DatabaseAppError("Failed to update opportunity status", { cause: error.message }));
    }

    const fetched = await fetchUserOpportunity(input);
    if (!fetched.ok) return err(fetched.error);
    if (!fetched.data) return err(new DatabaseAppError("Updated opportunity not found"));

    return ok(fetched.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function recordOpportunityAction(input: {
  userId: string;
  opportunityId: string;
  actionType: OpportunityActionRow["action_type"];
  metadata?: Record<string, unknown>;
}): Promise<Result<OpportunityActionRow, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: existing, error: existingError } = await supabase
      .from("opportunity_actions")
      .select("*")
      .eq("opportunity_id", input.opportunityId)
      .eq("user_id", input.userId)
      .eq("action_type", input.actionType)
      .is("deleted_at", null)
      .maybeSingle();

    if (existingError) {
      return err(
        new DatabaseAppError("Failed to inspect opportunity action", {
          cause: existingError.message,
        })
      );
    }

    const mutation = existing
      ? supabase
          .from("opportunity_actions")
          .update({ metadata: input.metadata ?? existing.metadata })
          .eq("id", existing.id)
          .select("*")
          .single()
      : supabase
          .from("opportunity_actions")
          .insert({
            opportunity_id: input.opportunityId,
            user_id: input.userId,
            action_type: input.actionType,
            metadata: input.metadata ?? {},
          })
          .select("*")
          .single();

    const { data, error } = await mutation;

    if (error || !data) {
      return err(
        new DatabaseAppError("Failed to record opportunity action", {
          cause: error?.message,
        })
      );
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function hydrateOpportunityDetails(
  opportunities: OpportunityRow[],
  userId: string
): Promise<Result<OpportunityWithDetails[], Error>> {
  try {
    if (opportunities.length === 0) return ok([]);

    const supabase = createServerSupabase();
    const opportunityIds = opportunities.map((opportunity) => opportunity.id);
    const latestVersionIds = opportunities
      .map((opportunity) => opportunity.latest_version_id)
      .filter((id): id is string => Boolean(id));

    const [versionsResult, scoresResult, linksResult, actionsResult] = await Promise.all([
      latestVersionIds.length > 0
        ? supabase.from("opportunity_versions").select("*").in("id", latestVersionIds)
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("opportunity_scores")
        .select("*")
        .in("opportunity_id", opportunityIds),
      supabase
        .from("opportunity_trend_links")
        .select("*")
        .in("opportunity_id", opportunityIds),
      supabase
        .from("opportunity_actions")
        .select("*")
        .eq("user_id", userId)
        .in("opportunity_id", opportunityIds)
        .is("deleted_at", null),
    ]);

    if (versionsResult.error) {
      return err(new DatabaseAppError("Failed to hydrate opportunity versions", { cause: versionsResult.error.message }));
    }
    if (scoresResult.error) {
      return err(new DatabaseAppError("Failed to hydrate opportunity scores", { cause: scoresResult.error.message }));
    }
    if (linksResult.error) {
      return err(new DatabaseAppError("Failed to hydrate opportunity trend links", { cause: linksResult.error.message }));
    }
    if (actionsResult.error) {
      return err(new DatabaseAppError("Failed to hydrate opportunity actions", { cause: actionsResult.error.message }));
    }

    const versionsById = new Map(
      (versionsResult.data ?? []).map((version) => [version.id, version])
    );

    const scoresByOpportunity = groupBy(scoresResult.data ?? [], "opportunity_id");
    const linksByOpportunity = groupBy(linksResult.data ?? [], "opportunity_id");
    const actionsByOpportunity = groupBy(actionsResult.data ?? [], "opportunity_id");

    return ok(
      opportunities.map((opportunity) => ({
        ...opportunity,
        latest_version: opportunity.latest_version_id
          ? versionsById.get(opportunity.latest_version_id) ?? null
          : null,
        scores: scoresByOpportunity.get(opportunity.id) ?? [],
        trend_links: linksByOpportunity.get(opportunity.id) ?? [],
        user_actions: (actionsByOpportunity.get(opportunity.id) ?? []).map(
          (action) => action.action_type
        ),
      }))
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}

function groupBy<T extends Record<K, string>, K extends keyof T>(items: T[], key: K) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const groupKey = item[key];
    map.set(groupKey, [...(map.get(groupKey) ?? []), item]);
  }
  return map;
}

async function cleanupOpportunity(opportunityId: string) {
  try {
    await createServerSupabase().from("opportunities").delete().eq("id", opportunityId);
  } catch {
    // Best-effort cleanup. The original database error is returned to the caller.
  }
}

async function cleanupOpportunityVersion(versionId: string) {
  try {
    await createServerSupabase().from("opportunity_versions").delete().eq("id", versionId);
  } catch {
    // Best-effort cleanup. The original database error is returned to the caller.
  }
}
