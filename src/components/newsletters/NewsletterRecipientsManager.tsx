"use client";

import { useMemo, useState, type FormEvent } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Loader2, MailPlus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateNewsletterRecipient,
  useDeleteNewsletterRecipient,
  useNewsletterRecipients,
} from "@/lib/hooks";
import {
  MAX_NEWSLETTER_RECIPIENTS,
  normalizeEmail,
} from "@/lib/newsletter-recipients";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email: string, existingEmails: string[]) {
  const normalized = normalizeEmail(email);

  if (!normalized) return "Entrez une adresse email.";
  if (!emailPattern.test(normalized)) return "Format email invalide.";
  if (existingEmails.includes(normalized)) return "Cet email existe déjà.";

  return null;
}

export function NewsletterRecipientsManager() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { data, isLoading } = useNewsletterRecipients();
  const createRecipient = useCreateNewsletterRecipient();
  const deleteRecipient = useDeleteNewsletterRecipient();

  const recipients = useMemo(() => data ?? [], [data]);
  const usedCount = recipients.length;
  const isLimitReached = usedCount >= MAX_NEWSLETTER_RECIPIENTS;
  const normalizedEmails = useMemo(
    () => recipients.map((recipient) => normalizeEmail(recipient.email)),
    [recipients]
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLimitReached) {
      setError(`${MAX_NEWSLETTER_RECIPIENTS} emails maximum par compte.`);
      return;
    }

    const validationError = validateEmail(email, normalizedEmails);
    if (validationError) {
      setError(validationError);
      return;
    }

    const normalized = normalizeEmail(email);
    createRecipient.mutate(normalized, {
      onSuccess: () => {
        setEmail("");
        setError(null);
        toast.success(`Email ajouté : ${normalized}`);
      },
      onError: (mutationError) => {
        setError(mutationError.message);
        toast.error(mutationError.message);
      },
    });
  };

  const handleDelete = (id: string, recipientEmail: string) => {
    setDeletingId(id);
    deleteRecipient.mutate(id, {
      onSuccess: () => {
        toast.success(`Email supprimé : ${recipientEmail}`);
      },
      onError: (mutationError) => {
        toast.error(mutationError.message);
      },
      onSettled: () => {
        setDeletingId(null);
      },
    });
  };

  return (
    <>
      <Button
        variant="outline"
        className="w-full gap-2 border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary sm:w-auto"
        onClick={() => setOpen(true)}
      >
        <MailPlus className="size-4" />
        Gérer les emails
        <Badge variant="secondary" className="ml-1 rounded-md px-1.5">
          {usedCount}/{MAX_NEWSLETTER_RECIPIENTS}
        </Badge>
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-full max-w-full gap-0 border-border/60 p-0 sm:max-w-md"
        >
          <SheetHeader className="border-b p-5">
            <div className="flex items-start justify-between gap-4 pr-8">
              <div>
                <SheetTitle>Emails destinataires</SheetTitle>
                <SheetDescription>
                  {usedCount}/{MAX_NEWSLETTER_RECIPIENTS} emails utilisés
                </SheetDescription>
              </div>
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Users className="size-5" />
              </div>
            </div>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="newsletter-recipient-email">Email</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="newsletter-recipient-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError(null);
                    }}
                    placeholder="client@exemple.com"
                    disabled={isLimitReached || createRecipient.isPending}
                    aria-invalid={!!error}
                    aria-describedby={error ? "newsletter-email-error" : undefined}
                    className="min-w-0 flex-1"
                  />
                  <Button
                    type="submit"
                    disabled={
                      isLimitReached || createRecipient.isPending || !email
                    }
                    className="gap-2"
                  >
                    {createRecipient.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <MailPlus className="size-4" />
                    )}
                    Ajouter
                  </Button>
                </div>
                {error && (
                  <p
                    id="newsletter-email-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {error}
                  </p>
                )}
                {isLimitReached && !error && (
                  <p className="text-xs text-muted-foreground">
                    Limite atteinte. Supprimez un email pour en ajouter un autre.
                  </p>
                )}
              </div>
            </form>

            <Separator />

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">Liste active</p>
                <Badge variant="outline" className="rounded-md">
                  {usedCount} actif{usedCount > 1 ? "s" : ""}
                </Badge>
              </div>

              {isLoading ? (
                <div className="flex flex-col gap-2">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-lg border border-border/60 p-3"
                    >
                      <Skeleton className="size-8 rounded-lg" />
                      <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-3 w-40" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recipients.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/70 p-5 text-center">
                  <p className="text-sm font-medium">Aucun email configuré</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ajoutez un email pour activer l’envoi automatique.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {recipients.map((recipient) => (
                    <div
                      key={recipient.id}
                      className="group flex items-center gap-3 rounded-lg border border-border/60 bg-card/50 p-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Users className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {recipient.email}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Ajouté le{" "}
                          {format(new Date(recipient.created_at), "d MMM yyyy", {
                            locale: fr,
                          })}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Supprimer ${recipient.email}`}
                        disabled={deleteRecipient.isPending}
                        onClick={() => handleDelete(recipient.id, recipient.email)}
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20"
                      >
                        {deletingId === recipient.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
