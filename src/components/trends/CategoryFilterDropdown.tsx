"use client";

import { ChevronDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { categoryConfig } from "@/components/trend-utils";
import {
  TREND_CATEGORY_LABELS,
  TREND_CATEGORY_OPTIONS,
} from "@/lib/trend-categories";
import { cn } from "@/lib/utils";
import type { Trend, TrendCategory } from "@/types";
import { getCategoryCounts, type TrendCategoryFilter } from "./useTrendFilters";

interface CategoryFilterDropdownProps {
  trends: Trend[];
  value: TrendCategoryFilter;
  onChange: (value: TrendCategoryFilter) => void;
  className?: string;
}

export function CategoryFilterDropdown({
  trends,
  value,
  onChange,
  className,
}: CategoryFilterDropdownProps) {
  const counts = getCategoryCounts(trends);
  const activeLabel =
    value === "all" ? "Toutes" : TREND_CATEGORY_LABELS[value];
  const activeCount =
    value === "all" ? trends.length : counts[value as TrendCategory];
  const isFiltered = value !== "all";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            aria-label="Filtrer par categorie"
            className={cn(
              "min-w-0 justify-between border-border/70 bg-background/70 px-3 shadow-xs",
              "hover:border-primary/30 hover:bg-muted/70",
              isFiltered && "border-primary/40 bg-primary/5 text-foreground",
              className
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Filter className="size-4 text-muted-foreground" />
              <span className="truncate">{activeLabel}</span>
            </span>
            <span className="ml-2 flex items-center gap-1.5">
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                {activeCount}
              </span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-72 p-1.5">
        <DropdownMenuLabel className="px-2 py-1.5">
          Categorie
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => onChange(next as TrendCategoryFilter)}
        >
          <DropdownMenuRadioItem value="all" className="min-h-10 py-2">
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="size-1.5 rounded-full bg-muted-foreground/60" />
              <span className="truncate">Toutes les categories</span>
            </span>
            <span className="ml-auto mr-5 rounded-md bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
              {trends.length}
            </span>
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {TREND_CATEGORY_OPTIONS.map((category) => (
            <DropdownMenuRadioItem
              key={category.value}
              value={category.value}
              className="min-h-10 py-2"
            >
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    categoryConfig[category.value].dot
                  )}
                />
                <span className="truncate">{category.label}</span>
              </span>
              <span className="ml-auto mr-5 rounded-md bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                {counts[category.value]}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
