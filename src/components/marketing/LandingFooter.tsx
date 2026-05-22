import Link from "next/link";
import { Zap } from "lucide-react";

const footerColumns = [
  {
    title: "Produit",
    links: [
      { label: "Fonctionnalités", href: "#features" },
      { label: "Tarifs", href: "#pricing" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Légal",
    links: [
      { label: "CGU", href: "#" },
      { label: "Confidentialité", href: "#" },
      { label: "Contact", href: "#" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "contact@veille-ia.com", href: "mailto:contact@veille-ia.com" },
      { label: "Twitter", href: "#" },
      { label: "GitHub", href: "#" },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-border/50">
      {/* Background texture */}
      <div className="auth-grid-bg pointer-events-none absolute inset-0 opacity-[0.07]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/95 to-transparent" />

      <div className="relative mx-auto max-w-6xl px-6 py-16">
        {/* Top : branding + colonnes */}
        <div className="flex flex-col justify-between gap-12 md:flex-row">
          {/* Branding */}
          <div className="max-w-xs">
            <Link href="/" className="group inline-flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 transition-shadow duration-300 group-hover:glow-cyan">
                <Zap className="size-4 text-primary" />
              </div>
              <span className="font-heading text-lg font-bold">Veille IA</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Détectez les tendances IA et business US avant tout le monde.
              Propulsé par 4 agents IA.
            </p>
          </div>

          {/* Colonnes de liens */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h4 className="font-heading text-sm font-semibold tracking-wide">
                  {column.title}
                </h4>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-block text-sm text-muted-foreground transition-all duration-200 hover:translate-x-0.5 hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Separator gradient */}
        <div className="my-8 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        {/* Bottom */}
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            &copy; 2026 Veille IA. Tous droits réservés.
          </p>
          <p className="text-xs text-muted-foreground">
            Propulsé par Claude AI
          </p>
        </div>
      </div>
    </footer>
  );
}
