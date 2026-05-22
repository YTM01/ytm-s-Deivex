"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  getAgentConfig,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import type { ProjectDeliverable } from "@/types";

const TYPE_LABELS: Record<string, string> = {
  report: "Rapport",
  canvas: "Canvas",
  calendar: "Calendrier",
  matrix: "Matrice",
  brief: "Brief",
};

interface DeliverableCardProps {
  deliverable: ProjectDeliverable;
}

export function DeliverableCard({ deliverable }: DeliverableCardProps) {
  const [open, setOpen] = useState(false);
  const config = getAgentConfig(deliverable.agent_type as StrategicAgentKey);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group flex w-full flex-col rounded-lg border border-border/40 bg-card/50 p-4 text-left transition-all duration-200",
          "hover:border-amber-500/30 hover:bg-card/80",
        )}
      >
        <h3 className="line-clamp-1 text-sm font-semibold">
          {deliverable.title}
        </h3>

        <div className="mt-1.5 flex items-center gap-3 text-xs">
          {config && (
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block size-2 rounded-full"
                style={{ backgroundColor: config.color }}
              />
              <span className="text-muted-foreground">{config.label}</span>
            </span>
          )}
          <Badge variant="outline" className="text-[10px]">
            {TYPE_LABELS[deliverable.type] ?? deliverable.type}
          </Badge>
        </div>

        <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
          {deliverable.content}
        </p>

        <div className="mt-3 flex items-center gap-1 text-[10px] text-muted-foreground/70">
          <Clock className="size-3" />
          {formatDistanceToNow(new Date(deliverable.created_at), {
            addSuffix: true,
            locale: fr,
          })}
        </div>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading">
              {config && (
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ backgroundColor: config.color }}
                />
              )}
              {deliverable.title}
            </DialogTitle>
            <div className="flex items-center gap-2 pt-1">
              {config && (
                <Badge
                  variant="outline"
                  className="text-[10px]"
                  style={{
                    borderColor: `${config.color}50`,
                    color: config.color,
                  }}
                >
                  {config.label}
                </Badge>
              )}
              <Badge variant="outline" className="text-[10px]">
                {TYPE_LABELS[deliverable.type] ?? deliverable.type}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                {formatDistanceToNow(new Date(deliverable.created_at), {
                  addSuffix: true,
                  locale: fr,
                })}
              </span>
            </div>
          </DialogHeader>

          <div className="prose prose-sm prose-invert max-w-none pt-4">
            <Markdown>{deliverable.content}</Markdown>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
