import "server-only";

import { ValidationAppError, normalizeError, type AppError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import type { Tables } from "@/lib/supabase";
import {
  OPPORTUNITY_GENERATION_VERSION,
  opportunitySnapshotSchema,
  type OpportunityNextAction,
  type OpportunitySnapshot,
} from "./opportunity.schemas";
import { buildOpportunityInputHash } from "./opportunity-fingerprint";

const CATEGORY_CONTEXT = {
  ai: {
    targetUsers: ["startups IA", "consultants", "equipes produit", "agences"],
    market: "Le marche IA recompense les acteurs capables de transformer une avance technologique en workflow concret.",
    france: "Le marche francophone reste en phase de rattrapage, ce qui cree une fenetre d'adaptation locale.",
    risk: "Risque de commoditisation rapide et de dependance aux plateformes IA dominantes.",
  },
  business_us: {
    targetUsers: ["fondateurs", "consultants", "PME B2B", "directions innovation"],
    market: "Les signaux business US peuvent devenir des playbooks exploitables avant leur diffusion en Europe.",
    france: "Le decalage US -> France peut etre utilise comme avantage d'anticipation.",
    risk: "Risque d'inadequation culturelle ou reglementaire si le modele est copie sans adaptation.",
  },
  emerging_trend: {
    targetUsers: ["early adopters", "createurs", "analystes", "VC scouts"],
    market: "Les signaux emergents sont utiles quand ils sont convertis en tests rapides avant saturation.",
    france: "La France peut capter l'opportunite si l'offre est pedagogique et localisee.",
    risk: "Risque d'immaturite du marche et de timing trop precoce.",
  },
  marketing_growth: {
    targetUsers: ["marketeurs", "agences", "createurs", "solopreneurs"],
    market: "Les equipes growth cherchent des angles nouveaux pour reduire le cout d'acquisition et augmenter la conversion.",
    france: "Un positionnement francophone peut differencier l'offre dans un marche encore moins outille.",
    risk: "Risque de saturation rapide des tactiques et de baisse de performance.",
  },
  productivity_tools: {
    targetUsers: ["equipes ops", "freelances", "PME", "consultants no-code"],
    market: "La productivite devient achetable sous forme d'automatisations verticalisees et mesurables.",
    france: "Les PME francaises cherchent des outils simples, compatibles avec leurs process existants.",
    risk: "Risque d'adoption lente si le gain de temps n'est pas immediatement visible.",
  },
  ecommerce_retail: {
    targetUsers: ["e-commercants", "retailers", "agences e-commerce", "DNVB"],
    market: "Le retail cherche des leviers pour personnaliser, automatiser et proteger ses marges.",
    france: "Le marche francais valorise la preuve ROI et la simplicite operationnelle.",
    risk: "Risque de dependance aux plateformes, aux marges faibles et a la saisonnalite.",
  },
  finance_fintech: {
    targetUsers: ["fintech", "DAF", "consultants finance", "PME regulees"],
    market: "La fintech cree des opportunites fortes quand la confiance, la conformite et l'automatisation se rejoignent.",
    france: "Le cadre reglementaire francais peut devenir un avantage si l'offre est compliance-first.",
    risk: "Risque reglementaire eleve, cycles de vente plus longs et besoin de credibilite.",
  },
  creators_content: {
    targetUsers: ["createurs", "coachs", "media independants", "agences contenu"],
    market: "Les createurs monetisent mieux quand ils transforment les signaux en formats repetables.",
    france: "Le contenu francophone manque souvent de systemes de veille-action rapides.",
    risk: "Risque de faible willingness-to-pay hors audiences professionnelles.",
  },
} as const;

export function mapTrendToOpportunity(
  trend: Tables<"trends">
): Result<{ snapshot: OpportunitySnapshot; inputHash: string }, AppError> {
  try {
    const context = CATEGORY_CONTEXT[trend.category];
    const title = `Opportunite: ${trend.title}`.slice(0, 175);
    const summary = `Transformer cette tendance en offre, contenu ou test business cible: ${trend.summary}`.slice(0, 880);
    const scoreSignal =
      trend.score_pertinence >= 80
        ? "Le signal est fort et merite un test rapide."
        : trend.score_pertinence >= 60
          ? "Le signal est interessant mais doit etre valide par un test court."
          : "Le signal reste exploratoire et doit etre surveille avant investissement lourd.";

    const snapshot = opportunitySnapshotSchema.safeParse({
      title,
      summary,
      problem_statement: `Les utilisateurs voient monter "${trend.title}", mais manquent d'un angle concret pour en faire une decision, une offre ou une action mesurable.`,
      target_users: context.targetUsers,
      market_context: `${context.market} ${scoreSignal}`,
      why_now: buildWhyNow(trend),
      france_angle: `${context.france} France score: ${trend.france_score}/100.`,
      risk_summary: `${context.risk} Le risque doit etre reduit par une validation en petit perimetre avant industrialisation.`,
      next_actions: buildNextActions(trend),
      source_snapshot: {
        trend_id: trend.id,
        title: trend.title,
        summary: trend.summary,
        category: trend.category,
        score_pertinence: trend.score_pertinence,
        france_score: trend.france_score,
        tags: trend.tags,
        sources_count: trend.sources.length,
        detected_at: trend.detected_at,
        generation_version: OPPORTUNITY_GENERATION_VERSION,
      },
    });

    if (!snapshot.success) {
      return err(
        new ValidationAppError("Invalid opportunity snapshot", {
          issues: snapshot.error.issues,
        })
      );
    }

    return ok({
      snapshot: snapshot.data,
      inputHash: buildOpportunityInputHash(OPPORTUNITY_GENERATION_VERSION, {
        trend,
        snapshot: snapshot.data,
      }),
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

function buildWhyNow(trend: Tables<"trends">) {
  const detectedAt = new Date(trend.detected_at).getTime();
  const ageDays = Number.isFinite(detectedAt)
    ? Math.max(0, Math.round((Date.now() - detectedAt) / 86_400_000))
    : null;

  if (ageDays !== null && ageDays <= 7) {
    return `Signal tres recent, detecte il y a ${ageDays} jour(s). Le bon mouvement est de tester avant que le sujet devienne banal.`;
  }

  if (trend.score_pertinence >= 75) {
    return "La pertinence elevee indique une fenetre d'action maintenant: cadrer une offre, publier un angle ou lancer une validation.";
  }

  return "Le timing est favorable pour une veille active et un petit test exploratoire, sans investissement lourd immediat.";
}

function buildNextActions(trend: Tables<"trends">): OpportunityNextAction[] {
  const actions: OpportunityNextAction[] = [
    {
      label: "Tester une promesse",
      description: `Formuler une promesse simple autour de "${trend.title}" et la tester avec 5 prospects ou lecteurs.`,
      priority: "high",
      effort: "low",
    },
    {
      label: "Construire un angle marche",
      description: "Identifier le segment qui ressent le plus fortement le probleme et documenter son workflow actuel.",
      priority: "high",
      effort: "medium",
    },
    {
      label: "Produire une preuve",
      description: "Creer un mini-cas, une demo ou un contenu expert pour mesurer l'interet reel.",
      priority: "medium",
      effort: "medium",
    },
  ];

  if (trend.france_score >= 70) {
    actions.push({
      label: "Localiser pour la France",
      description: "Adapter l'angle, les exemples et les objections au marche francophone avant diffusion.",
      priority: "medium",
      effort: "low",
    });
  }

  return actions;
}
