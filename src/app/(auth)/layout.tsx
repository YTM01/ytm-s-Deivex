import { Zap } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen">
      {/* ── LEFT PANEL — branding décoratif (desktop only) ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-card flex-col items-center justify-center">
        {/* Grille animée */}
        <div className="absolute inset-0 auth-grid-bg" />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />

        {/* Anneaux radar */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="auth-pulse-ring absolute size-48 rounded-full border border-primary/20" />
          <div
            className="auth-pulse-ring absolute size-48 rounded-full border border-primary/20"
            style={{ animationDelay: "1s" }}
          />
          <div
            className="auth-pulse-ring absolute size-48 rounded-full border border-primary/20"
            style={{ animationDelay: "2s" }}
          />
        </div>

        {/* Orbes flottants */}
        <div className="auth-float absolute top-1/4 left-1/4 size-2 rounded-full bg-primary/30" />
        <div
          className="auth-float absolute top-1/3 right-1/3 size-1.5 rounded-full bg-accent/20"
          style={{ animationDelay: "2s" }}
        />
        <div
          className="auth-float absolute bottom-1/4 left-1/3 size-1 rounded-full bg-primary/20"
          style={{ animationDelay: "4s" }}
        />

        {/* Contenu branding central */}
        <div className="relative z-10 flex flex-col items-center gap-6 px-8">
          <div className="flex size-20 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 glow-cyan">
            <Zap className="size-10 text-primary auth-glow-pulse" />
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-glow-sm">
            Veille IA
          </h1>
          <p className="text-center text-muted-foreground max-w-xs text-sm leading-relaxed">
            Votre centre de commande pour surveiller les tendances IA et
            business avant tout le monde.
          </p>

          {/* Faux terminal décoratif */}
          <div className="mt-8 w-full max-w-xs space-y-2 rounded-lg border border-border/50 bg-background/50 p-4 font-mono text-xs text-muted-foreground">
            <div>
              <span className="text-primary">$</span> scanning sources...{" "}
              <span className="text-score-high">OK</span>
            </div>
            <div>
              <span className="text-primary">$</span> analyzing trends...{" "}
              <span className="text-score-high">OK</span>
            </div>
            <div>
              <span className="text-primary">$</span> generating insights...{" "}
              <span className="text-accent animate-pulse">...</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL — zone formulaire ── */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-6 sm:p-8 relative">
        {/* Gradient subtil */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.02] to-transparent pointer-events-none" />

        <div className="w-full max-w-md relative z-10 space-y-6">
          {/* Logo mobile uniquement */}
          <div className="flex flex-col items-center gap-2 lg:hidden">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 glow-cyan">
              <Zap className="size-6 text-primary" />
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-glow-sm">
              Veille IA
            </h1>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
