"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Loader2, PlusCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  useCreateProjectSourceLink,
  useProjects,
} from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type {
  ProjectSourceLinkType,
  ProjectSourceType,
} from "@/types";

type AddToProjectButtonProps = {
  sourceType: ProjectSourceType;
  sourceId: string;
  sourceTitle?: string;
  linkType?: ProjectSourceLinkType;
  className?: string;
};

export function AddToProjectButton({
  sourceType,
  sourceId,
  sourceTitle,
  linkType = "source",
  className,
}: AddToProjectButtonProps) {
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const projectsQuery = useProjects();
  const createLink = useCreateProjectSourceLink();

  const projects = useMemo(
    () => (projectsQuery.data ?? []).filter((project) => project.status !== "completed"),
    [projectsQuery.data],
  );

  const selectedProjectId = projectId || projects[0]?.id || "";

  const handleLink = () => {
    if (!selectedProjectId) {
      toast.error("Creez d'abord un projet strategique");
      return;
    }

    createLink.mutate(
      {
        project_id: selectedProjectId,
        source_type: sourceType,
        source_id: sourceId,
        link_type: linkType,
        metadata: {
          source_title: sourceTitle ?? null,
          added_from: "strategy-workspace-button",
        },
      },
      {
        onSuccess: () => {
          toast.success("Ajoute au Strategy Workspace");
          setOpen(false);
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <div className={cn("relative inline-flex", className)}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2"
        aria-expanded={open}
        aria-controls={`add-to-project-${sourceId}`}
        onClick={() => setOpen((current) => !current)}
      >
        <BriefcaseBusiness className="size-4" />
        Ajouter au projet
      </Button>

      {open && (
        <div
          id={`add-to-project-${sourceId}`}
          className="absolute right-0 top-10 z-30 w-72 rounded-lg border border-border bg-popover p-3 shadow-xl"
        >
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-foreground">
                Lier au Strategy Workspace
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cree un lien read-only vers un projet strategique.
              </p>
            </div>

            {projectsQuery.isLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Chargement des projets...
              </div>
            ) : projects.length === 0 ? (
              <div className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
                Aucun projet disponible.
                <Link
                  href="/dashboard/strategic"
                  className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <PlusCircle className="size-3.5" />
                  Creer un projet
                </Link>
              </div>
            ) : (
              <>
                <label
                  htmlFor={`project-select-${sourceId}`}
                  className="text-xs font-medium text-muted-foreground"
                >
                  Projet
                </label>
                <select
                  id={`project-select-${sourceId}`}
                  value={selectedProjectId}
                  onChange={(event) => setProjectId(event.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  className="w-full gap-2"
                  disabled={createLink.isPending}
                  onClick={handleLink}
                >
                  {createLink.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <PlusCircle className="size-4" />
                  )}
                  Lier la source
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
