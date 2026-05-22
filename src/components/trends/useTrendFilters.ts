"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { TREND_CATEGORY_VALUES } from "@/lib/trend-categories";
import type { Trend, TrendCategory } from "@/types";

export type TrendCategoryFilter = "all" | TrendCategory;
export type TrendSortOption = "recent" | "oldest" | "relevance";

export const TREND_SORT_OPTIONS: Array<{
  value: TrendSortOption;
  label: string;
  description: string;
}> = [
  {
    value: "recent",
    label: "Plus recentes",
    description: "Dernieres tendances detectees",
  },
  {
    value: "oldest",
    label: "Plus anciennes",
    description: "Historique des signaux detectes",
  },
  {
    value: "relevance",
    label: "Plus pertinentes",
    description: "Score de pertinence le plus eleve",
  },
];

function isTrendCategory(value: string | null): value is TrendCategory {
  return TREND_CATEGORY_VALUES.includes(value as TrendCategory);
}

function isTrendSort(value: string | null): value is TrendSortOption {
  return TREND_SORT_OPTIONS.some((option) => option.value === value);
}

export function getCategoryCounts(
  trends: Trend[]
): Record<TrendCategory, number> {
  const counts = Object.fromEntries(
    TREND_CATEGORY_VALUES.map((category) => [category, 0])
  ) as Record<TrendCategory, number>;

  for (const trend of trends) {
    counts[trend.category] += 1;
  }

  return counts;
}

export function filterAndSortTrends(
  trends: Trend[],
  category: TrendCategoryFilter,
  sort: TrendSortOption
): Trend[] {
  const filtered =
    category === "all"
      ? [...trends]
      : trends.filter((trend) => trend.category === category);

  return filtered.sort((a, b) => {
    if (sort === "oldest") {
      return (
        new Date(a.detected_at).getTime() - new Date(b.detected_at).getTime()
      );
    }

    if (sort === "relevance") {
      return b.score_pertinence - a.score_pertinence;
    }

    return new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime();
  });
}

export function useTrendFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawCategory = searchParams.get("category");
  const rawSort = searchParams.get("sort");

  const category: TrendCategoryFilter = isTrendCategory(rawCategory)
    ? rawCategory
    : "all";
  const sort: TrendSortOption = isTrendSort(rawSort) ? rawSort : "recent";

  const updateParam = (
    key: "category" | "sort",
    value: TrendCategoryFilter | TrendSortOption
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    const isDefault =
      (key === "category" && value === "all") ||
      (key === "sort" && value === "recent");

    if (isDefault) {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  return {
    category,
    sort,
    setCategory: (value: TrendCategoryFilter) =>
      updateParam("category", value),
    setSort: (value: TrendSortOption) => updateParam("sort", value),
  };
}
