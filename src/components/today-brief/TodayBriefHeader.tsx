import { CalendarDays, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { DailyBrief } from "@/types";

export function TodayBriefHeader({
  brief,
  isGenerating,
  onGenerate,
}: {
  brief: DailyBrief | null;
  isGenerating: boolean;
  onGenerate: () => void;
}) {
  const dateLabel = brief
    ? new Intl.DateTimeFormat("fr-FR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
      }).format(new Date(`${brief.brief_date}T12:00:00`))
    : "Aujourd'hui";
  const readingTime = brief ? Math.max(1, Math.ceil(brief.items.length * 0.6)) : 1;

  return (
    <header className="rounded-lg border border-border/70 bg-card/80 p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            <CalendarDays className="size-3.5" />
            <span>{dateLabel}</span>
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Today Brief
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              {brief?.summary ?? "Votre selection prioritaire est prete a etre generee."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border border-border/70 px-2.5 py-1">
              {brief?.items.length ?? 0} signaux
            </span>
            <span className="rounded-full border border-border/70 px-2.5 py-1">
              {readingTime} min
            </span>
            {brief?.generation_version && (
              <span className="rounded-full border border-border/70 px-2.5 py-1">
                {brief.generation_version}
              </span>
            )}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-11 w-full gap-2 sm:w-auto"
          disabled={isGenerating}
          onClick={onGenerate}
          aria-label="Generer ou recharger le brief du jour"
        >
          {isGenerating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          {brief ? "Recharger" : "Generer"}
        </Button>
      </div>
    </header>
  );
}
