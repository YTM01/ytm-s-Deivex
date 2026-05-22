import type { Metadata } from "next";
import Link from "next/link";
import {
  Check,
  X,
  ArrowRight,
  Zap,
  Crown,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Tarifs — Veille IA",
  description:
    "Choisissez le plan adapté à vos besoins de veille IA. Gratuit, Pro ou Enterprise.",
};

/* ═══════════════════════════════════════════════════════════════════
   Types & Data
   ═══════════════════════════════════════════════════════════════════ */

type FeatureValue = boolean | string;

interface PricingPlan {
  name: string;
  icon: React.ElementType;
  price: string;
  period: string;
  description: string;
  cta: { label: string; href: string };
  highlighted: boolean;
}

interface ComparisonFeature {
  label: string;
  category: string;
  gratuit: FeatureValue;
  pro: FeatureValue;
  enterprise: FeatureValue;
}

const plans: PricingPlan[] = [
  {
    name: "Gratuit",
    icon: Zap,
    price: "0€",
    period: "",
    description: "Idéal pour découvrir la veille IA et ses possibilités.",
    cta: { label: "Commencer gratuitement", href: "/register" },
    highlighted: false,
  },
  {
    name: "Pro",
    icon: Crown,
    price: "14,99€",
    period: "/mois",
    description:
      "Pour les entrepreneurs et décideurs qui veulent un avantage concurrentiel.",
    cta: { label: "Démarrer l'essai gratuit", href: "/register" },
    highlighted: true,
  },
  {
    name: "Enterprise",
    icon: Building2,
    price: "Sur mesure",
    period: "",
    description: "Pour les équipes avec des besoins d'intégration avancés.",
    cta: { label: "Nous contacter", href: "mailto:contact@veille-ia.com" },
    highlighted: false,
  },
];

const features: ComparisonFeature[] = [
  // ── Veille & Sources
  {
    label: "Fréquence de veille",
    category: "Veille & Sources",
    gratuit: "1x / semaine",
    pro: "Tous les 2 jours",
    enterprise: "Quotidienne",
  },
  {
    label: "Sources surveillées",
    category: "Veille & Sources",
    gratuit: "10 sources",
    pro: "+100 sources",
    enterprise: "Illimitées + custom",
  },
  {
    label: "Sources personnalisées",
    category: "Veille & Sources",
    gratuit: false,
    pro: false,
    enterprise: true,
  },
  // ── Dashboard & Outils
  {
    label: "Dashboard",
    category: "Dashboard & Outils",
    gratuit: "Basique",
    pro: "Complet",
    enterprise: "Complet + personnalisable",
  },
  {
    label: "Newsletter automatique",
    category: "Dashboard & Outils",
    gratuit: false,
    pro: "Tous les 2 jours",
    enterprise: "Quotidienne",
  },
  {
    label: "Agent analyst business ideas",
    category: "Dashboard & Outils",
    gratuit: false,
    pro: true,
    enterprise: true,
  },
  {
    label: "Environnement personnel de setup",
    category: "Dashboard & Outils",
    gratuit: false,
    pro: true,
    enterprise: true,
  },
  {
    label: "Export de données",
    category: "Dashboard & Outils",
    gratuit: false,
    pro: true,
    enterprise: true,
  },
  // ── Support & Intégration
  {
    label: "Support prioritaire",
    category: "Support & Intégration",
    gratuit: false,
    pro: true,
    enterprise: "Dédié",
  },
  {
    label: "Accès API",
    category: "Support & Intégration",
    gratuit: false,
    pro: false,
    enterprise: true,
  },
  {
    label: "Gestion d'équipe",
    category: "Support & Intégration",
    gratuit: false,
    pro: false,
    enterprise: true,
  },
  {
    label: "SLA garanti",
    category: "Support & Intégration",
    gratuit: false,
    pro: false,
    enterprise: true,
  },
];

/* ═══════════════════════════════════════════════════════════════════
   Helpers
   ═══════════════════════════════════════════════════════════════════ */

function FeatureCell({ value }: { value: FeatureValue }) {
  if (value === true) {
    return (
      <span className="flex items-center justify-center">
        <Check className="size-5 text-primary" />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="flex items-center justify-center">
        <X className="size-5 text-muted-foreground/40" />
      </span>
    );
  }
  return (
    <span className="text-center text-sm text-foreground/80">{value}</span>
  );
}

/* Group features by category */
function groupByCategory(feats: ComparisonFeature[]) {
  const groups: { category: string; items: ComparisonFeature[] }[] = [];
  for (const feat of feats) {
    const existing = groups.find((g) => g.category === feat.category);
    if (existing) {
      existing.items.push(feat);
    } else {
      groups.push({ category: feat.category, items: [feat] });
    }
  }
  return groups;
}

/* ═══════════════════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════════════════ */

export default function PricingPage() {
  const grouped = groupByCategory(features);

  return (
    <>
      {/* ─── Hero ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-32 pb-16">
        {/* Animated background orbs */}
        <div className="landing-gradient-bg absolute inset-0" />
        <div
          className="landing-float-slow absolute -top-20 -left-20 size-96 rounded-full bg-primary/20 blur-3xl"
          style={{ animationDelay: "0s" }}
        />
        <div
          className="landing-float-slow absolute top-40 -right-32 size-72 rounded-full bg-accent/10 blur-3xl"
          style={{ animationDelay: "3s" }}
        />

        <div className="relative mx-auto max-w-5xl px-6 text-center">
          <Badge variant="outline" className="border-primary/30 text-primary landing-fade-in-up">
            Pas de carte bancaire requise
          </Badge>
          <h1 className="landing-fade-in-up mt-6 font-heading text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Un plan pour chaque
            <br />
            <span className="text-primary text-glow">ambition</span>
          </h1>
          <p
            className="landing-fade-in-up mx-auto mt-5 max-w-2xl text-lg text-muted-foreground"
            style={{ animationDelay: "0.1s" }}
          >
            Commencez gratuitement, passez Pro quand vous êtes prêt à
            transformer votre veille en avantage concurrentiel.
          </p>
        </div>
      </section>

      {/* ─── Pricing Cards ────────────────────────────────────────── */}
      <section className="relative pb-24">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-3">
            {plans.map((plan) => {
              const Icon = plan.icon;
              return (
                <div
                  key={plan.name}
                  className={
                    plan.highlighted
                      ? "relative scale-[1.02] rounded-2xl border border-primary bg-card p-8 glow-cyan"
                      : "rounded-2xl border bg-card p-8 transition-all duration-300 hover:border-primary/30"
                  }
                >
                  {/* Popular badge */}
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                        Populaire
                      </Badge>
                    </div>
                  )}

                  {/* Icon + Name */}
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex size-10 items-center justify-center rounded-xl ${
                        plan.highlighted
                          ? "bg-primary/20"
                          : "bg-muted"
                      }`}
                    >
                      <Icon
                        className={`size-5 ${
                          plan.highlighted
                            ? "text-primary"
                            : "text-muted-foreground"
                        }`}
                      />
                    </div>
                    <h2 className="font-heading text-xl font-semibold">
                      {plan.name}
                    </h2>
                  </div>

                  {/* Price */}
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-heading text-4xl font-bold tracking-tight">
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-sm text-muted-foreground">
                        {plan.period}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {plan.description}
                  </p>

                  <Separator className="my-6" />

                  {/* Quick feature list for each card */}
                  <ul className="space-y-3">
                    {features
                      .filter((f) => {
                        const val =
                          plan.name === "Gratuit"
                            ? f.gratuit
                            : plan.name === "Pro"
                              ? f.pro
                              : f.enterprise;
                        return val !== false;
                      })
                      .map((f) => {
                        const val =
                          plan.name === "Gratuit"
                            ? f.gratuit
                            : plan.name === "Pro"
                              ? f.pro
                              : f.enterprise;
                        return (
                          <li
                            key={f.label}
                            className="flex items-start gap-2.5 text-sm"
                          >
                            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                            <span>
                              {typeof val === "string" ? (
                                <>
                                  {f.label}{" "}
                                  <span className="text-muted-foreground">
                                    — {val}
                                  </span>
                                </>
                              ) : (
                                f.label
                              )}
                            </span>
                          </li>
                        );
                      })}
                  </ul>

                  {/* CTA */}
                  <Button
                    className={`mt-8 w-full ${plan.highlighted ? "glow-cyan" : ""}`}
                    variant={plan.highlighted ? "default" : "outline"}
                    size="lg"
                    asChild
                  >
                    <Link href={plan.cta.href}>
                      {plan.cta.label}
                      {plan.highlighted && <ArrowRight className="ml-1" />}
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Feature Comparison Table ─────────────────────────────── */}
      <section className="bg-card/30 py-24">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center font-heading text-3xl font-bold sm:text-4xl">
            Comparaison détaillée
          </h2>
          <p className="mt-3 text-center text-muted-foreground">
            Toutes les fonctionnalités, plan par plan.
          </p>

          {/* Desktop table (hidden on mobile) */}
          <div className="mt-12 hidden md:block">
            <div className="overflow-hidden rounded-xl border bg-card">
              {/* Header row */}
              <div className="grid grid-cols-4 border-b bg-muted/30 px-6 py-4 text-sm font-medium">
                <div className="text-muted-foreground">Fonctionnalité</div>
                <div className="text-center">Gratuit</div>
                <div className="text-center text-primary">Pro</div>
                <div className="text-center">Enterprise</div>
              </div>

              {/* Feature rows grouped by category */}
              {grouped.map((group) => (
                <div key={group.category}>
                  {/* Category header */}
                  <div className="border-b bg-muted/10 px-6 py-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.category}
                    </span>
                  </div>
                  {group.items.map((feat, idx) => (
                    <div
                      key={feat.label}
                      className={`grid grid-cols-4 items-center px-6 py-3.5 text-sm ${
                        idx < group.items.length - 1 ? "border-b border-border/50" : "border-b"
                      } transition-colors hover:bg-muted/5`}
                    >
                      <div className="font-medium">{feat.label}</div>
                      <FeatureCell value={feat.gratuit} />
                      <FeatureCell value={feat.pro} />
                      <FeatureCell value={feat.enterprise} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Mobile comparison (visible on small screens) */}
          <div className="mt-12 space-y-8 md:hidden">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl border p-5 ${
                  plan.highlighted ? "border-primary glow-cyan" : "bg-card"
                }`}
              >
                <h3 className="font-heading text-lg font-semibold">
                  {plan.name}
                  {plan.highlighted && (
                    <Badge className="ml-2 bg-primary text-primary-foreground" variant="default">
                      Populaire
                    </Badge>
                  )}
                </h3>
                <div className="mt-4 space-y-2.5">
                  {features.map((feat) => {
                    const val =
                      plan.name === "Gratuit"
                        ? feat.gratuit
                        : plan.name === "Pro"
                          ? feat.pro
                          : feat.enterprise;
                    return (
                      <div
                        key={feat.label}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span
                          className={
                            val === false ? "text-muted-foreground/50" : ""
                          }
                        >
                          {feat.label}
                        </span>
                        <FeatureCell value={val} />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Bottom CTA ───────────────────────────────────────────── */}
      <section className="py-24">
        <div className="mx-auto max-w-5xl px-6">
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-card to-accent/10 p-12 text-center">
            <div className="auth-grid-bg absolute inset-0 opacity-30" />
            <div className="relative">
              <h2 className="font-heading text-3xl font-bold sm:text-4xl">
                Prêt à prendre une longueur d&apos;avance ?
              </h2>
              <p className="mt-3 text-muted-foreground">
                Commencez gratuitement — aucune carte bancaire requise.
              </p>
              <Button size="lg" className="mt-6 glow-cyan" asChild>
                <Link href="/register">
                  Commencer gratuitement
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
