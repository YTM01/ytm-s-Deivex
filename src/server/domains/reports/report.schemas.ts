import "server-only";

import { z } from "zod";

export const REPORT_GENERATION_VERSION = "reports-v1.0.0";
export const REPORT_PROMPT_VERSION = "template-report-writer-v1.0.0";

export const reportTypeSchema = z.enum([
  "executive",
  "investor",
  "client",
  "market",
  "project",
  "competitive",
]);

export const reportStatusSchema = z.enum([
  "draft",
  "generated",
  "failed",
  "archived",
]);

export const reportVersionStatusSchema = z.enum([
  "pending",
  "generated",
  "failed",
]);

export const reportExportTypeSchema = z.enum(["pdf", "markdown", "notion"]);

export const reportExportStatusSchema = z.enum([
  "pending",
  "exported",
  "failed",
]);

export const uuidSchema = z.string().uuid();

const metadataSchema = z.record(z.string(), z.unknown()).default({});

export const generateReportInputSchema = z.object({
  report_type: reportTypeSchema.default("executive"),
  title: z.string().trim().min(3).max(180).optional(),
  project_id: uuidSchema.nullable().optional(),
  trend_ids: z.array(uuidSchema).max(20).default([]),
  opportunity_ids: z.array(uuidSchema).max(20).default([]),
  competitive_report_ids: z.array(uuidSchema).max(10).default([]),
  audience: z.string().trim().max(120).nullable().optional(),
  objective: z.string().trim().max(400).nullable().optional(),
  metadata: metadataSchema,
});

export const listReportsInputSchema = z.object({
  status: reportStatusSchema.optional(),
  report_type: reportTypeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const exportReportInputSchema = z.object({
  export_type: reportExportTypeSchema.default("markdown"),
});

export type GenerateReportInput = z.output<typeof generateReportInputSchema>;
export type ListReportsInput = z.output<typeof listReportsInputSchema>;
export type ExportReportInput = z.output<typeof exportReportInputSchema>;
