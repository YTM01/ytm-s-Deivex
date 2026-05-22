"use client";

import {
  Compass,
  ScanSearch,
  Binoculars,
  Telescope,
  PieChart,
  Plane,
  Feather,
  ArrowRight,
} from "lucide-react";
import { getAgentConfig, type StrategicAgentKey } from "@/lib/strategic-constants";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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

interface AgentCardProps {
  agentKey: StrategicAgentKey;
  order: number;
  isUsed: boolean;
  hasDeliverables: boolean;
  onClick: () => void;
}

export function AgentCard({
  agentKey,
  order,
  isUsed,
  hasDeliverables,
  onClick,
}: AgentCardProps) {
  const config = getAgentConfig(agentKey);
  if (!config) return null;

  const Icon = ICON_MAP[config.icon];
  const color = config.color;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex min-h-[240px] flex-col overflow-hidden rounded-xl border p-5 text-left transition-all duration-300 hover:scale-[1.02]"
      style={{
        borderColor: `${color}33`,
        backgroundColor: `${color}08`,
      }}
    >
      {/* 1. Aura effect */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-60 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle at 30% 20%, ${color}25, transparent 60%), linear-gradient(to bottom, transparent 50%, ${color}10)`,
        }}
      />

      {/* 2. Header */}
      <div className="relative z-10 flex items-start justify-between">
        <div
          className="flex size-7 items-center justify-center rounded-full border text-xs font-bold"
          style={{
            backgroundColor: `${color}25`,
            color,
            borderColor: `${color}50`,
          }}
        >
          {order}
        </div>
        <div
          className={cn(
            "size-2.5 rounded-full",
            isUsed ? "animate-pulse bg-emerald-500" : "bg-muted-foreground/30",
          )}
        />
      </div>

      {/* 3. Icon */}
      <div className="relative z-10 mt-6">
        <div
          className="flex size-14 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110"
          style={{
            backgroundColor: `${color}20`,
            boxShadow: `0 0 20px ${color}30`,
          }}
        >
          {Icon && <Icon className="size-7" style={{ color }} />}
        </div>
      </div>

      {/* 4. Name */}
      <h3
        className="relative z-10 mt-4 font-heading text-sm font-bold uppercase tracking-wide"
        style={{
          color,
          filter: `drop-shadow(0 0 8px ${color}40)`,
        }}
      >
        {config.label}
      </h3>

      {/* 5. Description */}
      <p className="relative z-10 mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
        {config.description}
      </p>

      {/* 6. Footer */}
      <div className="relative z-10 mt-auto flex items-center justify-between pt-4">
        {!isUsed ? (
          <Badge variant="outline" className="border-border/50 text-[10px]">
            Disponible
          </Badge>
        ) : hasDeliverables ? (
          <Badge className="border-emerald-500/30 bg-emerald-500/20 text-[10px] text-emerald-500">
            Actif
          </Badge>
        ) : (
          <Badge className="border-amber-500/30 bg-amber-500/20 text-[10px] text-amber-500">
            En cours
          </Badge>
        )}
        <ArrowRight className="size-4 text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:text-foreground" />
      </div>
    </button>
  );
}
