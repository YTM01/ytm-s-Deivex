import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { articles, categoryStyles } from "../articles";

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);
  if (!article) return {};
  return {
    title: `${article.title} — Blog Veille IA`,
    description: article.summary,
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = articles.find((a) => a.slug === slug);
  if (!article) notFound();

  return (
    <section className="pt-32 pb-24">
      <div className="mx-auto max-w-3xl px-6">
        {/* Back link */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Retour au blog
        </Link>

        {/* Meta row */}
        <div className="mt-6 flex items-center gap-3 text-sm">
          <Badge
            variant="outline"
            className={categoryStyles[article.category]}
          >
            {article.category}
          </Badge>
          <span className="text-muted-foreground">
            {format(new Date(article.date), "d MMMM yyyy", { locale: fr })}
          </span>
          <span className="text-muted-foreground/50">&middot;</span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <Clock className="size-3.5" />
            {article.readTime}
          </span>
        </div>

        {/* Title */}
        <h1 className="font-heading mt-6 text-3xl font-bold leading-tight sm:text-4xl">
          {article.title}
        </h1>

        {/* Gradient separator */}
        <div className="mt-6 h-px bg-gradient-to-r from-primary/20 via-border to-transparent" />

        {/* Content */}
        <div className="mt-8 space-y-5 leading-relaxed text-muted-foreground">
          {article.content.map((block, index) =>
            block.startsWith("## ") ? (
              <h2
                key={index}
                className="font-heading pt-4 text-xl font-semibold text-foreground"
              >
                {block.slice(3)}
              </h2>
            ) : (
              <p key={index}>{block}</p>
            )
          )}
        </div>

        {/* CTA */}
        <div className="relative mt-12 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-card to-accent/10 p-8 text-center">
          <div className="auth-grid-bg pointer-events-none absolute inset-0 opacity-[0.05]" />
          <div className="relative">
            <h3 className="font-heading text-2xl font-bold">
              Ne ratez plus aucune tendance
            </h3>
            <p className="mt-2 text-muted-foreground">
              Recevez notre newsletter IA tous les 2 jours — gratuitement.
            </p>
            <Button size="lg" className="mt-4 glow-cyan" asChild>
              <Link href="/register">
                Commencer gratuitement
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
