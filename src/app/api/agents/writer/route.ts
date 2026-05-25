import { NextResponse } from "next/server";
import { marked } from "marked";

import {
  createServerSupabase,
  type InsertDto,
  type UpdateDto,
} from "@/lib/supabase";
import { askClaude } from "@/lib/claude";
import { sendAndRecordNewsletterEmail } from "@/lib/newsletter-email";
import { WRITING_PROMPT, withDate } from "@/lib/prompts";
import type { Trend } from "@/types";

export async function POST(request: Request) {
  const supabase = createServerSupabase();
  const start = Date.now();
  let runId: string | null = null;

  try {
    let trends: Trend[] = [];
    let trendIds: string[] = [];
    let parentRunId: string | null = null;

    try {
      const body = await request.json();
      parentRunId = body.parent_run_id ?? null;
      if (body.trends && Array.isArray(body.trends) && body.trends.length > 0) {
        trends = body.trends;
        trendIds = trends.map((trend) => trend.id).filter(Boolean);
      }
    } catch {
      // Empty or invalid body: fallback to database trends.
    }

    if (trends.length === 0) {
      const { data: dbTrends, error: trendsError } = await supabase
        .from("trends")
        .select("*")
        .eq("status", "new")
        .gte("score_pertinence", 50)
        .order("score_pertinence", { ascending: false })
        .limit(30);

      if (trendsError) {
        throw new Error(`Failed to fetch trends: ${trendsError.message}`);
      }

      trends = (dbTrends as Trend[]) ?? [];
      trendIds = trends.map((trend) => trend.id);
    }

    if (trends.length === 0) {
      return NextResponse.json({
        data: null,
        error: "No trends available for newsletter generation",
      });
    }

    const insertData: InsertDto<"agent_runs"> = {
      agent_type: "writing",
      status: "running",
      parent_run_id: parentRunId,
    };
    const { data: run, error: runError } = await supabase
      .from("agent_runs")
      .insert(insertData)
      .select("id")
      .single();

    if (runError || !run) {
      throw new Error(`Failed to create agent_run: ${runError?.message}`);
    }

    runId = run.id;
    console.log("[Writer] Run started", { runId, trendsCount: trends.length });

    const markdownContent = await askClaude(
      withDate(WRITING_PROMPT),
      JSON.stringify(trends),
      { maxTokens: 8192 }
    );

    const titleMatch = markdownContent.match(/^#\s+(.+)$/m);
    const title = titleMatch
      ? titleMatch[1].trim()
      : `Veille Tech - ${new Date().toLocaleDateString("fr-FR")}`;

    const htmlContent = await marked.parse(markdownContent);

    const newsletterInsert: InsertDto<"newsletters"> = {
      title,
      html_content: htmlContent,
      markdown_content: markdownContent,
      trend_ids: trendIds,
      status: "draft",
    };
    const { data: newsletter, error: insertError } = await supabase
      .from("newsletters")
      .insert(newsletterInsert)
      .select("*")
      .single();

    if (insertError || !newsletter) {
      throw new Error(`Failed to insert newsletter: ${insertError?.message}`);
    }

    console.log("[Writer] Newsletter saved", {
      newsletterId: newsletter.id,
      title,
    });

    const { newsletter: updatedNewsletter, attempt } =
      await sendAndRecordNewsletterEmail({
        supabase,
        newsletter,
      });

    if (trendIds.length > 0) {
      await supabase
        .from("trends")
        .update({ status: "reviewed" as const })
        .in("id", trendIds);
    }

    const durationMs = Date.now() - start;
    const successUpdate: UpdateDto<"agent_runs"> = {
      status: "success",
      duration_ms: durationMs,
      result_data: {
        newsletter_id: updatedNewsletter.id,
        email_id: attempt.emailId,
        email_sent: attempt.status === "sent",
        email_status: attempt.status,
        email_error: attempt.emailError,
        recipients_count: attempt.recipients.length,
        trends_count: trends.length,
        trends_input: trends.length,
        candidates_generated: trends.length,
        markdown_length: markdownContent.length,
        html_length: htmlContent.length,
      },
      completed_at: new Date().toISOString(),
    };
    await supabase.from("agent_runs").update(successUpdate).eq("id", runId);

    console.log("[Writer] Run completed", {
      runId,
      durationMs,
      newsletterId: updatedNewsletter.id,
      emailStatus: attempt.status,
    });

    return NextResponse.json({ data: updatedNewsletter, error: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[Writer] Run failed", { runId, error: message });

    if (runId) {
      const errorUpdate: UpdateDto<"agent_runs"> = {
        status: "error",
        duration_ms: Date.now() - start,
        error_message: message,
        completed_at: new Date().toISOString(),
      };
      await supabase.from("agent_runs").update(errorUpdate).eq("id", runId);
    }

    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

export async function GET() {
  const fakeRequest = new Request("http://localhost", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  return POST(fakeRequest);
}
