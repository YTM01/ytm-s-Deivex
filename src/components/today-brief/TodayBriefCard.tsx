"use client";

import Link from "next/link";
import { Archive, Bookmark, ExternalLink, Flame } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DailyBriefActionType, DailyBriefItem } from "@/types";

export function TodayBriefCard({
  item,
  isPending,
  onAction,
}: {
  item: DailyBriefItem;
  isPending: boolean;
  onAction: (itemId: string, actionType: DailyBriefActionType) => void;
}) {
  const isSaved = item.user_actions.includes("saved");
  const isArchived = item.user_actions.includes("archived");

  return (
    <article
      className={cn(
        "rounded-lg border border-border/70 bg-card/80 p-4 shadow-sm transition-colors sm:p-5",
        isArchived && "opacity-60"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Flame className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Signal {item.position}
            </p>
            <h2 className="mt-1 line-clamp-2 font-heading text-lg font-semibold leading-6 text-foreground">
              {item.title}
            </h2>
          </div>
        </div>

        <Badge variant="outline" className="shrink-0">
          {item.score}/100
        </Badge>
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">
        {item.summary}
      </p>

      <div className="mt-4 rounded-lg border border-border/70 bg-background/50 p-3">
        <p className="text-sm leading-6 text-foreground">{item.why_it_matters}</p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          variant={isSaved ? "secondary" : "outline"}
          className="h-11 gap-2"
          disabled={isPending || isSaved}
          onClick={() => onAction(item.id, "saved")}
          aria-label={`Sauvegarder ${item.title}`}
        >
          <Bookmark className="size-4" />
          {isSaved ? "Sauve" : "Sauver"}
        </Button>

        <Button
          type="button"
          variant={isArchived ? "secondary" : "outline"}
          className="h-11 gap-2"
          disabled={isPending || isArchived}
          onClick={() => onAction(item.id, "archived")}
          aria-label={`Archiver ${item.title}`}
        >
          <Archive className="size-4" />
          {isArchived ? "Archive" : "Archiver"}
        </Button>

        <Link
          href={`/dashboard/trends/${item.trend_id}`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "col-span-2 h-11 gap-2 sm:col-span-1"
          )}
          aria-label={`Ouvrir la tendance ${item.title}`}
        >
          <ExternalLink className="size-4" />
          Ouvrir
        </Link>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        {item.quick_action_label}
      </p>
    </article>
  );
}
