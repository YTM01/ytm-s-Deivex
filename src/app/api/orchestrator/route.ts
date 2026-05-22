import { NextResponse } from "next/server";
import { runPipeline } from "@/lib/orchestrator";

export const maxDuration = 300;

// ─── Route POST ─────────────────────────────────────────────

export async function POST(request: Request) {
  // Sécurité : vérifier CRON_SECRET (si défini)
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("x-cron-secret") !== secret) {
    return NextResponse.json(
      { data: null, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const origin = new URL(request.url).origin;

  try {
    const result = await runPipeline(origin);
    const status = result.error ? 500 : 200;
    return NextResponse.json(result, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

// ─── GET : info endpoint ────────────────────────────────────

export async function GET() {
  return NextResponse.json({
    message: "Orchestrator — POST to trigger the full veille pipeline",
    steps: ["web-researcher", "social-researcher", "analyzer", "writer"],
  });
}
