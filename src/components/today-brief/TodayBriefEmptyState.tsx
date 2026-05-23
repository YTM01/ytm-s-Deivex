import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

export function TodayBriefEmptyState({
  isGenerating,
  onGenerate,
}: {
  isGenerating: boolean;
  onGenerate: () => void;
}) {
  return (
    <section className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/60 p-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Sparkles className="size-5" />
      </div>
      <h2 className="mt-5 font-heading text-xl font-semibold text-foreground">
        Aucun brief genere
      </h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        Lancez la selection du jour depuis les tendances existantes.
      </p>
      <Button
        type="button"
        className="mt-6 h-11 w-full max-w-xs"
        disabled={isGenerating}
        onClick={onGenerate}
      >
        Generer le brief
      </Button>
    </section>
  );
}
