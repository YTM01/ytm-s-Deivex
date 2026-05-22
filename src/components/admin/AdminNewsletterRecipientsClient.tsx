"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Loader2, Mail, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAdminNewsletterRecipients,
  useDeleteAdminNewsletterRecipient,
} from "@/lib/hooks";

const PAGE_SIZE = 20;

export function AdminNewsletterRecipientsClient() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleteRecipient = useDeleteAdminNewsletterRecipient();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [query]);

  const { data, isLoading, isFetching } = useAdminNewsletterRecipients({
    page,
    limit: PAGE_SIZE,
    q: debouncedQuery,
    status,
  });

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = useMemo(() => data?.items ?? [], [data?.items]);
  const activeCount = useMemo(
    () => rows.filter((recipient) => recipient.is_active).length,
    [rows]
  );

  const handleDelete = (id: string, email: string) => {
    setDeletingId(id);
    deleteRecipient.mutate(id, {
      onSuccess: () => {
        toast.success(`Email supprime : ${email}`);
      },
      onError: (error) => {
        toast.error(error.message);
      },
      onSettled: () => {
        setDeletingId(null);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Admin Mail
          </h1>
          <p className="text-sm text-muted-foreground">
            Destinataires configures par les utilisateurs.
          </p>
        </div>
        <Badge variant="outline" className="w-fit rounded-md">
          {total} email{total > 1 ? "s" : ""}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Destinataires</CardTitle>
          <CardDescription>
            {activeCount} actif{activeCount > 1 ? "s" : ""} sur cette page
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un email"
                className="pl-8"
                aria-label="Rechercher un email destinataire"
              />
            </div>
            <Select
              value={status}
              onValueChange={(value) => {
                if (
                  value === "all" ||
                  value === "active" ||
                  value === "inactive"
                ) {
                  setStatus(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="inactive">Inactifs</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl bg-card ring-1 ring-foreground/10">
            <Table className="min-w-[940px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Proprietaire</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Date d&apos;ajout</TableHead>
                  <TableHead>Derniere mise a jour</TableHead>
                  <TableHead className="sticky right-0 z-10 w-16 bg-card text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Skeleton className="h-4 w-48" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-40" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-28" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-28" />
                      </TableCell>
                      <TableCell className="sticky right-0 bg-card text-right">
                        <Skeleton className="ml-auto size-7 rounded-lg" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-32 text-center text-muted-foreground"
                    >
                      <Mail className="mx-auto mb-2 size-8 opacity-40" />
                      Aucun email trouve
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((recipient) => (
                    <TableRow key={recipient.id}>
                      <TableCell className="font-medium">
                        {recipient.email}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {recipient.owner_email ?? recipient.user_id}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            recipient.is_active ? "outline" : "secondary"
                          }
                          className={
                            recipient.is_active
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                              : ""
                          }
                        >
                          {recipient.is_active ? "Actif" : "Inactif"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(recipient.created_at), "d MMM yyyy", {
                          locale: fr,
                        })}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(recipient.updated_at), "d MMM yyyy", {
                          locale: fr,
                        })}
                      </TableCell>
                      <TableCell className="sticky right-0 bg-card text-right">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Supprimer ${recipient.email}`}
                          disabled={
                            deleteRecipient.isPending || !recipient.is_active
                          }
                          onClick={() =>
                            handleDelete(recipient.id, recipient.email)
                          }
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20"
                        >
                          {deletingId === recipient.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Trash2 className="size-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Page {page} sur {pageCount}
              {isFetching && !isLoading ? " - synchronisation..." : ""}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Precedent
              </Button>
              <Button
                variant="outline"
                disabled={page >= pageCount}
                onClick={() =>
                  setPage((current) => Math.min(pageCount, current + 1))
                }
              >
                Suivant
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
