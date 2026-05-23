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
          user_id: string;
          name: string;
          description: string | null;
          sector: string | null;
          target_audience: string | null;
          status: ProjectStatus;
          maturity_score: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          sector?: string | null;
          target_audience?: string | null;
          status?: ProjectStatus;
          maturity_score?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string | null;
          sector?: string | null;
          target_audience?: string | null;
          status?: ProjectStatus;
          maturity_score?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      agent_conversations: {
        Row: {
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
        };
        Insert: {
          id?: string;
          project_id: string;
          agent_type: string;
          messages?: ChatMessage[];
          deliverables?: unknown[];
          setup_data?: Record<string, unknown>;
          selected_trends?: string[];
          status?: ConversationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          agent_type?: string;
          messages?: ChatMessage[];
          deliverables?: unknown[];
          setup_data?: Record<string, unknown>;
          selected_trends?: string[];
          status?: ConversationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_deliverables: {
        Row: {
          id: string;
          project_id: string;
          agent_type: string;
          title: string;
          content: string;
          type: DeliverableType;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          agent_type: string;
          title: string;
          content: string;
          type?: DeliverableType;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          agent_type?: string;
          title?: string;
          content?: string;
          type?: DeliverableType;
          created_at?: string;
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
