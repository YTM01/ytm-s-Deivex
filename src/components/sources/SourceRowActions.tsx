"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Source } from "@/types";

type SourceRowActionsProps = {
  source: Source;
  disabled?: boolean;
  onDelete: (source: Source) => void;
};

export function SourceRowActions({
  source,
  disabled,
  onDelete,
}: SourceRowActionsProps) {
  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Supprimer la source ${source.name}`}
        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20"
        disabled={disabled}
        onClick={() => onDelete(source)}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}
