import { createBrowserSupabase } from "./supabase-browser";
import type {
  Trend,
  TrendCategory,
  Newsletter,
  NewsletterEmailLog,
  NewsletterStatus,
  NewsletterRecipient,
  AdminNewsletterRecipient,
  DailyBrief,
  DailyBriefActionType,
  DailyBriefItemAction,
  ContentAsset,
  GenerateContentAssetInput,
  Opportunity,
  OpportunityActionType,
  OpportunityStatus,
  AgentRun,
  Source,
  SourceType,
  ApiResponse,
  OrchestratorResult,
  Project,
  AgentConversation,
  ProjectDeliverable,
  ProjectAssignment,
  ProjectAssignmentPriority,
  ProjectAssignmentStatus,
  ProjectComment,
  ProjectCommentStatus,
  ProjectCommentType,
  ProjectCommentTargetType,
  ProjectSourceLink,
  ProjectSourceLinkType,
  ProjectSourceType,
  Report,
  ReportExportType,
  ReportStatus,
  ReportType,
  UsageSummary,
  ChatMessage,
  DeliverableType,
  ConversationStatus,
} from "@/types";

// ─── Singleton Supabase client (browser, SSR-aware, anon key) ─

function getSupabase() {
  return createBrowserSupabase();
}

async function readApiResponse<T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> {
  const text = await response.text();
  const contentType = response.headers.get("content-type") ?? "";

  let json: ApiResponse<T> | null = null;
  if (text && contentType.includes("application/json")) {
    try {
      json = JSON.parse(text) as ApiResponse<T>;
    } catch {
      json = null;
    }
  }

  if (!json) {
    const preview = text.replace(/\s+/g, " ").slice(0, 180);
    throw new Error(
      `${fallbackMessage}. Reponse serveur non JSON (${response.status})${
        preview ? `: ${preview}` : ""
      }`
    );
  }

  if (!response.ok || json.error !== null) {
    throw new Error(json.error ?? fallbackMessage);
  }

  return json.data;
}

// ─── Trends ──────────────────────────────────────────────────

export async function fetchTrends(category?: TrendCategory): Promise<Trend[]> {
  const supabase = getSupabase();

  let query = supabase
    .from("trends")
    .select("*")
    .order("detected_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);
  return data as Trend[];
}

export async function fetchTrendById(id: string): Promise<Trend> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("trends")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data as Trend;
}

// ─── Newsletters ─────────────────────────────────────────────

export async function fetchNewsletters(): Promise<Newsletter[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("newsletters")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data as Newsletter[];
}

export type SendNewsletterAttempt = {
  status: Extract<NewsletterStatus, "ready" | "sent" | "failed">;
  recipients: string[];
  emailId: string | null;
  emailError: string | null;
  providerResponse: Record<string, unknown> | null;
  attemptedAt: string;
  sentAt: string | null;
};

export type SendNewsletterResponse = {
  newsletter: Newsletter;
  attempt: SendNewsletterAttempt;
};

export async function sendNewsletterNow(
  id: string,
): Promise<SendNewsletterResponse> {
  const response = await fetch(`/api/newsletters/${id}/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  return readApiResponse<SendNewsletterResponse>(
    response,
    "Impossible d'envoyer la newsletter"
  );
}

export async function fetchNewsletterEmailLogs(
  newsletterId: string,
): Promise<NewsletterEmailLog[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("newsletter_email_logs")
    .select("*")
    .eq("newsletter_id", newsletterId)
    .order("attempted_at", { ascending: false })
    .limit(10);

  if (error) throw new Error(error.message);
  return data as NewsletterEmailLog[];
}

export async function fetchNewsletterRecipients(): Promise<NewsletterRecipient[]> {
  const response = await fetch("/api/newsletter-recipients");
  return readApiResponse<NewsletterRecipient[]>(
    response,
    "Impossible de charger les emails"
  );
}

export async function createNewsletterRecipient(
  email: string,
): Promise<NewsletterRecipient> {
  const response = await fetch("/api/newsletter-recipients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return readApiResponse<NewsletterRecipient>(
    response,
    "Impossible d'ajouter cet email"
  );
}

export async function deleteNewsletterRecipient(
  id: string,
): Promise<NewsletterRecipient> {
  const response = await fetch("/api/newsletter-recipients", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  return readApiResponse<NewsletterRecipient>(
    response,
    "Impossible de supprimer cet email"
  );
}

export type AdminNewsletterRecipientsResponse = {
  items: AdminNewsletterRecipient[];
  total: number;
  page: number;
  limit: number;
};

export async function fetchAdminNewsletterRecipients(params: {
  page: number;
  limit: number;
  q?: string;
  status?: "all" | "active" | "inactive";
}): Promise<AdminNewsletterRecipientsResponse> {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    status: params.status ?? "all",
  });

  if (params.q) {
    searchParams.set("q", params.q);
  }

  const response = await fetch(
    `/api/admin/newsletter-recipients?${searchParams.toString()}`
  );
  return readApiResponse<AdminNewsletterRecipientsResponse>(
    response,
    "Impossible de charger les emails admin"
  );
}

// ─── Agent Runs ──────────────────────────────────────────────

// Daily Brief

export async function fetchTodayBrief(): Promise<DailyBrief | null> {
  const response = await fetch("/api/daily-brief");
  return readApiResponse<DailyBrief | null>(
    response,
    "Impossible de charger le brief du jour"
  );
}

export async function generateTodayBrief(): Promise<DailyBrief> {
  const response = await fetch("/api/daily-brief/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  return readApiResponse<DailyBrief>(
    response,
    "Impossible de generer le brief du jour"
  );
}

export async function createDailyBriefAction(input: {
  daily_brief_item_id: string;
  action_type: DailyBriefActionType;
  metadata?: Record<string, unknown>;
}): Promise<DailyBriefItemAction> {
  const response = await fetch("/api/daily-brief/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return readApiResponse<DailyBriefItemAction>(
    response,
    "Impossible d'enregistrer cette action"
  );
}

// Content Studio

export async function fetchContentAssets(): Promise<ContentAsset[]> {
  const response = await fetch("/api/content-assets");
  return readApiResponse<ContentAsset[]>(
    response,
    "Impossible de charger les contenus"
  );
}

export async function generateContentAsset(
  input: GenerateContentAssetInput
): Promise<ContentAsset> {
  const response = await fetch("/api/content-assets/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return readApiResponse<ContentAsset>(
    response,
    "Impossible de generer ce contenu"
  );
}

export async function regenerateContentAsset(
  id: string,
  input?: Partial<GenerateContentAssetInput>
): Promise<ContentAsset> {
  const response = await fetch(`/api/content-assets/${id}/regenerate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input ?? {}),
  });
  return readApiResponse<ContentAsset>(
    response,
    "Impossible de regenerer ce contenu"
  );
}

// Opportunity Radar

export async function fetchOpportunities(
  status?: OpportunityStatus
): Promise<Opportunity[]> {
  const searchParams = new URLSearchParams();
  if (status) searchParams.set("status", status);

  const response = await fetch(
    `/api/opportunities${searchParams.size > 0 ? `?${searchParams.toString()}` : ""}`
  );
  return readApiResponse<Opportunity[]>(
    response,
    "Impossible de charger les opportunites"
  );
}

export async function generateOpportunity(trendId: string): Promise<Opportunity> {
  const response = await fetch("/api/opportunities/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trend_id: trendId }),
  });
  return readApiResponse<Opportunity>(
    response,
    "Impossible de generer cette opportunite"
  );
}

export async function refreshOpportunityScore(id: string): Promise<Opportunity> {
  const response = await fetch(`/api/opportunities/${id}/refresh-score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  return readApiResponse<Opportunity>(
    response,
    "Impossible de recalculer cette opportunite"
  );
}

export async function recordOpportunityAction(input: {
  id: string;
  action_type: OpportunityActionType;
  metadata?: Record<string, unknown>;
}): Promise<Opportunity> {
  const response = await fetch(`/api/opportunities/${input.id}/actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action_type: input.action_type,
      metadata: input.metadata,
    }),
  });
  return readApiResponse<Opportunity>(
    response,
    "Impossible d'enregistrer cette action"
  );
}

export async function deleteAdminNewsletterRecipient(
  id: string,
): Promise<AdminNewsletterRecipient> {
  const response = await fetch("/api/admin/newsletter-recipients", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  return readApiResponse<AdminNewsletterRecipient>(
    response,
    "Impossible de supprimer cet email"
  );
}

export async function fetchAgentRuns(): Promise<AgentRun[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("agent_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return data as AgentRun[];
}

// ─── Sources ─────────────────────────────────────────────────

export async function fetchSources(): Promise<Source[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("sources")
    .select("*")
    .order("name");

  if (error) throw new Error(error.message);
  return data as Source[];
}

export async function toggleSource(
  id: string,
  isActive: boolean,
): Promise<Source> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("sources")
    .update({ is_active: isActive })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Source;
}

export async function createSource(input: {
  name: string;
  url: string;
  type: SourceType;
}): Promise<Source> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("sources")
    .insert({ name: input.name, url: input.url, type: input.type })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Source;
}

export async function deleteSource(id: string): Promise<void> {
  const response = await fetch("/api/sources", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });

  await readApiResponse<{ id: string }>(
    response,
    "Impossible de supprimer la source"
  );
}

// ─── Projects ───────────────────────────────────────────────

export async function fetchProjects(): Promise<Project[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data as Project[];
}

export async function fetchProjectById(id: string): Promise<Project> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data as Project;
}

export async function createProject(input: {
  name: string;
  description?: string;
  sector?: string;
  target_audience?: string;
}): Promise<Project> {
  const supabase = getSupabase();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) throw new Error("Utilisateur non authentifié");

  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
      name: input.name,
      description: input.description ?? null,
      sector: input.sector ?? null,
      target_audience: input.target_audience ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Project;
}

export async function updateProject(
  id: string,
  input: {
    name?: string;
    description?: string | null;
    sector?: string | null;
    target_audience?: string | null;
  },
): Promise<Project> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("projects")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Project;
}

export async function deleteProject(id: string): Promise<void> {
  const supabase = getSupabase();

  const { error } = await supabase.from("projects").delete().eq("id", id);

  if (error) throw new Error(error.message);
}

export async function updateMaturityScore(
  projectId: string,
  score: number,
): Promise<Project> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("projects")
    .update({ maturity_score: score })
    .eq("id", projectId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Project;
}

// ─── Agent Conversations ────────────────────────────────────

export async function fetchConversations(
  projectId: string,
): Promise<AgentConversation[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("agent_conversations")
    .select("*")
    .eq("project_id", projectId);

  if (error) throw new Error(error.message);
  return data as AgentConversation[];
}

export async function fetchConversation(
  projectId: string,
  agentType: string,
): Promise<AgentConversation | null> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("agent_conversations")
    .select("*")
    .eq("project_id", projectId)
    .eq("agent_type", agentType)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as AgentConversation | null;
}

export async function upsertConversation(
  projectId: string,
  agentType: string,
  input: {
    messages?: ChatMessage[];
    deliverables?: unknown[];
    setup_data?: Record<string, unknown>;
    selected_trends?: string[];
    status?: ConversationStatus;
  },
): Promise<AgentConversation> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("agent_conversations")
    .upsert(
      {
        project_id: projectId,
        agent_type: agentType,
        ...input,
      },
      { onConflict: "project_id,agent_type" },
    )
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as AgentConversation;
}

// ─── Project Deliverables ───────────────────────────────────

export async function fetchDeliverables(
  projectId: string,
): Promise<ProjectDeliverable[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("project_deliverables")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data as ProjectDeliverable[];
}

export async function createDeliverable(input: {
  project_id: string;
  agent_type: string;
  title: string;
  content: string;
  type?: DeliverableType;
}): Promise<ProjectDeliverable> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("project_deliverables")
    .insert(input)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as ProjectDeliverable;
}

export async function deleteDeliverable(id: string): Promise<void> {
  const supabase = getSupabase();

  const { error } = await supabase
    .from("project_deliverables")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

// ─── Orchestrator ────────────────────────────────────────────

// Strategy Workspace collaboration

export async function fetchProjectLinks(
  projectId: string,
): Promise<ProjectSourceLink[]> {
  const response = await fetch(`/api/strategy/projects/${projectId}/links`);
  return readApiResponse<ProjectSourceLink[]>(
    response,
    "Impossible de charger les sources liees",
  );
}

export async function createProjectSourceLink(input: {
  project_id: string;
  source_type: ProjectSourceType;
  source_id: string;
  link_type?: ProjectSourceLinkType;
  metadata?: Record<string, unknown>;
}): Promise<ProjectSourceLink> {
  const response = await fetch(`/api/strategy/projects/${input.project_id}/links`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_type: input.source_type,
      source_id: input.source_id,
      link_type: input.link_type ?? "source",
      metadata: input.metadata ?? {},
    }),
  });

  return readApiResponse<ProjectSourceLink>(
    response,
    "Impossible de lier cette source au projet",
  );
}

export async function archiveProjectSourceLink(
  id: string,
): Promise<ProjectSourceLink> {
  const response = await fetch(`/api/strategy/project-links/${id}`, {
    method: "DELETE",
  });

  return readApiResponse<ProjectSourceLink>(
    response,
    "Impossible de retirer cette source du projet",
  );
}

export async function fetchProjectComments(
  projectId: string,
): Promise<ProjectComment[]> {
  const response = await fetch(`/api/strategy/projects/${projectId}/comments`);
  return readApiResponse<ProjectComment[]>(
    response,
    "Impossible de charger les commentaires",
  );
}

export async function createProjectComment(input: {
  project_id: string;
  target_type?: ProjectCommentTargetType;
  target_id?: string | null;
  comment_type?: ProjectCommentType;
  body: string;
  metadata?: Record<string, unknown>;
}): Promise<ProjectComment> {
  const response = await fetch(`/api/strategy/projects/${input.project_id}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target_type: input.target_type ?? "project",
      target_id: input.target_id ?? null,
      comment_type: input.comment_type ?? "note",
      body: input.body,
      metadata: input.metadata ?? {},
    }),
  });

  return readApiResponse<ProjectComment>(
    response,
    "Impossible d'ajouter le commentaire",
  );
}

export async function updateProjectComment(input: {
  id: string;
  body?: string;
  comment_type?: ProjectCommentType;
  status?: ProjectCommentStatus;
  metadata?: Record<string, unknown>;
}): Promise<ProjectComment> {
  const response = await fetch(`/api/strategy/comments/${input.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      body: input.body,
      comment_type: input.comment_type,
      status: input.status,
      metadata: input.metadata,
    }),
  });

  return readApiResponse<ProjectComment>(
    response,
    "Impossible de mettre a jour le commentaire",
  );
}

export async function archiveProjectComment(id: string): Promise<ProjectComment> {
  const response = await fetch(`/api/strategy/comments/${id}`, {
    method: "DELETE",
  });

  return readApiResponse<ProjectComment>(
    response,
    "Impossible d'archiver le commentaire",
  );
}

export async function fetchProjectAssignments(
  projectId: string,
): Promise<ProjectAssignment[]> {
  const response = await fetch(`/api/strategy/projects/${projectId}/assignments`);
  return readApiResponse<ProjectAssignment[]>(
    response,
    "Impossible de charger les actions",
  );
}

export async function createProjectAssignment(input: {
  project_id: string;
  source_link_id?: string | null;
  deliverable_id?: string | null;
  title: string;
  description?: string | null;
  assignee_email?: string | null;
  status?: ProjectAssignmentStatus;
  priority?: ProjectAssignmentPriority;
  due_at?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<ProjectAssignment> {
  const response = await fetch(`/api/strategy/projects/${input.project_id}/assignments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_link_id: input.source_link_id ?? null,
      deliverable_id: input.deliverable_id ?? null,
      title: input.title,
      description: input.description ?? null,
      assignee_email: input.assignee_email ?? null,
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      due_at: input.due_at ?? null,
      metadata: input.metadata ?? {},
    }),
  });

  return readApiResponse<ProjectAssignment>(
    response,
    "Impossible de creer l'action",
  );
}

export async function updateProjectAssignment(input: {
  id: string;
  title?: string;
  description?: string | null;
  assignee_email?: string | null;
  status?: ProjectAssignmentStatus;
  priority?: ProjectAssignmentPriority;
  due_at?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<ProjectAssignment> {
  const response = await fetch(`/api/strategy/assignments/${input.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  return readApiResponse<ProjectAssignment>(
    response,
    "Impossible de mettre a jour l'action",
  );
}

export async function archiveProjectAssignment(
  id: string,
): Promise<ProjectAssignment> {
  const response = await fetch(`/api/strategy/assignments/${id}`, {
    method: "DELETE",
  });

  return readApiResponse<ProjectAssignment>(
    response,
    "Impossible d'archiver l'action",
  );
}

// Reports & Exports

export async function fetchReports(params?: {
  status?: ReportStatus;
  report_type?: ReportType;
  limit?: number;
}): Promise<Report[]> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.report_type) searchParams.set("report_type", params.report_type);
  if (params?.limit) searchParams.set("limit", String(params.limit));

  const response = await fetch(
    `/api/reports${searchParams.size > 0 ? `?${searchParams.toString()}` : ""}`,
  );

  return readApiResponse<Report[]>(response, "Impossible de charger les rapports");
}

export async function generateReport(input: {
  report_type: ReportType;
  title?: string;
  project_id?: string | null;
  trend_ids?: string[];
  opportunity_ids?: string[];
  competitive_report_ids?: string[];
  audience?: string | null;
  objective?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<Report> {
  const response = await fetch("/api/reports/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  return readApiResponse<Report>(response, "Impossible de generer le rapport");
}

export async function exportReport(input: {
  id: string;
  export_type: ReportExportType;
}): Promise<void> {
  const response = await fetch(`/api/reports/${input.id}/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ export_type: input.export_type }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Export impossible");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const filename = readFilename(disposition) ?? `report.${input.export_type === "pdf" ? "pdf" : "md"}`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function fetchUsageSummary(
  period: "today" | "month" = "month",
): Promise<UsageSummary> {
  const response = await fetch(`/api/usage/summary?period=${period}`);
  return readApiResponse<UsageSummary>(
    response,
    "Impossible de charger l'usage",
  );
}

function readFilename(contentDisposition: string) {
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);

  const asciiMatch = contentDisposition.match(/filename="([^"]+)"/);
  return asciiMatch?.[1] ?? null;
}

export async function triggerVeille(): Promise<OrchestratorResult> {
  const response = await fetch("/api/orchestrator", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });

  return readApiResponse<OrchestratorResult>(
    response,
    "Impossible de lancer la veille"
  );
}
