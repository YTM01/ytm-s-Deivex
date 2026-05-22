"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Source } from "@/types";

type DeleteSourceDialogProps = {
  source: Source | null;
  open: boolean;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function DeleteSourceDialog({
  source,
  open,
  isDeleting,
  onOpenChange,
  onConfirm,
}: DeleteSourceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!isDeleting}>
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" />
          </div>
          <DialogTitle>Supprimer la source ?</DialogTitle>
          <DialogDescription>
            Cette action supprimera définitivement{" "}
            <span className="font-medium text-foreground">
              {source?.name ?? "cette source"}
            </span>
            . Elle ne sera plus utilisée par les prochains runs de veille.
          </DialogDescription>
        </DialogHeader>

        {source && (
          <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
            <p className="text-sm font-medium">{source.name}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {source.url}
            </p>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={onConfirm}
            className="gap-2"
          >
            {isDeleting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
            {isDeleting ? "Suppression..." : "Supprimer définitivement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
