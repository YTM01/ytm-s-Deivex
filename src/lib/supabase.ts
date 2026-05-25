import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  TrendCategory,
  TrendStatus,
  AgentType,
  RunStatus,
  SourceType,
  NewsletterStatus,
  DailyBriefStatus,
  DailyBriefActionType,
  ContentAssetSourceType,
  ContentFormat,
  ContentAssetStatus,
  ContentAssetVersionStatus,
  ContentAssetOutput,
  OpportunityStatus,
  OpportunitySourceType,
  OpportunityActionType,
  OpportunityScoreName,
  OpportunityNextAction,
  AlertRuleStatus,
  AlertSourceType,
  AlertDigestFrequency,
  NotificationSourceType,
  NotificationSeverity,
  NotificationStatus,
  AlertDigestBatchStatus,
  AlertDeliveryStatus,
  WatchlistStatus,
  WatchlistVisibility,
  WatchlistMatchType,
  WatchlistSourceType,
  CompetitorSourceType,
  MonitoringJobType,
  MonitoringJobStatus,
  MonitoringRunType,
  MonitoringRunStatus,
  MonitoringTriggeredBy,
  CompetitorSnapshotStatus,
  CompetitorChangeType,
  CompetitorChangeSeverity,
  CompetitorChangeStatus,
  CompetitiveResearchScope,
  CompetitiveResearchReportStatus,
  CompetitiveResearchVersionStatus,
  ProjectSourceType,
  ProjectSourceLinkType,
  ProjectSourceLinkStatus,
  ProjectCommentTargetType,
  ProjectCommentType,
  ProjectCommentStatus,
  ProjectAssignmentStatus,
  ProjectAssignmentPriority,
  ReportType,
  ReportStatus,
  ReportVersionStatus,
  ReportExportType,
  ReportExportStatus,
  UsageQuotaPeriod,
  UsageQuotaStatus,
  BillingLedgerType,
  BillingLedgerStatus,
  ProjectStatus,
  ConversationStatus,
  DeliverableType,
  ChatMessage,
} from "@/types";

// ═══════════════════════════════════════════════════════════════
// Database types — miroir de 001_initial_schema.sql
// ═══════════════════════════════════════════════════════════════

export type Database = {
  public: {
    Tables: {
      events: {
        Row: {
          id: string;
          name: string;
          version: number;
          occurred_at: string;
          workspace_id: string | null;
          user_id: string | null;
          actor_type: string;
          actor_id: string | null;
          correlation_id: string;
          causation_id: string | null;
          source: string;
          payload: Record<string, unknown>;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          version?: number;
          occurred_at?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          actor_type: string;
          actor_id?: string | null;
          correlation_id: string;
          causation_id?: string | null;
          source: string;
          payload?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          version?: number;
          occurred_at?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          actor_type?: string;
          actor_id?: string | null;
          correlation_id?: string;
          causation_id?: string | null;
          source?: string;
          payload?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      usage_metering_events: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          feature_key: string;
          meter_key: string;
          quantity: number;
          unit: string;
          event_origin: string;
          event_name: string | null;
          event_id: string | null;
          metering_version: string;
          quota_policy_version: string | null;
          idempotency_key: string;
          correlation_id: string;
          causation_id: string | null;
          source: string;
          occurred_at: string;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          feature_key: string;
          meter_key: string;
          quantity: number;
          unit: string;
          event_origin: string;
          event_name?: string | null;
          event_id?: string | null;
          metering_version?: string;
          quota_policy_version?: string | null;
          idempotency_key: string;
          correlation_id: string;
          causation_id?: string | null;
          source: string;
          occurred_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          feature_key?: string;
          meter_key?: string;
          quantity?: number;
          unit?: string;
          event_origin?: string;
          event_name?: string | null;
          event_id?: string | null;
          metering_version?: string;
          quota_policy_version?: string | null;
          idempotency_key?: string;
          correlation_id?: string;
          causation_id?: string | null;
          source?: string;
          occurred_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      usage_quota_policies: {
        Row: {
          id: string;
          workspace_id: string | null;
          plan_key: string;
          feature_key: string;
          meter_key: string;
          quota_period: UsageQuotaPeriod;
          limit_quantity: number;
          unit: string;
          version: string;
          status: UsageQuotaStatus;
          effective_from: string;
          effective_until: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          plan_key?: string;
          feature_key: string;
          meter_key: string;
          quota_period: UsageQuotaPeriod;
          limit_quantity: number;
          unit: string;
          version?: string;
          status?: UsageQuotaStatus;
          effective_from?: string;
          effective_until?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          plan_key?: string;
          feature_key?: string;
          meter_key?: string;
          quota_period?: UsageQuotaPeriod;
          limit_quantity?: number;
          unit?: string;
          version?: string;
          status?: UsageQuotaStatus;
          effective_from?: string;
          effective_until?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      usage_quota_overrides: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          policy_id: string | null;
          feature_key: string;
          meter_key: string;
          quota_period: UsageQuotaPeriod;
          limit_quantity: number;
          unit: string;
          version: string;
          status: UsageQuotaStatus;
          reason: string | null;
          effective_from: string;
          effective_until: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          policy_id?: string | null;
          feature_key: string;
          meter_key: string;
          quota_period: UsageQuotaPeriod;
          limit_quantity: number;
          unit: string;
          version?: string;
          status?: UsageQuotaStatus;
          reason?: string | null;
          effective_from?: string;
          effective_until?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          policy_id?: string | null;
          feature_key?: string;
          meter_key?: string;
          quota_period?: UsageQuotaPeriod;
          limit_quantity?: number;
          unit?: string;
          version?: string;
          status?: UsageQuotaStatus;
          reason?: string | null;
          effective_from?: string;
          effective_until?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      usage_rollups_daily: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          usage_date: string;
          feature_key: string;
          meter_key: string;
          event_origin: string;
          quantity: number;
          unit: string;
          metering_version: string;
          source: string;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          usage_date: string;
          feature_key: string;
          meter_key: string;
          event_origin: string;
          quantity?: number;
          unit: string;
          metering_version?: string;
          source?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          usage_date?: string;
          feature_key?: string;
          meter_key?: string;
          event_origin?: string;
          quantity?: number;
          unit?: string;
          metering_version?: string;
          source?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      billing_ledger_entries: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          ledger_type: BillingLedgerType;
          status: BillingLedgerStatus;
          feature_key: string | null;
          meter_key: string | null;
          quantity: number | null;
          unit: string | null;
          amount_cents: number | null;
          currency: string;
          source_usage_event_id: string | null;
          idempotency_key: string;
          correlation_id: string;
          source: string;
          metadata: Record<string, unknown>;
          occurred_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          ledger_type: BillingLedgerType;
          status?: BillingLedgerStatus;
          feature_key?: string | null;
          meter_key?: string | null;
          quantity?: number | null;
          unit?: string | null;
          amount_cents?: number | null;
          currency?: string;
          source_usage_event_id?: string | null;
          idempotency_key: string;
          correlation_id: string;
          source: string;
          metadata?: Record<string, unknown>;
          occurred_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          ledger_type?: BillingLedgerType;
          status?: BillingLedgerStatus;
          feature_key?: string | null;
          meter_key?: string | null;
          quantity?: number | null;
          unit?: string | null;
          amount_cents?: number | null;
          currency?: string;
          source_usage_event_id?: string | null;
          idempotency_key?: string;
          correlation_id?: string;
          source?: string;
          metadata?: Record<string, unknown>;
          occurred_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      analytics_events: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          name: string;
          version: number;
          event_origin: string;
          actor_type: string;
          actor_id: string | null;
          session_id: string | null;
          correlation_id: string;
          causation_id: string | null;
          source: string;
          properties: Record<string, unknown>;
          metadata: Record<string, unknown>;
          occurred_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          name: string;
          version?: number;
          event_origin: string;
          actor_type: string;
          actor_id?: string | null;
          session_id?: string | null;
          correlation_id: string;
          causation_id?: string | null;
          source: string;
          properties?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          occurred_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          name?: string;
          version?: number;
          event_origin?: string;
          actor_type?: string;
          actor_id?: string | null;
          session_id?: string | null;
          correlation_id?: string;
          causation_id?: string | null;
          source?: string;
          properties?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          occurred_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      raw_items: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          source_id: string | null;
          agent_run_id: string;
          prompt_version: string;
          source_type: string;
          provider: string;
          external_id: string | null;
          url: string | null;
          title: string | null;
          content: string;
          summary: string | null;
          language: string | null;
          author: string | null;
          published_at: string | null;
          collected_at: string;
          content_hash: string;
          canonical_hash: string;
          raw_payload: Record<string, unknown>;
          metadata: Record<string, unknown>;
          status: string;
          duplicate_of: string | null;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          source_id?: string | null;
          agent_run_id: string;
          prompt_version: string;
          source_type: string;
          provider: string;
          external_id?: string | null;
          url?: string | null;
          title?: string | null;
          content: string;
          summary?: string | null;
          language?: string | null;
          author?: string | null;
          published_at?: string | null;
          collected_at?: string;
          content_hash: string;
          canonical_hash: string;
          raw_payload?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          status?: string;
          duplicate_of?: string | null;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          source_id?: string | null;
          agent_run_id?: string;
          prompt_version?: string;
          source_type?: string;
          provider?: string;
          external_id?: string | null;
          url?: string | null;
          title?: string | null;
          content?: string;
          summary?: string | null;
          language?: string | null;
          author?: string | null;
          published_at?: string | null;
          collected_at?: string;
          content_hash?: string;
          canonical_hash?: string;
          raw_payload?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          status?: string;
          duplicate_of?: string | null;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      signals: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          raw_item_id: string;
          agent_run_id: string;
          prompt_version: string;
          signal_type: string;
          title: string;
          summary: string;
          normalized_text: string;
          category: string | null;
          entities: Array<Record<string, unknown>>;
          keywords: string[];
          source_metadata: Record<string, unknown>;
          confidence_score: number;
          relevance_score: number;
          novelty_score: number;
          dedup_hash: string;
          status: string;
          duplicate_of: string | null;
          error_message: string | null;
          scored_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          raw_item_id: string;
          agent_run_id: string;
          prompt_version: string;
          signal_type: string;
          title: string;
          summary: string;
          normalized_text: string;
          category?: string | null;
          entities?: Array<Record<string, unknown>>;
          keywords?: string[];
          source_metadata?: Record<string, unknown>;
          confidence_score?: number;
          relevance_score?: number;
          novelty_score?: number;
          dedup_hash: string;
          status?: string;
          duplicate_of?: string | null;
          error_message?: string | null;
          scored_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          raw_item_id?: string;
          agent_run_id?: string;
          prompt_version?: string;
          signal_type?: string;
          title?: string;
          summary?: string;
          normalized_text?: string;
          category?: string | null;
          entities?: Array<Record<string, unknown>>;
          keywords?: string[];
          source_metadata?: Record<string, unknown>;
          confidence_score?: number;
          relevance_score?: number;
          novelty_score?: number;
          dedup_hash?: string;
          status?: string;
          duplicate_of?: string | null;
          error_message?: string | null;
          scored_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      signal_clusters: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          cluster_key: string;
          cluster_hash: string;
          input_hash: string;
          title: string;
          summary: string | null;
          status: string;
          signal_count: number;
          first_seen_at: string;
          last_seen_at: string;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          cluster_key: string;
          cluster_hash: string;
          input_hash: string;
          title: string;
          summary?: string | null;
          status?: string;
          signal_count?: number;
          first_seen_at?: string;
          last_seen_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          cluster_key?: string;
          cluster_hash?: string;
          input_hash?: string;
          title?: string;
          summary?: string | null;
          status?: string;
          signal_count?: number;
          first_seen_at?: string;
          last_seen_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      signal_cluster_memberships: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          signal_cluster_id: string;
          signal_id: string;
          membership_version: string;
          input_hash: string;
          membership_score: number;
          reason_codes: string[];
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          signal_cluster_id: string;
          signal_id: string;
          membership_version: string;
          input_hash: string;
          membership_score?: number;
          reason_codes?: string[];
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          signal_cluster_id?: string;
          signal_id?: string;
          membership_version?: string;
          input_hash?: string;
          membership_score?: number;
          reason_codes?: string[];
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      trend_snapshots: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          signal_cluster_id: string;
          snapshot_version: string;
          input_hash: string;
          snapshot_date: string;
          title: string;
          summary: string;
          category: string | null;
          signal_count: number;
          source_count: number;
          first_seen_at: string;
          last_seen_at: string;
          status: string;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          signal_cluster_id: string;
          snapshot_version: string;
          input_hash: string;
          snapshot_date?: string;
          title: string;
          summary: string;
          category?: string | null;
          signal_count?: number;
          source_count?: number;
          first_seen_at: string;
          last_seen_at: string;
          status?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          signal_cluster_id?: string;
          snapshot_version?: string;
          input_hash?: string;
          snapshot_date?: string;
          title?: string;
          summary?: string;
          category?: string | null;
          signal_count?: number;
          source_count?: number;
          first_seen_at?: string;
          last_seen_at?: string;
          status?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      trend_scores: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          trend_snapshot_id: string;
          score_name: string;
          score_version: string;
          input_hash: string;
          score_value: number;
          factors: Record<string, unknown>;
          weights: Record<string, unknown>;
          reason_codes: string[];
          explanation: Record<string, unknown>;
          computed_by: string;
          computed_at: string;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          trend_snapshot_id: string;
          score_name: string;
          score_version: string;
          input_hash: string;
          score_value: number;
          factors?: Record<string, unknown>;
          weights?: Record<string, unknown>;
          reason_codes?: string[];
          explanation?: Record<string, unknown>;
          computed_by?: string;
          computed_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          trend_snapshot_id?: string;
          score_name?: string;
          score_version?: string;
          input_hash?: string;
          score_value?: number;
          factors?: Record<string, unknown>;
          weights?: Record<string, unknown>;
          reason_codes?: string[];
          explanation?: Record<string, unknown>;
          computed_by?: string;
          computed_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      trend_lifecycle_events: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          trend_snapshot_id: string;
          event_type: string;
          from_status: string | null;
          to_status: string;
          input_hash: string;
          reason: string;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          trend_snapshot_id: string;
          event_type: string;
          from_status?: string | null;
          to_status: string;
          input_hash: string;
          reason: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          trend_snapshot_id?: string;
          event_type?: string;
          from_status?: string | null;
          to_status?: string;
          input_hash?: string;
          reason?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      daily_briefs: {
        Row: {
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
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          brief_date?: string;
          title: string;
          summary: string;
          status?: DailyBriefStatus;
          generation_version: string;
          source?: string;
          expires_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          brief_date?: string;
          title?: string;
          summary?: string;
          status?: DailyBriefStatus;
          generation_version?: string;
          source?: string;
          expires_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      daily_brief_items: {
        Row: {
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
        };
        Insert: {
          id?: string;
          daily_brief_id: string;
          trend_id: string;
          position: number;
          generation_version: string;
          title: string;
          summary: string;
          why_it_matters: string;
          quick_action_label: string;
          score: number;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          daily_brief_id?: string;
          trend_id?: string;
          position?: number;
          generation_version?: string;
          title?: string;
          summary?: string;
          why_it_matters?: string;
          quick_action_label?: string;
          score?: number;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      daily_brief_item_actions: {
        Row: {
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
        Insert: {
          id?: string;
          daily_brief_item_id: string;
          trend_id: string;
          user_id?: string | null;
          action_type: DailyBriefActionType;
          generation_version: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          daily_brief_item_id?: string;
          trend_id?: string;
          user_id?: string | null;
          action_type?: DailyBriefActionType;
          generation_version?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      opportunities: {
        Row: {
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
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          status?: OpportunityStatus;
          source_type?: OpportunitySourceType;
          title: string;
          summary: string;
          problem_statement: string;
          target_users?: string[];
          market_context: string;
          why_now: string;
          france_angle: string;
          risk_summary: string;
          next_actions?: OpportunityNextAction[];
          latest_version_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          status?: OpportunityStatus;
          source_type?: OpportunitySourceType;
          title?: string;
          summary?: string;
          problem_statement?: string;
          target_users?: string[];
          market_context?: string;
          why_now?: string;
          france_angle?: string;
          risk_summary?: string;
          next_actions?: OpportunityNextAction[];
          latest_version_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      opportunity_versions: {
        Row: {
          id: string;
          opportunity_id: string;
          version_number: number;
          generation_version: string;
          input_hash: string;
          snapshot_data: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          opportunity_id: string;
          version_number: number;
          generation_version: string;
          input_hash: string;
          snapshot_data?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          opportunity_id?: string;
          version_number?: number;
          generation_version?: string;
          input_hash?: string;
          snapshot_data?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      opportunity_trend_links: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          opportunity_id: string;
          trend_id: string;
          link_type: "primary" | "supporting";
          source_snapshot: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          opportunity_id: string;
          trend_id: string;
          link_type?: "primary" | "supporting";
          source_snapshot?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          opportunity_id?: string;
          trend_id?: string;
          link_type?: "primary" | "supporting";
          source_snapshot?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      opportunity_scores: {
        Row: {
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
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          opportunity_id: string;
          opportunity_version_id: string;
          score_name: OpportunityScoreName;
          score_version: string;
          score_value: number;
          factors?: Record<string, unknown>;
          weights?: Record<string, unknown>;
          reason_codes?: string[];
          explanation?: Record<string, unknown>;
          input_hash: string;
          computed_by?: string;
          computed_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          opportunity_id?: string;
          opportunity_version_id?: string;
          score_name?: OpportunityScoreName;
          score_version?: string;
          score_value?: number;
          factors?: Record<string, unknown>;
          weights?: Record<string, unknown>;
          reason_codes?: string[];
          explanation?: Record<string, unknown>;
          input_hash?: string;
          computed_by?: string;
          computed_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      opportunity_actions: {
        Row: {
          id: string;
          opportunity_id: string;
          user_id: string;
          action_type: OpportunityActionType;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          opportunity_id: string;
          user_id: string;
          action_type: OpportunityActionType;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          opportunity_id?: string;
          user_id?: string;
          action_type?: OpportunityActionType;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      alert_preferences: {
        Row: {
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
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          email_enabled?: boolean;
          alerts_enabled_at?: string | null;
          default_digest_frequency?: AlertDigestFrequency;
          timezone?: string;
          quiet_hours?: Record<string, unknown>;
          max_alerts_per_day?: number;
          min_interval_minutes?: number;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          email_enabled?: boolean;
          alerts_enabled_at?: string | null;
          default_digest_frequency?: AlertDigestFrequency;
          timezone?: string;
          quiet_hours?: Record<string, unknown>;
          max_alerts_per_day?: number;
          min_interval_minutes?: number;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      alert_rules: {
        Row: {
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
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          name: string;
          source?: AlertSourceType;
          status?: AlertRuleStatus;
          source_type?: AlertSourceType;
          categories?: string[];
          keywords?: string[];
          min_score?: number | null;
          min_france_score?: number | null;
          min_opportunity_score?: number | null;
          digest_frequency?: AlertDigestFrequency;
          channels?: string[];
          cooldown_minutes?: number;
          max_notifications_per_day?: number;
          last_evaluated_at?: string | null;
          last_triggered_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          name?: string;
          source?: AlertSourceType;
          status?: AlertRuleStatus;
          source_type?: AlertSourceType;
          categories?: string[];
          keywords?: string[];
          min_score?: number | null;
          min_france_score?: number | null;
          min_opportunity_score?: number | null;
          digest_frequency?: AlertDigestFrequency;
          channels?: string[];
          cooldown_minutes?: number;
          max_notifications_per_day?: number;
          last_evaluated_at?: string | null;
          last_triggered_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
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
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          alert_rule_id?: string | null;
          source_type: NotificationSourceType;
          source_id: string;
          title: string;
          summary: string;
          reason: string;
          severity?: NotificationSeverity;
          status?: NotificationStatus;
          explanation_data?: Record<string, unknown>;
          dedup_hash: string;
          idempotency_key: string;
          scheduled_for?: string;
          sent_at?: string | null;
          read_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          alert_rule_id?: string | null;
          source_type?: NotificationSourceType;
          source_id?: string;
          title?: string;
          summary?: string;
          reason?: string;
          severity?: NotificationSeverity;
          status?: NotificationStatus;
          explanation_data?: Record<string, unknown>;
          dedup_hash?: string;
          idempotency_key?: string;
          scheduled_for?: string;
          sent_at?: string | null;
          read_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notification_versions: {
        Row: {
          id: string;
          notification_id: string;
          version_number: number;
          rendered_subject: string;
          rendered_body: string;
          render_version: string;
          input_hash: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          notification_id: string;
          version_number: number;
          rendered_subject: string;
          rendered_body: string;
          render_version: string;
          input_hash: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          notification_id?: string;
          version_number?: number;
          rendered_subject?: string;
          rendered_body?: string;
          render_version?: string;
          input_hash?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      alert_digest_batches: {
        Row: {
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
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          digest_frequency: Exclude<AlertDigestFrequency, "immediate">;
          window_start: string;
          window_end: string;
          status?: AlertDigestBatchStatus;
          notification_ids?: string[];
          scheduled_for: string;
          sent_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          digest_frequency?: Exclude<AlertDigestFrequency, "immediate">;
          window_start?: string;
          window_end?: string;
          status?: AlertDigestBatchStatus;
          notification_ids?: string[];
          scheduled_for?: string;
          sent_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      alert_deliveries: {
        Row: {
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
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          alert_rule_id?: string | null;
          notification_id?: string | null;
          digest_batch_id?: string | null;
          channel?: "email";
          status?: AlertDeliveryStatus;
          provider?: "resend";
          provider_message_id?: string | null;
          recipients?: string[];
          recipient_count?: number;
          attempt_count?: number;
          max_attempts?: number;
          retry_policy_version?: string;
          retry_reason?: string | null;
          next_retry_at?: string | null;
          idempotency_key: string;
          error_message?: string | null;
          provider_response?: Record<string, unknown> | null;
          metadata?: Record<string, unknown>;
          attempted_at?: string | null;
          sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          alert_rule_id?: string | null;
          notification_id?: string | null;
          digest_batch_id?: string | null;
          channel?: "email";
          status?: AlertDeliveryStatus;
          provider?: "resend";
          provider_message_id?: string | null;
          recipients?: string[];
          recipient_count?: number;
          attempt_count?: number;
          max_attempts?: number;
          retry_policy_version?: string;
          retry_reason?: string | null;
          next_retry_at?: string | null;
          idempotency_key?: string;
          error_message?: string | null;
          provider_response?: Record<string, unknown> | null;
          metadata?: Record<string, unknown>;
          attempted_at?: string | null;
          sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      watchlists: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          name: string;
          description: string | null;
          status: WatchlistStatus;
          visibility: WatchlistVisibility;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          name: string;
          description?: string | null;
          status?: WatchlistStatus;
          visibility?: WatchlistVisibility;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          name?: string;
          description?: string | null;
          status?: WatchlistStatus;
          visibility?: WatchlistVisibility;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      watchlist_keywords: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          watchlist_id: string;
          keyword: string;
          match_type: WatchlistMatchType;
          weight: number;
          status: WatchlistStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          watchlist_id: string;
          keyword: string;
          match_type?: WatchlistMatchType;
          weight?: number;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          watchlist_id?: string;
          keyword?: string;
          match_type?: WatchlistMatchType;
          weight?: number;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      watchlist_sources: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          watchlist_id: string;
          source_id: string | null;
          source_url: string | null;
          source_type: WatchlistSourceType;
          label: string | null;
          status: WatchlistStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          watchlist_id: string;
          source_id?: string | null;
          source_url?: string | null;
          source_type?: WatchlistSourceType;
          label?: string | null;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          watchlist_id?: string;
          source_id?: string | null;
          source_url?: string | null;
          source_type?: WatchlistSourceType;
          label?: string | null;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      competitors: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          name: string;
          website_url: string | null;
          description: string | null;
          category: string | null;
          status: WatchlistStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          name: string;
          website_url?: string | null;
          description?: string | null;
          category?: string | null;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          name?: string;
          website_url?: string | null;
          description?: string | null;
          category?: string | null;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      watchlist_competitors: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          watchlist_id: string;
          competitor_id: string;
          status: WatchlistStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          watchlist_id: string;
          competitor_id: string;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          watchlist_id?: string;
          competitor_id?: string;
          status?: WatchlistStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      competitor_sources: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          competitor_id: string;
          source_url: string;
          source_type: CompetitorSourceType;
          label: string | null;
          status: WatchlistStatus;
          last_snapshot_at: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          competitor_id: string;
          source_url: string;
          source_type?: CompetitorSourceType;
          label?: string | null;
          status?: WatchlistStatus;
          last_snapshot_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          competitor_id?: string;
          source_url?: string;
          source_type?: CompetitorSourceType;
          label?: string | null;
          status?: WatchlistStatus;
          last_snapshot_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      monitoring_jobs: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          watchlist_id: string | null;
          competitor_id: string | null;
          job_type: MonitoringJobType;
          status: MonitoringJobStatus;
          scheduled_for: string | null;
          timeout_seconds: number;
          job_lock_key: string | null;
          input_hash: string;
          execution_metadata: Record<string, unknown>;
          result_summary: Record<string, unknown>;
          error_message: string | null;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          watchlist_id?: string | null;
          competitor_id?: string | null;
          job_type?: MonitoringJobType;
          status?: MonitoringJobStatus;
          scheduled_for?: string | null;
          timeout_seconds?: number;
          job_lock_key?: string | null;
          input_hash: string;
          execution_metadata?: Record<string, unknown>;
          result_summary?: Record<string, unknown>;
          error_message?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          watchlist_id?: string | null;
          competitor_id?: string | null;
          job_type?: MonitoringJobType;
          status?: MonitoringJobStatus;
          scheduled_for?: string | null;
          timeout_seconds?: number;
          job_lock_key?: string | null;
          input_hash?: string;
          execution_metadata?: Record<string, unknown>;
          result_summary?: Record<string, unknown>;
          error_message?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      monitoring_runs: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          monitoring_job_id: string | null;
          watchlist_id: string | null;
          competitor_id: string | null;
          run_type: MonitoringRunType;
          status: MonitoringRunStatus;
          triggered_by: MonitoringTriggeredBy;
          attempt_number: number;
          idempotency_key: string;
          input_hash: string;
          execution_metadata: Record<string, unknown>;
          result_summary: Record<string, unknown>;
          error_message: string | null;
          started_at: string;
          completed_at: string | null;
          duration_ms: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          monitoring_job_id?: string | null;
          watchlist_id?: string | null;
          competitor_id?: string | null;
          run_type?: MonitoringRunType;
          status?: MonitoringRunStatus;
          triggered_by?: MonitoringTriggeredBy;
          attempt_number?: number;
          idempotency_key: string;
          input_hash: string;
          execution_metadata?: Record<string, unknown>;
          result_summary?: Record<string, unknown>;
          error_message?: string | null;
          started_at?: string;
          completed_at?: string | null;
          duration_ms?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          monitoring_job_id?: string | null;
          watchlist_id?: string | null;
          competitor_id?: string | null;
          run_type?: MonitoringRunType;
          status?: MonitoringRunStatus;
          triggered_by?: MonitoringTriggeredBy;
          attempt_number?: number;
          idempotency_key?: string;
          input_hash?: string;
          execution_metadata?: Record<string, unknown>;
          result_summary?: Record<string, unknown>;
          error_message?: string | null;
          started_at?: string;
          completed_at?: string | null;
          duration_ms?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      competitor_snapshots: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          competitor_id: string;
          competitor_source_id: string;
          monitoring_run_id: string | null;
          snapshot_version: string;
          capture_version: string;
          input_hash: string;
          content_hash: string;
          normalized_hash: string;
          title: string | null;
          summary: string | null;
          raw_content: string | null;
          normalized_content: Record<string, unknown>;
          source_metadata: Record<string, unknown>;
          http_metadata: Record<string, unknown>;
          capture_status: CompetitorSnapshotStatus;
          captured_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          competitor_id: string;
          competitor_source_id: string;
          monitoring_run_id?: string | null;
          snapshot_version: string;
          capture_version: string;
          input_hash: string;
          content_hash: string;
          normalized_hash: string;
          title?: string | null;
          summary?: string | null;
          raw_content?: string | null;
          normalized_content?: Record<string, unknown>;
          source_metadata?: Record<string, unknown>;
          http_metadata?: Record<string, unknown>;
          capture_status?: CompetitorSnapshotStatus;
          captured_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          competitor_id?: string;
          competitor_source_id?: string;
          monitoring_run_id?: string | null;
          snapshot_version?: string;
          capture_version?: string;
          input_hash?: string;
          content_hash?: string;
          normalized_hash?: string;
          title?: string | null;
          summary?: string | null;
          raw_content?: string | null;
          normalized_content?: Record<string, unknown>;
          source_metadata?: Record<string, unknown>;
          http_metadata?: Record<string, unknown>;
          capture_status?: CompetitorSnapshotStatus;
          captured_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      competitor_changes: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          competitor_id: string;
          competitor_source_id: string;
          previous_snapshot_id: string | null;
          current_snapshot_id: string;
          change_version: string;
          input_hash: string;
          change_hash: string;
          change_type: CompetitorChangeType;
          severity: CompetitorChangeSeverity;
          title: string;
          summary: string;
          diff_data: Record<string, unknown>;
          reason_codes: string[];
          status: CompetitorChangeStatus;
          detected_at: string;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          competitor_id: string;
          competitor_source_id: string;
          previous_snapshot_id?: string | null;
          current_snapshot_id: string;
          change_version: string;
          input_hash: string;
          change_hash: string;
          change_type?: CompetitorChangeType;
          severity?: CompetitorChangeSeverity;
          title: string;
          summary: string;
          diff_data?: Record<string, unknown>;
          reason_codes?: string[];
          status?: CompetitorChangeStatus;
          detected_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          competitor_id?: string;
          competitor_source_id?: string;
          previous_snapshot_id?: string | null;
          current_snapshot_id?: string;
          change_version?: string;
          input_hash?: string;
          change_hash?: string;
          change_type?: CompetitorChangeType;
          severity?: CompetitorChangeSeverity;
          title?: string;
          summary?: string;
          diff_data?: Record<string, unknown>;
          reason_codes?: string[];
          status?: CompetitorChangeStatus;
          detected_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      competitive_research_reports: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          watchlist_id: string | null;
          competitor_id: string | null;
          title: string;
          scope: CompetitiveResearchScope;
          status: CompetitiveResearchReportStatus;
          latest_version_id: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          watchlist_id?: string | null;
          competitor_id?: string | null;
          title: string;
          scope?: CompetitiveResearchScope;
          status?: CompetitiveResearchReportStatus;
          latest_version_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          watchlist_id?: string | null;
          competitor_id?: string | null;
          title?: string;
          scope?: CompetitiveResearchScope;
          status?: CompetitiveResearchReportStatus;
          latest_version_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      competitive_research_report_versions: {
        Row: {
          id: string;
          report_id: string;
          version_number: number;
          generation_version: string;
          prompt_version: string;
          input_hash: string;
          status: CompetitiveResearchVersionStatus;
          report_snapshot: Record<string, unknown>;
          rendered_markdown: string | null;
          generation_metadata: Record<string, unknown>;
          error_message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          report_id: string;
          version_number: number;
          generation_version: string;
          prompt_version: string;
          input_hash: string;
          status?: CompetitiveResearchVersionStatus;
          report_snapshot?: Record<string, unknown>;
          rendered_markdown?: string | null;
          generation_metadata?: Record<string, unknown>;
          error_message?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          report_id?: string;
          version_number?: number;
          generation_version?: string;
          prompt_version?: string;
          input_hash?: string;
          status?: CompetitiveResearchVersionStatus;
          report_snapshot?: Record<string, unknown>;
          rendered_markdown?: string | null;
          generation_metadata?: Record<string, unknown>;
          error_message?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      content_assets: {
        Row: {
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
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          source_type: ContentAssetSourceType;
          trend_id?: string | null;
          opportunity_id?: string | null;
          format: ContentFormat;
          status?: ContentAssetStatus;
          title: string;
          latest_version_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          source_type?: ContentAssetSourceType;
          trend_id?: string | null;
          opportunity_id?: string | null;
          format?: ContentFormat;
          status?: ContentAssetStatus;
          title?: string;
          latest_version_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      content_asset_versions: {
        Row: {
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
        Insert: {
          id?: string;
          content_asset_id: string;
          version_number: number;
          status?: ContentAssetVersionStatus;
          generation_version: string;
          prompt_version: string;
          input_hash: string;
          model: string;
          provider: string;
          language?: string;
          output?: ContentAssetOutput;
          raw_output?: string | null;
          error_message?: string | null;
          generation_metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          content_asset_id?: string;
          version_number?: number;
          status?: ContentAssetVersionStatus;
          generation_version?: string;
          prompt_version?: string;
          input_hash?: string;
          model?: string;
          provider?: string;
          language?: string;
          output?: ContentAssetOutput;
          raw_output?: string | null;
          error_message?: string | null;
          generation_metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      trends: {
        Row: {
          id: string;
          title: string;
          summary: string;
          full_analysis: string | null;
          category: TrendCategory;
          score_pertinence: number;
          france_score: number;
          sources: Array<{ url: string; title: string; source_name: string }>;
          tags: string[];
          status: TrendStatus;
          detected_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          summary: string;
          full_analysis?: string | null;
          category: TrendCategory;
          score_pertinence?: number;
          france_score?: number;
          sources?: Array<{ url: string; title: string; source_name: string }>;
          tags?: string[];
          status?: TrendStatus;
          detected_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          summary?: string;
          full_analysis?: string | null;
          category?: TrendCategory;
          score_pertinence?: number;
          france_score?: number;
          sources?: Array<{ url: string; title: string; source_name: string }>;
          tags?: string[];
          status?: TrendStatus;
          detected_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      newsletters: {
        Row: {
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
        Insert: {
          id?: string;
          title: string;
          summary?: string | null;
          html_content: string;
          markdown_content?: string | null;
          trend_ids?: string[];
          status?: NewsletterStatus;
          sent_at?: string | null;
          sent_to?: string[] | null;
          email_error?: string | null;
          email_provider_id?: string | null;
          email_last_attempt_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          summary?: string | null;
          html_content?: string;
          markdown_content?: string | null;
          trend_ids?: string[];
          status?: NewsletterStatus;
          sent_at?: string | null;
          sent_to?: string[] | null;
          email_error?: string | null;
          email_provider_id?: string | null;
          email_last_attempt_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      newsletter_email_logs: {
        Row: {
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
        Insert: {
          id?: string;
          newsletter_id?: string | null;
          provider?: string;
          status: NewsletterStatus;
          recipients?: string[];
          recipient_count?: number;
          provider_message_id?: string | null;
          error_message?: string | null;
          provider_response?: Record<string, unknown> | null;
          attempted_at?: string;
        };
        Update: {
          id?: string;
          newsletter_id?: string | null;
          provider?: string;
          status?: NewsletterStatus;
          recipients?: string[];
          recipient_count?: number;
          provider_message_id?: string | null;
          error_message?: string | null;
          provider_response?: Record<string, unknown> | null;
          attempted_at?: string;
        };
        Relationships: [];
      };
      newsletter_recipients: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          email?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      sources: {
        Row: {
          id: string;
          name: string;
          url: string;
          type: SourceType;
          scrape_config: Record<string, unknown>;
          is_active: boolean;
          last_scraped_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          url: string;
          type: SourceType;
          scrape_config?: Record<string, unknown>;
          is_active?: boolean;
          last_scraped_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          url?: string;
          type?: SourceType;
          scrape_config?: Record<string, unknown>;
          is_active?: boolean;
          last_scraped_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      agent_runs: {
        Row: {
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
        Insert: {
          id?: string;
          agent_type: AgentType;
          status?: RunStatus;
          duration_ms?: number | null;
          result_data?: Record<string, unknown> | null;
          error_message?: string | null;
          parent_run_id?: string | null;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          agent_type?: AgentType;
          status?: RunStatus;
          duration_ms?: number | null;
          result_data?: Record<string, unknown> | null;
          error_message?: string | null;
          parent_run_id?: string | null;
          started_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          name: string;
          description: string | null;
          sector: string | null;
          target_audience: string | null;
          status: ProjectStatus;
          maturity_score: number;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          name: string;
          description?: string | null;
          sector?: string | null;
          target_audience?: string | null;
          status?: ProjectStatus;
          maturity_score?: number;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          name?: string;
          description?: string | null;
          sector?: string | null;
          target_audience?: string | null;
          status?: ProjectStatus;
          maturity_score?: number;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      agent_conversations: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          project_id: string;
          agent_type: string;
          messages: ChatMessage[];
          deliverables: unknown[];
          setup_data: Record<string, unknown>;
          selected_trends: string[];
          status: ConversationStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          project_id: string;
          agent_type: string;
          messages?: ChatMessage[];
          deliverables?: unknown[];
          setup_data?: Record<string, unknown>;
          selected_trends?: string[];
          status?: ConversationStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          project_id?: string;
          agent_type?: string;
          messages?: ChatMessage[];
          deliverables?: unknown[];
          setup_data?: Record<string, unknown>;
          selected_trends?: string[];
          status?: ConversationStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      project_deliverables: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string | null;
          project_id: string;
          agent_type: string;
          title: string;
          content: string;
          type: DeliverableType;
          status: ProjectSourceLinkStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          project_id: string;
          agent_type: string;
          title: string;
          content: string;
          type?: DeliverableType;
          status?: ProjectSourceLinkStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string | null;
          project_id?: string;
          agent_type?: string;
          title?: string;
          content?: string;
          type?: DeliverableType;
          status?: ProjectSourceLinkStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      project_source_links: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          project_id: string;
          source_type: ProjectSourceType;
          source_id: string;
          link_type: ProjectSourceLinkType;
          source_snapshot: Record<string, unknown>;
          status: ProjectSourceLinkStatus;
          linked_by: string;
          linked_at: string;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          project_id: string;
          source_type: ProjectSourceType;
          source_id: string;
          link_type?: ProjectSourceLinkType;
          source_snapshot?: Record<string, unknown>;
          status?: ProjectSourceLinkStatus;
          linked_by: string;
          linked_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          project_id?: string;
          source_type?: ProjectSourceType;
          source_id?: string;
          link_type?: ProjectSourceLinkType;
          source_snapshot?: Record<string, unknown>;
          status?: ProjectSourceLinkStatus;
          linked_by?: string;
          linked_at?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      project_comments: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          project_id: string;
          target_type: ProjectCommentTargetType;
          target_id: string | null;
          parent_comment_id: string | null;
          comment_type: ProjectCommentType;
          body: string;
          status: ProjectCommentStatus;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          project_id: string;
          target_type?: ProjectCommentTargetType;
          target_id?: string | null;
          parent_comment_id?: string | null;
          comment_type?: ProjectCommentType;
          body: string;
          status?: ProjectCommentStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          project_id?: string;
          target_type?: ProjectCommentTargetType;
          target_id?: string | null;
          parent_comment_id?: string | null;
          comment_type?: ProjectCommentType;
          body?: string;
          status?: ProjectCommentStatus;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      project_assignments: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          project_id: string;
          source_link_id: string | null;
          deliverable_id: string | null;
          title: string;
          description: string | null;
          assignee_id: string | null;
          assignee_email: string | null;
          status: ProjectAssignmentStatus;
          priority: ProjectAssignmentPriority;
          due_at: string | null;
          completed_at: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          project_id: string;
          source_link_id?: string | null;
          deliverable_id?: string | null;
          title: string;
          description?: string | null;
          assignee_id?: string | null;
          assignee_email?: string | null;
          status?: ProjectAssignmentStatus;
          priority?: ProjectAssignmentPriority;
          due_at?: string | null;
          completed_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          project_id?: string;
          source_link_id?: string | null;
          deliverable_id?: string | null;
          title?: string;
          description?: string | null;
          assignee_id?: string | null;
          assignee_email?: string | null;
          status?: ProjectAssignmentStatus;
          priority?: ProjectAssignmentPriority;
          due_at?: string | null;
          completed_at?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          title: string;
          report_type: ReportType;
          status: ReportStatus;
          latest_version_id: string | null;
          source_snapshot: Record<string, unknown>;
          sections_metadata: Record<string, unknown>;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          title: string;
          report_type: ReportType;
          status?: ReportStatus;
          latest_version_id?: string | null;
          source_snapshot?: Record<string, unknown>;
          sections_metadata?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          title?: string;
          report_type?: ReportType;
          status?: ReportStatus;
          latest_version_id?: string | null;
          source_snapshot?: Record<string, unknown>;
          sections_metadata?: Record<string, unknown>;
          metadata?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      report_versions: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          report_id: string;
          version_number: number;
          status: ReportVersionStatus;
          generation_version: string;
          prompt_version: string;
          input_hash: string;
          rendered_markdown: string;
          rendered_html: string | null;
          report_snapshot: Record<string, unknown>;
          generation_metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          report_id: string;
          version_number: number;
          status?: ReportVersionStatus;
          generation_version: string;
          prompt_version: string;
          input_hash: string;
          rendered_markdown: string;
          rendered_html?: string | null;
          report_snapshot?: Record<string, unknown>;
          generation_metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          report_id?: string;
          version_number?: number;
          status?: ReportVersionStatus;
          generation_version?: string;
          prompt_version?: string;
          input_hash?: string;
          rendered_markdown?: string;
          rendered_html?: string | null;
          report_snapshot?: Record<string, unknown>;
          generation_metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      report_exports: {
        Row: {
          id: string;
          workspace_id: string | null;
          user_id: string;
          report_id: string;
          report_version_id: string | null;
          export_type: ReportExportType;
          status: ReportExportStatus;
          filename: string;
          content_type: string;
          byte_size: number | null;
          provider: string;
          provider_response: Record<string, unknown>;
          error_message: string | null;
          metadata: Record<string, unknown>;
          exported_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id?: string | null;
          user_id: string;
          report_id: string;
          report_version_id?: string | null;
          export_type: ReportExportType;
          status?: ReportExportStatus;
          filename: string;
          content_type: string;
          byte_size?: number | null;
          provider?: string;
          provider_response?: Record<string, unknown>;
          error_message?: string | null;
          metadata?: Record<string, unknown>;
          exported_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string | null;
          user_id?: string;
          report_id?: string;
          report_version_id?: string | null;
          export_type?: ReportExportType;
          status?: ReportExportStatus;
          filename?: string;
          content_type?: string;
          byte_size?: number | null;
          provider?: string;
          provider_response?: Record<string, unknown>;
          error_message?: string | null;
          metadata?: Record<string, unknown>;
          exported_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      trend_category: TrendCategory;
      trend_status: TrendStatus;
      agent_type: AgentType;
      run_status: RunStatus;
      source_type: SourceType;
      newsletter_status: NewsletterStatus;
    };
  };
};

// ─── Type helpers ───────────────────────────────────────────

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type InsertDto<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type UpdateDto<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];

// ─── Typed Supabase client ──────────────────────────────────

export type TypedSupabaseClient = SupabaseClient<Database>;

// ─── Client server (API routes — service role key) ──────────

export function createServerSupabase(): TypedSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing SUPABASE server env vars");
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false },
  });
}

// ─── Client browser (frontend — anon key) ───────────────────

export function createClientSupabase(): TypedSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Missing SUPABASE client env vars");
  }

  return createClient<Database>(url, key);
}
