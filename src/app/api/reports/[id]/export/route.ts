import { NextResponse } from "next/server";

import {
  errorJson,
  getAuthenticatedUser,
  resultJson,
  safeJson,
  unauthorizedJson,
} from "@/app/api/_utils";
import {
  safeMarkReportExportFailed,
  safeMarkReportExported,
  safePrepareReportExport,
} from "@/server/domains/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedJson();

    const { id } = await context.params;
    const prepared = await safePrepareReportExport({
      userId: user.id,
      reportId: id,
      body: await safeJson(request),
    });

    if (!prepared.ok) return resultJson(prepared);

    if (prepared.data.exportInput.export_type === "pdf") {
      return exportPdfViaExistingRoute({
        request,
        userId: user.id,
        reportId: prepared.data.report.id,
        exportId: prepared.data.exportRecord.id,
        filename: prepared.data.filename,
        title: prepared.data.report.title,
        content: prepared.data.content,
      });
    }

    const body = prepared.data.content;
    const byteSize = new TextEncoder().encode(body).byteLength;
    await safeMarkReportExported({
      userId: user.id,
      reportId: prepared.data.report.id,
      exportId: prepared.data.exportRecord.id,
      exportType: prepared.data.exportInput.export_type,
      byteSize,
      providerResponse: { mode: "direct-markdown-response" },
    });

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": prepared.data.contentType,
        "Content-Disposition": contentDisposition(prepared.data.filename),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorJson("[reports/:id/export] POST failed", error);
  }
}

async function exportPdfViaExistingRoute(input: {
  request: Request;
  userId: string;
  reportId: string;
  exportId: string;
  filename: string;
  title: string;
  content: string;
}) {
  const pdfUrl = new URL("/api/download/pdf", input.request.url);
  const pdfResponse = await fetch(pdfUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: input.title,
      content: input.content,
    }),
  });

  if (!pdfResponse.ok) {
    const message = await pdfResponse.text();
    await safeMarkReportExportFailed({
      userId: input.userId,
      reportId: input.reportId,
      exportId: input.exportId,
      exportType: "pdf",
      errorMessage: message.slice(0, 1000),
    });

    return NextResponse.json(
      { data: null, error: "Export PDF impossible" },
      { status: 500 }
    );
  }

  const bytes = new Uint8Array(await pdfResponse.arrayBuffer());
  await safeMarkReportExported({
    userId: input.userId,
    reportId: input.reportId,
    exportId: input.exportId,
    exportType: "pdf",
    byteSize: bytes.byteLength,
    providerResponse: { reused_route: "/api/download/pdf" },
  });

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": contentDisposition(input.filename),
      "Cache-Control": "no-store",
      "Content-Length": String(bytes.byteLength),
    },
  });
}

function contentDisposition(filename: string) {
  return `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}
