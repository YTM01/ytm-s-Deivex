"use client";

import { TrendingUp, Flag, Mail, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import type { Trend, Newsletter, AgentRun } from "@/types";

type StatsBarProps = {
  trends: Trend[] | undefined;
  newsletters: Newsletter[] | undefined;
  agentRuns: AgentRun[] | undefined;
  isLoading: boolean;
};

const stats = [
  { key: "trends", label: "Tendances détectées", icon: TrendingUp },
  { key: "france", label: "Score France moyen", icon: Flag },
  { key: "newsletters", label: "Newsletters", icon: Mail },
  { key: "lastRun", label: "Dernière veille", icon: Clock },
] as const;

function computeValues(
  trends: Trend[] | undefined,
  newsletters: Newsletter[] | undefined,
  agentRuns: AgentRun[] | undefined
) {
  const trendsCount = trends?.length ?? 0;

  const avgFrance =
    trends && trends.length > 0
      ? Math.round(
          trends.reduce((sum, t) => sum + t.france_score, 0) / trends.length
        )
      : 0;

  const newslettersCount = newsletters?.length ?? 0;

  const lastOrchestrator = agentRuns
    ?.filter((r) => r.agent_type === "orchestrator" && r.completed_at)
    .sort(
      (a, b) =>
        new Date(b.completed_at!).getTime() -
        new Date(a.completed_at!).getTime()
    )[0];

  const lastRunLabel = lastOrchestrator?.completed_at
    ? formatDistanceToNow(new Date(lastOrchestrator.completed_at), {
        addSuffix: true,
        locale: fr,
      })
    : "—";

  return {
    trends: String(trendsCount),
    france: `${avgFrance}/100`,
    newsletters: String(newslettersCount),
    lastRun: lastRunLabel,
  };
}

export function StatsBar({
  trends,
  newsletters,
  agentRuns,
  isLoading,
}: StatsBarProps) {
  const values = computeValues(trends, newsletters, agentRuns);

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.key}
          className={cn(
            "group relative flex items-center gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10",
            "transition-all duration-200 hover:ring-primary/30 hover:shadow-[0_0_15px_-3px_hsl(var(--primary)/0.15)]"
          )}
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
            <stat.icon className="size-5" />
          </div>

          <div className="flex min-w-0 flex-col">
            {isLoading ? (
              <>
                <Skeleton className="mb-1 h-6 w-16" />
                <Skeleton className="h-3 w-20" />
              </>
            ) : (
              <>
                <span className="truncate font-heading text-xl font-bold tracking-tight">
                  {values[stat.key]}
                </span>
                <span className="truncate text-[11px] text-muted-foreground">
                  {stat.label}
                </span>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
