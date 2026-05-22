"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePassword } from "@/lib/auth";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    setIsPending(true);

    try {
      const { error: authError } = await updatePassword(password);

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
            Mot de passe mis à jour
          </h2>
          <p className="text-sm text-muted-foreground auth-fade-in-up auth-stagger-2">
            Votre mot de passe a été modifié avec succès.
          </p>
          <div className="auth-fade-in-up auth-stagger-3">
            <Button className="mt-2" onClick={() => router.push("/login")}>
              Retour à la connexion
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-6 shadow-lg transition-shadow duration-300 hover:glow-cyan">
      <div className="mb-6 space-y-1 auth-fade-in-up auth-stagger-1">
        <h2 className="font-heading text-xl font-semibold">
          Nouveau mot de passe
        </h2>
        <p className="text-sm text-muted-foreground">
          Choisissez un nouveau mot de passe pour votre compte
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2 auth-fade-in-up auth-stagger-2">
          <Label htmlFor="password">Nouveau mot de passe</Label>
          <Input
            id="password"
            type="password"
            placeholder="Minimum 8 caractères"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>

        <div className="space-y-2 auth-fade-in-up auth-stagger-3">
          <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Retapez le mot de passe"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        <div className="auth-fade-in-up auth-stagger-4">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Mettre à jour le mot de passe
          </Button>
        </div>
      </form>
    </div>
  );
}
