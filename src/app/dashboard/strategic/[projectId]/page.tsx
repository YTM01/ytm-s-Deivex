"use client";

import { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  useProject,
  useConversations,
  useDeliverables,
  useTrends,
} from "@/lib/hooks";
import { upsertConversation } from "@/lib/api";
import {
  AGENT_SEQUENCE,
  getNextAgent,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import { AgentSidebar } from "@/components/strategic/AgentSidebar";
import { ProjectDashboard } from "@/components/strategic/ProjectDashboard";
import { AgentSetup } from "@/components/strategic/AgentSetup";
import { AgentChat } from "@/components/strategic/AgentChat";
import type { AgentConversation, ProjectDeliverable } from "@/types";

// ─── Placeholder components (à créer en phases suivantes) ───

function ReportLibrary({
  deliverables,
}: {
  deliverables: ProjectDeliverable[];
}) {
  return (
    <div className="flex flex-1 items-center justify-center text-muted-foreground">
      Bibliothèque — {deliverables.length} livrable(s)
    </div>
  );
}

// ─── Types ──────────────────────────────────────────────────

type AgentView = "setup" | "chat" | "library";

// ─── Page ───────────────────────────────────────────────────

export default function ProjectPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const queryClient = useQueryClient();

  const { data: project, isLoading: projectLoading } = useProject(projectId);
  const { data: conversations } = useConversations(projectId);
  const { data: deliverables } = useDeliverables(projectId);
  const { data: trends } = useTrends();

  const [activeAgent, setActiveAgent] = useState<string>("dashboard");
  const [agentView, setAgentView] = useState<AgentView>("setup");
  const [pendingReportContent, setPendingReportContent] = useState<
    string | null
  >(null);
  const [pendingTrendIds, setPendingTrendIds] = useState<string[]>([]);
  const [pendingSetupData, setPendingSetupData] = useState<
    Record<string, unknown>
  >({});

  // Agents with non-empty conversations
  const usedAgents = useMemo(() => {
    const set = new Set<string>();
    if (conversations) {
      for (const conv of conversations) {
        if (conv.messages.length > 0) {
          set.add(conv.agent_type);
        }
      }
    }
    return set;
  }, [conversations]);

  // Deliverables from agents BEFORE the active agent in the sequence
  const previousReports = useMemo(() => {
    if (!deliverables) return [];
    const activeIndex = AGENT_SEQUENCE.indexOf(
      activeAgent as StrategicAgentKey,
    );
    if (activeIndex <= 0) return [];
    const priorAgents = AGENT_SEQUENCE.slice(0, activeIndex);
    return deliverables.filter((d) => priorAgents.includes(d.agent_type as StrategicAgentKey));
  }, [deliverables, activeAgent]);

  // Find conversation for the active agent
  const activeConversation = useMemo(
    () => conversations?.find((c) => c.agent_type === activeAgent),
    [conversations, activeAgent],
  );

  // ─── Handlers ───────────────────────────────────────────────

  const handleSelectAgent = (agentKey: string) => {
    setActiveAgent(agentKey);
    setPendingReportContent(null);
    setPendingTrendIds([]);
    setPendingSetupData({});

    if (agentKey === "dashboard" || agentKey === "library") {
      return;
    }

    const conv = conversations?.find((c) => c.agent_type === agentKey);
    if (conv && conv.messages.length > 0) {
      setAgentView("chat");
    } else {
      setAgentView("setup");
    }
  };

  const handleNextAgent = (reportContent: string) => {
    const nextAgent = getNextAgent(activeAgent as StrategicAgentKey);
    if (!nextAgent) return;

    setPendingReportContent(reportContent);
    setActiveAgent(nextAgent);
    setAgentView("setup");
  };

  const handleLaunchChat = async (setupData: Record<string, unknown>) => {
    setPendingSetupData(setupData);
    // Reset messages so AgentChat mounts with empty state → auto-start fires
    await upsertConversation(projectId, activeAgent, {
      setup_data: setupData,
      messages: [],
    });
    queryClient.invalidateQueries({
      queryKey: ["conversations", projectId],
    });
    setAgentView("chat");
  };

  const handleBackToSetup = () => {
    setAgentView("setup");
  };

  const handleRemoveTrend = async (trendId: string) => {
    const conv = conversations?.find((c) => c.agent_type === activeAgent);
    const cachedIds = conv?.selected_trends ?? [];
    const remaining = [...pendingTrendIds, ...cachedIds].filter(
      (id) => id !== trendId,
    );
    const unique = [...new Set(remaining)];

    setPendingTrendIds(unique);

    await upsertConversation(projectId, activeAgent, {
      selected_trends: unique,
    });
    queryClient.invalidateQueries({
      queryKey: ["conversations", projectId],
    });
  };

  // ─── Loading ──────────────────────────────────────────────

  if (projectLoading || !project) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-amber-500" />
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────

  const renderContent = () => {
    if (activeAgent === "dashboard") {
      return (
        <ProjectDashboard
          project={project}
          conversations={conversations ?? []}
          deliverables={deliverables ?? []}
          trends={trends ?? []}
          usedAgents={usedAgents}
          onSelectAgent={handleSelectAgent}
          onSendTrendsToAgent={async (agentKey, trendIds) => {
            setPendingTrendIds(trendIds);
            setActiveAgent(agentKey);
            setAgentView("setup");
            await upsertConversation(projectId, agentKey, {
              selected_trends: trendIds,
            });
            queryClient.invalidateQueries({
              queryKey: ["conversations", projectId],
            });
          }}
        />
      );
    }

    if (activeAgent === "library") {
      return <ReportLibrary deliverables={deliverables ?? []} />;
    }

    const agentKey = activeAgent as StrategicAgentKey;

    if (agentView === "setup") {
      const conv = conversations?.find((c) => c.agent_type === agentKey);
      const cachedIds = conv?.selected_trends ?? [];
      const mergedIds = [...new Set([...pendingTrendIds, ...cachedIds])];
      const selectedTrends = (trends ?? []).filter((t) =>
        mergedIds.includes(t.id),
      );

      return (
        <AgentSetup
          agentKey={agentKey}
          projectId={projectId}
          selectedTrends={selectedTrends}
          previousReports={previousReports}
          pendingReportContent={pendingReportContent}
          onLaunchChat={handleLaunchChat}
          onRemoveTrend={handleRemoveTrend}
        />
      );
    }

    const conv = conversations?.find((c) => c.agent_type === agentKey);
    const chatTrendIds = conv?.selected_trends ?? [];
    const chatTrends = (trends ?? []).filter((t) =>
      chatTrendIds.includes(t.id),
    );

    const setupData =
      Object.keys(pendingSetupData).length > 0
        ? pendingSetupData
        : ((conv?.setup_data as Record<string, unknown>) ?? {});

    return (
      <AgentChat
        agentKey={agentKey}
        projectId={projectId}
        project={project}
        conversation={activeConversation}
        setupData={setupData}
        selectedTrends={chatTrends}
        previousReports={previousReports}
        onNextAgent={handleNextAgent}
        onBackToSetup={handleBackToSetup}
      />
    );
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      <AgentSidebar
        activeAgent={activeAgent}
        usedAgents={usedAgents}
        projectName={project.name}
        onSelectAgent={handleSelectAgent}
      />
      {renderContent()}
    </div>
  );
}
