"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";
import { useCreateProject } from "@/lib/hooks";
import { toast } from "sonner";

const SECTORS = [
  "Tech/SaaS",
  "E-commerce",
  "Services",
  "Santé",
  "Finance",
  "Éducation",
  "Autre",
] as const;

const AUDIENCES = [
  "Solo/Auto-entrepreneur",
  "Indépendant",
  "Startup",
  "PME",
  "Équipe marketing",
  "Équipe commerciale",
] as const;

interface CreateProjectDialogProps {
  children: React.ReactElement<{ onClick?: () => void }>;
}

export function CreateProjectDialog({ children }: CreateProjectDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sector, setSector] = useState("");
  const [targetAudience, setTargetAudience] = useState("");

  const router = useRouter();
  const { mutate: createProject, isPending } = useCreateProject();

  const resetForm = () => {
    setName("");
    setDescription("");
    setSector("");
    setTargetAudience("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Le nom du projet est requis");
      return;
    }

    if (!description.trim()) {
      toast.error("La description est requise");
      return;
    }

    createProject(
      {
        name: name.trim(),
        description: description.trim(),
        sector: sector || undefined,
        target_audience: targetAudience || undefined,
      },
      {
        onSuccess: (project) => {
          toast.success(`Projet "${project.name}" créé`);
          setOpen(false);
          resetForm();
          router.push(`/dashboard/strategic/${project.id}`);
        },
        onError: (error) => {
          toast.error(`Erreur : ${error.message}`);
        },
      },
    );
  };

  return (
    <>
      <span onClick={() => setOpen(true)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOpen(true); }}>
        {children}
      </span>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-amber-500/20 sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-lg">
              <Sparkles className="size-5 text-amber-500" />
              Nouveau projet stratégique
            </DialogTitle>
            <DialogDescription>
              Décrivez votre projet. 7 agents spécialisés affineront les détails
              avec vous.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="grid gap-5 py-4">
            <div className="grid gap-2">
              <Label htmlFor="project-name">
                Nom du projet <span className="text-amber-500">*</span>
              </Label>
              <Input
                id="project-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: SaaS de facturation pour freelances"
                className="border-border/60 focus-visible:border-amber-500/50 focus-visible:ring-amber-500/20"
                autoFocus
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="project-description">
                Décrivez votre idée <span className="text-amber-500">*</span>
              </Label>
              <Textarea
                id="project-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez votre idée, le problème que vous résolvez, votre vision..."
                className="min-h-24 border-border/60 focus-visible:border-amber-500/50 focus-visible:ring-amber-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Secteur</Label>
                <Select
                  value={sector}
                  onValueChange={(v) => setSector(v ?? "")}
                >
                  <SelectTrigger className="border-border/60">
                    <SelectValue placeholder="Choisir..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SECTORS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Cible</Label>
                <Select
                  value={targetAudience}
                  onValueChange={(v) => setTargetAudience(v ?? "")}
                >
                  <SelectTrigger className="border-border/60">
                    <SelectValue placeholder="Choisir..." />
                  </SelectTrigger>
                  <SelectContent>
                    {AUDIENCES.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                disabled={isPending || !name.trim() || !description.trim()}
                className="w-full gap-2 bg-amber-500 text-white shadow-[0_0_20px_-4px_hsl(38_92%_50%/0.3)] hover:bg-amber-600"
              >
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {isPending ? "Création en cours..." : "Créer le projet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
