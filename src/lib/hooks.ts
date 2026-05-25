"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchTrends,
  fetchTrendById,
  fetchNewsletters,
  sendNewsletterNow,
  fetchNewsletterEmailLogs,
  fetchNewsletterRecipients,
  createNewsletterRecipient,
  deleteNewsletterRecipient,
  fetchAdminNewsletterRecipients,
  deleteAdminNewsletterRecipient,
  fetchTodayBrief,
  generateTodayBrief,
  createDailyBriefAction,
  fetchContentAssets,
  generateContentAsset,
  regenerateContentAsset,
  fetchOpportunities,
  generateOpportunity,
  refreshOpportunityScore,
  recordOpportunityAction,
  fetchAgentRuns,
  fetchSources,
  toggleSource,
  createSource,
  deleteSource,
  triggerVeille,
  fetchProjects,
  fetchProjectById,
  createProject,
  deleteProject,
  fetchConversations,
  fetchDeliverables,
  archiveProjectAssignment,
  archiveProjectComment,
  archiveProjectSourceLink,
  createProjectAssignment,
  createProjectComment,
  createProjectSourceLink,
  fetchProjectAssignments,
  fetchProjectComments,
  fetchProjectLinks,
  updateProjectAssignment,
  updateProjectComment,
  exportReport,
  fetchUsageSummary,
  fetchReports,
  generateReport,
} from "./api";
import type {
  DailyBrief,
  ContentAsset,
  GenerateContentAssetInput,
  Opportunity,
  OpportunityActionType,
  OpportunityStatus,
  TrendCategory,
  Source,
  SourceType,
  NewsletterRecipient,
  ProjectAssignment,
  ProjectAssignmentPriority,
  ProjectAssignmentStatus,
  ProjectComment,
  ProjectCommentStatus,
  ProjectCommentTargetType,
  ProjectCommentType,
  ProjectSourceLink,
  ProjectSourceLinkType,
  ProjectSourceType,
  Report,
  ReportExportType,
  ReportStatus,
  ReportType,
  UsageSummary,
} from "@/types";

// ─── Trends ──────────────────────────────────────────────────

export function useTrends(category?: TrendCategory) {
  return useQuery({
    queryKey: ["trends", category],
    queryFn: () => fetchTrends(category),
  });
}

export function useTrend(id: string) {
  return useQuery({
    queryKey: ["trends", id],
    queryFn: () => fetchTrendById(id),
    enabled: !!id,
  });
}

// ─── Newsletters ─────────────────────────────────────────────

export function useNewsletters() {
  return useQuery({
    queryKey: ["newsletters"],
    queryFn: fetchNewsletters,
  });
}

export function useSendNewsletterNow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => sendNewsletterNow(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["newsletters"] });
      queryClient.invalidateQueries({ queryKey: ["agent-runs"] });
      queryClient.invalidateQueries({ queryKey: ["newsletter-email-logs"] });
    },
  });
}

export function useNewsletterEmailLogs(newsletterId: string, enabled = true) {
  return useQuery({
    queryKey: ["newsletter-email-logs", newsletterId],
    queryFn: () => fetchNewsletterEmailLogs(newsletterId),
    enabled: enabled && !!newsletterId,
  });
}

export function useNewsletterRecipients() {
  return useQuery({
    queryKey: ["newsletter-recipients"],
    queryFn: fetchNewsletterRecipients,
  });
}

export function useCreateNewsletterRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (email: string) => createNewsletterRecipient(email),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["newsletter-recipients"] });
    },
  });
}

export function useDeleteNewsletterRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteNewsletterRecipient(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["newsletter-recipients"] });

      const previousRecipients = queryClient.getQueryData<NewsletterRecipient[]>(
        ["newsletter-recipients"]
      );

      queryClient.setQueryData<NewsletterRecipient[]>(
        ["newsletter-recipients"],
        (current) => current?.filter((recipient) => recipient.id !== id) ?? []
      );

      return { previousRecipients };
    },
    onError: (_error, _id, context) => {
      if (context?.previousRecipients) {
        queryClient.setQueryData(
          ["newsletter-recipients"],
          context.previousRecipients
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["newsletter-recipients"] });
    },
  });
}

export function useAdminNewsletterRecipients(params: {
  page: number;
  limit: number;
  q?: string;
  status?: "all" | "active" | "inactive";
}) {
  return useQuery({
    queryKey: ["admin-newsletter-recipients", params],
    queryFn: () => fetchAdminNewsletterRecipients(params),
  });
}

// ─── Agent Runs ──────────────────────────────────────────────

export function useDeleteAdminNewsletterRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdminNewsletterRecipient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-newsletter-recipients"],
      });
      queryClient.invalidateQueries({ queryKey: ["newsletter-recipients"] });
    },
  });
}

// Daily Brief

export function useTodayBrief() {
  return useQuery({
    queryKey: ["daily-brief"],
    queryFn: fetchTodayBrief,
  });
}

export function useGenerateTodayBrief() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateTodayBrief,
    onSuccess: (brief) => {
      queryClient.setQueryData(["daily-brief"], brief);
    },
  });
}

export function useDailyBriefAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDailyBriefAction,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ["daily-brief"] });

      const previousBrief =
        queryClient.getQueryData<DailyBrief | null>(["daily-brief"]);

      queryClient.setQueryData<DailyBrief | null>(["daily-brief"], (current) => {
        if (!current) return current;

        return {
          ...current,
          items: current.items.map((item) => {
            if (item.id !== input.daily_brief_item_id) return item;

            const userActions = new Set(item.user_actions);
            userActions.add(input.action_type);

            return {
              ...item,
              user_actions: Array.from(userActions),
            };
          }),
        };
      });

      return { previousBrief };
    },
    onError: (_error, _input, context) => {
      if (context?.previousBrief !== undefined) {
        queryClient.setQueryData(["daily-brief"], context.previousBrief);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-brief"] });
    },
  });
}

// Usage & Billing Foundation

export function useUsageSummary(period: "today" | "month" = "month") {
  return useQuery<UsageSummary, Error>({
    queryKey: ["usage-summary", period],
    queryFn: () => fetchUsageSummary(period),
  });
}

// Content Studio

export function useContentAssets() {
  return useQuery({
    queryKey: ["content-assets"],
    queryFn: fetchContentAssets,
  });
}

export function useGenerateContentAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: GenerateContentAssetInput) => generateContentAsset(input),
    onSuccess: (asset) => {
      queryClient.setQueryData<ContentAsset[]>(["content-assets"], (current) => {
        const items = current ?? [];
        return [asset, ...items.filter((item) => item.id !== asset.id)];
      });
    },
  });
}

export function useRegenerateContentAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input?: Partial<GenerateContentAssetInput>;
    }) => regenerateContentAsset(id, input),
    onSuccess: (asset) => {
      queryClient.setQueryData<ContentAsset[]>(["content-assets"], (current) =>
        (current ?? []).map((item) => (item.id === asset.id ? asset : item))
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["content-assets"] });
    },
  });
}

// Opportunity Radar

export function useOpportunities(status?: OpportunityStatus) {
  return useQuery({
    queryKey: ["opportunities", status],
    queryFn: () => fetchOpportunities(status),
  });
}

export function useGenerateOpportunity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trendId: string) => generateOpportunity(trendId),
    onSuccess: (opportunity) => {
      queryClient.setQueryData<Opportunity[]>(
        ["opportunities", opportunity.status],
        (current) => [opportunity, ...(current ?? []).filter((item) => item.id !== opportunity.id)]
      );
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
    },
  });
}

export function useRefreshOpportunityScore() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => refreshOpportunityScore(id),
    onSuccess: (opportunity) => {
      queryClient.setQueryData<Opportunity[]>(
        ["opportunities", opportunity.status],
        (current) =>
          (current ?? []).map((item) =>
            item.id === opportunity.id ? opportunity : item
          )
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
    },
  });
}

export function useOpportunityAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: string;
      action_type: OpportunityActionType;
      metadata?: Record<string, unknown>;
    }) => recordOpportunityAction(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
    },
  });
}

export function useAgentRuns() {
  return useQuery({
    queryKey: ["agent-runs"],
    queryFn: fetchAgentRuns,
    refetchInterval: 10_000,
  });
}

// ─── Sources ─────────────────────────────────────────────────

export function useSources() {
  return useQuery({
    queryKey: ["sources"],
    queryFn: fetchSources,
  });
}

export function useToggleSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleSource(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sources"] });
    },
  });
}

export function useCreateSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; url: string; type: SourceType }) =>
      createSource(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sources"] });
    },
  });
}

export function useDeleteSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteSource(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["sources"] });

      const previousSources = queryClient.getQueryData<Source[]>(["sources"]);

      queryClient.setQueryData<Source[]>(["sources"], (current) =>
        current?.filter((source) => source.id !== id) ?? []
      );

      return { previousSources };
    },
    onError: (_error, _id, context) => {
      if (context?.previousSources) {
        queryClient.setQueryData(["sources"], context.previousSources);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["sources"] });
    },
  });
}

// ─── Projects ───────────────────────────────────────────────

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: fetchProjects,
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ["project", id],
    queryFn: () => fetchProjectById(id),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      description?: string;
      sector?: string;
      target_audience?: string;
    }) => createProject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

// ─── Conversations ──────────────────────────────────────────

export function useConversations(projectId: string) {
  return useQuery({
    queryKey: ["conversations", projectId],
    queryFn: () => fetchConversations(projectId),
    enabled: !!projectId,
  });
}

// ─── Deliverables ───────────────────────────────────────────

export function useDeliverables(projectId: string) {
  return useQuery({
    queryKey: ["deliverables", projectId],
    queryFn: () => fetchDeliverables(projectId),
    enabled: !!projectId,
  });
}

// ─── Orchestrator ────────────────────────────────────────────

// Strategy Workspace collaboration

export function useProjectLinks(projectId: string) {
  return useQuery({
    queryKey: ["project-links", projectId],
    queryFn: () => fetchProjectLinks(projectId),
    enabled: !!projectId,
  });
}

export function useCreateProjectSourceLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      project_id: string;
      source_type: ProjectSourceType;
      source_id: string;
      link_type?: ProjectSourceLinkType;
      metadata?: Record<string, unknown>;
    }) => createProjectSourceLink(input),
    onSuccess: (link) => {
      queryClient.invalidateQueries({
        queryKey: ["project-links", link.project_id],
      });
    },
  });
}

export function useArchiveProjectSourceLink(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveProjectSourceLink(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["project-links", projectId] });
      const previous =
        queryClient.getQueryData<ProjectSourceLink[]>(["project-links", projectId]);

      queryClient.setQueryData<ProjectSourceLink[]>(
        ["project-links", projectId],
        (current) => current?.filter((item) => item.id !== id) ?? [],
      );

      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["project-links", projectId], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["project-links", projectId] });
    },
  });
}

export function useProjectComments(projectId: string) {
  return useQuery({
    queryKey: ["project-comments", projectId],
    queryFn: () => fetchProjectComments(projectId),
    enabled: !!projectId,
  });
}

export function useCreateProjectComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      project_id: string;
      target_type?: ProjectCommentTargetType;
      target_id?: string | null;
      comment_type?: ProjectCommentType;
      body: string;
      metadata?: Record<string, unknown>;
    }) => createProjectComment(input),
    onSuccess: (comment) => {
      queryClient.invalidateQueries({
        queryKey: ["project-comments", comment.project_id],
      });
    },
  });
}

export function useUpdateProjectComment(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: string;
      body?: string;
      comment_type?: ProjectCommentType;
      status?: ProjectCommentStatus;
      metadata?: Record<string, unknown>;
    }) => updateProjectComment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-comments", projectId] });
    },
  });
}

export function useArchiveProjectComment(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveProjectComment(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["project-comments", projectId] });
      const previous =
        queryClient.getQueryData<ProjectComment[]>(["project-comments", projectId]);

      queryClient.setQueryData<ProjectComment[]>(
        ["project-comments", projectId],
        (current) => current?.filter((item) => item.id !== id) ?? [],
      );

      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["project-comments", projectId], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["project-comments", projectId] });
    },
  });
}

export function useProjectAssignments(projectId: string) {
  return useQuery({
    queryKey: ["project-assignments", projectId],
    queryFn: () => fetchProjectAssignments(projectId),
    enabled: !!projectId,
  });
}

export function useCreateProjectAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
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
    }) => createProjectAssignment(input),
    onSuccess: (assignment) => {
      queryClient.invalidateQueries({
        queryKey: ["project-assignments", assignment.project_id],
      });
    },
  });
}

export function useUpdateProjectAssignment(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: string;
      title?: string;
      description?: string | null;
      assignee_email?: string | null;
      status?: ProjectAssignmentStatus;
      priority?: ProjectAssignmentPriority;
      due_at?: string | null;
      metadata?: Record<string, unknown>;
    }) => updateProjectAssignment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-assignments", projectId],
      });
    },
  });
}

export function useArchiveProjectAssignment(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveProjectAssignment(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({
        queryKey: ["project-assignments", projectId],
      });
      const previous = queryClient.getQueryData<ProjectAssignment[]>([
        "project-assignments",
        projectId,
      ]);

      queryClient.setQueryData<ProjectAssignment[]>(
        ["project-assignments", projectId],
        (current) => current?.filter((item) => item.id !== id) ?? [],
      );

      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["project-assignments", projectId],
          context.previous,
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-assignments", projectId],
      });
    },
  });
}

// Reports & Exports

export function useReports(params?: {
  status?: ReportStatus;
  report_type?: ReportType;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["reports", params],
    queryFn: () => fetchReports(params),
  });
}

export function useGenerateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      report_type: ReportType;
      title?: string;
      project_id?: string | null;
      trend_ids?: string[];
      opportunity_ids?: string[];
      competitive_report_ids?: string[];
      audience?: string | null;
      objective?: string | null;
      metadata?: Record<string, unknown>;
    }) => generateReport(input),
    onSuccess: (report) => {
      queryClient.setQueryData<Report[]>(["reports", undefined], (current) => [
        report,
        ...(current ?? []).filter((item) => item.id !== report.id),
      ]);
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: (input: { id: string; export_type: ReportExportType }) =>
      exportReport(input),
  });
}

export function useTriggerVeille() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: triggerVeille,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trends"] });
      queryClient.invalidateQueries({ queryKey: ["agent-runs"] });
      queryClient.invalidateQueries({ queryKey: ["newsletters"] });
      queryClient.invalidateQueries({ queryKey: ["sources"] });
    },
  });
}
