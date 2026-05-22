import Link from "next/link";
import { Zap, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const navLinks = [
  { label: "Fonctionnalités", href: "#features" },
  { label: "Tarifs", href: "#pricing" },
  { label: "Blog", href: "/blog" },
];

export function LandingNav() {
  return (
    <nav className="fixed top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
      {/* Ligne gradient cyan subtile en bas */}
      <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 transition-shadow duration-300 group-hover:glow-cyan">
            <Zap className="size-4 text-primary" />
          </div>
          <span className="font-heading text-lg font-bold text-glow-sm">
            Veille IA
          </span>
          <Badge
            variant="outline"
            className="hidden border-primary/30 px-1.5 py-0 text-[10px] text-primary sm:inline-flex"
          >
            Beta
          </Badge>
        </Link>

        {/* Navigation centrale */}
        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="group relative py-1 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              {link.label}
              {/* Underline animée au hover */}
              <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-primary transition-all duration-300 group-hover:w-full" />
            </Link>
          ))}
        </div>

        {/* Actions droite */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex"
            asChild
          >
            <Link href="/login">Connexion</Link>
          </Button>
          <Button
            size="sm"
            className="glow-cyan"
            asChild
          >
            <Link href="/register">Commencer</Link>
          </Button>

          {/* Menu mobile */}
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            aria-label="Menu"
          >
            <Menu className="size-4" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
