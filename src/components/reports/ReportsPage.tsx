"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Markdown from "react-markdown";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  Plus,
  Presentation,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  useExportReport,
  useGenerateReport,
  useOpportunities,
  useProjects,
  useReports,
  useTrends,
} from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { Report, ReportExportType, ReportType } from "@/types";

const REPORT_TYPES: Array<{ value: ReportType; label: string }> = [
  { value: "executive", label: "Executive" },
  { value: "investor", label: "Investor" },
  { value: "client", label: "Client" },
  { value: "market", label: "Market" },
  { value: "project", label: "Project" },
  { value: "competitive", label: "Competitive" },
];

const EXPORTS: Array<{ value: ReportExportType; label: string }> = [
  { value: "pdf", label: "PDF" },
  { value: "markdown", label: "Markdown" },
  { value: "notion", label: "Notion-ready" },
];

export function ReportsPage() {
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const reportsQuery = useReports({ limit: 50 });
  const generateReport = useGenerateReport();
  const exportReport = useExportReport();

  const reports = reportsQuery.data ?? [];
  const selectedReport =
    reports.find((report) => report.id === selectedReportId) ?? reports[0] ?? null;

  const handleExport = (report: Report, exportType: ReportExportType) => {
    exportReport.mutate(
      { id: report.id, export_type: exportType },
      {
        onSuccess: () => toast.success(`Export ${exportType} pret`),
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card/30 px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Presentation className="size-5 text-primary" />
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                Reports
              </h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Rapports premium exportables pour clients, investisseurs et projets.
            </p>
          </div>
          <Badge variant="outline">Activation OS</Badge>
        </div>
      </header>

      <section className="grid flex-1 gap-4 p-4 sm:p-6 xl:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <ReportGenerator
            isPending={generateReport.isPending}
            onGenerate={(input) =>
              generateReport.mutate(input, {
                onSuccess: (report) => {
                  setSelectedReportId(report.id);
                  toast.success("Rapport genere");
                },
                onError: (error) => toast.error(error.message),
              })
            }
          />

          <section className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground">
                Historique
              </h2>
              <Badge variant="outline">{reports.length}</Badge>
            </div>

            <div className="mt-3 space-y-2">
              {reportsQuery.isLoading ? (
                <LoadingState label="Chargement des rapports..." />
              ) : reportsQuery.isError ? (
                <InlineError message={reportsQuery.error.message} />
              ) : reports.length === 0 ? (
                <EmptyState />
              ) : (
                reports.map((report) => (
                  <button
                    key={report.id}
                    type="button"
                    className={cn(
                      "w-full rounded-lg border border-border/60 bg-background/50 p-3 text-left transition-colors hover:border-primary/40",
                      selectedReport?.id === report.id && "border-primary/50 bg-primary/5",
                    )}
                    onClick={() => setSelectedReportId(report.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-sm font-medium text-foreground">
                          {report.title}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(report.created_at), {
                            addSuffix: true,
                            locale: fr,
                          })}
                        </p>
                      </div>
                      <Badge variant="outline">{report.report_type}</Badge>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>

        <section className="min-w-0 rounded-lg border border-border bg-card">
          {selectedReport ? (
            <ReportPreview
              report={selectedReport}
              isExporting={exportReport.isPending}
              onExport={handleExport}
            />
          ) : (
            <div className="flex min-h-[520px] items-center justify-center p-6 text-center">
              <div>
                <FileText className="mx-auto size-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  Aucun rapport selectionne
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Generez un rapport pour afficher la preview.
                </p>
              </div>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function ReportGenerator({
  isPending,
  onGenerate,
}: {
  isPending: boolean;
  onGenerate: (input: {
    report_type: ReportType;
    title?: string;
    project_id?: string | null;
    trend_ids?: string[];
    opportunity_ids?: string[];
    audience?: string | null;
    objective?: string | null;
  }) => void;
}) {
  const [reportType, setReportType] = useState<ReportType>("investor");
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [trendId, setTrendId] = useState("");
  const [opportunityId, setOpportunityId] = useState("");
  const [audience, setAudience] = useState("Investisseurs / direction");
  const [objective, setObjective] = useState("");

  const projectsQuery = useProjects();
  const trendsQuery = useTrends();
  const opportunitiesQuery = useOpportunities("active");

  const projects = projectsQuery.data ?? [];
  const trends = trendsQuery.data ?? [];
  const opportunities = opportunitiesQuery.data ?? [];

  const submit = () => {
    onGenerate({
      report_type: reportType,
      title: title.trim() || undefined,
      project_id: projectId || null,
      trend_ids: trendId ? [trendId] : [],
      opportunity_ids: opportunityId ? [opportunityId] : [],
      audience: audience.trim() || null,
      objective: objective.trim() || null,
    });
  };

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Generer un rapport
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          MVP generation-centric : source, template, preview, export.
        </p>
      </div>

      <div className="mt-4 space-y-3">
        <Field label="Type">
          <select
            value={reportType}
            onChange={(event) => setReportType(event.target.value as ReportType)}
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {REPORT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Titre">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Investor report - AI market"
          />
        </Field>

        <Field label="Projet">
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Aucun projet</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Trend">
          <select
            value={trendId}
            onChange={(event) => setTrendId(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Aucune trend</option>
            {trends.slice(0, 50).map((trend) => (
              <option key={trend.id} value={trend.id}>
                {trend.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Opportunity">
          <select
            value={opportunityId}
            onChange={(event) => setOpportunityId(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Aucune opportunite</option>
            {opportunities.slice(0, 50).map((opportunity) => (
              <option key={opportunity.id} value={opportunity.id}>
                {opportunity.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Audience">
          <Input
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
            placeholder="Investisseurs, client, direction..."
          />
        </Field>

        <Field label="Objectif">
          <Textarea
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
            placeholder="Ce rapport doit aider a..."
            className="min-h-20"
          />
        </Field>

        <Button
          type="button"
          className="w-full gap-2"
          disabled={isPending}
          onClick={submit}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Generer
        </Button>
      </div>
    </section>
  );
}

function ReportPreview({
  report,
  isExporting,
  onExport,
}: {
  report: Report;
  isExporting: boolean;
  onExport: (report: Report, exportType: ReportExportType) => void;
}) {
  const markdown =
    report.latest_version?.rendered_markdown ?? "# Rapport\n\nAucune version disponible.";

  return (
    <div className="flex min-h-[520px] flex-col">
      <div className="border-b border-border p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{report.report_type}</Badge>
              <Badge variant="outline">{report.status}</Badge>
              {report.latest_version && (
                <Badge variant="outline">
                  v{report.latest_version.version_number}
                </Badge>
              )}
            </div>
            <h2 className="mt-3 font-heading text-xl font-semibold text-foreground">
              {report.title}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXPORTS.map((item) => (
              <Button
                key={item.value}
                type="button"
                variant="outline"
                size="sm"
                className="gap-2"
                disabled={isExporting}
                onClick={() => onExport(report, item.value)}
              >
                {isExporting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="prose prose-sm prose-invert max-w-none rounded-lg border border-border bg-background/50 p-5">
          <Markdown>{markdown}</Markdown>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/50 p-3 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      {label}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-background/30 p-4 text-center text-sm text-muted-foreground">
      Aucun rapport genere.
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
