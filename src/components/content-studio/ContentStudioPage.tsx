"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Copy,
  FileText,
  Loader2,
  PenLine,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  useContentAssets,
  useGenerateContentAsset,
  useRegenerateContentAsset,
  useTrends,
} from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type {
  ContentAsset,
  ContentAssetOutput,
  ContentFormat,
  GenerateContentAssetInput,
  Trend,
} from "@/types";

const FORMAT_OPTIONS: Array<{
  value: ContentFormat;
  label: string;
  description: string;
}> = [
  {
    value: "linkedin_post",
    label: "LinkedIn",
    description: "Post expert pret a publier",
  },
  {
    value: "x_thread",
    label: "Thread X",
    description: "Suite courte et partageable",
  },
  {
    value: "hooks",
    label: "Hooks",
    description: "Angles d'accroche scores",
  },
  {
    value: "summary",
    label: "Summary",
    description: "Brief clair et actionnable",
  },
  {
    value: "script",
    label: "Script video",
    description: "Scenes, narration, visuels",
  },
  {
    value: "cta",
    label: "CTA",
    description: "Appels a l'action par canal",
  },
];

export function ContentStudioPage() {
  const trendsQuery = useTrends();
  const assetsQuery = useContentAssets();
  const generateAsset = useGenerateContentAsset();
  const regenerateAsset = useRegenerateContentAsset();

  const [selectedTrendId, setSelectedTrendId] = useState("");
  const [format, setFormat] = useState<ContentFormat>("linkedin_post");
  const [tone, setTone] = useState("expert, direct, utile");
  const [audience, setAudience] = useState("entrepreneurs, createurs et marketeurs");
  const [goal, setGoal] = useState("transformer la tendance en contenu actionnable");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  const trends = trendsQuery.data ?? [];
  const assets = assetsQuery.data ?? [];
  const selectedTrend =
    trends.find((trend) => trend.id === selectedTrendId) ?? trends[0] ?? null;
  const selectedAsset =
    assets.find((asset) => asset.id === selectedAssetId) ?? assets[0] ?? null;

  const canGenerate = Boolean(selectedTrend) && !generateAsset.isPending;

  const latestOutput = selectedAsset?.latest_version?.output ?? null;
  const activeFormat = FORMAT_OPTIONS.find((item) => item.value === format);

  const handleGenerate = () => {
    if (!selectedTrend) {
      toast.error("Selectionnez une tendance source");
      return;
    }

    const payload: GenerateContentAssetInput = {
      source_type: "trend",
      trend_id: selectedTrend.id,
      format,
      language: "fr",
      tone,
      audience,
      goal,
    };

    generateAsset.mutate(payload, {
      onSuccess: (asset) => {
        setSelectedAssetId(asset.id);
        toast.success("Contenu genere");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    });
  };

  const handleRegenerate = (asset: ContentAsset) => {
    regenerateAsset.mutate(
      {
        id: asset.id,
        input: {
          tone,
          audience,
          goal,
          language: "fr",
        },
      },
      {
        onSuccess: (updatedAsset) => {
          setSelectedAssetId(updatedAsset.id);
          toast.success("Nouvelle version generee");
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-4 sm:px-6 lg:py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            Generation Studio
          </div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Content Studio
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Transformez une tendance source en asset exploitable, versionne et
            trace.
          </p>
        </div>
        <Badge variant="outline" className="h-7 rounded-lg">
          {assets.length} assets
        </Badge>
      </header>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <div className="flex flex-col gap-4">
          <SourcePanel
            trends={trends}
            selectedTrend={selectedTrend}
            selectedTrendId={selectedTrendId || selectedTrend?.id || ""}
            isLoading={trendsQuery.isLoading}
            error={trendsQuery.error?.message}
            onSelectTrend={setSelectedTrendId}
          />

          <FormatPanel
            format={format}
            tone={tone}
            audience={audience}
            goal={goal}
            onChangeFormat={setFormat}
            onChangeTone={setTone}
            onChangeAudience={setAudience}
            onChangeGoal={setGoal}
          />

          <section className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Preview generation
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedTrend
                    ? `${selectedTrend.title} -> ${activeFormat?.label}`
                    : "Aucune source selectionnee"}
                </p>
              </div>
              <Button
                type="button"
                className="h-10 shrink-0 gap-2"
                disabled={!canGenerate}
                onClick={handleGenerate}
              >
                {generateAsset.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                Generer
              </Button>
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <OutputPanel
            asset={selectedAsset}
            output={latestOutput}
            isLoading={generateAsset.isPending || regenerateAsset.isPending}
            onRegenerate={handleRegenerate}
          />

          <VersionHistoryPanel
            assets={assets}
            selectedAssetId={selectedAsset?.id ?? null}
            isLoading={assetsQuery.isLoading}
            error={assetsQuery.error?.message}
            onSelectAsset={setSelectedAssetId}
          />
        </div>
      </section>
    </main>
  );
}

function SourcePanel({
  trends,
  selectedTrend,
  selectedTrendId,
  isLoading,
  error,
  onSelectTrend,
}: {
  trends: Trend[];
  selectedTrend: Trend | null;
  selectedTrendId: string;
  isLoading: boolean;
  error?: string;
  onSelectTrend: (id: string) => void;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <FileText className="size-4 text-primary" />
        <h2 className="font-heading text-base font-semibold text-foreground">
          Source
        </h2>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <div className="h-10 rounded-lg bg-muted" />
          <div className="h-24 rounded-lg bg-muted" />
        </div>
      ) : error ? (
        <InlineError message={error} />
      ) : (
        <div className="space-y-3">
          <label className="sr-only" htmlFor="content-source-trend">
            Tendance source
          </label>
          <select
            id="content-source-trend"
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            value={selectedTrendId}
            onChange={(event) => onSelectTrend(event.target.value)}
          >
            {trends.map((trend) => (
              <option key={trend.id} value={trend.id}>
                {trend.title}
              </option>
            ))}
          </select>

          {selectedTrend ? (
            <article className="rounded-lg border border-border bg-background/50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{selectedTrend.category}</Badge>
                <Badge variant="outline">
                  Score {selectedTrend.score_pertinence}
                </Badge>
                <Badge variant="outline">
                  France {selectedTrend.france_score}
                </Badge>
              </div>
              <h3 className="mt-3 text-sm font-medium leading-snug text-foreground">
                {selectedTrend.title}
              </h3>
              <p className="mt-2 line-clamp-4 text-sm text-muted-foreground">
                {selectedTrend.summary}
              </p>
            </article>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Lancez une veille ou ajoutez des trends pour generer du contenu.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function FormatPanel({
  format,
  tone,
  audience,
  goal,
  onChangeFormat,
  onChangeTone,
  onChangeAudience,
  onChangeGoal,
}: {
  format: ContentFormat;
  tone: string;
  audience: string;
  goal: string;
  onChangeFormat: (format: ContentFormat) => void;
  onChangeTone: (value: string) => void;
  onChangeAudience: (value: string) => void;
  onChangeGoal: (value: string) => void;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <PenLine className="size-4 text-primary" />
        <h2 className="font-heading text-base font-semibold text-foreground">
          Format
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FORMAT_OPTIONS.map((option) => {
          const isActive = option.value === format;
          return (
            <button
              key={option.value}
              type="button"
              className={cn(
                "min-h-20 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                isActive
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-background/50 text-muted-foreground hover:bg-muted"
              )}
              aria-pressed={isActive}
              onClick={() => onChangeFormat(option.value)}
            >
              <span className="block text-sm font-medium text-foreground">
                {option.label}
              </span>
              <span className="mt-1 block text-xs leading-snug">
                {option.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Ton
          <Input
            value={tone}
            onChange={(event) => onChangeTone(event.target.value)}
            placeholder="expert, direct, utile"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Audience
          <Input
            value={audience}
            onChange={(event) => onChangeAudience(event.target.value)}
            placeholder="fondateurs, createurs, marketeurs"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Objectif
          <Textarea
            value={goal}
            onChange={(event) => onChangeGoal(event.target.value)}
            placeholder="expliquer, convaincre, inspirer une action"
            className="min-h-20 resize-none"
          />
        </label>
      </div>
    </section>
  );
}

function OutputPanel({
  asset,
  output,
  isLoading,
  onRegenerate,
}: {
  asset: ContentAsset | null;
  output: ContentAssetOutput | null;
  isLoading: boolean;
  onRegenerate: (asset: ContentAsset) => void;
}) {
  const textOutput = useMemo(() => (output ? renderOutputAsText(output) : ""), [output]);

  const handleCopy = async () => {
    if (!textOutput) return;
    await navigator.clipboard.writeText(textOutput);
    toast.success("Contenu copie");
  };

  return (
    <section className="min-h-[420px] rounded-lg border border-border bg-card p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Preview
          </h2>
          <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
            {asset?.title ?? "Aucun contenu genere"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copier le contenu"
            disabled={!textOutput}
            onClick={handleCopy}
          >
            <Copy className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Regenerer le contenu"
            disabled={!asset || isLoading}
            onClick={() => asset && onRegenerate(asset)}
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCcw className="size-4" />
            )}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <div className="h-8 rounded-lg bg-muted" />
          <div className="h-32 rounded-lg bg-muted" />
          <div className="h-24 rounded-lg bg-muted" />
        </div>
      ) : output ? (
        <div className="rounded-lg border border-border bg-background/60 p-4">
          <RenderedOutput output={output} />
        </div>
      ) : (
        <div className="flex min-h-80 items-center justify-center rounded-lg border border-dashed border-border bg-background/40 p-6 text-center">
          <div className="max-w-xs">
            <Sparkles className="mx-auto size-8 text-primary" />
            <p className="mt-3 text-sm font-medium text-foreground">
              Pret pour une premiere generation
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Choisissez une source, un format, puis lancez la generation.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function VersionHistoryPanel({
  assets,
  selectedAssetId,
  isLoading,
  error,
  onSelectAsset,
}: {
  assets: ContentAsset[];
  selectedAssetId: string | null;
  isLoading: boolean;
  error?: string;
  onSelectAsset: (assetId: string) => void;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="font-heading text-base font-semibold text-foreground">
        Version history
      </h2>
      <div className="mt-3 flex max-h-[320px] flex-col gap-2 overflow-y-auto pr-1">
        {isLoading ? (
          <>
            <div className="h-16 rounded-lg bg-muted" />
            <div className="h-16 rounded-lg bg-muted" />
          </>
        ) : error ? (
          <InlineError message={error} />
        ) : assets.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Les generations apparaitront ici.
          </p>
        ) : (
          assets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              className={cn(
                "rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selectedAssetId === asset.id
                  ? "border-primary bg-primary/10"
                  : "border-border bg-background/50 hover:bg-muted"
              )}
              onClick={() => onSelectAsset(asset.id)}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="line-clamp-1 text-sm font-medium text-foreground">
                  {asset.title}
                </span>
                <Badge variant="outline" className="shrink-0">
                  v{asset.latest_version?.version_number ?? 1}
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{formatLabel(asset.format)}</span>
                <span>{new Date(asset.updated_at).toLocaleDateString("fr-FR")}</span>
              </div>
            </button>
          ))
        )}
      </div>
    </section>
  );
}

function RenderedOutput({ output }: { output: ContentAssetOutput }) {
  if (output.format === "linkedin_post") {
    return (
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">{output.title}</h3>
        <p className="text-sm font-medium text-primary">{output.hook}</p>
        <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">
          {output.body}
        </p>
        <p className="text-sm font-medium text-foreground">{output.cta}</p>
        <div className="flex flex-wrap gap-2">
          {output.hashtags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    );
  }

  if (output.format === "x_thread") {
    return (
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">{output.title}</h3>
        {output.tweets.map((tweet) => (
          <p
            key={tweet.position}
            className="rounded-lg border border-border bg-card p-3 text-sm leading-6 text-foreground"
          >
            <span className="mr-2 text-xs text-muted-foreground">
              {tweet.position}.
            </span>
            {tweet.text}
          </p>
        ))}
        <p className="text-sm font-medium text-primary">{output.cta}</p>
      </div>
    );
  }

  if (output.format === "hooks") {
    return (
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">{output.title}</h3>
        <p className="rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary">
          {output.recommended_hook}
        </p>
        {output.hooks.map((hook) => (
          <div key={`${hook.score}-${hook.text}`} className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{hook.angle}</span>
              <Badge variant="outline">{hook.score}/100</Badge>
            </div>
            <p className="mt-2 text-sm text-foreground">{hook.text}</p>
          </div>
        ))}
      </div>
    );
  }

  if (output.format === "summary") {
    return (
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">{output.title}</h3>
        <p className="text-sm leading-6 text-foreground">{output.summary}</p>
        <ul className="space-y-2">
          {output.key_takeaways.map((takeaway) => (
            <li key={takeaway} className="text-sm text-muted-foreground">
              {takeaway}
            </li>
          ))}
        </ul>
        <p className="text-sm font-medium text-primary">{output.angle}</p>
      </div>
    );
  }

  if (output.format === "script") {
    return (
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">{output.title}</h3>
        <p className="text-sm font-medium text-primary">{output.hook}</p>
        {output.scenes.map((scene) => (
          <div key={scene.position} className="rounded-lg border border-border p-3">
            <p className="text-sm leading-6 text-foreground">{scene.narration}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Visuel: {scene.visual_hint}
            </p>
          </div>
        ))}
        <p className="text-sm font-medium text-foreground">{output.cta}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-base font-semibold text-foreground">{output.title}</h3>
      <p className="rounded-lg bg-primary/10 p-3 text-sm font-medium text-primary">
        {output.recommended_cta}
      </p>
      {output.ctas.map((cta) => (
        <div key={`${cta.channel}-${cta.text}`} className="rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{cta.channel}</Badge>
            <span className="text-xs text-muted-foreground">{cta.intent}</span>
          </div>
          <p className="mt-2 text-sm text-foreground">{cta.text}</p>
        </div>
      ))}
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

function formatLabel(format: ContentFormat) {
  return FORMAT_OPTIONS.find((option) => option.value === format)?.label ?? format;
}

function renderOutputAsText(output: ContentAssetOutput) {
  if (output.format === "linkedin_post") {
    return [
      output.hook,
      output.body,
      output.cta,
      output.hashtags.join(" "),
    ].join("\n\n");
  }

  if (output.format === "x_thread") {
    return [...output.tweets.map((tweet) => tweet.text), output.cta].join("\n\n");
  }

  if (output.format === "hooks") {
    return [
      `Recommande: ${output.recommended_hook}`,
      ...output.hooks.map((hook) => `${hook.score}/100 - ${hook.angle}: ${hook.text}`),
    ].join("\n\n");
  }

  if (output.format === "summary") {
    return [
      output.summary,
      ...output.key_takeaways.map((takeaway) => `- ${takeaway}`),
      output.angle,
    ].join("\n\n");
  }

  if (output.format === "script") {
    return [
      output.hook,
      ...output.scenes.map(
        (scene) =>
          `${scene.position}. ${scene.narration}\nVisuel: ${scene.visual_hint}`
      ),
      output.cta,
    ].join("\n\n");
  }

  return [
    `Recommande: ${output.recommended_cta}`,
    ...output.ctas.map((cta) => `${cta.channel} - ${cta.intent}: ${cta.text}`),
  ].join("\n\n");
}
