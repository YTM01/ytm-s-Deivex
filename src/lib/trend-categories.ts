import type { TrendCategory } from "@/types";

export const TREND_CATEGORY_VALUES = [
  "ai",
  "business_us",
  "emerging_trend",
  "marketing_growth",
  "productivity_tools",
  "ecommerce_retail",
  "finance_fintech",
  "creators_content",
] as const satisfies readonly TrendCategory[];

export const TREND_CATEGORY_OPTIONS: Array<{
  value: TrendCategory;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "ai",
    label: "IA",
    shortLabel: "IA",
    description:
      "intelligence artificielle, LLM, ML, computer vision, robotique IA, outils IA, agents",
  },
  {
    value: "business_us",
    label: "Business US",
    shortLabel: "Business",
    description:
      "SaaS, startups US, levees de fonds, acquisitions, IPO, marche US",
  },
  {
    value: "emerging_trend",
    label: "Emergentes",
    shortLabel: "Emergentes",
    description:
      "tendances emergentes transversales, signaux faibles, nouveaux usages",
  },
  {
    value: "marketing_growth",
    label: "Marketing & Growth",
    shortLabel: "Marketing",
    description:
      "acquisition, SEO, social media, paid ads, funnels, influence, growth loops, campagnes virales",
  },
  {
    value: "productivity_tools",
    label: "Productivite & No-Code",
    shortLabel: "Productivite",
    description:
      "outils SaaS, automatisation, no-code, low-code, workflows, agents metier, collaboration",
  },
  {
    value: "ecommerce_retail",
    label: "E-commerce & Retail",
    shortLabel: "E-commerce",
    description:
      "DTC, marketplaces, social commerce, retail media, pricing, livraison, experience client",
  },
  {
    value: "finance_fintech",
    label: "Finance & Fintech",
    shortLabel: "Fintech",
    description:
      "paiements, banking, comptabilite automatisee, finance embarquee, crypto utile, financement startups",
  },
  {
    value: "creators_content",
    label: "Createurs & Contenu",
    shortLabel: "Createurs",
    description:
      "creator economy, newsletters, YouTube, TikTok, formats de contenu, monetisation, outils createurs",
  },
];

export const TREND_CATEGORY_LABELS = Object.fromEntries(
  TREND_CATEGORY_OPTIONS.map((category) => [category.value, category.label])
) as Record<TrendCategory, string>;

export const TREND_CATEGORY_SHORT_LABELS = Object.fromEntries(
  TREND_CATEGORY_OPTIONS.map((category) => [
    category.value,
    category.shortLabel,
  ])
) as Record<TrendCategory, string>;

export const TREND_CATEGORY_PROMPT_LINES = TREND_CATEGORY_OPTIONS.map(
  (category) => `- "${category.value}" : ${category.description}`
).join("\n");

export const TREND_CATEGORY_JSON_UNION = TREND_CATEGORY_VALUES.map(
  (category) => `"${category}"`
).join(" | ");

export const TREND_CATEGORY_ALLOWED_VALUES = JSON.stringify(
  TREND_CATEGORY_VALUES
);

export const TREND_CATEGORY_JSON_EXAMPLE = TREND_CATEGORY_VALUES[0];
