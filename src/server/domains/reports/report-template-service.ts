import "server-only";

import type { GenerateReportInput } from "./report.schemas";

type ReportContext = {
  input: GenerateReportInput;
  sources: Record<string, unknown>;
  generatedAt: string;
};

type ReportTemplateOutput = {
  title: string;
  markdown: string;
  sectionsMetadata: Record<string, unknown>;
  reportSnapshot: Record<string, unknown>;
};

export function renderReportTemplate(context: ReportContext): ReportTemplateOutput {
  const title = context.input.title ?? defaultTitle(context);
  const trends = readArray(context.sources.trends);
  const opportunities = readArray(context.sources.opportunities);
  const project = readRecord(context.sources.project);
  const deliverables = readArray(context.sources.project_deliverables);
  const comments = readArray(context.sources.project_comments);
  const assignments = readArray(context.sources.project_assignments);
  const competitiveReports = readArray(context.sources.competitive_reports);

  const sections = [
    renderHeader(title, context),
    renderExecutiveSummary(context),
    renderTrendSection(trends),
    renderOpportunitySection(opportunities),
    renderProjectSection(project, deliverables, comments, assignments),
    renderCompetitiveSection(competitiveReports),
    renderRecommendedActions(context),
    renderAppendix(context),
  ].filter(Boolean);

  return {
    title,
    markdown: sections.join("\n\n"),
    sectionsMetadata: {
      section_count: sections.length,
      sections: [
        "header",
        "executive_summary",
        "trends",
        "opportunities",
        "project_context",
        "competitive_context",
        "recommended_actions",
        "appendix",
      ],
      source_counts: {
        trends: trends.length,
        opportunities: opportunities.length,
        project_deliverables: deliverables.length,
        project_comments: comments.length,
        project_assignments: assignments.length,
        competitive_reports: competitiveReports.length,
      },
    },
    reportSnapshot: {
      title,
      report_type: context.input.report_type,
      audience: context.input.audience ?? null,
      objective: context.input.objective ?? null,
      generated_at: context.generatedAt,
      source_ids: {
        project_id: context.input.project_id ?? null,
        trend_ids: context.input.trend_ids,
        opportunity_ids: context.input.opportunity_ids,
        competitive_report_ids: context.input.competitive_report_ids,
      },
    },
  };
}

function renderHeader(title: string, context: ReportContext) {
  return [
    `# ${title}`,
    "",
    `**Type**: ${context.input.report_type}`,
    `**Audience**: ${context.input.audience ?? "Direction / decision makers"}`,
    `**Generated at**: ${context.generatedAt}`,
  ].join("\n");
}

function renderExecutiveSummary(context: ReportContext) {
  const trends = readArray(context.sources.trends);
  const opportunities = readArray(context.sources.opportunities);
  const project = readRecord(context.sources.project);

  const projectLine = project
    ? `Le rapport s'appuie sur le projet strategique **${readText(project.name, "Projet")}**.`
    : "Le rapport consolide les signaux selectionnes sans projet strategique rattache.";

  return [
    "## Executive Summary",
    "",
    projectLine,
    `Il synthetise ${trends.length} tendance(s), ${opportunities.length} opportunite(s) et les elements de decision disponibles.`,
    context.input.objective
      ? `Objectif: ${context.input.objective}`
      : "Objectif: transformer la veille en decisions actionnables et partageables.",
  ].join("\n");
}

function renderTrendSection(trends: Record<string, unknown>[]) {
  if (trends.length === 0) return "";

  return [
    "## Trends Selectionnees",
    "",
    ...trends.map((trend, index) =>
      [
        `### ${index + 1}. ${readText(trend.title, "Trend")}`,
        "",
        readText(trend.summary, "Aucun resume disponible."),
        "",
        `- Categorie: ${readText(trend.category, "n/a")}`,
        `- Score pertinence: ${readNumber(trend.score_pertinence)}`,
        `- Score France: ${readNumber(trend.france_score)}`,
      ].join("\n")
    ),
  ].join("\n\n");
}

function renderOpportunitySection(opportunities: Record<string, unknown>[]) {
  if (opportunities.length === 0) return "";

  return [
    "## Opportunites Business",
    "",
    ...opportunities.map((opportunity, index) =>
      [
        `### ${index + 1}. ${readText(opportunity.title, "Opportunite")}`,
        "",
        readText(opportunity.summary, "Aucun resume disponible."),
        "",
        `- Probleme: ${readText(opportunity.problem_statement, "n/a")}`,
        `- Pourquoi maintenant: ${readText(opportunity.why_now, "n/a")}`,
        `- Angle France: ${readText(opportunity.france_angle, "n/a")}`,
        `- Risque: ${readText(opportunity.risk_summary, "n/a")}`,
      ].join("\n")
    ),
  ].join("\n\n");
}

function renderProjectSection(
  project: Record<string, unknown> | null,
  deliverables: Record<string, unknown>[],
  comments: Record<string, unknown>[],
  assignments: Record<string, unknown>[]
) {
  if (!project && deliverables.length === 0 && comments.length === 0 && assignments.length === 0) {
    return "";
  }

  return [
    "## Strategy Workspace",
    "",
    project
      ? [
          `**Projet**: ${readText(project.name, "Projet")}`,
          readText(project.description, "Aucune description."),
          `Maturite: ${readNumber(project.maturity_score)} / 100`,
        ].join("\n\n")
      : "Aucun projet rattache.",
    "",
    "### Livrables recents",
    deliverables.length > 0
      ? deliverables
          .slice(0, 5)
          .map((item) => `- **${readText(item.title, "Livrable")}** (${readText(item.agent_type, "agent")})`)
          .join("\n")
      : "- Aucun livrable.",
    "",
    "### Decisions et notes",
    comments.length > 0
      ? comments
          .slice(0, 5)
          .map((item) => `- [${readText(item.comment_type, "note")}] ${readText(item.body, "")}`)
          .join("\n")
      : "- Aucune note.",
    "",
    "### Actions ouvertes",
    assignments.length > 0
      ? assignments
          .slice(0, 5)
          .map((item) => `- ${readText(item.title, "Action")} - ${readText(item.status, "todo")}`)
          .join("\n")
      : "- Aucune action.",
  ].join("\n");
}

function renderCompetitiveSection(reports: Record<string, unknown>[]) {
  if (reports.length === 0) return "";

  return [
    "## Competitive Intelligence",
    "",
    ...reports.map((report) =>
      [
        `### ${readText(report.title, "Rapport concurrentiel")}`,
        readText(report.summary, "Aucun resume disponible."),
      ].join("\n\n")
    ),
  ].join("\n\n");
}

function renderRecommendedActions(context: ReportContext) {
  const type = context.input.report_type;
  const actions =
    type === "investor"
      ? [
          "Clarifier la these marche en une slide.",
          "Selectionner les 3 preuves les plus fortes.",
          "Transformer les risques en plan de mitigation.",
        ]
      : type === "client"
        ? [
            "Prioriser les insights par impact business.",
            "Partager une synthese courte aux parties prenantes.",
            "Planifier les actions a 7 jours.",
          ]
        : [
            "Choisir une opportunite a tester.",
            "Assigner un owner pour la prochaine etape.",
            "Revoir les signaux dans le prochain brief.",
          ];

  return ["## Recommended Actions", "", ...actions.map((action) => `- ${action}`)].join("\n");
}

function renderAppendix(context: ReportContext) {
  return [
    "## Appendix",
    "",
    "### Source IDs",
    "",
    `- Project: ${context.input.project_id ?? "n/a"}`,
    `- Trends: ${context.input.trend_ids.length > 0 ? context.input.trend_ids.join(", ") : "n/a"}`,
    `- Opportunities: ${context.input.opportunity_ids.length > 0 ? context.input.opportunity_ids.join(", ") : "n/a"}`,
    `- Competitive reports: ${
      context.input.competitive_report_ids.length > 0
        ? context.input.competitive_report_ids.join(", ")
        : "n/a"
    }`,
  ].join("\n");
}

function defaultTitle(context: ReportContext) {
  const suffix = new Date(context.generatedAt).toISOString().slice(0, 10);
  if (context.input.report_type === "investor") return `Investor Report - ${suffix}`;
  if (context.input.report_type === "client") return `Client Strategy Report - ${suffix}`;
  if (context.input.report_type === "project") return `Project Report - ${suffix}`;
  if (context.input.report_type === "competitive") return `Competitive Report - ${suffix}`;
  return `Strategic Report - ${suffix}`;
}

function readArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => isRecord(item))
    : [];
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value) : "n/a";
}
