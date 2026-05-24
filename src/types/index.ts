// ═══════════════════════════════════════════════════════════════
// YTM VEILLE — Types TypeScript
// Alignés sur supabase/migrations/001_initial_schema.sql
// ═══════════════════════════════════════════════════════════════

// ─── Enums (miroir des ENUMs PostgreSQL) ─────────────────────

export type TrendCategory =
  | "ai"
  | "business_us"
  | "emerging_trend"
  | "marketing_growth"
  | "productivity_tools"
  | "ecommerce_retail"
  | "finance_fintech"
  | "creators_content";

export type TrendStatus = "new" | "reviewed" | "archived";

export type AgentType =
  | "web_research"
  | "social_research"
  | "analysis"
  | "writing"
  | "orchestrator";

export type RunStatus = "pending" | "running" | "success" | "error";

export type SourceType = "web" | "social" | "rss";

export type NewsletterStatus = "draft" | "ready" | "sent" | "failed";

export type DailyBriefStatus =
  | "draft"
  | "generated"
  | "archived"
  | "failed";

export type DailyBriefActionType = "saved" | "archived" | "opened";

export type ContentAssetSourceType = "trend" | "opportunity";

export type ContentFormat =
  | "linkedin_post"
  | "x_thread"
  | "hooks"
  | "summary"
  | "script"
  | "cta";

export type ContentAssetStatus =
  | "draft"
  | "generated"
  | "failed"
  | "archived";

export type ContentAssetVersionStatus = "pending" | "generated" | "failed";

export type OpportunityStatus = "active" | "archived" | "dismissed";

export type OpportunitySourceType = "trend" | "trend_v2" | "manual";

export type OpportunityActionType =
  | "saved"
  | "opened"
  | "dismissed"
  | "archived";

export type OpportunityScoreName =
  | "business_potential"
  | "timing"
  | "market_fit"
  | "france_fit"
  | "risk"
  | "overall";

export type AlertRuleStatus = "active" | "paused" | "archived";

export type AlertSourceType = "trend" | "opportunity" | "both";

export type AlertDigestFrequency = "immediate" | "daily" | "weekly";

export type NotificationSourceType = "trend" | "opportunity";

export type NotificationSeverity = "low" | "medium" | "high";

export type NotificationStatus =
  | "pending"
  | "batched"
  | "sent"
  | "failed"
  | "suppressed"
  | "read";

export type AlertDigestBatchStatus = "pending" | "sent" | "failed";

export type AlertDeliveryStatus =
  | "pending"
  | "sent"
  | "failed"
  | "suppressed"
  | "retry_scheduled";

export type WatchlistStatus = "active" | "paused" | "archived";

export type WatchlistVisibility = "private" | "workspace";

export type WatchlistMatchType = "contains" | "exact" | "regex";

export type WatchlistSourceType = "web" | "rss" | "social" | "api" | "manual";

export type CompetitorSourceType =
  | "website"
  | "pricing"
  | "changelog"
  | "blog"
  | "docs"
  | "social"
  | "jobs"
  | "other";

export type MonitoringJobType =
  | "manual_monitor"
  | "manual_snapshot"
  | "manual_change_detection"
  | "scheduled_monitor";

export type MonitoringJobStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type MonitoringRunType =
  | "manual_monitor"
  | "snapshot"
  | "change_detection"
  | "research";

export type MonitoringRunStatus = "running" | "completed" | "failed" | "cancelled";

export type MonitoringTriggeredBy = "user" | "admin" | "system" | "service";

export type CompetitorSnapshotStatus = "captured" | "failed" | "skipped";

export type CompetitorChangeType =
  | "content"
  | "pricing"
  | "positioning"
  | "feature"
  | "availability"
  | "metadata"
  | "unknown";

export type CompetitorChangeSeverity = "low" | "medium" | "high";

export type CompetitorChangeStatus = "active" | "dismissed" | "archived";

export type CompetitiveResearchScope = "watchlist" | "competitor" | "market";

export type CompetitiveResearchReportStatus =
  | "draft"
  | "generated"
  | "failed"
  | "archived";

export type CompetitiveResearchVersionStatus = "pending" | "generated" | "failed";

// ─── Tendances ───────────────────────────────────────────────

export type TrendSource = {
  url: string;
  title: string;
  source_name: string;
};

export type Trend = {
  id: string;
  title: string;
  summary: string;
  full_analysis: string | null;
  category: TrendCategory;
  score_pertinence: number;  // 0–100
  france_score: number;      // 0–100
  sources: TrendSource[];
  tags: string[];
  status: TrendStatus;
  detected_at: string;
  created_at: string;
};

// ─── Newsletters ─────────────────────────────────────────────

export type Newsletter = {
  id: string;
  title: string;
  summary: string | null;
  html_content: string;
  markdown_content: string | null;
  trend_ids: string[];
  status: NewsletterStatus;
  sent_at: string | null;
  sent_to: string[] | null;
  email_error: string | null;
  email_provider_id: string | null;
  email_last_attempt_at: string | null;
  created_at: string;
};

export type NewsletterEmailLog = {
  id: string;
  newsletter_id: string | null;
  provider: string;
  status: NewsletterStatus;
  recipients: string[];
  recipient_count: number;
  provider_message_id: string | null;
  error_message: string | null;
  provider_response: Record<string, unknown> | null;
  attempted_at: string;
};

export type NewsletterRecipient = {
  id: string;
  user_id: string;
  email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AdminNewsletterRecipient = NewsletterRecipient & {
  owner_email: string | null;
};

// Opportunity Radar

export type OpportunityNextAction = {
  label: string;
  description: string;
  priority: "high" | "medium" | "low";
  effort: "low" | "medium" | "high";
};

export type OpportunityVersion = {
  id: string;
  opportunity_id: string;
  version_number: number;
  generation_version: string;
  input_hash: string;
  snapshot_data: Record<string, unknown>;
  created_at: string;
};

export type OpportunityScore = {
  id: string;
  workspace_id: string | null;
  user_id: string | null;
  opportunity_id: string;
  opportunity_version_id: string;
  score_name: OpportunityScoreName;
  score_version: string;
  score_value: number;
  factors: Record<string, unknown>;
  weights: Record<string, unknown>;
  reason_codes: string[];
  explanation: Record<string, unknown>;
  input_hash: string;
  computed_by: string;
  computed_at: string;
  created_at: string;
};

export type OpportunityTrendLink = {
  id: string;
  workspace_id: string | null;
  user_id: string | null;
  opportunity_id: string;
  trend_id: string;
  link_type: "primary" | "supporting";
  source_snapshot: Record<string, unknown>;
  created_at: string;
};

export type Opportunity = {
  id: string;
  workspace_id: string | null;
  user_id: string | null;
  status: OpportunityStatus;
  source_type: OpportunitySourceType;
  title: string;
  summary: string;
  problem_statement: string;
  target_users: string[];
  market_context: string;
  why_now: string;
  france_angle: string;
  risk_summary: string;
  next_actions: OpportunityNextAction[];
  latest_version_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  latest_version: OpportunityVersion | null;
  scores: OpportunityScore[];
  trend_links: OpportunityTrendLink[];
  user_actions: OpportunityActionType[];
};

// Smart Alerts

export type AlertPreference = {
  id: string;
  workspace_id: string | null;
  user_id: string;
  email_enabled: boolean;
  alerts_enabled_at: string | null;
  default_digest_frequency: AlertDigestFrequency;
  timezone: string;
  quiet_hours: Record<string, unknown>;
  max_alerts_per_day: number;
  min_interval_minutes: number;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type AlertRule = {
  id: string;
  workspace_id: string | null;
  user_id: string;
  name: string;
  source: AlertSourceType;
  status: AlertRuleStatus;
  source_type: AlertSourceType;
  categories: string[];
  keywords: string[];
  min_score: number | null;
  min_france_score: number | null;
  min_opportunity_score: number | null;
  digest_frequency: AlertDigestFrequency;
  channels: string[];
  cooldown_minutes: number;
  max_notifications_per_day: number;
  last_evaluated_at: string | null;
  last_triggered_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Notification = {
  id: string;
  workspace_id: string | null;
  user_id: string;
  alert_rule_id: string | null;
  source_type: NotificationSourceType;
  source_id: string;
  title: string;
  summary: string;
  reason: string;
  severity: NotificationSeverity;
  status: NotificationStatus;
  explanation_data: Record<string, unknown>;
  dedup_hash: string;
  idempotency_key: string;
  scheduled_for: string;
  sent_at: string | null;
  read_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type NotificationVersion = {
  id: string;
  notification_id: string;
  version_number: number;
  rendered_subject: string;
  rendered_body: string;
  render_version: string;
  input_hash: string;
  created_at: string;
};

export type AlertDigestBatch = {
  id: string;
  workspace_id: string | null;
  user_id: string;
  digest_frequency: Exclude<AlertDigestFrequency, "immediate">;
  window_start: string;
  window_end: string;
  status: AlertDigestBatchStatus;
  notification_ids: string[];
  scheduled_for: string;
  sent_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type AlertDelivery = {
  id: string;
  workspace_id: string | null;
  user_id: string;
  alert_rule_id: string | null;
  notification_id: string | null;
  digest_batch_id: string | null;
  channel: "email";
  status: AlertDeliveryStatus;
  provider: "resend";
  provider_message_id: string | null;
  recipients: string[];
  recipient_count: number;
  attempt_count: number;
  max_attempts: number;
  retry_policy_version: string;
  retry_reason: string | null;
  next_retry_at: string | null;
  idempotency_key: string;
  error_message: string | null;
  provider_response: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  attempted_at: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
};

// Content Studio

export type LinkedInPostOutput = {
  format: "linkedin_post";
  title: string;
  hook: string;
  body: string;
  cta: string;
  hashtags: string[];
};

export type XThreadOutput = {
  format: "x_thread";
  title: string;
  tweets: Array<{ position: number; text: string }>;
  cta: string;
};

export type HooksOutput = {
  format: "hooks";
  title: string;
  hooks: Array<{ text: string; angle: string; score: number }>;
  recommended_hook: string;
};

export type SummaryOutput = {
  format: "summary";
  title: string;
  summary: string;
  key_takeaways: string[];
  angle: string;
};

export type ScriptOutput = {
  format: "script";
  title: string;
  hook: string;
  scenes: Array<{ position: number; narration: string; visual_hint: string }>;
  cta: string;
};

export type CtaOutput = {
  format: "cta";
  title: string;
  ctas: Array<{ text: string; intent: string; channel: string }>;
  recommended_cta: string;
};

export type ContentAssetOutput =
  | LinkedInPostOutput
  | XThreadOutput
  | HooksOutput
  | SummaryOutput
  | ScriptOutput
  | CtaOutput;

export type ContentAssetVersion = {
  id: string;
  content_asset_id: string;
  version_number: number;
  status: ContentAssetVersionStatus;
  generation_version: string;
  prompt_version: string;
  input_hash: string;
  model: string;
  provider: string;
  language: string;
  output: ContentAssetOutput;
  raw_output: string | null;
  error_message: string | null;
  generation_metadata: Record<string, unknown>;
  created_at: string;
};

export type ContentAsset = {
  id: string;
  workspace_id: string | null;
  user_id: string | null;
  source_type: ContentAssetSourceType;
  trend_id: string | null;
  opportunity_id: string | null;
  format: ContentFormat;
  status: ContentAssetStatus;
  title: string;
  latest_version_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  latest_version: ContentAssetVersion | null;
  versions?: ContentAssetVersion[];
};

export type GenerateContentAssetInput = {
  source_type: ContentAssetSourceType;
  trend_id?: string;
  opportunity_id?: string;
  format: ContentFormat;
  language?: string;
  tone?: string;
  audience?: string;
  goal?: string;
};

// Daily Brief

export type DailyBriefItemAction = {
  id: string;
  daily_brief_item_id: string;
  trend_id: string;
  user_id: string | null;
  action_type: DailyBriefActionType;
  generation_version: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type DailyBriefItem = {
  id: string;
  daily_brief_id: string;
  trend_id: string;
  position: number;
  generation_version: string;
  title: string;
  summary: string;
  why_it_matters: string;
  quick_action_label: string;
  score: number;
  metadata: Record<string, unknown>;
  created_at: string;
  user_actions: DailyBriefActionType[];
};

export type DailyBrief = {
  id: string;
  workspace_id: string | null;
  user_id: string | null;
  brief_date: string;
  title: string;
  summary: string;
  status: DailyBriefStatus;
  generation_version: string;
  source: string;
  expires_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  items: DailyBriefItem[];
};

// ─── Sources ─────────────────────────────────────────────────

export type ScrapeConfig = {
  frequency_hours?: number;
  platform?: string;
  selectors?: Record<string, string>;
  headers?: Record<string, string>;
};

export type Source = {
  id: string;
  name: string;
  url: string;
  type: SourceType;
  scrape_config: ScrapeConfig;
  is_active: boolean;
  last_scraped_at: string | null;
  created_at: string;
};

// ─── Agent Runs ──────────────────────────────────────────────

export type AgentRun = {
  id: string;
  agent_type: AgentType;
  status: RunStatus;
  duration_ms: number | null;
  result_data: Record<string, unknown> | null;
  error_message: string | null;
  parent_run_id: string | null;
  started_at: string;
  completed_at: string | null;
};

// ─── Strategic Agents ────────────────────────────────────────

export type StrategicAgentType =
  | "dashboard"
  | "consultant"
  | "market_research"
  | "competitor"
  | "trends"
  | "business_model"
  | "launch"
  | "seo_content";

export type ProjectStatus = "draft" | "active" | "completed";

export type ConversationStatus = "active" | "completed";

export type DeliverableType =
  | "report"
  | "canvas"
  | "calendar"
  | "matrix"
  | "brief";

// ─── Projects ───────────────────────────────────────────────

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  sector: string | null;
  target_audience: string | null;
  status: ProjectStatus;
  maturity_score: number;
  created_at: string;
  updated_at: string;
}

// ─── Chat Messages ──────────────────────────────────────────

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  type?: "setup" | "message";
}

// ─── Agent Conversations ────────────────────────────────────

export interface AgentConversation {
  id: string;
  project_id: string;
  agent_type: string;
  messages: ChatMessage[];
  deliverables: unknown[];
  setup_data: Record<string, unknown>;
  selected_trends: string[];
  status: ConversationStatus;
  created_at: string;
  updated_at: string;
}

// ─── Project Deliverables ───────────────────────────────────

export interface ProjectDeliverable {
  id: string;
  project_id: string;
  agent_type: string;
  title: string;
  content: string;
  type: DeliverableType;
  created_at: string;
}

// ─── API Responses ───────────────────────────────────────────

export type ApiResponse<T> =
  | { data: T; error: null }
  | { data: null; error: string };

// ─── Orchestrator ────────────────────────────────────────────

export type OrchestratorResult = {
  run_id: string;
  agents: AgentRun[];
  trends_found: number;
  newsletter_sent: boolean;
  duration_ms: number;
};
