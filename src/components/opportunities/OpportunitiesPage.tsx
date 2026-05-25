"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Archive,
  Bookmark,
  ExternalLink,
  Loader2,
  Radar,
  RefreshCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AddToProjectButton } from "@/components/strategic/AddToProjectButton";
import {
  useGenerateOpportunity,
  useOpportunities,
  useOpportunityAction,
  useRefreshOpportunityScore,
  useTrends,
} from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type {
  Opportunity,
  OpportunityScore,
  OpportunityScoreName,
  OpportunityStatus,
  Trend,
} from "@/types";

const STATUS_OPTIONS: Array<{ value: OpportunityStatus; label: string }> = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "dismissed", label: "Dismissed" },
];

const SCORE_LABELS: Record<OpportunityScoreName, string> = {
  business_potential: "Business",
  timing: "Timing",
  market_fit: "Market fit",
  france_fit: "France fit",
  risk: "Risk",
  overall: "Overall",
};

export function OpportunitiesPage() {
  const [status, setStatus] = useState<OpportunityStatus>("active");
  const [selectedTrendId, setSelectedTrendId] = useState("");

  const trendsQuery = useTrends();
  const opportunitiesQuery = useOpportunities(status);
  const generateOpportunity = useGenerateOpportunity();
  const refreshScore = useRefreshOpportunityScore();
  const opportunityAction = useOpportunityAction();

  const trends = trendsQuery.data ?? [];
  const selectedTrend =
    trends.find((trend) => trend.id === selectedTrendId) ?? trends[0] ?? null;

  const sortedOpportunities = useMemo(
    () =>
      [...(opportunitiesQuery.data ?? [])].sort(
        (a, b) => getScore(b, "overall") - getScore(a, "overall")
      ),
    [opportunitiesQuery.data]
  );

  const handleGenerate = () => {
    if (!selectedTrend) {
      toast.error("Selectionnez une tendance source");
      return;
    }

    generateOpportunity.mutate(selectedTrend.id, {
      onSuccess: () => {
        toast.success("Opportunite generee");
        setStatus("active");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    });
  };

  const handleAction = (
    opportunity: Opportunity,
    actionType: "saved" | "opened" | "archived" | "dismissed"
  ) => {
    opportunityAction.mutate(
      {
        id: opportunity.id,
        action_type: actionType,
      },
      {
        onSuccess: () => {
          toast.success(actionLabel(actionType));
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-4 sm:px-6 lg:py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            <Radar className="size-3.5" />
            Radar Opportunites
          </div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Opportunities
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Convertissez les tendances en decisions business scorees, expliquees
            et actionnables.
          </p>
        </div>
        <Badge variant="outline" className="h-7 rounded-lg">
          {sortedOpportunities.length} opportunites
        </Badge>
      </header>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-4">
          <section className="rounded-lg border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Source trend
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Generation deterministe, sans mutation de la trend.
                </p>
              </div>
              <Button
                type="button"
                className="h-10 shrink-0 gap-2"
                disabled={!selectedTrend || generateOpportunity.isPending}
                onClick={handleGenerate}
              >
                {generateOpportunity.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                Generer
              </Button>
            </div>

            {trendsQuery.isLoading ? (
              <div className="space-y-3">
                <div className="h-10 rounded-lg bg-muted" />
                <div className="h-28 rounded-lg bg-muted" />
              </div>
            ) : trendsQuery.isError ? (
              <InlineError message={trendsQuery.error.message} />
            ) : (
              <div className="space-y-3">
                <label className="sr-only" htmlFor="opportunity-trend">
                  Tendance source
                </label>
                <select
                  id="opportunity-trend"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  value={selectedTrendId || selectedTrend?.id || ""}
                  onChange={(event) => setSelectedTrendId(event.target.value)}
                >
                  {trends.map((trend) => (
                    <option key={trend.id} value={trend.id}>
                      {trend.title}
                    </option>
                  ))}
                </select>

                {selectedTrend ? <TrendPreview trend={selectedTrend} /> : null}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Status
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    "h-10 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    status === option.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background/50 text-muted-foreground hover:bg-muted"
                  )}
                  aria-pressed={status === option.value}
                  onClick={() => setStatus(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="flex min-w-0 flex-col gap-3">
          {opportunitiesQuery.isLoading ? (
            <OpportunitiesSkeleton />
          ) : opportunitiesQuery.isError ? (
            <InlineError message={opportunitiesQuery.error.message} />
          ) : sortedOpportunities.length === 0 ? (
            <EmptyState status={status} />
          ) : (
            sortedOpportunities.map((opportunity) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                isActionPending={opportunityAction.isPending}
                isRefreshing={refreshScore.isPending}
                onRefresh={() =>
                  refreshScore.mutate(opportunity.id, {
                    onSuccess: () => toast.success("Scores recalcules"),
                    onError: (error) => toast.error(error.message),
                  })
                }
                onAction={handleAction}
              />
            ))
          )}
        </section>
      </section>
    </main>
  );
}

function TrendPreview({ trend }: { trend: Trend }) {
  return (
    <article className="rounded-lg border border-border bg-background/50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{trend.category}</Badge>
        <Badge variant="outline">Score {trend.score_pertinence}</Badge>
        <Badge variant="outline">France {trend.france_score}</Badge>
      </div>
      <h3 className="mt-3 text-sm font-medium leading-snug text-foreground">
        {trend.title}
      </h3>
      <p className="mt-2 line-clamp-4 text-sm text-muted-foreground">
        {trend.summary}
      </p>
    </article>
  );
}

function OpportunityCard({
  opportunity,
  isActionPending,
  isRefreshing,
  onRefresh,
  onAction,
}: {
  opportunity: Opportunity;
  isActionPending: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onAction: (
    opportunity: Opportunity,
    actionType: "saved" | "opened" | "archived" | "dismissed"
  ) => void;
}) {
  const overallScore = getScore(opportunity, "overall");
  const riskScore = getScore(opportunity, "risk");

  return (
    <article className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">v{opportunity.latest_version?.version_number ?? 1}</Badge>
            <Badge variant={opportunity.status === "active" ? "secondary" : "outline"}>
              {opportunity.status}
            </Badge>
          </div>
          <h2 className="mt-3 font-heading text-lg font-semibold leading-snug text-foreground">
            {opportunity.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {opportunity.summary}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-right">
            <div className="text-xl font-semibold text-primary">
              {Math.round(overallScore)}
            </div>
            <div className="text-[11px] text-muted-foreground">Overall</div>
          </div>
          <Badge variant={riskScore >= 65 ? "destructive" : "outline"}>
            Risk {Math.round(riskScore)}
          </Badge>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <InfoBlock title="Problem" value={opportunity.problem_statement} />
        <InfoBlock title="Why now" value={opportunity.why_now} />
        <InfoBlock title="France angle" value={opportunity.france_angle} />
        <InfoBlock title="Risk" value={opportunity.risk_summary} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(["business_potential", "timing", "market_fit", "france_fit", "risk", "overall"] as OpportunityScoreName[]).map(
          (scoreName) => (
            <ScorePill
              key={scoreName}
              label={SCORE_LABELS[scoreName]}
              value={getScore(opportunity, scoreName)}
            />
          )
        )}
      </div>

      <div className="mt-4 rounded-lg border border-border bg-background/50 p-3">
        <h3 className="text-sm font-medium text-foreground">Next actions</h3>
        <div className="mt-3 space-y-2">
          {opportunity.next_actions.map((action) => (
            <div key={action.label} className="rounded-lg bg-card p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  {action.label}
                </span>
                <Badge variant="outline">{action.priority}</Badge>
                <Badge variant="outline">{action.effort}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {action.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isActionPending}
          onClick={() => onAction(opportunity, "saved")}
        >
          <Bookmark className="size-4" />
          Save
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isActionPending}
          onClick={() => onAction(opportunity, "opened")}
        >
          <ExternalLink className="size-4" />
          Open
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isRefreshing}
          onClick={onRefresh}
        >
          {isRefreshing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
          <RefreshCcw className="size-4" />
          )}
          Rescore
        </Button>
        <AddToProjectButton
          sourceType="opportunity"
          sourceId={opportunity.id}
          sourceTitle={opportunity.title}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isActionPending}
          onClick={() => onAction(opportunity, "archived")}
        >
          <Archive className="size-4" />
          Archive
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="gap-2"
          disabled={isActionPending}
          onClick={() => onAction(opportunity, "dismissed")}
        >
          <XCircle className="size-4" />
          Dismiss
        </Button>
      </div>
    </article>
  );
}

function InfoBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 p-3">
      <div className="text-xs font-medium uppercase text-muted-foreground">
        {title}
      </div>
      <p className="mt-2 text-sm leading-6 text-foreground">{value}</p>
    </div>
  );
}

function ScorePill({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold text-foreground">
        {Math.round(value)}
      </div>
    </div>
  );
}

function OpportunitiesSkeleton() {
  return (
    <div className="space-y-3">
      <div className="h-72 rounded-lg bg-muted" />
      <div className="h-72 rounded-lg bg-muted" />
    </div>
  );
}

function EmptyState({ status }: { status: OpportunityStatus }) {
  return (
    <div className="flex min-h-80 items-center justify-center rounded-lg border border-dashed border-border bg-card p-6 text-center">
      <div className="max-w-sm">
        <Radar className="mx-auto size-8 text-primary" />
        <p className="mt-3 text-sm font-medium text-foreground">
          Aucune opportunite {status}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Selectionnez une trend et generez une opportunite actionnable.
        </p>
      </div>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function getScore(opportunity: Opportunity, scoreName: OpportunityScoreName) {
  return (
    opportunity.scores.find((score: OpportunityScore) => score.score_name === scoreName)
      ?.score_value ?? 0
  );
}

function actionLabel(actionType: "saved" | "opened" | "archived" | "dismissed") {
  if (actionType === "saved") return "Opportunite sauvegardee";
  if (actionType === "opened") return "Opportunite ouverte";
  if (actionType === "archived") return "Opportunite archivee";
  return "Opportunite ignoree";
}
