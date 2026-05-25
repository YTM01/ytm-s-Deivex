import "server-only";

import {
  createServerSupabase,
  type InsertDto,
  type Tables,
  type UpdateDto,
} from "@/lib/supabase";
import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";

export type ReportRow = Tables<"reports">;
export type ReportVersionRow = Tables<"report_versions">;
export type ReportExportRow = Tables<"report_exports">;

export type ReportWithLatestVersion = ReportRow & {
  latest_version: ReportVersionRow | null;
};

export async function listReports(input: {
  userId: string;
  status?: ReportRow["status"];
  reportType?: ReportRow["report_type"];
  limit: number;
}): Promise<Result<ReportWithLatestVersion[], Error>> {
  try {
    let query = createServerSupabase()
      .from("reports")
      .select("*")
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(input.limit);

    if (input.status) query = query.eq("status", input.status);
    if (input.reportType) query = query.eq("report_type", input.reportType);

    const { data, error } = await query;
    if (error) {
      return err(new DatabaseAppError("Failed to fetch reports", { cause: error.message }));
    }

    return hydrateReports(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function getReport(input: {
  userId: string;
  reportId: string;
}): Promise<Result<ReportWithLatestVersion | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("reports")
      .select("*")
      .eq("id", input.reportId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch report", { cause: error.message }));
    }
    if (!data) return ok(null);

    const hydrated = await hydrateReports([data]);
    if (!hydrated.ok) return err(hydrated.error);
    return ok(hydrated.data[0] ?? null);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createReportWithVersion(input: {
  report: InsertDto<"reports">;
  version: Omit<InsertDto<"report_versions">, "report_id" | "version_number">;
}): Promise<Result<ReportWithLatestVersion, Error>> {
  const supabase = createServerSupabase();

  try {
    const { data: report, error } = await supabase
      .from("reports")
      .insert(input.report)
      .select("*")
      .single();

    if (error || !report) {
      return err(new DatabaseAppError("Failed to create report", { cause: error?.message }));
    }

    const { data: version, error: versionError } = await supabase
      .from("report_versions")
      .insert({
        ...input.version,
        report_id: report.id,
        version_number: 1,
      })
      .select("*")
      .single();

    if (versionError || !version) {
      return err(new DatabaseAppError("Failed to create report version", { cause: versionError?.message }));
    }

    const { data: updated, error: updateError } = await supabase
      .from("reports")
      .update({
        latest_version_id: version.id,
        status: "generated",
      })
      .eq("id", report.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return err(new DatabaseAppError("Failed to update report latest version", { cause: updateError?.message }));
    }

    return ok({ ...updated, latest_version: version });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createReportExport(
  row: InsertDto<"report_exports">
): Promise<Result<ReportExportRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("report_exports")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to create report export", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateReportExport(input: {
  exportId: string;
  patch: UpdateDto<"report_exports">;
}): Promise<Result<ReportExportRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("report_exports")
      .update(input.patch)
      .eq("id", input.exportId)
      .select("*")
      .single();

    if (error || !data) {
      return err(new DatabaseAppError("Failed to update report export", { cause: error?.message }));
    }

    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchReportSources(input: {
  userId: string;
  projectId?: string | null;
  trendIds: string[];
  opportunityIds: string[];
  competitiveReportIds: string[];
}): Promise<Result<Record<string, unknown>, Error>> {
  try {
    const supabase = createServerSupabase();

    const [project, trends, opportunities, competitiveReports] =
      await Promise.all([
        input.projectId
          ? supabase
              .from("projects")
              .select("*")
              .eq("id", input.projectId)
              .eq("user_id", input.userId)
              .is("deleted_at", null)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        input.trendIds.length > 0
          ? supabase
              .from("trends")
              .select("*")
              .in("id", input.trendIds)
          : Promise.resolve({ data: [], error: null }),
        input.opportunityIds.length > 0
          ? supabase
              .from("opportunities")
              .select("*")
              .eq("user_id", input.userId)
              .in("id", input.opportunityIds)
          : Promise.resolve({ data: [], error: null }),
        input.competitiveReportIds.length > 0
          ? supabase
              .from("competitive_research_reports")
              .select("*")
              .eq("user_id", input.userId)
              .in("id", input.competitiveReportIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

    const firstError =
      project.error ??
      trends.error ??
      opportunities.error ??
      competitiveReports.error;

    if (firstError) {
      return err(new DatabaseAppError("Failed to fetch report sources", { cause: firstError.message }));
    }

    const [projectLinks, comments, assignments, deliverables] = input.projectId
      ? await Promise.all([
          supabase
            .from("project_source_links")
            .select("*")
            .eq("project_id", input.projectId)
            .eq("user_id", input.userId)
            .eq("status", "active")
            .is("deleted_at", null),
          supabase
            .from("project_comments")
            .select("*")
            .eq("project_id", input.projectId)
            .eq("user_id", input.userId)
            .neq("status", "archived")
            .is("deleted_at", null),
          supabase
            .from("project_assignments")
            .select("*")
            .eq("project_id", input.projectId)
            .eq("user_id", input.userId)
            .neq("status", "archived")
            .is("deleted_at", null),
          supabase
            .from("project_deliverables")
            .select("*")
            .eq("project_id", input.projectId)
            .or(`user_id.eq.${input.userId},user_id.is.null`)
            .is("deleted_at", null),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
        ];

    const projectDataError =
      projectLinks.error ??
      comments.error ??
      assignments.error ??
      deliverables.error;

    if (projectDataError) {
      return err(new DatabaseAppError("Failed to fetch project report context", { cause: projectDataError.message }));
    }

    return ok({
      project: project.data,
      trends: trends.data ?? [],
      opportunities: opportunities.data ?? [],
      competitive_reports: competitiveReports.data ?? [],
      project_links: projectLinks.data ?? [],
      project_comments: comments.data ?? [],
      project_assignments: assignments.data ?? [],
      project_deliverables: deliverables.data ?? [],
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function hydrateReports(
  reports: ReportRow[]
): Promise<Result<ReportWithLatestVersion[], Error>> {
  if (reports.length === 0) return ok([]);

  const versionIds = reports
    .map((report) => report.latest_version_id)
    .filter((id): id is string => Boolean(id));

  if (versionIds.length === 0) {
    return ok(reports.map((report) => ({ ...report, latest_version: null })));
  }

  const { data, error } = await createServerSupabase()
    .from("report_versions")
    .select("*")
    .in("id", versionIds);

  if (error) {
    return err(new DatabaseAppError("Failed to fetch report versions", { cause: error.message }));
  }

  const byId = new Map((data ?? []).map((version) => [version.id, version]));
  return ok(
    reports.map((report) => ({
      ...report,
      latest_version: report.latest_version_id
        ? byId.get(report.latest_version_id) ?? null
        : null,
    }))
  );
}
