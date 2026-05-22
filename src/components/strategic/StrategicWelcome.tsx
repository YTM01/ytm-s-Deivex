"use client";

import {
  Compass,
  ScanSearch,
  Binoculars,
  Telescope,
  PieChart,
  Plane,
  Feather,
  Plus,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AGENT_SEQUENCE } from "@/lib/strategic-constants";
import { AGENT_TYPES } from "@/lib/strategic-constants";
import { CreateProjectDialog } from "./CreateProjectDialog";
import type { LucideIcon } from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Compass,
  ScanSearch,
  Binoculars,
  Telescope,
  PieChart,
  Plane,
  Feather,
};

export function StrategicWelcome() {
  const sequencedAgents = AGENT_SEQUENCE.map((key, index) => {
    const config = AGENT_TYPES.find((a) => a.key === key);
    return config ? { ...config, order: index + 1 } : null;
  }).filter(Boolean) as Array<
    (typeof AGENT_TYPES)[number] & { order: number }
  >;

  return (
    <div className="flex min-h-[600px] flex-col items-center justify-center px-4 py-12">
      {/* Header */}
      <div className="mb-10 text-center">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-glow-sm">
          Bienvenue dans votre Espace Stratégique
        </h2>
        <p className="mt-3 max-w-lg text-muted-foreground">
          7 agents spécialisés travaillent ensemble pour transformer votre idée
          en projet structuré
        </p>
      </div>

      {/* Agent flow */}
      <div className="mb-10 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4">
        {sequencedAgents.map((agent, index) => {
          const Icon = ICON_MAP[agent.icon];
          return (
            <div key={agent.key} className="relative">
              {/* Arrow between cards (hidden on first item and on small screens between rows) */}
              {index > 0 && (
                <ArrowRight className="absolute -left-3 top-1/2 hidden size-3 -translate-y-1/2 text-muted-foreground/40 md:block" />
              )}

              <div
                className={cn(
                  "group relative flex flex-col items-center gap-2 rounded-xl border border-border/50 bg-card/50 p-4 text-center transition-all",
                  "hover:border-amber-500/30 hover:bg-card/80",
                )}
              >
                {/* Order badge */}
                <span className="absolute -top-2 -left-2 flex size-5 items-center justify-center rounded-full bg-amber-500/20 text-[10px] font-bold text-amber-500">
                  {agent.order}
                </span>

                {/* Icon */}
                {Icon && (
                  <div
                    className="flex size-10 items-center justify-center rounded-lg transition-transform group-hover:scale-110"
                    style={{ backgroundColor: `${agent.color}15` }}
                  >
                    <Icon
                      className="size-5"
                      style={{ color: agent.color }}
                    />
                  </div>
                )}

                {/* Label */}
                <span className="text-sm font-medium leading-tight">
                  {agent.label}
                </span>

                {/* Description */}
                <span className="text-[11px] leading-snug text-muted-foreground">
                  {agent.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <CreateProjectDialog>
        <Button
          size="lg"
          className="gap-2 bg-amber-500 text-white hover:bg-amber-600 glow-amber"
        >
          <Plus className="size-4" />
          Créer mon premier projet
        </Button>
      </CreateProjectDialog>

      {/* Footer explanation */}
      <p className="mt-8 max-w-md text-center text-xs text-muted-foreground/70">
        Chaque agent passe son rapport au suivant pour un travail cohérent. Vous
        pouvez revenir en arrière à tout moment.
      </p>
    </div>
  );
}
