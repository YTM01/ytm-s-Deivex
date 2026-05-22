"use client";

import { useState, useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Bot,
  Globe,
  Users,
  Brain,
  PenTool,
  Workflow,
  Loader2,
  Inbox,
  ChevronRight,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useAgentRuns } from "@/lib/hooks";
import type { AgentRun, AgentType, RunStatus } from "@/types";

// ─── Agent type config ──────────────────────────────────────

const agentTypeConfig: Record<
  AgentType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  orchestrator: { label: "Orchestrateur", icon: Workflow },
  web_research: { label: "Web Research", icon: Globe },
  social_research: { label: "Social Research", icon: Users },
  analysis: { label: "Analyse", icon: Brain },
  writing: { label: "Écriture", icon: PenTool },
};

// ─── Status config ──────────────────────────────────────────

const statusConfig: Record<
  RunStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "En attente",
    className: "",
  },
  running: {
    label: "En cours",
    className:
      "bg-[hsl(187_92%_43%/0.1)] text-[hsl(187_92%_43%)] border-[hsl(187_92%_43%/0.2)]",
  },
  success: {
    label: "Succès",
    className:
      "bg-[hsl(142_71%_45%/0.1)] text-[hsl(142_71%_45%)] border-[hsl(142_71%_45%/0.2)]",
  },
  error: {
    label: "Erreur",
    className:
      "bg-[hsl(0_84%_60%/0.1)] text-[hsl(0_84%_60%)] border-[hsl(0_84%_60%/0.2)]",
  },
};

// ─── Tabs definitions ───────────────────────────────────────

const agentTabs: { value: string; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "orchestrator", label: "Orchestrateur" },
  { value: "web_research", label: "Web Research" },
  { value: "social_research", label: "Social Research" },
  { value: "analysis", label: "Analyse" },
  { value: "writing", label: "Écriture" },
];

const statusTabs: { value: string; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "pending", label: "En attente" },
  { value: "running", label: "En cours" },
  { value: "success", label: "Succès" },
  { value: "error", label: "Erreur" },
];

// ─── Helpers ────────────────────────────────────────────────

function formatDuration(ms: number | null): string {
  if (ms == null) return "—";
  return `${(ms / 1000).toFixed(1)}s`;
}

type Pipeline = {
  orchestrator: AgentRun;
  children: AgentRun[];
};

function groupByPipeline(runs: AgentRun[]): {
  pipelines: Pipeline[];
  standalone: AgentRun[];
} {
  const orchestrators = runs.filter((r) => r.agent_type === "orchestrator");
  const childMap = new Map<string, AgentRun[]>();
  const standalone: AgentRun[] = [];

  for (const run of runs) {
    if (run.agent_type === "orchestrator") continue;
    if (run.parent_run_id) {
      const list = childMap.get(run.parent_run_id) ?? [];
      list.push(run);
      childMap.set(run.parent_run_id, list);
    } else {
      standalone.push(run);
    }
  }

  const pipelines: Pipeline[] = orchestrators.map((orch) => ({
    orchestrator: orch,
    children: childMap.get(orch.id) ?? [],
  }));

  return { pipelines, standalone };
}

function filterRuns(
  runs: AgentRun[],
  agentFilter: string,
  statusFilter: string
): AgentRun[] {
  let filtered = runs;
  if (agentFilter !== "all") {
    filtered = filtered.filter((r) => r.agent_type === agentFilter);
  }
  if (statusFilter !== "all") {
    filtered = filtered.filter((r) => r.status === statusFilter);
  }
  return filtered;
}

// ─── Run row ────────────────────────────────────────────────

function RunRow({
  run,
  indented = false,
}: {
  run: AgentRun;
  indented?: boolean;
}) {
  const agent = agentTypeConfig[run.agent_type];
  const status = statusConfig[run.status];
  const Icon = agent.icon;

  return (
    <TableRow>
      <TableCell className={indented ? "pl-10" : ""}>
        <div className="flex items-center gap-2">
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          <span className="font-medium">{agent.label}</span>
        </div>
      </TableCell>
      <TableCell>
        <Badge
          variant={run.status === "pending" ? "secondary" : "outline"}
          className={cn("gap-1 text-[10px]", status.className)}
        >
          {run.status === "running" && (
            <Loader2 className="size-3 animate-spin" />
          )}
          {status.label}
        </Badge>
      </TableCell>
      <TableCell className="tabular-nums">
        {formatDuration(run.duration_ms)}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {formatDistanceToNow(new Date(run.started_at), {
          addSuffix: true,
          locale: fr,
        })}
      </TableCell>
      <TableCell>
        {run.error_message && (
          <div className="flex items-center gap-1.5 text-[hsl(0_84%_60%)]">
            <AlertCircle className="size-3.5 shrink-0" />
            <span className="max-w-[200px] truncate text-xs">
              {run.error_message}
            </span>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

// ─── Pipeline group ─────────────────────────────────────────

function PipelineGroup({
  pipeline,
  expanded,
  onToggle,
}: {
  pipeline: Pipeline;
  expanded: boolean;
  onToggle: () => void;
}) {
  const agent = agentTypeConfig[pipeline.orchestrator.agent_type];
  const status = statusConfig[pipeline.orchestrator.status];
  const Icon = agent.icon;

  return (
    <>
      <TableRow
        className="cursor-pointer"
        onClick={onToggle}
      >
        <TableCell>
          <div className="flex items-center gap-2">
            {expanded ? (
              <ChevronDown className="size-4 shrink-0 text-muted-foreground/60" />
            ) : (
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
            )}
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="font-medium">{agent.label}</span>
            <span className="text-[10px] text-muted-foreground/50">
              {pipeline.children.length} agent{pipeline.children.length > 1 ? "s" : ""}
            </span>
          </div>
        </TableCell>
        <TableCell>
          <Badge
            variant={pipeline.orchestrator.status === "pending" ? "secondary" : "outline"}
            className={cn("gap-1 text-[10px]", status.className)}
          >
            {pipeline.orchestrator.status === "running" && (
              <Loader2 className="size-3 animate-spin" />
            )}
            {status.label}
          </Badge>
        </TableCell>
        <TableCell className="tabular-nums">
          {formatDuration(pipeline.orchestrator.duration_ms)}
        </TableCell>
        <TableCell className="text-muted-foreground">
          {formatDistanceToNow(new Date(pipeline.orchestrator.started_at), {
            addSuffix: true,
            locale: fr,
          })}
        </TableCell>
        <TableCell>
          {pipeline.orchestrator.error_message && (
            <div className="flex items-center gap-1.5 text-[hsl(0_84%_60%)]">
              <AlertCircle className="size-3.5 shrink-0" />
              <span className="max-w-[200px] truncate text-xs">
                {pipeline.orchestrator.error_message}
              </span>
            </div>
          )}
        </TableCell>
      </TableRow>
      {expanded &&
        pipeline.children.map((child) => (
          <RunRow key={child.id} run={child} indented />
        ))}
    </>
  );
}

// ─── Runs table ─────────────────────────────────────────────

function RunsTable({
  runs,
  isLoading,
}: {
  runs: AgentRun[];
  isLoading: boolean;
}) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const { pipelines, standalone } = useMemo(
    () => groupByPipeline(runs),
    [runs]
  );

  const togglePipeline = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 rounded-lg bg-card p-3 ring-1 ring-foreground/10"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    );
  }

  if (runs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <Bot className="size-10 opacity-40" />
        <p className="text-sm">Aucune exécution dans cette catégorie</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card ring-1 ring-foreground/10">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Agent</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Durée</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Erreur</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pipelines.map((pipeline) => (
            <PipelineGroup
              key={pipeline.orchestrator.id}
              pipeline={pipeline}
              expanded={expandedIds.has(pipeline.orchestrator.id)}
              onToggle={() => togglePipeline(pipeline.orchestrator.id)}
            />
          ))}
          {standalone.map((run) => (
            <RunRow key={run.id} run={run} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────

export default function AgentsPage() {
  const { data: agentRuns, isLoading } = useAgentRuns();
  const [agentFilter, setAgentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const allRuns = agentRuns ?? [];
  const filteredRuns = useMemo(
    () => filterRuns(allRuns, agentFilter, statusFilter),
    [allRuns, agentFilter, statusFilter]
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Agents
        </h1>
        <p className="text-sm text-muted-foreground">
          Historique des exécutions
        </p>
      </div>

      {/* Filter: agent type */}
      <Tabs
        defaultValue="all"
        onValueChange={setAgentFilter}
      >
        <TabsList variant="line">
          {agentTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              {!isLoading && (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  {filterRuns(allRuns, tab.value, statusFilter).length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Filter: status */}
      <Tabs
        defaultValue="all"
        onValueChange={setStatusFilter}
      >
        <TabsList variant="line">
          {statusTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              {!isLoading && (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  {filterRuns(allRuns, agentFilter, tab.value).length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Table */}
      <RunsTable runs={filteredRuns} isLoading={isLoading} />
    </div>
  );
}
