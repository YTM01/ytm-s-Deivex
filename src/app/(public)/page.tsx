import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Search,
  Brain,
  FileText,
  Mail,
  Globe,
  Bot,
  Target,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title:
    "Veille IA — Détectez les tendances IA & Business avant tout le monde",
  description:
    "Système multi-agents IA qui surveille les tendances tech et business US avant qu'elles explosent en France. Newsletter automatique tous les 2 jours.",
};

/* ═══════════════════════════════════════════════════════════════════
   Data
   ═══════════════════════════════════════════════════════════════════ */

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Scraping web",
    description:
      "Nos agents parcourent +50 sources tech US : blogs, Product Hunt, Hacker News, Reddit.",
  },
  {
    number: "02",
    icon: Brain,
    title: "Analyse sociale",
    description:
      "L'IA analyse les discussions et détecte les sujets qui montent avant le consensus.",
  },
  {
    number: "03",
    icon: FileText,
    title: "Scoring IA",
    description:
      "Chaque tendance reçoit un score de pertinence pour le marché français.",
  },
  {
    number: "04",
    icon: Mail,
    title: "Newsletter",
    description:
      "Un résumé structuré et actionnable arrive dans votre boîte tous les 2 jours.",
  },
];

const features = [
  {
    icon: Globe,
    title: "Veille automatisée",
    description:
      "Scraping intelligent de +50 sources tech US. Firecrawl analyse les contenus en profondeur, Cheerio prend le relais en fallback.",
  },
  {
    icon: Bot,
    title: "Système multi-agents",
    description:
      "4 agents IA spécialisés orchestrés en pipeline : recherche web, veille sociale, analyse de tendances, rédaction.",
  },
  {
    icon: Target,
    title: "Score pertinence France",
    description:
      "Chaque tendance est notée sur son potentiel d'impact sur le marché français. Concentrez-vous sur ce qui compte.",
  },
  {
    icon: Mail,
    title: "Newsletter bi-hebdomadaire",
    description:
      "Un résumé structuré, scoré et actionnable directement dans votre boîte mail. Zéro effort, maximum d'impact.",
  },
];

interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: { label: string; href: string };
  highlighted: boolean;
}

const plans: PricingPlan[] = [
  {
    name: "Gratuit",
    price: "0\u20AC",
    period: "/mois",
    description: "Pour découvrir la puissance de la veille IA.",
    features: [
      "10 sources surveillées",
      "Newsletter hebdomadaire",
      "2 agents IA",
      "Historique 30 jours",
      "Support communauté",
    ],
    cta: { label: "Commencer", href: "/register" },
    highlighted: false,
  },
  {
    name: "Pro",
    price: "49\u20AC",
    period: "/mois",
    description: "Pour les décideurs qui veulent garder une longueur d'avance.",
    features: [
      "Sources illimitées",
      "Newsletter tous les 2 jours",
      "4 agents IA",
      "Historique illimité",
      "Score pertinence France",
      "Support email prioritaire",
    ],
    cta: { label: "Essai gratuit 14 jours", href: "/register" },
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Sur mesure",
    period: "",
    description: "Pour les équipes avec des besoins spécifiques.",
    features: [
      "Tout Pro inclus",
      "Agents IA custom",
      "Newsletter quotidienne",
      "API access",
      "Support dédié",
      "SLA garanti",
    ],
    cta: { label: "Nous contacter", href: "mailto:contact@veille-ia.com" },
    highlighted: false,
  },
];

/* ═══════════════════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════════════════ */

export default function LandingPage() {
  return (
    <>
      {/* ─── Hero ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-32 pb-20">
        {/* Animated gradient background */}
        <div className="landing-gradient-bg absolute inset-0" />

        {/* Decorative floating orbs */}
        <div
          className="landing-float-slow absolute -top-20 -left-20 size-96 rounded-full bg-primary/20 blur-3xl"
          style={{ animationDelay: "0s" }}
        />
        <div
          className="landing-float-slow absolute top-40 -right-32 size-72 rounded-full bg-accent/10 blur-3xl"
          style={{ animationDelay: "3s" }}
        />
        <div
          className="landing-float-slow absolute -bottom-16 left-1/3 size-80 rounded-full bg-primary/10 blur-3xl"
          style={{ animationDelay: "6s" }}
        />

        <div className="relative mx-auto max-w-6xl px-6">
          {/* Badge */}
          <div className="landing-fade-in-up">
            <Badge
              variant="outline"
              className="border-primary/30 text-primary"
            >
              Propulsé par 4 agents IA
            </Badge>
          </div>

          {/* Headline */}
          <h1 className="landing-fade-in-up mt-6 font-heading text-5xl font-bold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
            Détectez les tendances
            <br />
            <span className="text-primary text-glow">IA &amp; Business US</span>
            <br />
            avant tout le monde
          </h1>

          {/* Subtitle */}
          <p
            className="landing-fade-in-up mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl"
            style={{ animationDelay: "0.1s" }}
          >
            Notre système multi-agents scrape, analyse et score les signaux
            faibles du marché US — avant qu&apos;ils n&apos;arrivent en France.
            Recevez une newsletter actionnable tous les 2 jours.
          </p>

          {/* CTAs */}
          <div
            className="landing-fade-in-up mt-8 flex flex-wrap gap-4"
            style={{ animationDelay: "0.2s" }}
          >
            <Button size="lg" className="glow-cyan" asChild>
              <Link href="/register">
                Commencer gratuitement
                <ArrowRight />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="#how-it-works">
                Voir comment ça marche
              </Link>
            </Button>
          </div>

          {/* Social proof */}
          <div
            className="landing-fade-in-up mt-8 flex items-center gap-3 text-sm text-muted-foreground"
            style={{ animationDelay: "0.3s" }}
          >
            <div className="flex">
              <div className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-primary/20 text-xs font-medium text-primary">
                A
              </div>
              <div className="-ml-2 flex size-8 items-center justify-center rounded-full border-2 border-background bg-accent/20 text-xs font-medium text-accent">
                B
              </div>
              <div className="-ml-2 flex size-8 items-center justify-center rounded-full border-2 border-background bg-primary/30 text-xs font-medium text-primary">
                C
              </div>
            </div>
            <span>Rejoint par +200 décideurs tech</span>
          </div>
        </div>
      </section>

      {/* ─── How it Works ─────────────────────────────────────────── */}
      <section id="how-it-works" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">
              4 agents IA travaillent pour vous
            </h2>
            <p className="mt-3 text-muted-foreground">
              De la collecte à votre boîte mail, tout est automatisé.
            </p>
          </div>

          <div className="relative mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Connection line (desktop only) */}
            <div className="absolute top-[3.5rem] right-[15%] left-[15%] hidden border-t border-dashed border-primary/20 lg:block" />

            {steps.map((step) => (
              <div key={step.number} className="relative text-center">
                <p className="mb-3 font-mono text-xs text-primary">
                  {step.number}
                </p>
                <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
                  <step.icon className="size-6 text-primary" />
                </div>
                <h3 className="font-heading text-lg font-semibold">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features ─────────────────────────────────────────────── */}
      <section id="features" className="bg-card/30 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center font-heading text-3xl font-bold sm:text-4xl">
            Tout ce qu&apos;il faut pour garder une longueur d&apos;avance
          </h2>

          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl border bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:glow-cyan"
              >
                <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/15">
                  <feature.icon className="size-5 text-primary" />
                </div>
                <h3 className="font-heading text-lg font-semibold">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Pricing ──────────────────────────────────────────────── */}
      <section id="pricing" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">
              Un plan pour chaque ambition
            </h2>
            <p className="mt-3 text-muted-foreground">
              Commencez gratuitement, évoluez quand vous êtes prêt.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 items-start gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={
                  plan.highlighted
                    ? "relative scale-[1.02] rounded-xl border border-primary bg-card p-6 glow-cyan"
                    : "rounded-xl border bg-card p-6"
                }
              >
                {plan.highlighted && (
                  <Badge
                    variant="outline"
                    className="mb-4 border-primary/30 text-primary"
                  >
                    Populaire
                  </Badge>
                )}

                <h3 className="font-heading text-xl font-semibold">
                  {plan.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-heading text-4xl font-bold">
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className="text-sm text-muted-foreground">
                      {plan.period}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-sm text-muted-foreground">
                  {plan.description}
                </p>

                <Separator className="my-6" />

                <ul className="space-y-3">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2 text-sm"
                    >
                      <Check className="size-4 shrink-0 text-primary" />
                      {feat}
                    </li>
                  ))}
                </ul>

                <Button
                  className={`mt-6 w-full ${plan.highlighted ? "glow-cyan" : ""}`}
                  variant={plan.highlighted ? "default" : "outline"}
                  asChild
                >
                  <Link href={plan.cta.href}>
                    {plan.cta.label}
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Final CTA ────────────────────────────────────────────── */}
      <section className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-card to-accent/10 p-12 text-center">
            {/* Grid texture */}
            <div className="auth-grid-bg absolute inset-0 opacity-30" />

            <div className="relative">
              <h2 className="font-heading text-3xl font-bold sm:text-4xl">
                Prêt à détecter la prochaine tendance ?
              </h2>
              <p className="mt-3 text-muted-foreground">
                Rejoignez les décideurs qui ont un coup d&apos;avance sur le
                marché.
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
