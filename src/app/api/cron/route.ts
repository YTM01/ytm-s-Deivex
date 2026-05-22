import { NextResponse } from "next/server";
import { runPipeline } from "@/lib/orchestrator";

export const maxDuration = 300;

export async function GET(request: Request) {
  // 1. Vérifier CRON_SECRET
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("[Cron] CRON_SECRET is not configured");
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  // 2. Appeler l'orchestrateur directement (pas de fetch)
  const origin = new URL(request.url).origin;

  try {
    const result = await runPipeline(origin);

    if (result.error) {
      console.error("[Cron] Pipeline completed with error:", result.error);
    } else {
      console.log("[Cron] Pipeline completed successfully");
    }

    return NextResponse.json({
      success: !result.error,
      timestamp: new Date().toISOString(),
      ...result.data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[Cron] Pipeline failed:", message);
    return NextResponse.json(
      { success: false, timestamp: new Date().toISOString(), error: message },
      { status: 500 }
    );
  }
}
