import "server-only";

import {
  createServerSupabase,
  type InsertDto,
  type Tables,
  type UpdateDto,
} from "@/lib/supabase";
import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";

export type ProjectRow = Tables<"projects">;
export type ProjectSourceLinkRow = Tables<"project_source_links">;
export type ProjectCommentRow = Tables<"project_comments">;
export type ProjectAssignmentRow = Tables<"project_assignments">;
export type ProjectDeliverableRow = Tables<"project_deliverables">;
export type TrendRow = Tables<"trends">;
export type OpportunityRow = Tables<"opportunities">;

export async function fetchProjects(userId: string): Promise<Result<ProjectRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch strategy projects", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchProject(input: {
  userId: string;
  projectId: string;
}): Promise<Result<ProjectRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("projects")
      .select("*")
      .eq("id", input.projectId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch strategy project", { cause: error.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createProject(row: InsertDto<"projects">): Promise<Result<ProjectRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("projects")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create strategy project", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateProject(input: {
  userId: string;
  projectId: string;
  patch: UpdateDto<"projects">;
}): Promise<Result<ProjectRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("projects")
      .update(input.patch)
      .eq("id", input.projectId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to update strategy project", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listProjectLinks(input: {
  userId: string;
  projectId: string;
}): Promise<Result<ProjectSourceLinkRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_source_links")
      .select("*")
      .eq("user_id", input.userId)
      .eq("project_id", input.projectId)
      .is("deleted_at", null)
      .eq("status", "active")
      .order("linked_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch project source links", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function findActiveProjectLink(input: {
  projectId: string;
  sourceType: "trend" | "opportunity";
  sourceId: string;
}): Promise<Result<ProjectSourceLinkRow | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_source_links")
      .select("*")
      .eq("project_id", input.projectId)
      .eq("source_type", input.sourceType)
      .eq("source_id", input.sourceId)
      .eq("status", "active")
      .is("deleted_at", null)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to inspect project source link", { cause: error.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createProjectLink(
  row: InsertDto<"project_source_links">
): Promise<Result<ProjectSourceLinkRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_source_links")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create project source link", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function archiveProjectLink(input: {
  userId: string;
  linkId: string;
}): Promise<Result<ProjectSourceLinkRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_source_links")
      .update({ status: "archived", deleted_at: new Date().toISOString() })
      .eq("id", input.linkId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to archive project source link", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listProjectComments(input: {
  userId: string;
  projectId: string;
}): Promise<Result<ProjectCommentRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_comments")
      .select("*")
      .eq("user_id", input.userId)
      .eq("project_id", input.projectId)
      .is("deleted_at", null)
      .neq("status", "archived")
      .order("created_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch project comments", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createProjectComment(
  row: InsertDto<"project_comments">
): Promise<Result<ProjectCommentRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_comments")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create project comment", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateProjectComment(input: {
  userId: string;
  commentId: string;
  patch: UpdateDto<"project_comments">;
}): Promise<Result<ProjectCommentRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_comments")
      .update(input.patch)
      .eq("id", input.commentId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to update project comment", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listProjectAssignments(input: {
  userId: string;
  projectId: string;
}): Promise<Result<ProjectAssignmentRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_assignments")
      .select("*")
      .eq("user_id", input.userId)
      .eq("project_id", input.projectId)
      .is("deleted_at", null)
      .neq("status", "archived")
      .order("created_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch project assignments", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createProjectAssignment(
  row: InsertDto<"project_assignments">
): Promise<Result<ProjectAssignmentRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_assignments")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create project assignment", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function updateProjectAssignment(input: {
  userId: string;
  assignmentId: string;
  patch: UpdateDto<"project_assignments">;
}): Promise<Result<ProjectAssignmentRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_assignments")
      .update(input.patch)
      .eq("id", input.assignmentId)
      .eq("user_id", input.userId)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to update project assignment", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function listProjectDeliverables(input: {
  userId: string;
  projectId: string;
}): Promise<Result<ProjectDeliverableRow[], Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_deliverables")
      .select("*")
      .eq("project_id", input.projectId)
      .or(`user_id.eq.${input.userId},user_id.is.null`)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) return err(new DatabaseAppError("Failed to fetch project deliverables", { cause: error.message }));
    return ok(data ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createProjectDeliverable(
  row: InsertDto<"project_deliverables">
): Promise<Result<ProjectDeliverableRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_deliverables")
      .insert(row)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to create project deliverable", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function archiveProjectDeliverable(input: {
  userId: string;
  deliverableId: string;
}): Promise<Result<ProjectDeliverableRow, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("project_deliverables")
      .update({ status: "archived", deleted_at: new Date().toISOString() })
      .eq("id", input.deliverableId)
      .or(`user_id.eq.${input.userId},user_id.is.null`)
      .is("deleted_at", null)
      .select("*")
      .single();

    if (error || !data) return err(new DatabaseAppError("Failed to archive project deliverable", { cause: error?.message }));
    return ok(data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchTrendSourceSnapshot(id: string): Promise<Result<Record<string, unknown> | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("trends")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch trend source snapshot", { cause: error.message }));
    if (!data) return ok(null);
    return ok(data as unknown as Record<string, unknown>);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchOpportunitySourceSnapshot(id: string): Promise<Result<Record<string, unknown> | null, Error>> {
  try {
    const { data, error } = await createServerSupabase()
      .from("opportunities")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) return err(new DatabaseAppError("Failed to fetch opportunity source snapshot", { cause: error.message }));
    if (!data) return ok(null);
    return ok(data as unknown as Record<string, unknown>);
  } catch (error) {
    return err(normalizeError(error));
  }
}
