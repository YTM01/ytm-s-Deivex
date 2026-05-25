import { createServerSupabase, type InsertDto, type UpdateDto } from "@/lib/supabase";
import type { AgentRun, OrchestratorResult } from "@/types";

// ─── Helper : appeler un agent interne avec timeout ─────────

export async function callAgent<T>(
  origin: string,
  path: string,
  body: Record<string, unknown>,
  timeoutMs = 120_000
): Promise<{ data: T | null; error: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${origin}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const json = await response.json();
    return { data: json.data ?? null, error: json.error ?? null };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? `Timeout after ${timeoutMs}ms`
          : err.message
        : String(err);
    return { data: null, error: message };
  } finally {
    clearTimeout(timer);
  }
}

// ─── Helper : récupérer les runs enfants ────────────────────

export async function fetchChildRuns(
  supabase: ReturnType<typeof createServerSupabase>,
  parentRunId: string
): Promise<AgentRun[]> {
  const { data } = await supabase
    .from("agent_runs")
    .select("*")
    .eq("parent_run_id", parentRunId)
    .order("started_at", { ascending: true });

  return (data as AgentRun[]) ?? [];
}

// ─── Pipeline principal ─────────────────────────────────────

export async function runPipeline(origin: string): Promise<{
  data: OrchestratorResult;
  error: string | null;
}> {
  const supabase = createServerSupabase();
  const start = Date.now();
  let orchestratorRunId: string | null = null;
  const errors: string[] = [];

  try {
    // 1. Créer l'agent_run parent (orchestrator)
    const insertData: InsertDto<"agent_runs"> = {
      agent_type: "orchestrator",
      status: "running",
    };
    const { data: run, error: runError } = await supabase
      .from("agent_runs")
      .insert(insertData)
      .select("id")
      .single();

    if (runError || !run) {
      throw new Error(`Failed to create orchestrator run: ${runError?.message}`);
    }
    orchestratorRunId = run.id;
    console.log(`[Orchestrator] Run ${orchestratorRunId} started`);

    // ═══════════════════════════════════════════════════════════
    // 2. Phase Recherche — web + social EN PARALLÈLE
    // ═══════════════════════════════════════════════════════════

    console.log("[Orchestrator] Phase 1: Research (parallel)...");

    const [webResult, socialResult] = await Promise.allSettled([
      callAgent<unknown[]>(origin, "/api/agents/web-researcher", {
        parent_run_id: orchestratorRunId,
      }),
      callAgent<unknown[]>(origin, "/api/agents/social-researcher", {
        parent_run_id: orchestratorRunId,
      }, 150_000),
    ]);

    // Extraire les résultats
    const webData =
      webResult.status === "fulfilled" && !webResult.value.error
        ? webResult.value.data ?? []
        : [];
    const socialData =
      socialResult.status === "fulfilled" && !socialResult.value.error
        ? socialResult.value.data ?? []
        : [];

    // Logger les erreurs de recherche
    if (webResult.status === "rejected") {
      const msg = `Web researcher failed: ${webResult.reason}`;
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);
    } else if (webResult.value.error) {
      const msg = `Web researcher error: ${webResult.value.error}`;
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);
    } else {
      console.log(
        `[Orchestrator] Web researcher: ${(webData as unknown[]).length} articles`
      );
    }

    if (socialResult.status === "rejected") {
      const msg = `Social researcher failed: ${socialResult.reason}`;
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);
    } else if (socialResult.value.error) {
      const msg = `Social researcher error: ${socialResult.value.error}`;
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);
    } else {
      console.log(
        `[Orchestrator] Social researcher: ${(socialData as unknown[]).length} discussions`
      );
    }

    // Si les deux ont échoué → stop
    if ((webData as unknown[]).length === 0 && (socialData as unknown[]).length === 0) {
      const msg = "Both researchers returned no data";
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);

      const durationMs = Date.now() - start;
      const errorUpdate: UpdateDto<"agent_runs"> = {
        status: "error",
        duration_ms: durationMs,
        error_message: errors.join(" | "),
        result_data: { errors, phase: "research" },
        completed_at: new Date().toISOString(),
      };
      await supabase
        .from("agent_runs")
        .update(errorUpdate)
        .eq("id", orchestratorRunId);

      const childRuns = await fetchChildRuns(supabase, orchestratorRunId);
      return {
        data: {
          run_id: orchestratorRunId,
          agents: childRuns,
          trends_found: 0,
          newsletter_sent: false,
          duration_ms: durationMs,
        },
        error: msg,
      };
    }

    // ═══════════════════════════════════════════════════════════
    // 3. Phase Analyse — envoyer les résultats combinés
    // ═══════════════════════════════════════════════════════════

    console.log("[Orchestrator] Phase 2: Analysis...");

    const analyzerResult = await callAgent<unknown[]>(
      origin,
      "/api/agents/analyzer",
      {
        webResults: webData,
        socialResults: socialData,
        parent_run_id: orchestratorRunId,
      }
    );

    if (analyzerResult.error || !analyzerResult.data) {
      const msg = `Analyzer failed: ${analyzerResult.error}`;
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);

      const durationMs = Date.now() - start;
      const errorUpdate: UpdateDto<"agent_runs"> = {
        status: "error",
        duration_ms: durationMs,
        error_message: msg,
        result_data: { errors, phase: "analysis" },
        completed_at: new Date().toISOString(),
      };
      await supabase
        .from("agent_runs")
        .update(errorUpdate)
        .eq("id", orchestratorRunId);

      const childRuns = await fetchChildRuns(supabase, orchestratorRunId);
      return {
        data: {
          run_id: orchestratorRunId,
          agents: childRuns,
          trends_found: 0,
          newsletter_sent: false,
          duration_ms: durationMs,
        },
        error: msg,
      };
    }

    const trends = analyzerResult.data;
    console.log(`[Orchestrator] Analyzer: ${trends.length} trends`);

    // ═══════════════════════════════════════════════════════════
    // 4. Phase Écriture — générer la newsletter
    // ═══════════════════════════════════════════════════════════

    console.log("[Orchestrator] Phase 3: Writing...");

    let newsletterSent = false;

    const writerResult = await callAgent<{ id: string }>(
      origin,
      "/api/agents/writer",
      {
        trends,
        parent_run_id: orchestratorRunId,
      }
    );

    if (writerResult.error || !writerResult.data) {
      const msg = `Writer failed: ${writerResult.error}`;
      console.error(`[Orchestrator] ${msg}`);
      errors.push(msg);
      // On continue — les trends sont déjà sauvées
    } else {
      newsletterSent = true;
      console.log(
        `[Orchestrator] Writer: newsletter created (id: ${writerResult.data.id})`
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 5. Finaliser — succès
    // ═══════════════════════════════════════════════════════════

    const durationMs = Date.now() - start;
    const successUpdate: UpdateDto<"agent_runs"> = {
      status: "success",
      duration_ms: durationMs,
      result_data: {
        trends_found: trends.length,
        newsletter_sent: newsletterSent,
        newsletter_id: writerResult.data?.id ?? null,
        errors: errors.length > 0 ? errors : undefined,
      },
      completed_at: new Date().toISOString(),
    };
    await supabase
      .from("agent_runs")
      .update(successUpdate)
      .eq("id", orchestratorRunId);

    // 6. Fetch les agent_runs enfants pour la réponse
    const childRuns = await fetchChildRuns(supabase, orchestratorRunId);

    console.log(
      `[Orchestrator] Run ${orchestratorRunId} completed in ${durationMs}ms — ${trends.length} trends, newsletter: ${newsletterSent}`
    );

    return {
      data: {
        run_id: orchestratorRunId,
        agents: childRuns,
        trends_found: trends.length,
        newsletter_sent: newsletterSent,
        duration_ms: durationMs,
      },
      error: null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Orchestrator] Run ${orchestratorRunId} failed:`, message);

    if (orchestratorRunId) {
      const errorUpdate: UpdateDto<"agent_runs"> = {
        status: "error",
        duration_ms: Date.now() - start,
        error_message: message,
        result_data: { errors: [...errors, message] },
        completed_at: new Date().toISOString(),
      };
      await supabase
        .from("agent_runs")
        .update(errorUpdate)
        .eq("id", orchestratorRunId);
    }

    throw error;
  }
}
