"use client";

import { useState, useMemo } from "react";
import { Search, Send, ChevronDown, Sparkles } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  AGENT_SEQUENCE,
  getAgentConfig,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import {
  TREND_CATEGORY_OPTIONS,
  TREND_CATEGORY_SHORT_LABELS,
} from "@/lib/trend-categories";
import { cn } from "@/lib/utils";
import type { Trend, TrendCategory } from "@/types";

type CategoryFilter = "all" | TrendCategory;

interface TrendSelectorProps {
  trends: Trend[];
  onSendToAgent: (agentKey: StrategicAgentKey, selectedIds: string[]) => void;
}

export function TrendSelector({ trends, onSendToAgent }: TrendSelectorProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [showAll, setShowAll] = useState(false);

  const countByCategory = (cat: TrendCategory) =>
    trends.filter((t) => t.category === cat).length;

  const filteredTrends = useMemo(() => {
    let result = [...trends].sort(
      (a, b) =>
        new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime()
    );

    if (activeCategory !== "all") {
      result = result.filter((t) => t.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
      );
    }

    if (!showAll && result.length > 50) {
      result = result.slice(0, 50);
    }

    return result;
  }, [trends, activeCategory, searchQuery, showAll]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSend = (agentKey: StrategicAgentKey) => {
    onSendToAgent(agentKey, Array.from(selectedIds));
  };

  return (
    <div className="rounded-xl border border-border/40 bg-card/50 p-5">
      <div className="mb-4">
        <h3 className="flex items-center gap-2 font-heading text-base font-semibold">
          <Sparkles className="size-4 text-amber-500" />
          Tendances de la Veille
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Selectionnez les tendances a exploiter dans votre projet
        </p>
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Rechercher une tendance..."
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="mb-4">
        <Tabs
          value={activeCategory}
          onValueChange={(v) => setActiveCategory(v as CategoryFilter)}
        >
          <TabsList className="flex w-full flex-wrap">
            <TabsTrigger value="all">Toutes ({trends.length})</TabsTrigger>
            {TREND_CATEGORY_OPTIONS.map((category) => (
              <TabsTrigger key={category.value} value={category.value}>
                {category.shortLabel} ({countByCategory(category.value)})
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="max-h-[400px] space-y-2 overflow-y-auto pr-2">
        {filteredTrends.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
            <Search className="size-8 opacity-50" />
            <p className="text-sm">Aucune tendance trouvee</p>
          </div>
        ) : (
          filteredTrends.map((trend) => (
            <div
              key={trend.id}
              onClick={() => toggleSelect(trend.id)}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                selectedIds.has(trend.id)
                  ? "border-amber-500/50 bg-amber-500/5"
                  : "border-border/30 bg-muted/30 hover:border-amber-500/30"
              )}
            >
              <Checkbox
                checked={selectedIds.has(trend.id)}
                onCheckedChange={() => toggleSelect(trend.id)}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium">
                  {trend.title}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px]">
                    {TREND_CATEGORY_SHORT_LABELS[trend.category]}
                  </Badge>
                  {trend.score_pertinence > 0 && (
                    <Badge variant="outline" className="text-[10px]">
                      Pertinence {trend.score_pertinence}%
                    </Badge>
                  )}
                  {trend.france_score > 0 && (
                    <Badge variant="outline" className="text-[10px]">
                      France {trend.france_score}%
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(trend.detected_at), {
                    addSuffix: true,
                    locale: fr,
                  })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {trends.length > 50 && !showAll && (
        <div className="mt-3 flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAll(true)}
            className="gap-1"
          >
            Charger plus de tendances
            <ChevronDown className="size-3" />
          </Button>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-4">
        <p
          className={cn(
            "text-xs font-medium",
            selectedIds.size === 0 ? "text-muted-foreground" : "text-amber-500"
          )}
        >
          {selectedIds.size} tendance(s) selectionnee(s)
        </p>

        <div className="flex gap-2">
          <Button
            onClick={() => handleSend("consultant")}
            disabled={selectedIds.size === 0}
            className="gap-2 bg-amber-500 text-white hover:bg-amber-600"
          >
            <Send className="size-4" />
            Envoyer a Architecte d&apos;Idees
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  disabled={selectedIds.size === 0}
                  className="gap-1"
                >
                  Autre agent
                  <ChevronDown className="size-3" />
                </Button>
              }
            />
            <DropdownMenuContent>
              {AGENT_SEQUENCE.map((key) => {
                const config = getAgentConfig(key);
                if (!config) return null;
                return (
                  <DropdownMenuItem key={key} onClick={() => handleSend(key)}>
                    <span style={{ color: config.color }}>●</span>
                    <span className="ml-2">{config.label}</span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
