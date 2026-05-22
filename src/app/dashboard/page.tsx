"use client";

import { Play, Loader2, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsBar } from "@/components/StatsBar";
import { TrendCard } from "@/components/TrendCard";
import { TrendChart } from "@/components/TrendChart";
import { TrendFilterToolbar } from "@/components/trends/TrendFilterToolbar";
import {
  filterAndSortTrends,
  useTrendFilters,
} from "@/components/trends/useTrendFilters";
import {
  useTrends,
  useNewsletters,
  useAgentRuns,
  useTriggerVeille,
} from "@/lib/hooks";
import type { Trend } from "@/types";

function TrendGrid({
  trends,
  isLoading,
}: {
  trends: Trend[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
          >
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-16 w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-10" />
              <Skeleton className="h-5 w-10" />
              <div className="flex-1" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (trends.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <Inbox className="size-10 opacity-40" />
        <p className="text-sm">Aucune tendance dans cette categorie</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {trends.map((trend) => (
        <TrendCard key={trend.id} trend={trend} />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { data: trends, isLoading: trendsLoading } = useTrends();
  const { data: newsletters, isLoading: newslettersLoading } =
    useNewsletters();
  const { data: agentRuns, isLoading: runsLoading } = useAgentRuns();
  const { mutate: triggerVeille, isPending } = useTriggerVeille();
  const { category, sort, setCategory, setSort } = useTrendFilters();

  const isLoading = trendsLoading || newslettersLoading || runsLoading;
  const allTrends = trends ?? [];
  const visibleTrends = filterAndSortTrends(allTrends, category, sort);

  const handleLaunchVeille = () => {
    triggerVeille(undefined, {
      onSuccess: (result) => {
        toast.success(
          `Veille terminee - ${result.trends_found} tendances, newsletter ${result.newsletter_sent ? "generee" : "non generee"}`
        );
      },
      onError: (error) => {
        toast.error(`Erreur : ${error.message}`);
      },
    });
    toast.info("Pipeline de veille lance...");
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Vue d&apos;ensemble des tendances tech US vers FR
          </p>
        </div>

        <Button
          onClick={handleLaunchVeille}
          disabled={isPending}
          className="gap-2 glow-cyan"
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Play className="size-4" />
          )}
          {isPending ? "En cours..." : "Lancer une veille"}
        </Button>
      </div>

      <StatsBar
        trends={trends}
        newsletters={newsletters}
        agentRuns={agentRuns}
        isLoading={isLoading}
      />

      <TrendChart trends={trends ?? []} isLoading={trendsLoading} />

      <TrendFilterToolbar
        trends={allTrends}
        visibleCount={visibleTrends.length}
        category={category}
        sort={sort}
        onCategoryChange={setCategory}
        onSortChange={setSort}
      />

      <TrendGrid trends={visibleTrends} isLoading={trendsLoading} />
    </div>
  );
}
