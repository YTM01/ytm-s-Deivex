import "server-only";

import {
  createServerSupabase,
  type InsertDto,
  type Tables,
  type UpdateDto,
} from "@/lib/supabase";
import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";

export type WatchlistRow = Tables<"watchlists">;
export type WatchlistKeywordRow = Tables<"watchlist_keywords">;
export type WatchlistSourceRow = Tables<"watchlist_sources">;
export type WatchlistCompetitorRow = Tables<"watchlist_competitors">;
export type CompetitorRow = Tables<"competitors">;
export type CompetitorSourceRow = Tables<"competitor_sources">;
export type MonitoringJobRow = Tables<"monitoring_jobs">;
export type MonitoringRunRow = Tables<"monitoring_runs">;
export type CompetitorSnapshotRow = Tables<"competitor_snapshots">;
export type CompetitorChangeRow = Tables<"competitor_changes">;
export type CompetitiveResearchReportRow = Tables<"competitive_research_reports">;
export type CompetitiveResearchReportVersionRow = Tables<"competitive_research_report_versions">;

export type CompetitiveResearchReportWithVersion = CompetitiveResearchReportRow & {
  latest_version: CompetitiveResearchReportVersionRow | null;
};

export async function fetchUserWatchlists(userId: string): Promise<Result<WatchlistRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("watchlists")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .neq("status", "archived")
      .order("updated_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch watchlists", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserWatchlist(input: {
  userId: string;
  watchlistId: string;
}): Promise<Result<WatchlistRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("watchlists")
      .select("*")
      .eq("id", input.watchlistId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch watchlist", { cause: error.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createWatchlist(input: {
  watchlist: InsertDto<"watchlists">;
  keywords: Array<Omit<InsertDto<"watchlist_keywords">, "watchlist_id" | "user_id">>;
  sources: Array<Omit<InsertDto<"watchlist_sources">, "watchlist_id" | "user_id">>;
  competitorIds: string[];
}): Promise<Result<WatchlistRow, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: watchlist, error } = await supabase
      .from("watchlists")
      .insert(input.watchlist)
      .select("*")
      .single();

    if (error || !watchlist) {
      return err(new DatabaseAppError("Failed to create watchlist", { cause: error?.message }));
    }

    if (input.keywords.length > 0) {
      const { error: keywordError } = await supabase.from("watchlist_keywords").insert(
        input.keywords.map((keyword) => ({
          ...keyword,
          user_id: watchlist.user_id,
          workspace_id: watchlist.workspace_id,
          watchlist_id: watchlist.id,
        }))
      );
      if (keywordError) {
        return err(new DatabaseAppError("Failed to create watchlist keywords", { cause: keywordError.message }));
      }
    }

    if (input.sources.length > 0) {
      const { error: sourceError } = await supabase.from("watchlist_sources").insert(
        input.sources.map((source) => ({
          ...source,
          user_id: watchlist.user_id,
          workspace_id: watchlist.workspace_id,
          watchlist_id: watchlist.id,
        }))
      );
      if (sourceError) {
        return err(new DatabaseAppError("Failed to create watchlist sources", { cause: sourceError.message }));
      }
    }

    if (input.competitorIds.length > 0) {
      const { error: linkError } = await supabase.from("watchlist_competitors").insert(
        input.competitorIds.map((competitorId) => ({
          user_id: watchlist.user_id,
          workspace_id: watchlist.workspace_id,
          watchlist_id: watchlist.id,
          competitor_id: competitorId,
        }))
      );
      if (linkError) {
        return err(new DatabaseAppError("Failed to link watchlist competitors", { cause: linkError.message }));
      }
    }

    return ok(watchlist);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateWatchlist(input: {
  userId: string;
  watchlistId: string;
  patch: UpdateDto<"watchlists">;
}): Promise<Result<WatchlistRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("watchlists")
      .update(input.patch)
      .eq("id", input.watchlistId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to update watchlist", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export function archiveWatchlist(input: {
  userId: string;
  watchlistId: string;
}): Promise<Result<WatchlistRow, Error>> {
  return updateWatchlist({
    userId: input.userId,
    watchlistId: input.watchlistId,
    patch: { status: "archived", deleted_at: new Date().toISOString() },
  });
}

export async function fetchUserCompetitors(userId: string): Promise<Result<CompetitorRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitors")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .neq("status", "archived")
      .order("updated_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch competitors", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserCompetitor(input: {
  userId: string;
  competitorId: string;
}): Promise<Result<CompetitorRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitors")
      .select("*")
      .eq("id", input.competitorId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch competitor", { cause: error.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createCompetitor(input: {
  competitor: InsertDto<"competitors">;
  sources: Array<Omit<InsertDto<"competitor_sources">, "competitor_id" | "user_id">>;
}): Promise<Result<CompetitorRow, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: competitor, error } = await supabase
      .from("competitors")
      .insert(input.competitor)
      .select("*")
      .single();

    if (error || !competitor) {
      return err(new DatabaseAppError("Failed to create competitor", { cause: error?.message }));
    }

    if (input.sources.length > 0) {
      const { error: sourceError } = await supabase.from("competitor_sources").insert(
        input.sources.map((source) => ({
          ...source,
          user_id: competitor.user_id,
          workspace_id: competitor.workspace_id,
          competitor_id: competitor.id,
        }))
      );
      if (sourceError) {
        return err(new DatabaseAppError("Failed to create competitor sources", { cause: sourceError.message }));
      }
    }

    return ok(competitor);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateCompetitor(input: {
  userId: string;
  competitorId: string;
  patch: UpdateDto<"competitors">;
}): Promise<Result<CompetitorRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitors")
      .update(input.patch)
      .eq("id", input.competitorId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to update competitor", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export function archiveCompetitor(input: {
  userId: string;
  competitorId: string;
}): Promise<Result<CompetitorRow, Error>> {
  return updateCompetitor({
    userId: input.userId,
    competitorId: input.competitorId,
    patch: { status: "archived", deleted_at: new Date().toISOString() },
  });
}

export async function fetchCompetitorSources(input: {
  userId: string;
  competitorId: string;
}): Promise<Result<CompetitorSourceRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitor_sources")
      .select("*")
      .eq("user_id", input.userId)
      .eq("competitor_id", input.competitorId)
      .eq("status", "active")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch competitor sources", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchCompetitorSource(input: {
  userId: string;
  competitorSourceId: string;
}): Promise<Result<CompetitorSourceRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitor_sources")
      .select("*")
      .eq("id", input.competitorSourceId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch competitor source", { cause: error.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createCompetitorSource(
  source: InsertDto<"competitor_sources">
): Promise<Result<CompetitorSourceRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitor_sources")
      .insert(source)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create competitor source", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createMonitoringJob(
  job: InsertDto<"monitoring_jobs">
): Promise<Result<MonitoringJobRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("monitoring_jobs")
      .insert(job)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create monitoring job", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createMonitoringRun(
  run: InsertDto<"monitoring_runs">
): Promise<Result<MonitoringRunRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("monitoring_runs")
      .insert(run)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create monitoring run", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateMonitoringRun(input: {
  runId: string;
  patch: UpdateDto<"monitoring_runs">;
}): Promise<Result<MonitoringRunRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("monitoring_runs")
      .update(input.patch)
      .eq("id", input.runId)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to update monitoring run", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchMonitoringRuns(input: {
  userId: string;
  limit?: number;
}): Promise<Result<MonitoringRunRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("monitoring_runs")
      .select("*")
      .eq("user_id", input.userId)
      .order("created_at", { ascending: false })
      .limit(input.limit ?? 50);

    if (error) return err(new DatabaseAppError("Failed to fetch monitoring runs", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createCompetitorSnapshot(
  snapshot: InsertDto<"competitor_snapshots">
): Promise<Result<CompetitorSnapshotRow, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("competitor_snapshots")
      .upsert(snapshot, { onConflict: "competitor_source_id,snapshot_version,input_hash" })
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create competitor snapshot", { cause: error?.message }));

    await supabase
      .from("competitor_sources")
      .update({ last_snapshot_at: data.captured_at })
      .eq("id", data.competitor_source_id);

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchLatestSnapshots(input: {
  userId: string;
  competitorId: string;
  competitorSourceId?: string;
  limit?: number;
}): Promise<Result<CompetitorSnapshotRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("competitor_snapshots")
      .select("*")
      .eq("user_id", input.userId)
      .eq("competitor_id", input.competitorId)
      .order("captured_at", { ascending: false })
      .limit(input.limit ?? 2);

    if (input.competitorSourceId) {
      query = query.eq("competitor_source_id", input.competitorSourceId);
    }

    const { data, error } = await query;
    if (error) return err(new DatabaseAppError("Failed to fetch competitor snapshots", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchSnapshot(input: {
  userId: string;
  snapshotId: string;
}): Promise<Result<CompetitorSnapshotRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitor_snapshots")
      .select("*")
      .eq("id", input.snapshotId)
      .eq("user_id", input.userId)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch competitor snapshot", { cause: error.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createCompetitorChange(
  change: InsertDto<"competitor_changes">
): Promise<Result<CompetitorChangeRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitor_changes")
      .insert(change)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") return ok(null);
      return err(new DatabaseAppError("Failed to create competitor change", { cause: error.message }));
    }
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchCompetitorChanges(input: {
  userId: string;
  competitorId?: string;
  limit?: number;
}): Promise<Result<CompetitorChangeRow[], Error>> {
  try {
    let query = createServerSupabase()
      .from("competitor_changes")
      .select("*")
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .order("detected_at", { ascending: false })
      .limit(input.limit ?? 50);

    if (input.competitorId) query = query.eq("competitor_id", input.competitorId);

    const { data, error } = await query;
    if (error) return err(new DatabaseAppError("Failed to fetch competitor changes", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createResearchReportWithVersion(input: {
  report: InsertDto<"competitive_research_reports">;
  version: Omit<InsertDto<"competitive_research_report_versions">, "report_id" | "version_number">;
}): Promise<Result<CompetitiveResearchReportWithVersion, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: report, error } = await supabase
      .from("competitive_research_reports")
      .insert(input.report)
      .select("*")
      .single();

    if (error || !report) return err(new DatabaseAppError("Failed to create research report", { cause: error?.message }));

    const { data: version, error: versionError } = await supabase
      .from("competitive_research_report_versions")
      .insert({ ...input.version, report_id: report.id, version_number: 1 })
      .select("*")
      .single();

    if (versionError || !version) {
      return err(new DatabaseAppError("Failed to create research report version", { cause: versionError?.message }));
    }

    const { data: updated, error: updateError } = await supabase
      .from("competitive_research_reports")
      .update({
        latest_version_id: version.id,
        status: input.version.status === "failed" ? "failed" : "generated",
      })
      .eq("id", report.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return err(new DatabaseAppError("Failed to update research report latest version", { cause: updateError?.message }));
    }

    return ok({ ...updated, latest_version: version });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchResearchReports(input: {
  userId: string;
  limit?: number;
}): Promise<Result<CompetitiveResearchReportWithVersion[], Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: reports, error } = await supabase
      .from("competitive_research_reports")
      .select("*")
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(input.limit ?? 50);

    if (error) return err(new DatabaseAppError("Failed to fetch research reports", { cause: error.message }));
    return hydrateReports(reports ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchResearchReport(input: {
  userId: string;
  reportId: string;
}): Promise<Result<CompetitiveResearchReportWithVersion | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("competitive_research_reports")
      .select("*")
      .eq("id", input.reportId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch research report", { cause: error.message }));
    if (!data) return ok(null);

    const hydrated = await hydrateReports([data]);
    if (!hydrated.ok) return err(hydrated.error);
    return ok(hydrated.data[0] ?? null);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function hydrateReports(
  reports: CompetitiveResearchReportRow[]
): Promise<Result<CompetitiveResearchReportWithVersion[], Error>> {
  try {
    const versionIds = reports
      .map((report) => report.latest_version_id)
      .filter((id): id is string => Boolean(id));

    if (versionIds.length === 0) {
      return ok(reports.map((report) => ({ ...report, latest_version: null })));
    }

    const { data: versions, error } = await createServerSupabase()
      .from("competitive_research_report_versions")
      .select("*")
      .in("id", versionIds);

    if (error) return err(new DatabaseAppError("Failed to fetch report versions", { cause: error.message }));

    const byId = new Map((versions ?? []).map((version) => [version.id, version]));
    return ok(
      reports.map((report) => ({
        ...report,
        latest_version: report.latest_version_id ? byId.get(report.latest_version_id) ?? null : null,
      }))
    );
  } catch (error) {
    return err(normalizeError(error));
  }
}
