"use client";

import { useState, useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Globe, Plus, Rss, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { DeleteSourceDialog } from "@/components/sources/DeleteSourceDialog";
import { SourceRowActions } from "@/components/sources/SourceRowActions";
import { cn } from "@/lib/utils";
import {
  useSources,
  useToggleSource,
  useCreateSource,
  useDeleteSource,
} from "@/lib/hooks";
import type { Source, SourceType } from "@/types";

// ─── Source type config ─────────────────────────────────────

const sourceTypeConfig: Record<
  SourceType,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    className: string;
  }
> = {
  web: {
    label: "Web",
    icon: Globe,
    className:
      "bg-[hsl(187_92%_43%/0.1)] text-[hsl(187_92%_43%)] border-[hsl(187_92%_43%/0.2)]",
  },
  social: {
    label: "Social",
    icon: Users,
    className:
      "bg-[hsl(40_96%_64%/0.1)] text-[hsl(40_96%_64%)] border-[hsl(40_96%_64%/0.2)]",
  },
  rss: {
    label: "RSS",
    icon: Rss,
    className:
      "bg-[hsl(142_71%_45%/0.1)] text-[hsl(142_71%_45%)] border-[hsl(142_71%_45%/0.2)]",
  },
};

// ─── Tabs definitions ───────────────────────────────────────

const sourceTabs: { value: string; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "web", label: "Web" },
  { value: "social", label: "Social" },
  { value: "rss", label: "RSS" },
];

// ─── Helpers ────────────────────────────────────────────────

function filterSources(sources: Source[], typeFilter: string): Source[] {
  if (typeFilter === "all") return sources;
  return sources.filter((s) => s.type === typeFilter);
}

// ─── Sources table ──────────────────────────────────────────

function SourcesTable({
  sources,
  isLoading,
}: {
  sources: Source[];
  isLoading: boolean;
}) {
  const toggleSource = useToggleSource();
  const deleteSource = useDeleteSource();
  const [sourceToDelete, setSourceToDelete] = useState<Source | null>(null);

  const handleConfirmDelete = () => {
    if (!sourceToDelete) return;

    deleteSource.mutate(sourceToDelete.id, {
      onSuccess: () => {
        toast.success(`Source "${sourceToDelete.name}" supprimée`);
        setSourceToDelete(null);
      },
      onError: (error) => {
        toast.error(`Suppression impossible : ${error.message}`);
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 rounded-lg bg-card p-3 ring-1 ring-foreground/10"
          >
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-5 w-14" />
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 w-24" />
            <div className="flex-1" />
            <Skeleton className="size-8 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  if (sources.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <Globe className="size-10 opacity-40" />
        <p className="text-sm">Aucune source dans cette catégorie</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card ring-1 ring-foreground/10">
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead>Nom</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Actif</TableHead>
            <TableHead>Dernier scraping</TableHead>
            <TableHead className="sticky right-0 z-10 w-16 bg-card text-right">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sources.map((source) => {
            const typeConfig = sourceTypeConfig[source.type];

            return (
              <TableRow key={source.id}>
                <TableCell className="font-medium">{source.name}</TableCell>
                <TableCell>
                  <span className="block max-w-[250px] truncate text-primary">
                    {source.url}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn("text-[10px]", typeConfig.className)}
                  >
                    {typeConfig.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={source.is_active}
                    onCheckedChange={(checked: boolean) =>
                      toggleSource.mutate({
                        id: source.id,
                        isActive: checked,
                      })
                    }
                  />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {source.last_scraped_at
                    ? formatDistanceToNow(new Date(source.last_scraped_at), {
                        addSuffix: true,
                        locale: fr,
                      })
                    : "Jamais"}
                </TableCell>
                <TableCell className="sticky right-0 bg-card text-right">
                  <SourceRowActions
                    source={source}
                    disabled={deleteSource.isPending}
                    onDelete={setSourceToDelete}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <DeleteSourceDialog
        source={sourceToDelete}
        open={!!sourceToDelete}
        isDeleting={deleteSource.isPending}
        onOpenChange={(open) => {
          if (!open && !deleteSource.isPending) {
            setSourceToDelete(null);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

// ─── Add source dialog ──────────────────────────────────────

function AddSourceDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [type, setType] = useState<SourceType>("web");
  const createSource = useCreateSource();

  const resetForm = () => {
    setName("");
    setUrl("");
    setType("web");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSource.mutate(
      { name, url, type },
      {
        onSuccess: () => {
          resetForm();
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajouter une source</DialogTitle>
          <DialogDescription>
            Configurez une nouvelle source de veille.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="source-name" className="text-sm font-medium">
              Nom
            </label>
            <Input
              id="source-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="TechCrunch"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="source-url" className="text-sm font-medium">
              URL
            </label>
            <Input
              id="source-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://techcrunch.com"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">Type</label>
            <Select value={type} onValueChange={(val) => { if (val) setType(val); }}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="web">Web</SelectItem>
                <SelectItem value="social">Social</SelectItem>
                <SelectItem value="rss">RSS</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="submit"
            disabled={createSource.isPending || !name || !url}
          >
            {createSource.isPending ? "Ajout en cours..." : "Ajouter"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ───────────────────────────────────────────────────

export default function SourcesPage() {
  const { data: sources, isLoading } = useSources();
  const [typeFilter, setTypeFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const allSources = useMemo(() => sources ?? [], [sources]);
  const filteredSources = useMemo(
    () => filterSources(allSources, typeFilter),
    [allSources, typeFilter]
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Sources
          </h1>
          <p className="text-sm text-muted-foreground">
            Configuration des sources de veille
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="size-4" />
          Ajouter une source
        </Button>
      </div>

      {/* Filter: type */}
      <Tabs
        defaultValue="all"
        onValueChange={setTypeFilter}
      >
        <TabsList variant="line">
          {sourceTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              {!isLoading && (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  {filterSources(allSources, tab.value).length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Table */}
      <SourcesTable sources={filteredSources} isLoading={isLoading} />

      {/* Add source dialog */}
      <AddSourceDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
