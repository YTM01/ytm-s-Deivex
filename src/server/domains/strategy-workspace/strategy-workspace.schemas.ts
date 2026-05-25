import "server-only";

import { z } from "zod";

export const projectStatusSchema = z.enum(["draft", "active", "completed"]);
export const projectSourceTypeSchema = z.enum(["trend", "opportunity"]);
export const projectSourceLinkTypeSchema = z.enum(["source", "inspiration", "evidence", "action"]);
export const projectCommentTargetTypeSchema = z.enum([
  "project",
  "source_link",
  "assignment",
  "deliverable",
]);
export const projectCommentTypeSchema = z.enum(["note", "decision", "risk", "next_step", "feedback"]);
export const projectCommentStatusSchema = z.enum(["active", "resolved", "archived"]);
export const projectAssignmentStatusSchema = z.enum(["todo", "in_progress", "done", "blocked", "archived"]);
export const projectAssignmentPrioritySchema = z.enum(["low", "medium", "high"]);
export const deliverableTypeSchema = z.enum(["report", "canvas", "calendar", "matrix", "brief"]);

const metadataSchema = z.record(z.string(), z.unknown()).default({});
export const uuidSchema = z.string().uuid();

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1200).nullable().optional(),
  sector: z.string().trim().max(120).nullable().optional(),
  target_audience: z.string().trim().max(160).nullable().optional(),
  status: projectStatusSchema.default("draft"),
  metadata: metadataSchema,
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  maturity_score: z.number().int().min(0).max(100).optional(),
});

export const createProjectSourceLinkSchema = z.object({
  source_type: projectSourceTypeSchema,
  source_id: uuidSchema,
  link_type: projectSourceLinkTypeSchema.default("source"),
  metadata: metadataSchema,
});

export const createProjectCommentSchema = z.object({
  target_type: projectCommentTargetTypeSchema.default("project"),
  target_id: uuidSchema.nullable().optional(),
  parent_comment_id: uuidSchema.nullable().optional(),
  comment_type: projectCommentTypeSchema.default("note"),
  body: z.string().trim().min(1).max(4000),
  metadata: metadataSchema,
});

export const updateProjectCommentSchema = z.object({
  body: z.string().trim().min(1).max(4000).optional(),
  comment_type: projectCommentTypeSchema.optional(),
  status: projectCommentStatusSchema.optional(),
  metadata: metadataSchema.optional(),
});

export const createProjectAssignmentSchema = z.object({
  source_link_id: uuidSchema.nullable().optional(),
  deliverable_id: uuidSchema.nullable().optional(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  assignee_id: uuidSchema.nullable().optional(),
  assignee_email: z.string().trim().email().nullable().optional(),
  status: projectAssignmentStatusSchema.default("todo"),
  priority: projectAssignmentPrioritySchema.default("medium"),
  due_at: z.string().datetime({ offset: true }).nullable().optional(),
  metadata: metadataSchema,
});

export const updateProjectAssignmentSchema = createProjectAssignmentSchema.partial().extend({
  completed_at: z.string().datetime({ offset: true }).nullable().optional(),
});

export const createProjectDeliverableSchema = z.object({
  agent_type: z.string().trim().min(1).max(80),
  title: z.string().trim().min(2).max(220),
  content: z.string().trim().min(1),
  type: deliverableTypeSchema.default("report"),
  metadata: metadataSchema,
});

export type CreateProjectInput = z.output<typeof createProjectSchema>;
export type UpdateProjectInput = z.output<typeof updateProjectSchema>;
export type CreateProjectSourceLinkInput = z.output<typeof createProjectSourceLinkSchema>;
export type CreateProjectCommentInput = z.output<typeof createProjectCommentSchema>;
export type UpdateProjectCommentInput = z.output<typeof updateProjectCommentSchema>;
export type CreateProjectAssignmentInput = z.output<typeof createProjectAssignmentSchema>;
export type UpdateProjectAssignmentInput = z.output<typeof updateProjectAssignmentSchema>;
export type CreateProjectDeliverableInput = z.output<typeof createProjectDeliverableSchema>;
