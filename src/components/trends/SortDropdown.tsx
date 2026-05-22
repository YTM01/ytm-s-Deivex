"use client";

import { ArrowDownUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  TREND_SORT_OPTIONS,
  type TrendSortOption,
} from "./useTrendFilters";

interface SortDropdownProps {
  value: TrendSortOption;
  onChange: (value: TrendSortOption) => void;
  className?: string;
}

export function SortDropdown({ value, onChange, className }: SortDropdownProps) {
  const activeLabel =
    TREND_SORT_OPTIONS.find((option) => option.value === value)?.label ??
    "Plus recentes";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            aria-label="Trier les tendances"
            className={cn(
              "min-w-0 justify-between border-border/70 bg-background/70 px-3 shadow-xs",
              "hover:border-primary/30 hover:bg-muted/70",
              value !== "recent" && "border-primary/40 bg-primary/5",
              className
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <ArrowDownUp className="size-4 text-muted-foreground" />
              <span className="truncate">{activeLabel}</span>
            </span>
            <ChevronDown className="ml-2 size-4 text-muted-foreground" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuLabel className="px-2 py-1.5">
          Trier par
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => onChange(next as TrendSortOption)}
        >
          {TREND_SORT_OPTIONS.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="min-h-11 items-start py-2"
            >
              <span className="flex min-w-0 flex-1 flex-col pr-5">
                <span>{option.label}</span>
                <span className="text-[11px] leading-snug text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
