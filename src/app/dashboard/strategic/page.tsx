"use client";

import { Plus, Lightbulb, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjects } from "@/lib/hooks";
import { ProjectCard } from "@/components/strategic/ProjectCard";
import { CreateProjectDialog } from "@/components/strategic/CreateProjectDialog";

export default function StrategicPage() {
  const { data: projects, isLoading } = useProjects();

  return (
    <div className="flex flex-1 flex-col p-6">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Espace Stratégique
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Transformez les tendances en avantage concurrentiel
          </p>
        </div>

        <CreateProjectDialog>
          <Button className="gap-2 bg-amber-500 text-white shadow-[0_0_20px_-4px_hsl(38_92%_50%/0.3)] hover:bg-amber-600">
            <Plus className="size-4" />
            <span>Créer un projet</span>
          </Button>
        </CreateProjectDialog>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="space-y-4 rounded-xl border border-border/40 bg-card/50 p-5"
            >
              <div className="flex items-start justify-between">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <div className="space-y-1.5 pt-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
              <div className="flex justify-between border-t border-border/30 pt-3">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : !projects || projects.length === 0 ? (
        /* Empty state */
        <div className="flex flex-1 items-center justify-center">
          <div className="flex max-w-md flex-col items-center text-center">
            <div className="mb-6 flex size-20 items-center justify-center rounded-2xl bg-amber-500/10">
              <Lightbulb className="size-10 text-amber-500" />
            </div>

            <h2 className="font-heading text-xl font-semibold">
              Aucun projet pour le moment
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Créez votre premier projet stratégique et laissez 7 agents
              spécialisés transformer votre idée en plan d'action concret.
            </p>

            <CreateProjectDialog>
              <Button
                size="lg"
                className="mt-6 gap-2 bg-amber-500 text-white shadow-[0_0_24px_-4px_hsl(38_92%_50%/0.3)] hover:bg-amber-600"
              >
                Créer mon premier projet
                <ArrowRight className="size-4" />
              </Button>
            </CreateProjectDialog>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
