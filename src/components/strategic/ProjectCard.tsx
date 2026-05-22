"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronRight, Bot, Clock } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

const STATUS_CONFIG = {
  draft: {
    label: "Brouillon",
    dot: "bg-muted-foreground",
    badge: "bg-muted/80 text-muted-foreground",
  },
  active: {
    label: "En cours",
    dot: "bg-amber-500",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  },
  completed: {
    label: "Terminé",
    dot: "bg-emerald-500",
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  },
} as const;

function getMaturityColor(score: number): string {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-orange-500";
}

interface ProjectCardProps {
  project: Project;
  agentsUsed?: number;
}

export function ProjectCard({ project, agentsUsed = 0 }: ProjectCardProps) {
  const status = STATUS_CONFIG[project.status] ?? STATUS_CONFIG.draft;
  const maturityPercent = Math.min(project.maturity_score, 100);
  const maturityColor = getMaturityColor(maturityPercent);

  return (
    <Link href={`/dashboard/strategic/${project.id}`}>
      <Card
        className={cn(
          "group h-full cursor-pointer border-border/40 bg-card/80 transition-all duration-300",
          "hover:border-amber-500/50 hover:bg-card hover:shadow-[0_0_30px_-8px_hsl(38_92%_50%/0.15)]",
        )}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="line-clamp-1 font-heading text-lg leading-tight">
              {project.name}
            </CardTitle>
            <Badge
              variant="outline"
              className={cn(
                "shrink-0 gap-1.5 border text-[10px] font-medium",
                status.badge,
              )}
            >
              <span className={cn("size-1.5 rounded-full", status.dot)} />
              {status.label}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pb-4">
          {project.description ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {project.description}
            </p>
          ) : (
            <p className="text-sm italic text-muted-foreground/40">
              Aucune description
            </p>
          )}

          {/* Sector + audience badges */}
          <div className="flex flex-wrap gap-1.5">
            {project.sector && (
              <Badge
                variant="outline"
                className="border-border/50 text-[10px] text-muted-foreground"
              >
                {project.sector}
              </Badge>
            )}
            {project.target_audience && (
              <Badge
                variant="outline"
                className="border-border/50 text-[10px] text-muted-foreground"
              >
                {project.target_audience}
              </Badge>
            )}
          </div>

          {/* Maturity bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Maturité</span>
              <span className="font-mono font-medium tabular-nums text-foreground/80">
                {maturityPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/50">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700 ease-out",
                  maturityColor,
                )}
                style={{ width: `${maturityPercent}%` }}
              />
            </div>
          </div>
        </CardContent>

        <CardFooter className="justify-between border-t border-border/30 pt-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Bot className="size-3 text-amber-500/70" />
              {agentsUsed}/7 agents
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              {formatDistanceToNow(new Date(project.updated_at), {
                addSuffix: true,
                locale: fr,
              })}
            </span>
          </div>
          <ChevronRight className="size-4 text-muted-foreground/40 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-amber-500" />
        </CardFooter>
      </Card>
    </Link>
  );
}
