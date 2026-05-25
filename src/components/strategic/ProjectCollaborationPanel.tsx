"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Archive,
  CheckCircle2,
  ClipboardList,
  Link as LinkIcon,
  Loader2,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  useArchiveProjectAssignment,
  useArchiveProjectComment,
  useArchiveProjectSourceLink,
  useCreateProjectAssignment,
  useCreateProjectComment,
  useProjectAssignments,
  useProjectComments,
  useProjectLinks,
  useUpdateProjectAssignment,
} from "@/lib/hooks";
import type {
  ProjectAssignment,
  ProjectAssignmentPriority,
  ProjectAssignmentStatus,
  ProjectCommentType,
  ProjectSourceLink,
} from "@/types";

type ProjectCollaborationPanelProps = {
  projectId: string;
};

const COMMENT_TYPES: Array<{ value: ProjectCommentType; label: string }> = [
  { value: "note", label: "Note" },
  { value: "decision", label: "Decision" },
  { value: "risk", label: "Risque" },
  { value: "next_step", label: "Next step" },
  { value: "feedback", label: "Feedback" },
];

const ASSIGNMENT_STATUSES: Array<{
  value: ProjectAssignmentStatus;
  label: string;
}> = [
  { value: "todo", label: "A faire" },
  { value: "in_progress", label: "En cours" },
  { value: "done", label: "Terminee" },
  { value: "blocked", label: "Bloquee" },
];

const ASSIGNMENT_PRIORITIES: Array<{
  value: ProjectAssignmentPriority;
  label: string;
}> = [
  { value: "low", label: "Basse" },
  { value: "medium", label: "Moyenne" },
  { value: "high", label: "Haute" },
];

export function ProjectCollaborationPanel({
  projectId,
}: ProjectCollaborationPanelProps) {
  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <ProjectSources projectId={projectId} />
      <div className="grid gap-4">
        <ProjectComments projectId={projectId} />
        <ProjectAssignments projectId={projectId} />
      </div>
    </section>
  );
}

function ProjectSources({ projectId }: ProjectCollaborationPanelProps) {
  const linksQuery = useProjectLinks(projectId);
  const archiveLink = useArchiveProjectSourceLink(projectId);
  const links = linksQuery.data ?? [];

  const handleArchive = (link: ProjectSourceLink) => {
    archiveLink.mutate(link.id, {
      onSuccess: () => toast.success("Source retiree du projet"),
      onError: (error) => toast.error(error.message),
    });
  };

  return (
    <div className="rounded-xl border border-border/40 bg-card/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">Sources liees</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Trends et opportunites rattachees au projet.
          </p>
        </div>
        <Badge variant="outline">{links.length}</Badge>
      </div>

      <div className="mt-4 space-y-2">
        {linksQuery.isLoading ? (
          <LoadingRow label="Chargement des sources..." />
        ) : links.length === 0 ? (
          <EmptyRow
            icon={<LinkIcon className="size-4" />}
            label="Aucune source liee pour le moment."
          />
        ) : (
          links.map((link) => (
            <div
              key={link.id}
              className="rounded-lg border border-border/50 bg-background/50 p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{link.source_type}</Badge>
                    <Badge variant="outline">{link.link_type}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-medium text-foreground">
                    {readSnapshotTitle(link)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Liee{" "}
                    {formatDistanceToNow(new Date(link.linked_at), {
                      addSuffix: true,
                      locale: fr,
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Retirer la source"
                  disabled={archiveLink.isPending}
                  onClick={() => handleArchive(link)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ProjectComments({ projectId }: ProjectCollaborationPanelProps) {
  const [body, setBody] = useState("");
  const [commentType, setCommentType] = useState<ProjectCommentType>("note");
  const commentsQuery = useProjectComments(projectId);
  const createComment = useCreateProjectComment();
  const archiveComment = useArchiveProjectComment(projectId);
  const comments = commentsQuery.data ?? [];

  const submit = () => {
    const value = body.trim();
    if (!value) return;

    createComment.mutate(
      {
        project_id: projectId,
        body: value,
        comment_type: commentType,
      },
      {
        onSuccess: () => {
          setBody("");
          toast.success("Commentaire ajoute");
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <div className="rounded-xl border border-border/40 bg-card/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">Commentaires</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Notes, decisions, risques et prochaines etapes.
          </p>
        </div>
        <Badge variant="outline">{comments.length}</Badge>
      </div>

      <div className="mt-4 space-y-2">
        <div className="grid gap-2 sm:grid-cols-[140px_1fr_auto]">
          <select
            value={commentType}
            onChange={(event) =>
              setCommentType(event.target.value as ProjectCommentType)
            }
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Type de commentaire"
          >
            {COMMENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Ajouter une note de decision..."
            className="min-h-9"
          />
          <Button
            type="button"
            className="gap-2"
            disabled={createComment.isPending || body.trim().length === 0}
            onClick={submit}
          >
            {createComment.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Ajouter
          </Button>
        </div>

        {commentsQuery.isLoading ? (
          <LoadingRow label="Chargement des commentaires..." />
        ) : comments.length === 0 ? (
          <EmptyRow
            icon={<MessageSquare className="size-4" />}
            label="Aucun commentaire."
          />
        ) : (
          comments.slice(0, 5).map((comment) => (
            <div
              key={comment.id}
              className="rounded-lg border border-border/50 bg-background/50 p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge variant="outline">{comment.comment_type}</Badge>
                  <p className="mt-2 text-sm text-foreground">{comment.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(comment.created_at), {
                      addSuffix: true,
                      locale: fr,
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Archiver le commentaire"
                  disabled={archiveComment.isPending}
                  onClick={() =>
                    archiveComment.mutate(comment.id, {
                      onSuccess: () => toast.success("Commentaire archive"),
                      onError: (error) => toast.error(error.message),
                    })
                  }
                >
                  <Archive className="size-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ProjectAssignments({ projectId }: ProjectCollaborationPanelProps) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<ProjectAssignmentPriority>("medium");
  const assignmentsQuery = useProjectAssignments(projectId);
  const createAssignment = useCreateProjectAssignment();
  const updateAssignment = useUpdateProjectAssignment(projectId);
  const archiveAssignment = useArchiveProjectAssignment(projectId);
  const assignments = assignmentsQuery.data ?? [];

  const submit = () => {
    const value = title.trim();
    if (!value) return;

    createAssignment.mutate(
      {
        project_id: projectId,
        title: value,
        priority,
      },
      {
        onSuccess: () => {
          setTitle("");
          toast.success("Action creee");
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  const markDone = (assignment: ProjectAssignment) => {
    updateAssignment.mutate(
      { id: assignment.id, status: "done" },
      {
        onSuccess: () => toast.success("Action terminee"),
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <div className="rounded-xl border border-border/40 bg-card/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">Actions</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Assignations simples pour transformer la veille en execution.
          </p>
        </div>
        <Badge variant="outline">{assignments.length}</Badge>
      </div>

      <div className="mt-4 space-y-2">
        <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto]">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Nouvelle action..."
          />
          <select
            value={priority}
            onChange={(event) =>
              setPriority(event.target.value as ProjectAssignmentPriority)
            }
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Priorite"
          >
            {ASSIGNMENT_PRIORITIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            type="button"
            className="gap-2"
            disabled={createAssignment.isPending || title.trim().length === 0}
            onClick={submit}
          >
            {createAssignment.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Ajouter
          </Button>
        </div>

        {assignmentsQuery.isLoading ? (
          <LoadingRow label="Chargement des actions..." />
        ) : assignments.length === 0 ? (
          <EmptyRow
            icon={<ClipboardList className="size-4" />}
            label="Aucune action."
          />
        ) : (
          assignments.slice(0, 5).map((assignment) => (
            <div
              key={assignment.id}
              className="rounded-lg border border-border/50 bg-background/50 p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusVariant(assignment.status)}>
                      {statusLabel(assignment.status)}
                    </Badge>
                    <Badge variant="outline">{assignment.priority}</Badge>
                  </div>
                  <p className="mt-2 text-sm font-medium text-foreground">
                    {assignment.title}
                  </p>
                </div>
                <div className="flex gap-1">
                  {assignment.status !== "done" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Marquer comme terminee"
                      disabled={updateAssignment.isPending}
                      onClick={() => markDone(assignment)}
                    >
                      <CheckCircle2 className="size-4" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Archiver l'action"
                    disabled={archiveAssignment.isPending}
                    onClick={() =>
                      archiveAssignment.mutate(assignment.id, {
                        onSuccess: () => toast.success("Action archivee"),
                        onError: (error) => toast.error(error.message),
                      })
                    }
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function LoadingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-background/50 p-3 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      {label}
    </div>
  );
}

function EmptyRow({
  icon,
  label,
}: {
  icon: ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-dashed border-border/70 bg-background/30 p-3 text-sm text-muted-foreground">
      {icon}
      {label}
    </div>
  );
}

function readSnapshotTitle(link: ProjectSourceLink) {
  const title = link.source_snapshot.title;
  return typeof title === "string" ? title : `${link.source_type} ${link.source_id}`;
}

function statusLabel(status: ProjectAssignmentStatus) {
  return ASSIGNMENT_STATUSES.find((option) => option.value === status)?.label ?? status;
}

function statusVariant(status: ProjectAssignmentStatus) {
  return status === "done" ? "secondary" : "outline";
}
