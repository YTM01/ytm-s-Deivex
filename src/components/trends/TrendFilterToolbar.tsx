"use client";

import { CategoryFilterDropdown } from "./CategoryFilterDropdown";
import { SortDropdown } from "./SortDropdown";
import type { Trend } from "@/types";
import type { TrendCategoryFilter, TrendSortOption } from "./useTrendFilters";

interface TrendFilterToolbarProps {
  trends: Trend[];
  visibleCount: number;
  category: TrendCategoryFilter;
  sort: TrendSortOption;
  onCategoryChange: (value: TrendCategoryFilter) => void;
  onSortChange: (value: TrendSortOption) => void;
}

export function TrendFilterToolbar({
  trends,
  visibleCount,
  category,
  sort,
  onCategoryChange,
  onSortChange,
}: TrendFilterToolbarProps) {
  const totalCount = trends.length;
  const isFiltered = category !== "all";

  return (
    <div className="flex flex-col gap-3 border-y border-border/50 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium tabular-nums text-foreground">
          {visibleCount} tendance{visibleCount > 1 ? "s" : ""}
          {isFiltered && (
            <span className="text-muted-foreground"> sur {totalCount}</span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          Filtrez le flux sans perdre d&apos;espace dans le dashboard.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:w-auto sm:justify-end">
        <CategoryFilterDropdown
          trends={trends}
          value={category}
          onChange={onCategoryChange}
          className="w-full sm:w-64"
        />
        <SortDropdown
          value={sort}
          onChange={onSortChange}
          className="w-full sm:w-52"
        />
      </div>
    </div>
  );
}
