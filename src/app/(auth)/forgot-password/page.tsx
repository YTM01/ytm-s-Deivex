"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    try {
      const { error: authError } = await resetPassword(email);

      if (authError) {
        setError(authError.message);
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
    } finally {
      setIsPending(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-xl border bg-card p-6 shadow-lg">
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <CheckCircle2
            className="size-12 text-emerald-400 auth-fade-in-up"
            style={{ filter: "drop-shadow(0 0 8px rgb(52 211 153 / 0.4))" }}
          />
          <h2 className="font-heading text-xl font-semibold auth-fade-in-up auth-stagger-1">
            Email envoyé
          </h2>
          <p className="text-sm text-muted-foreground auth-fade-in-up auth-stagger-2">
            Si un compte existe pour{" "}
            <span className="font-medium text-foreground">{email}</span>,
            vous recevrez un lien pour réinitialiser votre mot de passe.
          </p>
          <Link href="/login" className="auth-fade-in-up auth-stagger-3">
            <Button variant="outline" className="mt-2">
              Retour à la connexion
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-6 shadow-lg transition-shadow duration-300 hover:glow-cyan">
      <div className="mb-6 space-y-1 auth-fade-in-up auth-stagger-1">
        <h2 className="font-heading text-xl font-semibold">
          Mot de passe oublié
        </h2>
        <p className="text-sm text-muted-foreground">
          Entrez votre email pour recevoir un lien de réinitialisation
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2 auth-fade-in-up auth-stagger-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="vous@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        <div className="auth-fade-in-up auth-stagger-3">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Envoyer le lien
          </Button>
        </div>
      </form>

      <p className="mt-4 text-center text-sm text-muted-foreground auth-fade-in-up auth-stagger-4">
        <Link href="/login" className="text-primary hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </div>
  );
}
