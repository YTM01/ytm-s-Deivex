"use client";

import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  useDailyBriefAction,
  useGenerateTodayBrief,
  useTodayBrief,
} from "@/lib/hooks";
import type { DailyBriefActionType } from "@/types";
import { TodayBriefCard } from "./TodayBriefCard";
import { TodayBriefEmptyState } from "./TodayBriefEmptyState";
import { TodayBriefHeader } from "./TodayBriefHeader";
import { TodayBriefSkeleton } from "./TodayBriefSkeleton";

export function TodayBriefPage() {
  const briefQuery = useTodayBrief();
  const generateBrief = useGenerateTodayBrief();
  const dailyBriefAction = useDailyBriefAction();

  const handleGenerate = () => {
    generateBrief.mutate(undefined, {
      onSuccess: () => {
        toast.success("Brief du jour pret");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    });
  };

  const handleAction = (itemId: string, actionType: DailyBriefActionType) => {
    dailyBriefAction.mutate(
      {
        daily_brief_item_id: itemId,
        action_type: actionType,
      },
      {
        onSuccess: () => {
          toast.success(actionType === "saved" ? "Signal sauvegarde" : "Signal archive");
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  if (briefQuery.isLoading) {
    return <TodayBriefSkeleton />;
  }

  if (briefQuery.isError) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6 lg:py-6">
        <section className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 text-destructive" />
            <div className="min-w-0 flex-1">
              <h1 className="font-heading text-lg font-semibold text-foreground">
                Brief indisponible
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {briefQuery.error.message}
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4 h-11"
                onClick={() => briefQuery.refetch()}
              >
                Reessayer
              </Button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const brief = briefQuery.data ?? null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6 lg:py-6">
      <TodayBriefHeader
        brief={brief}
        isGenerating={generateBrief.isPending}
        onGenerate={handleGenerate}
      />

      {!brief || brief.items.length === 0 ? (
        <TodayBriefEmptyState
          isGenerating={generateBrief.isPending}
          onGenerate={handleGenerate}
        />
      ) : (
        <section className="flex flex-col gap-3 sm:gap-4">
          {brief.items.map((item) => (
            <TodayBriefCard
              key={item.id}
              item={item}
              isPending={dailyBriefAction.isPending}
              onAction={handleAction}
            />
          ))}
        </section>
      )}
    </main>
  );
}
