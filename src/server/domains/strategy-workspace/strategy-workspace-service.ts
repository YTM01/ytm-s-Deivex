import "server-only";

import { z } from "zod";

import {
  ConflictAppError,
  NotFoundAppError,
  ValidationAppError,
  normalizeError,
  type AppError as AppErrorType,
} from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";

import {
  createProjectAssignmentSchema,
  createProjectCommentSchema,
  createProjectDeliverableSchema,
  createProjectSchema,
  createProjectSourceLinkSchema,
  updateProjectAssignmentSchema,
  updateProjectCommentSchema,
  updateProjectSchema,
  uuidSchema,
} from "./strategy-workspace.schemas";
import * as repository from "./strategy-workspace-repository";

type ServiceResult<T> = Promise<Result<T, AppErrorType>>;

type UserScopedInput = {
  userId: string;
};

type ProjectScopedInput = UserScopedInput & {
  projectId: string;
};

export async function safeListStrategyProjects(
  input: UserScopedInput
): ServiceResult<repository.ProjectRow[]> {
  try {
    const result = await repository.fetchProjects(input.userId);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGetStrategyProject(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectRow> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);
    return ok(project.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateStrategyProject(input: {
  userId: string;
  body: unknown;
}): ServiceResult<repository.ProjectRow> {
  try {
    const parsed = createProjectSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const created = await repository.createProject({
      ...parsed.data,
      user_id: input.userId,
    });

    if (!created.ok) return err(normalizeError(created.error));

    await emitStrategyEvent({
      name: "strategy.project.created",
      userId: input.userId,
      projectId: created.data.id,
      payload: { project_id: created.data.id },
    });

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateStrategyProject(input: {
  userId: string;
  projectId: string;
  body: unknown;
}): ServiceResult<repository.ProjectRow> {
  try {
    const parsedId = uuidSchema.safeParse(input.projectId);
    if (!parsedId.success) return err(new ValidationAppError("Projet invalide"));

    const parsed = updateProjectSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const updated = await repository.updateProject({
      userId: input.userId,
      projectId: parsedId.data,
      patch: parsed.data,
    });

    if (!updated.ok) return err(normalizeError(updated.error));

    await emitStrategyEvent({
      name: "strategy.project.updated",
      userId: input.userId,
      projectId: updated.data.id,
      payload: { project_id: updated.data.id, changed_fields: Object.keys(parsed.data) },
    });

    return ok(updated.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveStrategyProject(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectRow> {
  try {
    const parsedId = uuidSchema.safeParse(input.projectId);
    if (!parsedId.success) return err(new ValidationAppError("Projet invalide"));

    const updated = await repository.updateProject({
      userId: input.userId,
      projectId: parsedId.data,
      patch: { deleted_at: new Date().toISOString() },
    });

    if (!updated.ok) return err(normalizeError(updated.error));

    await emitStrategyEvent({
      name: "strategy.project.updated",
      userId: input.userId,
      projectId: updated.data.id,
      payload: { project_id: updated.data.id, action: "archived" },
    });

    return ok(updated.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeListProjectLinks(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectSourceLinkRow[]> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const result = await repository.listProjectLinks(input);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateProjectSourceLink(input: {
  userId: string;
  projectId: string;
  body: unknown;
}): ServiceResult<repository.ProjectSourceLinkRow> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const parsed = createProjectSourceLinkSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const existing = await repository.findActiveProjectLink({
      projectId: input.projectId,
      sourceType: parsed.data.source_type,
      sourceId: parsed.data.source_id,
    });

    if (!existing.ok) return err(normalizeError(existing.error));
    if (existing.data) return ok(existing.data);

    const snapshot = await resolveSourceSnapshot(parsed.data.source_type, parsed.data.source_id);
    if (!snapshot.ok) return err(snapshot.error);

    const created = await repository.createProjectLink({
      ...parsed.data,
      user_id: input.userId,
      workspace_id: project.data.workspace_id,
      project_id: input.projectId,
      linked_by: input.userId,
      source_snapshot: snapshot.data,
    });

    if (!created.ok) {
      const normalized = normalizeError(created.error);
      if (normalized.message.toLowerCase().includes("duplicate")) {
        return err(new ConflictAppError("Cette source est deja liee au projet"));
      }
      return err(normalized);
    }

    await emitStrategyEvent({
      name: "strategy.project.linked",
      userId: input.userId,
      projectId: input.projectId,
      payload: {
        project_id: input.projectId,
        source_link_id: created.data.id,
        source_type: created.data.source_type,
        source_id: created.data.source_id,
      },
    });

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveProjectSourceLink(input: {
  userId: string;
  linkId: string;
}): ServiceResult<repository.ProjectSourceLinkRow> {
  try {
    const parsedId = uuidSchema.safeParse(input.linkId);
    if (!parsedId.success) return err(new ValidationAppError("Lien invalide"));

    const result = await repository.archiveProjectLink({
      userId: input.userId,
      linkId: parsedId.data,
    });

    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeListProjectComments(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectCommentRow[]> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const result = await repository.listProjectComments(input);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateProjectComment(input: {
  userId: string;
  projectId: string;
  body: unknown;
}): ServiceResult<repository.ProjectCommentRow> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const parsed = createProjectCommentSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const created = await repository.createProjectComment({
      ...parsed.data,
      user_id: input.userId,
      workspace_id: project.data.workspace_id,
      project_id: input.projectId,
    });

    if (!created.ok) return err(normalizeError(created.error));

    await emitStrategyEvent({
      name: "strategy.comment.created",
      userId: input.userId,
      projectId: input.projectId,
      payload: {
        project_id: input.projectId,
        comment_id: created.data.id,
        comment_type: created.data.comment_type,
        target_type: created.data.target_type,
      },
    });

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateProjectComment(input: {
  userId: string;
  commentId: string;
  body: unknown;
}): ServiceResult<repository.ProjectCommentRow> {
  try {
    const parsedId = uuidSchema.safeParse(input.commentId);
    if (!parsedId.success) return err(new ValidationAppError("Commentaire invalide"));

    const parsed = updateProjectCommentSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const result = await repository.updateProjectComment({
      userId: input.userId,
      commentId: parsedId.data,
      patch: parsed.data,
    });

    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveProjectComment(input: {
  userId: string;
  commentId: string;
}): ServiceResult<repository.ProjectCommentRow> {
  return safeUpdateProjectComment({
    userId: input.userId,
    commentId: input.commentId,
    body: { status: "archived", metadata: { deleted_at: new Date().toISOString() } },
  });
}

export async function safeListProjectAssignments(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectAssignmentRow[]> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const result = await repository.listProjectAssignments(input);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateProjectAssignment(input: {
  userId: string;
  projectId: string;
  body: unknown;
}): ServiceResult<repository.ProjectAssignmentRow> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const parsed = createProjectAssignmentSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const created = await repository.createProjectAssignment({
      ...parsed.data,
      user_id: input.userId,
      workspace_id: project.data.workspace_id,
      project_id: input.projectId,
    });

    if (!created.ok) return err(normalizeError(created.error));

    await emitStrategyEvent({
      name: "strategy.assignment.created",
      userId: input.userId,
      projectId: input.projectId,
      payload: {
        project_id: input.projectId,
        assignment_id: created.data.id,
        status: created.data.status,
        priority: created.data.priority,
      },
    });

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeUpdateProjectAssignment(input: {
  userId: string;
  assignmentId: string;
  body: unknown;
}): ServiceResult<repository.ProjectAssignmentRow> {
  try {
    const parsedId = uuidSchema.safeParse(input.assignmentId);
    if (!parsedId.success) return err(new ValidationAppError("Assignation invalide"));

    const parsed = updateProjectAssignmentSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const body = parsed.data;
    const patch = {
      ...body,
      completed_at: body.status === "done" ? body.completed_at ?? new Date().toISOString() : body.completed_at,
    };

    const result = await repository.updateProjectAssignment({
      userId: input.userId,
      assignmentId: parsedId.data,
      patch,
    });

    if (!result.ok) return err(normalizeError(result.error));

    await emitStrategyEvent({
      name: "strategy.assignment.updated",
      userId: input.userId,
      projectId: result.data.project_id,
      payload: {
        project_id: result.data.project_id,
        assignment_id: result.data.id,
        status: result.data.status,
      },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeArchiveProjectAssignment(input: {
  userId: string;
  assignmentId: string;
}): ServiceResult<repository.ProjectAssignmentRow> {
  return safeUpdateProjectAssignment({
    userId: input.userId,
    assignmentId: input.assignmentId,
    body: { status: "archived" },
  });
}

export async function safeListProjectDeliverables(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectDeliverableRow[]> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const result = await repository.listProjectDeliverables(input);
    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeCreateProjectDeliverable(input: {
  userId: string;
  projectId: string;
  body: unknown;
}): ServiceResult<repository.ProjectDeliverableRow> {
  try {
    const project = await ensureProject(input);
    if (!project.ok) return err(project.error);

    const parsed = createProjectDeliverableSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const created = await repository.createProjectDeliverable({
      ...parsed.data,
      user_id: input.userId,
      workspace_id: project.data.workspace_id,
      project_id: input.projectId,
    });

    if (!created.ok) return err(normalizeError(created.error));

    await emitStrategyEvent({
      name: "strategy.deliverable.created",
      userId: input.userId,
      projectId: input.projectId,
      payload: {
        project_id: input.projectId,
        deliverable_id: created.data.id,
        deliverable_type: created.data.type,
      },
    });

    return ok(created.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function ensureProject(
  input: ProjectScopedInput
): ServiceResult<repository.ProjectRow> {
  const parsedId = uuidSchema.safeParse(input.projectId);
  if (!parsedId.success) return err(new ValidationAppError("Projet invalide"));

  const project = await repository.fetchProject({
    userId: input.userId,
    projectId: parsedId.data,
  });

  if (!project.ok) return err(normalizeError(project.error));
  if (!project.data) return err(new NotFoundAppError("Projet introuvable"));
  return ok(project.data);
}

async function resolveSourceSnapshot(
  sourceType: "trend" | "opportunity",
  sourceId: string
): ServiceResult<Record<string, unknown>> {
  const snapshot =
    sourceType === "trend"
      ? await repository.fetchTrendSourceSnapshot(sourceId)
      : await repository.fetchOpportunitySourceSnapshot(sourceId);

  if (!snapshot.ok) return err(normalizeError(snapshot.error));
  if (!snapshot.data) return err(new NotFoundAppError("Source introuvable"));
  return ok(compactSourceSnapshot(sourceType, snapshot.data));
}

function compactSourceSnapshot(
  sourceType: "trend" | "opportunity",
  row: Record<string, unknown>
) {
  const baseKeys =
    sourceType === "trend"
      ? [
          "id",
          "title",
          "summary",
          "category",
          "score_pertinence",
          "france_score",
          "detected_at",
          "tags",
        ]
      : [
          "id",
          "title",
          "summary",
          "problem_statement",
          "status",
          "latest_version_id",
          "created_at",
          "updated_at",
        ];

  return Object.fromEntries(
    baseKeys
      .filter((key) => key in row)
      .map((key) => [key, row[key]])
  );
}

function toValidationError(error: z.ZodError) {
  return new ValidationAppError(error.issues[0]?.message ?? "Donnees invalides", {
    issues: error.issues,
  });
}

async function emitStrategyEvent(input: {
  name:
    | "strategy.project.created"
    | "strategy.project.updated"
    | "strategy.project.linked"
    | "strategy.comment.created"
    | "strategy.assignment.created"
    | "strategy.assignment.updated"
    | "strategy.deliverable.created";
  userId: string;
  projectId: string;
  payload: Record<string, unknown>;
}) {
  const context = createRequestContext({
    source: "strategy-workspace",
    userId: input.userId,
    actorType: "user",
    actorId: input.userId,
  });

  await safeEmitEvent({
    name: input.name,
    version: 1,
    occurred_at: new Date().toISOString(),
    workspace_id: null,
    user_id: input.userId,
    actor_type: context.actorType,
    actor_id: context.actorId ?? null,
    correlation_id: context.correlationId,
    causation_id: context.causationId ?? null,
    source: context.source,
    payload: input.payload,
    metadata: {
      project_id: input.projectId,
      bounded_context: "strategy-workspace",
    },
  });
}
