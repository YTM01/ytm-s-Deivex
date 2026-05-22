import { NextResponse } from "next/server";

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

  // application/x-www-form-urlencoded (default form POST)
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

    const filename = `${sanitizeFilename(title)}.md`;

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[Download MD] Error:", error);
    const message =
      error instanceof Error ? error.message : "Erreur interne";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
