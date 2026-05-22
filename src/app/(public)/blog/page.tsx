import type { Metadata } from "next";
import Link from "next/link";
import { Clock, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { articles, categoryStyles } from "./articles";

export const metadata: Metadata = {
  title: "Blog — Veille IA | Tendances tech & business",
  description:
    "Articles sur l'IA, les tendances tech US et la veille business. Analyses, signaux faibles et insights pour les décideurs français.",
};

export default function BlogPage() {
  return (
    <section className="pt-32 pb-24">
      <div className="mx-auto max-w-7xl px-6">
        {/* Header */}
        <div className="landing-fade-in-up mb-12 text-center">
          <Badge variant="outline" className="text-primary border-primary/30">
            Blog
          </Badge>
          <h1 className="font-heading mt-4 text-3xl font-bold sm:text-4xl">
            Insights &amp; Analyses
          </h1>
          <p className="mt-3 text-muted-foreground">
            Tendances IA, signaux faibles et stratégies pour les décideurs
            français.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <Link
              key={article.slug}
              href={`/blog/${article.slug}`}
              className="group"
            >
              <article className="flex h-full flex-col rounded-xl border bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:glow-cyan">
                {/* Top row */}
                <div className="flex items-center justify-between">
                  <Badge
                    variant="outline"
                    className={categoryStyles[article.category]}
                  >
                    {article.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(article.date), "d MMM yyyy", {
                      locale: fr,
                    })}
                  </span>
                </div>

                {/* Title */}
                <h2 className="font-heading mt-4 text-lg font-semibold transition-colors group-hover:text-primary">
                  {article.title}
                </h2>

                {/* Summary */}
                <p className="mt-2 flex-1 line-clamp-3 text-sm text-muted-foreground">
                  {article.summary}
                </p>

                {/* Bottom row */}
                <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-4">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="size-3.5" />
                    {article.readTime}
                  </span>
                  <ArrowRight className="size-4 translate-x-0 text-muted-foreground opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:text-primary group-hover:opacity-100" />
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
