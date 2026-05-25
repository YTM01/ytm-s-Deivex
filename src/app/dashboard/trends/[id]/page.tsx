"use client";

import { use, useMemo } from "react";
import Link from "next/link";
import { marked } from "marked";
import { formatDistanceToNow, format } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowLeft, ExternalLink, Calendar, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { categoryConfig, CircularGauge } from "@/components/trend-utils";
import { AddToProjectButton } from "@/components/strategic/AddToProjectButton";
import { useTrend } from "@/lib/hooks";

export default function TrendDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: trend, isLoading, error } = useTrend(id);
  const fullAnalysis = trend?.full_analysis;

  const analysisHtml = useMemo(() => {
    if (!fullAnalysis) return null;
    return marked.parse(fullAnalysis) as string;
  }, [fullAnalysis]);

  // ─── Loading ───
  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-10 w-3/4" />
        <div className="flex gap-6">
          <Skeleton className="h-14 w-36" />
          <Skeleton className="h-14 w-36" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // ─── Error / Not found ───
  if (error || !trend) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12">
        <p className="text-muted-foreground">
          {error ? `Erreur : ${error.message}` : "Tendance introuvable"}
        </p>
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 size-4" />
            Retour au dashboard
          </Link>
        </Button>
      </div>
    );
  }

  const cat = categoryConfig[trend.category];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      {/* ─── Back button ─── */}
      <Button
        variant="ghost"
        size="sm"
        className="w-fit gap-1.5"
        asChild
      >
        <Link href="/dashboard">
          <ArrowLeft className="size-4" />
          Dashboard
        </Link>
      </Button>

      {/* ─── Header ─── */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn("gap-1 text-xs font-medium", cat.className)}
          >
            <span className={cn("size-1.5 rounded-full", cat.dot)} />
            {cat.label}
          </Badge>

          <Badge variant="secondary" className="gap-1 text-[10px]">
            <Calendar className="size-3" />
            {format(new Date(trend.detected_at), "d MMM yyyy", { locale: fr })}
          </Badge>

          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(trend.detected_at), {
              addSuffix: true,
              locale: fr,
            })}
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight">
            {trend.title}
          </h1>
          <AddToProjectButton
            sourceType="trend"
            sourceId={trend.id}
            sourceTitle={trend.title}
            className="sm:shrink-0"
          />
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground">
          {trend.summary}
        </p>
      </div>

      {/* ─── Scores ─── */}
      <div className="flex items-center gap-6 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <CircularGauge
          score={trend.score_pertinence}
          label="Pertinence"
          size="lg"
        />
        <Separator orientation="vertical" className="h-10" />
        <CircularGauge
          score={trend.france_score}
          label="🇫🇷 France"
          hint="Est-ce que ça va arriver chez nous ?"
          size="lg"
        />
      </div>

      {/* ─── Analyse complète ─── */}
      {analysisHtml && (
        <Card>
          <CardHeader>
            <CardTitle>Analyse complète</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="prose prose-sm prose-invert max-w-none text-muted-foreground [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_strong]:text-foreground [&_a]:text-primary [&_a:hover]:underline [&_li]:marker:text-muted-foreground/40"
              dangerouslySetInnerHTML={{ __html: analysisHtml }}
            />
          </CardContent>
        </Card>
      )}

      {/* ─── Sources ─── */}
      {trend.sources.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {trend.sources.map((source, i) => (
                <li key={i} className="flex items-start gap-3">
                  <ExternalLink className="mt-0.5 size-4 shrink-0 text-muted-foreground/40" />
                  <div className="flex min-w-0 flex-col">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate text-sm text-primary hover:underline"
                    >
                      {source.title}
                    </a>
                    <span className="text-xs text-muted-foreground">
                      {source.source_name}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* ─── Tags ─── */}
      {trend.tags.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="size-4" />
              Tags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {trend.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
