"use client";

import { Sparkles, ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AGENT_SEQUENCE,
  getAgentConfig,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import { MaturityScore } from "./MaturityScore";
import { AgentCard } from "./AgentCard";
import { TrendSelector } from "./TrendSelector";
import { ProjectCollaborationPanel } from "./ProjectCollaborationPanel";
import type {
  Project,
  ProjectStatus,
  AgentConversation,
  ProjectDeliverable,
  Trend,
} from "@/types";

// ─── Helpers ────────────────────────────────────────────────

function getStatusLabel(status: ProjectStatus) {
  return { draft: "Brouillon", active: "En cours", completed: "Terminé" }[
    status
  ];
}

function getStatusClasses(status: ProjectStatus) {
  return {
    draft: "bg-muted text-muted-foreground",
    active: "bg-amber-500/20 text-amber-500 border-amber-500/30",
    completed: "bg-emerald-500/20 text-emerald-500 border-emerald-500/30",
  }[status];
}

// ─── Props ──────────────────────────────────────────────────

interface ProjectDashboardProps {
  project: Project;
  conversations: AgentConversation[];
  deliverables: ProjectDeliverable[];
  trends: Trend[];
  usedAgents: Set<string>;
  onSelectAgent: (key: string) => void;
  onSendTrendsToAgent: (
    agentKey: StrategicAgentKey,
    trendIds: string[],
  ) => void;
}

// ─── Component ──────────────────────────────────────────────

export function ProjectDashboard({
  project,
  deliverables,
  trends,
  usedAgents,
  onSelectAgent,
  onSendTrendsToAgent,
}: ProjectDashboardProps) {
  const nextStep = getNextStep(usedAgents);

  return (
    <div className="flex-1 space-y-6 overflow-y-auto p-6">
      {/* 1. Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            {project.name}
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            {project.sector && (
              <Badge variant="outline">{project.sector}</Badge>
            )}
            <Badge className={getStatusClasses(project.status)}>
              {getStatusLabel(project.status)}
            </Badge>
            {project.target_audience && (
              <Badge variant="outline">{project.target_audience}</Badge>
            )}
          </div>
        </div>
        <MaturityScore score={project.maturity_score} />
      </div>

      {/* 2. Description */}
      <div className="rounded-xl border border-border/40 bg-card/50 p-5">
        <h2 className="mb-2 text-sm font-semibold">À propos du projet</h2>
        <p className="text-sm text-muted-foreground">
          {project.description || (
            <em className="italic opacity-50">Aucune description</em>
          )}
        </p>
      </div>

      {/* 3. Collaboration workspace */}
      <ProjectCollaborationPanel projectId={project.id} />

      {/* 4. Trend Selector */}
      <TrendSelector trends={trends} onSendToAgent={onSendTrendsToAgent} />

      {/* 5. Agents */}
      <div>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-heading text-lg">Agents stratégiques</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Cliquez sur un agent pour commencer
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {AGENT_SEQUENCE.map((agentKey, index) => (
            <AgentCard
              key={agentKey}
              agentKey={agentKey}
              order={index + 1}
              isUsed={usedAgents.has(agentKey)}
              hasDeliverables={deliverables.some(
                (d) => d.agent_type === agentKey,
              )}
              onClick={() => onSelectAgent(agentKey)}
            />
          ))}
        </div>
      </div>

      {/* 5. Recent deliverables */}
      {deliverables.length > 0 && (
        <div>
          <h2 className="mb-4 font-heading text-lg">Livrables récents</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {deliverables.slice(0, 6).map((d) => {
              const config = getAgentConfig(
                d.agent_type as StrategicAgentKey,
              );
              return (
                <div
                  key={d.id}
                  className="rounded-lg border border-border/40 bg-card/50 p-4 transition-colors hover:border-amber-500/30"
                >
                  <h3 className="line-clamp-1 text-sm font-semibold">
                    {d.title}
                  </h3>
                  {config && (
                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                      <span style={{ color: config.color }}>●</span>
                      <span className="text-muted-foreground">
                        {config.label}
                      </span>
                    </div>
                  )}
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                    {d.content}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <Badge variant="outline" className="text-[10px]">
                      {d.type}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(d.created_at), {
                        addSuffix: true,
                        locale: fr,
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Next step */}
      {nextStep && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="flex-1">
              <h2 className="font-heading text-base font-semibold">
                Prochaine étape recommandée
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {nextStep.message}
              </p>
              {nextStep.nextAgent && (
                <Button
                  onClick={() => onSelectAgent(nextStep.nextAgent!)}
                  className="mt-3 gap-2 bg-amber-500 text-white hover:bg-amber-600"
                >
                  Commencer
                  <ArrowRight className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Next step logic ────────────────────────────────────────

const STEP_MESSAGES: Record<string, string> = {
  consultant:
    "Commencez par l'Architecte d'Idées pour structurer votre idée",
  market_research: "Validez votre idée avec le Radar Marché",
  competitor: "Analysez vos concurrents avec le Veilleur Concurrentiel",
  trends: "Surfez les tendances émergentes avec l'Explorateur",
  business_model:
    "Structurez votre modèle économique avec le Stratège Business",
  launch: "Planifiez votre lancement avec le Pilote de Lancement",
  seo_content:
    "Créez votre stratégie de contenu avec la Plume Digitale",
};

function getNextStep(usedAgents: Set<string>) {
  if (usedAgents.size === 0) {
    return {
      message:
        "Commencez par l'Architecte d'Idées pour structurer votre idée",
      nextAgent: "consultant" as StrategicAgentKey,
    };
  }

  if (usedAgents.size === 7) {
    return {
      message:
        "Tous les agents ont travaillé sur votre projet. Consultez la Bibliothèque pour voir tous vos livrables !",
      nextAgent: null,
    };
  }

  const next = AGENT_SEQUENCE.find((key) => !usedAgents.has(key));
  if (!next) return null;

  return {
    message: STEP_MESSAGES[next] ?? "Passez à l'agent suivant",
    nextAgent: next,
  };
}
