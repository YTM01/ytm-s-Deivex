"use client";

import { useState, useEffect } from "react";
import { Rocket, X, FileText, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Markdown from "react-markdown";
import { cn } from "@/lib/utils";
import {
  AGENT_SETUP_FIELDS,
  getAgentConfig,
  parseReportForPrefill,
  type StrategicAgentKey,
  type SetupField,
} from "@/lib/strategic-constants";
import { TREND_CATEGORY_SHORT_LABELS } from "@/lib/trend-categories";
import type { Trend, ProjectDeliverable } from "@/types";

// ─── Props ──────────────────────────────────────────────────

interface AgentSetupProps {
  agentKey: StrategicAgentKey;
  projectId: string;
  selectedTrends: Trend[];
  previousReports: ProjectDeliverable[];
  pendingReportContent: string | null;
  onLaunchChat: (setupData: Record<string, unknown>) => void;
  onRemoveTrend: (trendId: string) => void;
}

// ─── Component ──────────────────────────────────────────────

export function AgentSetup({
  agentKey,
  selectedTrends,
  previousReports,
  pendingReportContent,
  onLaunchChat,
  onRemoveTrend,
}: AgentSetupProps) {
  const config = getAgentConfig(agentKey);
  const fields = AGENT_SETUP_FIELDS[agentKey] ?? [];
  const requiredFields = fields.filter((f) => f.required);
  const optionalFields = fields.filter((f) => !f.required);

  const [formData, setFormData] = useState<Record<string, string | string[]>>(
    {},
  );
  const [notes, setNotes] = useState("");
  const [previewReport, setPreviewReport] = useState<ProjectDeliverable | null>(
    null,
  );

  // Pre-fill from pending report
  useEffect(() => {
    if (pendingReportContent) {
      const prefill = parseReportForPrefill(agentKey, pendingReportContent);
      setFormData((prev) => ({ ...prev, ...prefill }));
    }
  }, [agentKey, pendingReportContent]);

  if (!config) return null;

  const color = config.color;

  const updateField = (name: string, value: string | string[]) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleMultiselect = (name: string, option: string) => {
    setFormData((prev) => {
      const current = (prev[name] as string[]) ?? [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [name]: next };
    });
  };

  const isFormValid = requiredFields.every((f) => {
    const val = formData[f.name];
    if (Array.isArray(val)) return val.length > 0;
    return val && val.trim().length > 0;
  });

  const handleLaunch = () => {
    onLaunchChat({
      ...formData,
      notes: notes.trim() || undefined,
      selected_trend_ids: selectedTrends.map((t) => t.id),
    });
  };

  return (
    <div className="flex-1 space-y-6 overflow-y-auto p-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div
          className="flex size-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${color}20` }}
        >
          <Sparkles className="size-5" style={{ color }} />
        </div>
        <div>
          <h1 className="font-heading text-xl font-bold">
            Configuration — {config.label}
          </h1>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>
      </div>

      {/* Section 1 — Informations de base */}
      {requiredFields.length > 0 && (
        <SetupSection title="Informations de base" color={color}>
          <div className="grid gap-4">
            {requiredFields.map((field) => (
              <FieldRenderer
                key={field.name}
                field={field}
                value={formData[field.name]}
                onChange={(v) => updateField(field.name, v)}
                onToggleMultiselect={(opt) =>
                  toggleMultiselect(field.name, opt)
                }
                color={color}
              />
            ))}
          </div>
        </SetupSection>
      )}

      {/* Section 2 — Contexte & Contraintes */}
      {optionalFields.length > 0 && (
        <SetupSection title="Contexte & Contraintes" color={color}>
          <div className="grid gap-4">
            {optionalFields.map((field) => (
              <FieldRenderer
                key={field.name}
                field={field}
                value={formData[field.name]}
                onChange={(v) => updateField(field.name, v)}
                onToggleMultiselect={(opt) =>
                  toggleMultiselect(field.name, opt)
                }
                color={color}
              />
            ))}
          </div>
        </SetupSection>
      )}

      {/* Section 3 — Tendances sélectionnées */}
      <SetupSection title="Tendances sélectionnées" color={color}>
        {selectedTrends.length === 0 ? (
          <p className="text-xs italic text-muted-foreground/50">
            Aucune tendance sélectionnée. Utilisez le sélecteur de tendances
            dans le Cockpit pour en ajouter.
          </p>
        ) : (
          <div className="space-y-2">
            {selectedTrends.map((trend) => (
              <div
                key={trend.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium">
                    {trend.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      {TREND_CATEGORY_SHORT_LABELS[trend.category]}
                    </Badge>
                    {trend.score_pertinence > 0 && (
                      <Badge variant="outline" className="text-[10px]">
                        Pertinence {trend.score_pertinence}%
                      </Badge>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveTrend(trend.id)}
                  className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-red-500/20 hover:text-red-500"
                  aria-label={`Retirer ${trend.title}`}
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SetupSection>

      {/* Section 4 — Rapports précédents */}
      <SetupSection title="Rapports précédents" color={color}>
        {pendingReportContent && (
          <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-amber-500" />
              <span className="text-sm font-medium">
                Rapport de l&apos;agent précédent
              </span>
              <Badge className="bg-amber-500/20 text-[10px] text-amber-500">
                Nouveau
              </Badge>
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {pendingReportContent.slice(0, 200)}...
            </p>
          </div>
        )}
        {previousReports.length === 0 && !pendingReportContent ? (
          <p className="text-xs italic text-muted-foreground/50">
            Aucun rapport disponible. C&apos;est normal si c&apos;est le
            premier agent.
          </p>
        ) : (
          <div className="space-y-2">
            {previousReports.map((report) => (
              <div
                key={report.id}
                className="flex items-center justify-between rounded-lg border border-border/30 bg-muted/20 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium">
                    {report.title}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {report.agent_type}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreviewReport(report)}
                  className="shrink-0 text-xs"
                >
                  Voir
                </Button>
              </div>
            ))}
          </div>
        )}
      </SetupSection>

      {/* Section 5 — Notes libres */}
      <SetupSection title="Notes libres" color={color}>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ajoutez des notes, contraintes ou précisions pour l'agent..."
          className="min-h-20 border-border/40"
        />
      </SetupSection>

      {/* Section 6 — Launch button */}
      <Button
        onClick={handleLaunch}
        disabled={!isFormValid}
        className="w-full gap-2 text-white shadow-lg"
        style={{
          backgroundColor: color,
          boxShadow: `0 0 24px -4px ${color}40`,
        }}
        size="lg"
      >
        <Rocket className="size-4" />
        Lancer la discussion
      </Button>

      {/* Report preview dialog */}
      {previewReport && (
        <Dialog
          open={!!previewReport}
          onOpenChange={() => setPreviewReport(null)}
        >
          <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="font-heading">
                {previewReport.title}
              </DialogTitle>
            </DialogHeader>
            <div className="prose prose-sm prose-invert max-w-none pt-4">
              <Markdown>{previewReport.content}</Markdown>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// ─── Section wrapper ────────────────────────────────────────

function SetupSection({
  title,
  color,
  children,
}: {
  title: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/50 p-5">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
        <span
          className="inline-block size-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        {title}
      </h2>
      {children}
    </div>
  );
}

// ─── Field renderer ─────────────────────────────────────────

function FieldRenderer({
  field,
  value,
  onChange,
  onToggleMultiselect,
  color,
}: {
  field: SetupField;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
  onToggleMultiselect: (option: string) => void;
  color: string;
}) {
  const strValue = typeof value === "string" ? value : "";
  const arrValue = Array.isArray(value) ? value : [];

  return (
    <div className="grid gap-1.5">
      <Label className="text-sm">
        {field.label}
        {field.required && (
          <span className="ml-1" style={{ color }}>
            *
          </span>
        )}
      </Label>

      {field.type === "input" && (
        <Input
          value={strValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className="border-border/50"
        />
      )}

      {field.type === "textarea" && (
        <Textarea
          value={strValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className="min-h-20 border-border/50"
        />
      )}

      {field.type === "select" && field.options && (
        <Select value={strValue} onValueChange={(v) => onChange(v ?? "")}>
          <SelectTrigger className="border-border/50">
            <SelectValue placeholder="Choisir..." />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {field.type === "multiselect" && field.options && (
        <div className="flex flex-wrap gap-2 rounded-lg border border-border/50 bg-muted/10 p-3">
          {field.options.map((opt) => (
            <label
              key={opt}
              className={cn(
                "flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors",
                arrValue.includes(opt)
                  ? "border-amber-500/50 bg-amber-500/10 text-foreground"
                  : "border-border/40 text-muted-foreground hover:border-border",
              )}
            >
              <Checkbox
                checked={arrValue.includes(opt)}
                onCheckedChange={() => onToggleMultiselect(opt)}
              />
              {opt}
            </label>
          ))}
        </div>
      )}

      {field.helpText && (
        <p className="text-[11px] text-muted-foreground/60">
          {field.helpText}
        </p>
      )}
    </div>
  );
}
