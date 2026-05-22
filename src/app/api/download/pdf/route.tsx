import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { MarkdownDocument } from "@/lib/markdown-to-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sanitizeFilename(name: string): string {
  return (name || "livrable").replace(/[^a-zA-Z0-9À-ÿ _-]/g, "").trim() ||
    "livrable";
}

async function readInput(
  request: Request,
): Promise<{ content: string; title: string }> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = await request.json();
    return {
      content: String(body.content ?? ""),
      title: String(body.title ?? "livrable"),
    };
  }

  const form = await request.formData();
  return {
    content: String(form.get("content") ?? ""),
    title: String(form.get("title") ?? "livrable"),
  };
}

export async function POST(request: Request) {
  try {
    const { content, title } = await readInput(request);

    if (!content) {
      return NextResponse.json(
        { error: "Contenu manquant" },
        { status: 400 },
      );
    }

    const buffer = await renderToBuffer(
      <MarkdownDocument content={content} />,
    );
    const filename = `${sanitizeFilename(title)}.pdf`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
        "Content-Length": String(buffer.length),
      },
    });
  } catch (error) {
    console.error("[Download PDF] Error:", error);
    const message =
      error instanceof Error ? error.message : "Erreur interne";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
