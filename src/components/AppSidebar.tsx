"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Mail,
  Bot,
  Globe,
  Play,
  Loader2,
  Zap,
  Brain,
  ShieldCheck,
  Sunrise,
  FileText,
  Radar,
  FileOutput,
  BarChart3,
} from "lucide-react";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useTriggerVeille } from "@/lib/hooks";
import { toast } from "sonner";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, badge: "live" as const },
  { label: "Today Brief", href: "/dashboard/today", icon: Sunrise, badge: null },
  { label: "Opportunities", href: "/dashboard/opportunities", icon: Radar, badge: null },
  { label: "Content Studio", href: "/dashboard/content-studio", icon: FileText, badge: null },
  { label: "Reports", href: "/dashboard/reports", icon: FileOutput, badge: null },
  { label: "Usage", href: "/dashboard/usage", icon: BarChart3, badge: null },
  { label: "Newsletters", href: "/dashboard/newsletters", icon: Mail, badge: null },
  { label: "Agents", href: "/dashboard/agents", icon: Bot, badge: null },
  { label: "Sources", href: "/dashboard/sources", icon: Globe, badge: null },
];

const adminNavItems = [
  { label: "Admin Mail", href: "/dashboard/admin-mail", icon: ShieldCheck, badge: null },
];

export function AppSidebar({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const { setOpen } = useSidebar();
  const { mutate: triggerVeille, isPending } = useTriggerVeille();
  const items = isAdmin ? [...navItems, ...adminNavItems] : navItems;

  const isStrategicRoute = pathname.startsWith("/dashboard/strategic");

  useEffect(() => {
    setOpen(!isStrategicRoute);
  }, [isStrategicRoute, setOpen]);

  const handleLaunchVeille = () => {
    triggerVeille(undefined, {
      onSuccess: (result) => {
        toast.success(
          `Veille terminée — ${result.trends_found} tendances, newsletter ${result.newsletter_sent ? "générée" : "non générée"}`
        );
      },
      onError: (error) => {
        toast.error(`Erreur : ${error.message}`);
      },
    });
    toast.info("Pipeline de veille lancé...");
  };

  return (
    <Sidebar collapsible="icon">
      {/* ─── Header : Logo ─── */}
      <SidebarHeader className="p-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
            <Zap className="size-4 text-primary" />
          </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="font-heading text-lg font-bold tracking-tight text-glow-sm">
              <span className="text-white">Deive</span>
              <span className="text-[#09BBD3]">X</span>
            </span>
            <span className="text-[10px] text-muted-foreground">
              YTM Tech Watch
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      {/* ─── Navigation ─── */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>

                    {item.badge === "live" && (
                      <SidebarMenuBadge>
                        <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                          <span className="relative flex size-1.5">
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
                          </span>
                          Live
                        </span>
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* ─── Stratégie ─── */}
        <SidebarGroup>
          <SidebarGroupLabel>Stratégie</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isStrategicRoute}
                  tooltip="Espace Stratégique"
                  render={<Link href="/dashboard/strategic" />}
                  className={
                    isStrategicRoute
                      ? "border-l-2 border-amber-500 bg-amber-500/10 text-amber-500"
                      : ""
                  }
                >
                  <Brain />
                  <span>Espace Stratégique</span>
                </SidebarMenuButton>
                <SidebarMenuBadge>
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-500">
                    Pro
                  </span>
                </SidebarMenuBadge>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* ─── Footer : Bouton Veille ─── */}
      <SidebarFooter>
        <Button
          variant="outline"
          className="w-full justify-start gap-2 border-primary/30 text-primary hover:bg-primary/10 hover:text-primary glow-cyan group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          onClick={handleLaunchVeille}
          disabled={isPending}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Play className="size-4" />
          )}
          <span className="group-data-[collapsible=icon]:hidden">
            {isPending ? "En cours..." : "Lancer une veille"}
          </span>
        </Button>

      </SidebarFooter>
    </Sidebar>
  );
}
