"use client";

import { useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Eye, Inbox, Loader2, RotateCw, Send, TriangleAlert } from "lucide-react";
import { marked } from "marked";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { NewsletterRecipientsManager } from "@/components/newsletters/NewsletterRecipientsManager";
import { cn } from "@/lib/utils";
import {
  useNewsletterEmailLogs,
  useNewsletters,
  useSendNewsletterNow,
} from "@/lib/hooks";
import type { Newsletter, NewsletterEmailLog, NewsletterStatus } from "@/types";

const statusConfig: Record<
  NewsletterStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Brouillon",
    className: "",
  },
  ready: {
    label: "Prete",
    className:
      "bg-[hsl(187_92%_43%/0.1)] text-[hsl(187_92%_43%)] border-[hsl(187_92%_43%/0.2)]",
  },
  sent: {
    label: "Envoyee",
    className:
      "bg-[hsl(142_71%_45%/0.1)] text-[hsl(142_71%_45%)] border-[hsl(142_71%_45%/0.2)]",
  },
  failed: {
    label: "Erreur",
    className:
      "bg-[hsl(0_84%_60%/0.1)] text-[hsl(0_84%_60%)] border-[hsl(0_84%_60%/0.2)]",
  },
};

const tabs: { value: string; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "draft", label: "Brouillon" },
  { value: "ready", label: "Prete" },
  { value: "sent", label: "Envoyee" },
  { value: "failed", label: "Erreur" },
];

function filterByStatus(newsletters: Newsletter[], tab: string): Newsletter[] {
  if (tab === "all") return newsletters;
  return newsletters.filter((newsletter) => newsletter.status === tab);
}

function formatDate(value: string | null) {
  if (!value) return "Jamais";

  return format(new Date(value), "d MMM yyyy HH:mm", {
    locale: fr,
  });
}

function PreviewContent({ newsletter }: { newsletter: Newsletter }) {
  const html = useMemo(() => {
    if (newsletter.html_content) return newsletter.html_content;
    if (newsletter.markdown_content) {
      return marked.parse(newsletter.markdown_content) as string;
    }
    return null;
  }, [newsletter.html_content, newsletter.markdown_content]);

  if (!html) {
    return (
      <p className="text-sm text-muted-foreground">Aucun contenu disponible</p>
    );
  }

  return (
    <div
      className="prose prose-sm prose-invert max-w-none text-muted-foreground [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_strong]:text-foreground [&_a]:text-primary [&_a:hover]:underline [&_li]:marker:text-muted-foreground/40"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function EmailDebugPanel({ newsletter }: { newsletter: Newsletter }) {
  const hasEmailDebug =
    newsletter.email_error ||
    newsletter.email_provider_id ||
    newsletter.email_last_attempt_at ||
    newsletter.sent_to?.length;

  if (!hasEmailDebug) return null;

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
      <div className="mb-3 flex items-center gap-2 font-medium text-foreground">
        {newsletter.email_error ? (
          <TriangleAlert className="size-4 text-destructive" />
        ) : (
          <Send className="size-4 text-primary" />
        )}
        Diagnostic email
      </div>
      <dl className="grid gap-2 text-muted-foreground sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Derniere tentative
          </dt>
          <dd>{formatDate(newsletter.email_last_attempt_at)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Provider ID
          </dt>
          <dd>{newsletter.email_provider_id ?? "-"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Destinataires
          </dt>
          <dd>{newsletter.sent_to?.join(", ") || "-"}</dd>
        </div>
        {newsletter.email_error ? (
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
              Erreur
            </dt>
            <dd className="break-words text-destructive">
              {newsletter.email_error}
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function EmailLogsPanel({
  logs,
  isLoading,
}: {
  logs: NewsletterEmailLog[] | undefined;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
        Chargement des logs email...
      </div>
    );
  }

  if (!logs?.length) return null;

  const latest = logs[0];

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm">
      <div className="mb-3 font-medium text-foreground">
        Derniere reponse provider
      </div>
      <dl className="grid gap-2 text-muted-foreground sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Statut
          </dt>
          <dd>{latest.status}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Tentative
          </dt>
          <dd>{formatDate(latest.attempted_at)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Destinataires
          </dt>
          <dd>{latest.recipient_count}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground/70">
            Message ID
          </dt>
          <dd>{latest.provider_message_id ?? "-"}</dd>
        </div>
      </dl>
      {latest.error_message ? (
        <p className="mt-3 break-words text-destructive">
          {latest.error_message}
        </p>
      ) : null}
      {latest.provider_response ? (
        <pre className="mt-3 max-h-44 overflow-auto rounded-md bg-background/80 p-3 text-xs text-muted-foreground">
          {JSON.stringify(latest.provider_response, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}

function NewsletterRow({ newsletter }: { newsletter: Newsletter }) {
  const status = statusConfig[newsletter.status];
  const [open, setOpen] = useState(false);
  const sendMutation = useSendNewsletterNow();
  const emailLogs = useNewsletterEmailLogs(newsletter.id, open);
  const isSending =
    sendMutation.isPending && sendMutation.variables === newsletter.id;
  const canSend = newsletter.status !== "sent";

  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const handleSend = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    try {
      const result = await sendMutation.mutateAsync(newsletter.id);
      if (result.attempt.status === "sent") {
        toast.success("Newsletter envoyee");
        return;
      }

      toast.error(result.attempt.emailError ?? "Envoi non effectue");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <TableRow
        role="button"
        tabIndex={0}
        aria-label={`Voir la newsletter ${newsletter.title}`}
        className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => setOpen(true)}
        onKeyDown={handleRowKeyDown}
      >
        <TableCell className="min-w-[220px] font-medium">
          <div className="flex flex-col gap-1">
            <span>{newsletter.title}</span>
            {newsletter.email_error ? (
              <span className="line-clamp-1 text-xs text-destructive">
                {newsletter.email_error}
              </span>
            ) : null}
          </div>
        </TableCell>
        <TableCell className="whitespace-nowrap text-muted-foreground">
          {format(new Date(newsletter.created_at), "d MMM yyyy", {
            locale: fr,
          })}
        </TableCell>
        <TableCell className="text-center">
          {newsletter.trend_ids.length}
        </TableCell>
        <TableCell>
          <Badge
            variant={newsletter.status === "draft" ? "secondary" : "outline"}
            className={cn("text-[10px]", status.className)}
          >
            {status.label}
          </Badge>
        </TableCell>
        <TableCell className="text-right">
          <div className="flex items-center justify-end gap-1">
            {canSend ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Envoyer la newsletter ${newsletter.title}`}
                disabled={isSending}
                onClick={handleSend}
              >
                {isSending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : newsletter.status === "failed" ? (
                  <RotateCw className="size-4" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            ) : null}
            <Eye className="size-4 text-muted-foreground/40" />
          </div>
        </TableCell>
      </TableRow>

      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{newsletter.title}</DialogTitle>
          <DialogDescription>
            {format(new Date(newsletter.created_at), "d MMMM yyyy", {
              locale: fr,
            })}{" "}
            - {newsletter.trend_ids.length} tendance
            {newsletter.trend_ids.length > 1 ? "s" : ""}
          </DialogDescription>
        </DialogHeader>
        <EmailDebugPanel newsletter={newsletter} />
        <EmailLogsPanel
          logs={emailLogs.data}
          isLoading={emailLogs.isLoading}
        />
        <PreviewContent newsletter={newsletter} />
      </DialogContent>
    </Dialog>
  );
}

export default function NewslettersPage() {
  const { data: newsletters, isLoading } = useNewsletters();
  const list = newsletters ?? [];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Newsletters
          </h1>
          <p className="text-sm text-muted-foreground">
            Historique des newsletters generees et diagnostic email
          </p>
        </div>
        <NewsletterRecipientsManager />
      </div>

      <Tabs defaultValue="all">
        <TabsList variant="line">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              {!isLoading && (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  {filterByStatus(list, tab.value).length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <NewsletterTable
              newsletters={filterByStatus(list, tab.value)}
              isLoading={isLoading}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function NewsletterTable({
  newsletters,
  isLoading,
}: {
  newsletters: Newsletter[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 rounded-lg bg-card p-3 ring-1 ring-foreground/10"
          >
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    );
  }

  if (newsletters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <Inbox className="size-10 opacity-40" />
        <p className="text-sm">Aucune newsletter dans cette categorie</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-center">Tendances</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {newsletters.map((newsletter) => (
              <NewsletterRow key={newsletter.id} newsletter={newsletter} />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
