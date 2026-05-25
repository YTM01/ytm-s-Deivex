"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Activity,
  AlertCircle,
  BarChart3,
  Gauge,
  ReceiptText,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUsageSummary } from "@/lib/hooks";
import type { UsageQuotaCheck, UsageSummaryItem } from "@/types";

export function UsageDashboard() {
  const [period, setPeriod] = useState<"today" | "month">("month");
  const summaryQuery = useUsageSummary(period);
  const summary = summaryQuery.data;

  const totalQuantity = useMemo(
    () =>
      summary?.totals.reduce((sum, item) => sum + Number(item.quantity), 0) ?? 0,
    [summary],
  );

  const activeQuotaCount = summary?.quotas.length ?? 0;

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card/30 px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Gauge className="size-5 text-primary" />
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                Usage
              </h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Metering, quotas et journaux billing-ready de la plateforme.
            </p>
          </div>

          <div className="flex w-full rounded-lg border border-border bg-background p-1 sm:w-auto">
            {(["today", "month"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant={period === value ? "default" : "ghost"}
                size="sm"
                className="flex-1 sm:flex-none"
                onClick={() => setPeriod(value)}
              >
                {value === "today" ? "Aujourd'hui" : "Mois"}
              </Button>
            ))}
          </div>
        </div>
      </header>

      <section className="flex-1 space-y-4 p-4 sm:p-6">
        {summaryQuery.isLoading ? (
          <UsageSkeleton />
        ) : summaryQuery.isError ? (
          <InlineError message={summaryQuery.error.message} />
        ) : summary ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <MetricTile
                icon={<Activity className="size-4" />}
                label="Unités mesurées"
                value={formatNumber(totalQuantity)}
                hint={period === "today" ? "Depuis ce matin" : "Depuis le début du mois"}
              />
              <MetricTile
                icon={<BarChart3 className="size-4" />}
                label="Origines actives"
                value={String(new Set(summary.totals.map((item) => item.event_origin)).size)}
                hint="Domaines instrumentés"
              />
              <MetricTile
                icon={<ReceiptText className="size-4" />}
                label="Quotas suivis"
                value={String(activeQuotaCount)}
                hint="Policies + overrides actifs"
              />
            </div>

            <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
              <section className="rounded-lg border border-border bg-card">
                <SectionHeader title="Usage par origine" badge={`${summary.totals.length}`} />
                <div className="divide-y divide-border">
                  {summary.totals.length === 0 ? (
                    <EmptyState label="Aucun usage mesure pour cette periode." />
                  ) : (
                    summary.totals.map((item) => (
                      <UsageRow key={usageKey(item)} item={item} />
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-lg border border-border bg-card">
                <SectionHeader title="Quotas" badge={`${summary.quotas.length}`} />
                <div className="space-y-2 p-3">
                  {summary.quotas.length === 0 ? (
                    <EmptyState label="Aucune policy active pour cet utilisateur." />
                  ) : (
                    summary.quotas.map((quota) => (
                      <QuotaRow key={`${quota.feature_key}:${quota.meter_key}:${quota.quota_period}`} quota={quota} />
                    ))
                  )}
                </div>
              </section>
            </div>

            <section className="rounded-lg border border-border bg-card">
              <SectionHeader
                title="Événements récents"
                badge={`${summary.recent_events.length}`}
              />
              <div className="divide-y divide-border">
                {summary.recent_events.length === 0 ? (
                  <EmptyState label="Aucun événement de metering enregistré." />
                ) : (
                  summary.recent_events.map((event) => (
                    <div
                      key={event.id}
                      className="grid gap-2 p-3 text-sm sm:grid-cols-[1.4fr_1fr_auto] sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {event.feature_key} / {event.meter_key}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {event.event_origin} · {event.metering_version}
                        </p>
                      </div>
                      <p className="text-muted-foreground">
                        {formatNumber(event.quantity)} {event.unit}
                      </p>
                      <p className="text-xs text-muted-foreground sm:text-right">
                        {formatDistanceToNow(new Date(event.occurred_at), {
                          addSuffix: true,
                          locale: fr,
                        })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        ) : null}
      </section>
    </main>
  );
}

function MetricTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{icon}</span>
        <Badge variant="outline">Live</Badge>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function SectionHeader({ title, badge }: { title: string; badge: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2.5">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <Badge variant="outline">{badge}</Badge>
    </div>
  );
}

function UsageRow({ item }: { item: UsageSummaryItem }) {
  return (
    <div className="grid gap-2 p-3 text-sm sm:grid-cols-[1.4fr_1fr_auto] sm:items-center">
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">
          {item.feature_key}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {item.event_origin} · {item.meter_key}
        </p>
      </div>
      <Badge variant="outline" className="w-fit">
        {item.unit}
      </Badge>
      <p className="font-mono text-sm text-foreground sm:text-right">
        {formatNumber(item.quantity)}
      </p>
    </div>
  );
}

function QuotaRow({ quota }: { quota: UsageQuotaCheck }) {
  const percent =
    quota.limit_quantity > 0
      ? Math.min((quota.used_quantity / quota.limit_quantity) * 100, 100)
      : 0;

  return (
    <div className="rounded-lg border border-border bg-background/50 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {quota.feature_key}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {quota.meter_key} · {quota.quota_period}
          </p>
        </div>
        <Badge variant={quota.allowed ? "outline" : "destructive"}>
          {quota.allowed ? "OK" : "Limite"}
        </Badge>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {formatNumber(quota.used_quantity)} / {formatNumber(quota.limit_quantity)} {quota.unit}
      </p>
    </div>
  );
}

function UsageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-lg border border-border bg-card"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-lg border border-border bg-card" />
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      <AlertCircle className="size-4" />
      <span>{message}</span>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="p-6 text-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}

function usageKey(item: UsageSummaryItem) {
  return `${item.feature_key}:${item.meter_key}:${item.event_origin}:${item.unit}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 2,
  }).format(value);
}
