"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { categoryConfig, CircularGauge } from "@/components/trend-utils";
import type { Trend } from "@/types";

export function TrendCard({ trend }: { trend: Trend }) {
  const cat = categoryConfig[trend.category];

  return (
    <Link href={`/dashboard/trends/${trend.id}`} className="group/card block outline-none">
      <Card
        size="sm"
        className={cn(
          "h-full cursor-pointer border border-transparent transition-all duration-250",
          "hover:border-[hsl(var(--primary)/0.3)] hover:shadow-[0_0_24px_-4px_hsl(var(--primary)/0.12)]",
          "group-focus-visible/card:ring-2 group-focus-visible/card:ring-ring"
        )}
      >
        <CardHeader className="pb-0">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className={cn("gap-1 text-[10px] font-medium", cat.className)}
            >
              <span className={cn("size-1.5 rounded-full", cat.dot)} />
              {cat.label}
            </Badge>
            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground/50">
              {formatDistanceToNow(new Date(trend.detected_at), {
                addSuffix: true,
                locale: fr,
              })}
            </span>
          </div>
          <CardTitle className="mt-2 line-clamp-2 text-[15px] leading-snug tracking-tight transition-colors duration-200 group-hover/card:text-primary">
            {trend.title}
          </CardTitle>
        </CardHeader>

        <CardContent>
          <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
            {trend.summary}
          </p>
        </CardContent>

        <CardFooter className="gap-3">
          <CircularGauge score={trend.score_pertinence} label="Pertinence" />
          <div className="h-6 w-px bg-border" />
          <CircularGauge score={trend.france_score} label="🇫🇷 France" hint="Est-ce que ça va arriver chez nous ?" />
          <div className="flex-1" />
          <div className="flex items-center gap-1 overflow-hidden">
            {trend.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
              >
                {tag}
              </span>
            ))}
            {trend.tags.length > 2 && (
              <span className="text-[10px] text-muted-foreground/40">
                +{trend.tags.length - 2}
              </span>
            )}
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
