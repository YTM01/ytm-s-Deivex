import "server-only";

import { z } from "zod";

import { NotFoundAppError, ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { createRequestContext } from "@/server/core/request-context";
import { err, ok, type Result } from "@/server/core/result";
import { safeEmitEvent } from "@/server/events/emit-event";

import {
  REPORT_GENERATION_VERSION,
  REPORT_PROMPT_VERSION,
  exportReportInputSchema,
  generateReportInputSchema,
  listReportsInputSchema,
  uuidSchema,
  type ExportReportInput,
} from "./report.schemas";
import {
  createReportExport,
  createReportWithVersion,
  fetchReportSources,
  getReport,
  listReports,
  updateReportExport,
  type ReportExportRow,
  type ReportWithLatestVersion,
} from "./report-repository";
import { renderReportTemplate } from "./report-template-service";

type ServiceResult<T> = Promise<Result<T, AppError>>;

export async function safeListReports(input: {
  userId: string;
  searchParams: URLSearchParams;
}): ServiceResult<ReportWithLatestVersion[]> {
  try {
    const parsed = listReportsInputSchema.safeParse({
      status: input.searchParams.get("status") ?? undefined,
      report_type: input.searchParams.get("report_type") ?? undefined,
      limit: input.searchParams.get("limit") ?? undefined,
    });

    if (!parsed.success) return err(toValidationError(parsed.error));

    const result = await listReports({
      userId: input.userId,
      status: parsed.data.status,
      reportType: parsed.data.report_type,
      limit: parsed.data.limit,
    });

    if (!result.ok) return err(normalizeError(result.error));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGetReport(input: {
  userId: string;
  reportId: string;
}): ServiceResult<ReportWithLatestVersion> {
  try {
    const parsedId = uuidSchema.safeParse(input.reportId);
    if (!parsedId.success) return err(new ValidationAppError("Rapport invalide"));

    const result = await getReport({
      userId: input.userId,
      reportId: parsedId.data,
    });

    if (!result.ok) return err(normalizeError(result.error));
    if (!result.data) return err(new NotFoundAppError("Rapport introuvable"));
    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeGenerateReport(input: {
  userId: string;
  body: unknown;
}): ServiceResult<ReportWithLatestVersion> {
  const startedAt = Date.now();

  try {
    const parsed = generateReportInputSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const sources = await fetchReportSources({
      userId: input.userId,
      projectId: parsed.data.project_id,
      trendIds: parsed.data.trend_ids,
      opportunityIds: parsed.data.opportunity_ids,
      competitiveReportIds: parsed.data.competitive_report_ids,
    });

    if (!sources.ok) return err(normalizeError(sources.error));

    const generatedAt = new Date().toISOString();
    const rendered = renderReportTemplate({
      input: parsed.data,
      sources: sources.data,
      generatedAt,
    });

    const inputHash = await hashJson({
      user_id: input.userId,
      input: parsed.data,
      sources: summarizeSourcesForHash(sources.data),
      generation_version: REPORT_GENERATION_VERSION,
    });

    const result = await createReportWithVersion({
      report: {
        user_id: input.userId,
        title: rendered.title,
        report_type: parsed.data.report_type,
        status: "draft",
        source_snapshot: rendered.reportSnapshot,
        sections_metadata: rendered.sectionsMetadata,
        metadata: parsed.data.metadata,
      },
      version: {
        user_id: input.userId,
        status: "generated",
        generation_version: REPORT_GENERATION_VERSION,
        prompt_version: REPORT_PROMPT_VERSION,
        input_hash: inputHash,
        rendered_markdown: rendered.markdown,
        rendered_html: null,
        report_snapshot: rendered.reportSnapshot,
        generation_metadata: {
          renderer: "deterministic-template",
          latency_ms: Date.now() - startedAt,
          token_usage: null,
          stop_reason: "template_completed",
          provider_response_id: null,
        },
      },
    });

    if (!result.ok) {
      const error = normalizeError(result.error);
      await emitReportEvent({
        name: "report.generation.failed",
        userId: input.userId,
        reportId: null,
        payload: {
          report_type: parsed.data.report_type,
          error_code: error.code,
          error_message: error.message,
        },
      });
      return err(error);
    }

    await emitReportEvent({
      name: "report.generated",
      userId: input.userId,
      reportId: result.data.id,
      payload: {
        report_id: result.data.id,
        report_type: result.data.report_type,
        latest_version_id: result.data.latest_version_id,
        input_hash: inputHash,
      },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safePrepareReportExport(input: {
  userId: string;
  reportId: string;
  body: unknown;
}): ServiceResult<{
  report: ReportWithLatestVersion;
  exportRecord: ReportExportRow;
  exportInput: ExportReportInput;
  content: string;
  filename: string;
  contentType: string;
}> {
  try {
    const reportResult = await safeGetReport({
      userId: input.userId,
      reportId: input.reportId,
    });
    if (!reportResult.ok) return err(reportResult.error);

    const parsed = exportReportInputSchema.safeParse(input.body);
    if (!parsed.success) return err(toValidationError(parsed.error));

    const version = reportResult.data.latest_version;
    if (!version) return err(new NotFoundAppError("Version de rapport introuvable"));

    const filename = `${sanitizeFilename(reportResult.data.title)}.${parsed.data.export_type === "pdf" ? "pdf" : "md"}`;
    const contentType =
      parsed.data.export_type === "pdf"
        ? "application/pdf"
        : "text/markdown; charset=utf-8";

    const exportRecord = await createReportExport({
      user_id: input.userId,
      report_id: reportResult.data.id,
      report_version_id: version.id,
      export_type: parsed.data.export_type,
      status: "pending",
      filename,
      content_type: contentType,
      provider: parsed.data.export_type === "pdf" ? "internal-download-pdf" : "internal-markdown",
      metadata: {
        generation_version: REPORT_GENERATION_VERSION,
      },
    });

    if (!exportRecord.ok) return err(normalizeError(exportRecord.error));

    return ok({
      report: reportResult.data,
      exportRecord: exportRecord.data,
      exportInput: parsed.data,
      content: toExportContent(version.rendered_markdown, parsed.data.export_type),
      filename,
      contentType,
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeMarkReportExported(input: {
  userId: string;
  exportId: string;
  reportId: string;
  exportType: ExportReportInput["export_type"];
  byteSize: number | null;
  providerResponse?: Record<string, unknown>;
}): ServiceResult<ReportExportRow> {
  try {
    const result = await updateReportExport({
      exportId: input.exportId,
      patch: {
        status: "exported",
        byte_size: input.byteSize,
        provider_response: input.providerResponse ?? {},
        exported_at: new Date().toISOString(),
      },
    });

    if (!result.ok) return err(normalizeError(result.error));

    await emitReportEvent({
      name: "report.exported",
      userId: input.userId,
      reportId: input.reportId,
      payload: {
        report_id: input.reportId,
        export_id: input.exportId,
        export_type: input.exportType,
        byte_size: input.byteSize,
      },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function safeMarkReportExportFailed(input: {
  userId: string;
  exportId: string;
  reportId: string;
  exportType: ExportReportInput["export_type"];
  errorMessage: string;
}): ServiceResult<ReportExportRow> {
  try {
    const result = await updateReportExport({
      exportId: input.exportId,
      patch: {
        status: "failed",
        error_message: input.errorMessage,
      },
    });

    if (!result.ok) return err(normalizeError(result.error));

    await emitReportEvent({
      name: "report.export.failed",
      userId: input.userId,
      reportId: input.reportId,
      payload: {
        report_id: input.reportId,
        export_id: input.exportId,
        export_type: input.exportType,
        error_message: input.errorMessage,
      },
    });

    return ok(result.data);
  } catch (error) {
    return err(normalizeError(error));
  }
}

function toExportContent(markdown: string, exportType: ExportReportInput["export_type"]) {
  if (exportType !== "notion") return markdown;

  return [
    "<!-- Notion-ready Markdown export -->",
    "<!-- Import this file into Notion or paste it into a Notion page. -->",
    "",
    markdown,
  ].join("\n");
}

function sanitizeFilename(name: string) {
  return (name || "report").replace(/[^a-zA-Z0-9 _-]/g, "").trim() || "report";
}

function toValidationError(error: z.ZodError) {
  return new ValidationAppError(error.issues[0]?.message ?? "Donnees invalides", {
    issues: error.issues,
  });
}

async function hashJson(value: unknown) {
  const encoded = new TextEncoder().encode(stableStringify(value));
  const buffer = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function summarizeSourcesForHash(sources: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(sources).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? value.map((item) => (isRecord(item) ? item.id ?? item : item))
        : isRecord(value)
          ? value.id ?? value
          : value,
    ])
  );
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function emitReportEvent(input: {
  name:
    | "report.generated"
    | "report.generation.failed"
    | "report.exported"
    | "report.export.failed";
  userId: string;
  reportId: string | null;
  payload: Record<string, unknown>;
}) {
  const context = createRequestContext({
    source: "reports-exports",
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
      report_id: input.reportId,
      generation_version: REPORT_GENERATION_VERSION,
      prompt_version: REPORT_PROMPT_VERSION,
    },
  });
}
