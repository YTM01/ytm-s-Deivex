"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  Gauge,
  Compass,
  ScanSearch,
  Binoculars,
  Telescope,
  PieChart,
  Plane,
  Feather,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AGENT_SEQUENCE,
  getAgentConfig,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import type { LucideIcon } from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Gauge,
  Compass,
  ScanSearch,
  Binoculars,
  Telescope,
  PieChart,
  Plane,
  Feather,
  BookOpen,
};

interface AgentSidebarProps {
  activeAgent: string;
  usedAgents: Set<string>;
  projectName: string;
  onSelectAgent: (key: string) => void;
}

export function AgentSidebar({
  activeAgent,
  usedAgents,
  projectName,
  onSelectAgent,
}: AgentSidebarProps) {
  return (
    <div className="flex w-[220px] shrink-0 flex-col border-r border-border/40 bg-gradient-to-b from-card/60 to-card/30">
      {/* ─── A) Header projet ─── */}
      <div className="border-b border-border/40 px-3 py-4">
        <Link
          href="/dashboard/strategic"
          className="inline-flex items-center gap-1.5 text-xs text-amber-500 transition-colors hover:text-amber-400"
        >
          <ArrowLeft className="size-3" />
          Projets
        </Link>
        <p className="mt-2 truncate font-heading text-sm font-semibold">
          {projectName}
        </p>
      </div>

      {/* ─── B) Cockpit ─── */}
      <div className="px-2 pt-3">
        <SidebarButton
          icon="Gauge"
          label="Cockpit Projet"
          isActive={activeAgent === "dashboard"}
          activeStyle={{
            borderColor: "#64748b",
            backgroundColor: "rgba(245, 158, 11, 0.1)",
          }}
          iconColor="#64748b"
          activeLabelColor="#f59e0b"
          onClick={() => onSelectAgent("dashboard")}
        />
      </div>

      {/* ─── C) Agents ─── */}
      <div className="mt-3 border-t border-border/40 px-2 pt-3">
        <span className="mb-2 block px-3 text-[10px] uppercase tracking-wider text-muted-foreground/60">
          Agents
        </span>

        <div className="space-y-0">
          {AGENT_SEQUENCE.map((key, index) => {
            const config = getAgentConfig(key);
            if (!config) return null;
            const isActive = activeAgent === key;
            const isUsed = usedAgents.has(key);

            return (
              <div key={key}>
                {index > 0 && (
                  <div className="flex items-center gap-1.5 py-0.5 pl-[13px]">
                    <div className="flex flex-col items-center">
                      <span className="h-1 w-px bg-muted-foreground/20" />
                      <ChevronDown className="size-2.5 text-muted-foreground/30" />
                      <span className="h-1 w-px bg-muted-foreground/20" />
                    </div>
                  </div>
                )}
                <AgentButton
                  order={index + 1}
                  icon={config.icon}
                  label={config.label}
                  color={config.color}
                  isActive={isActive}
                  isUsed={isUsed}
                  onClick={() => onSelectAgent(key)}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── D) Bibliothèque ─── */}
      <div className="mt-3 border-t border-border/40 px-2 pt-3">
        <SidebarButton
          icon="BookOpen"
          label="Bibliothèque"
          isActive={activeAgent === "library"}
          activeStyle={{
            borderColor: "#06b6d4",
            backgroundColor: "rgba(6, 182, 212, 0.1)",
          }}
          iconColor="#06b6d4"
          activeLabelColor="#f59e0b"
          onClick={() => onSelectAgent("library")}
        />
      </div>
    </div>
  );
}

// ─── Internal components ────────────────────────────────────

function SidebarButton({
  icon,
  label,
  isActive,
  activeStyle,
  iconColor,
  activeLabelColor,
  onClick,
}: {
  icon: string;
  label: string;
  isActive: boolean;
  activeStyle: { borderColor: string; backgroundColor: string };
  iconColor: string;
  activeLabelColor?: string;
  onClick: () => void;
}) {
  const Icon = ICON_MAP[icon];
  const labelColor = activeLabelColor ?? activeStyle.borderColor;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md border-l-2 border-transparent px-3 py-2 text-left text-sm transition-all duration-200",
        isActive
          ? "font-medium"
          : "text-muted-foreground hover:bg-muted/30 hover:text-foreground",
      )}
      style={
        isActive
          ? {
              borderLeftColor: activeStyle.borderColor,
              backgroundColor: activeStyle.backgroundColor,
            }
          : undefined
      }
    >
      {Icon && (
        <Icon
          className="size-4 shrink-0"
          style={{ color: isActive ? activeStyle.borderColor : iconColor }}
        />
      )}
      <span
        className="truncate"
        style={isActive ? { color: labelColor } : undefined}
      >
        {label}
      </span>
    </button>
  );
}

function AgentButton({
  order,
  icon,
  label,
  color,
  isActive,
  isUsed,
  onClick,
}: {
  order: number;
  icon: string;
  label: string;
  color: string;
  isActive: boolean;
  isUsed: boolean;
  onClick: () => void;
}) {
  const Icon = ICON_MAP[icon];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-2 rounded-md border-l-2 border-transparent px-2 py-1.5 text-left text-[13px] transition-all duration-200",
        isActive
          ? "font-medium"
          : "text-muted-foreground hover:bg-muted/30 hover:text-foreground",
      )}
      style={
        isActive
          ? {
              borderLeftColor: color,
              backgroundColor: `${color}15`,
            }
          : undefined
      }
    >
      {/* Order badge */}
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors",
          isActive ? "text-white" : "bg-muted text-muted-foreground",
        )}
        style={isActive ? { backgroundColor: color } : undefined}
      >
        {order}
      </span>

      {/* Icon */}
      {Icon && (
        <Icon
          className="size-3.5 shrink-0"
          style={{ color: isActive ? color : undefined }}
        />
      )}

      {/* Label */}
      <span
        className="flex-1 truncate"
        style={isActive ? { color } : undefined}
      >
        {label}
      </span>

      {/* Used indicator */}
      {isUsed && (
        <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
      )}
    </button>
  );
}
