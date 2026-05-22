import { cn } from "@/lib/utils";
import type { TrendCategory } from "@/types";

export const categoryConfig: Record<
  TrendCategory,
  { label: string; className: string; dot: string }
> = {
  ai: {
    label: "IA",
    dot: "bg-[hsl(187_92%_43%)]",
    className:
      "bg-[hsl(187_92%_43%/0.1)] text-[hsl(187_92%_43%)] border-[hsl(187_92%_43%/0.2)]",
  },
  business_us: {
    label: "Business US",
    dot: "bg-[hsl(38_92%_50%)]",
    className:
      "bg-[hsl(38_92%_50%/0.1)] text-[hsl(38_92%_50%)] border-[hsl(38_92%_50%/0.2)]",
  },
  emerging_trend: {
    label: "Emergent",
    dot: "bg-[hsl(263_70%_50%)]",
    className:
      "bg-[hsl(263_70%_50%/0.1)] text-[hsl(263_70%_50%)] border-[hsl(263_70%_50%/0.2)]",
  },
  marketing_growth: {
    label: "Marketing",
    dot: "bg-[hsl(342_78%_55%)]",
    className:
      "bg-[hsl(342_78%_55%/0.1)] text-[hsl(342_78%_55%)] border-[hsl(342_78%_55%/0.2)]",
  },
  productivity_tools: {
    label: "Productivite",
    dot: "bg-[hsl(158_64%_42%)]",
    className:
      "bg-[hsl(158_64%_42%/0.1)] text-[hsl(158_64%_42%)] border-[hsl(158_64%_42%/0.2)]",
  },
  ecommerce_retail: {
    label: "E-commerce",
    dot: "bg-[hsl(24_92%_52%)]",
    className:
      "bg-[hsl(24_92%_52%/0.1)] text-[hsl(24_92%_52%)] border-[hsl(24_92%_52%/0.2)]",
  },
  finance_fintech: {
    label: "Fintech",
    dot: "bg-[hsl(210_88%_56%)]",
    className:
      "bg-[hsl(210_88%_56%/0.1)] text-[hsl(210_88%_56%)] border-[hsl(210_88%_56%/0.2)]",
  },
  creators_content: {
    label: "Createurs",
    dot: "bg-[hsl(300_62%_52%)]",
    className:
      "bg-[hsl(300_62%_52%/0.1)] text-[hsl(300_62%_52%)] border-[hsl(300_62%_52%/0.2)]",
  },
};

export function scoreHsl(score: number) {
  if (score >= 70) return "var(--score-high)";
  if (score >= 40) return "var(--score-medium)";
  return "var(--score-low)";
}

function gaugeConstants(size: number, strokeWidth: number) {
  const radius = (size - strokeWidth) / 2;
  return { radius, circumference: 2 * Math.PI * radius };
}

const SM = gaugeConstants(40, 3.5);
const LG = gaugeConstants(56, 4);

export function CircularGauge({
  score,
  label,
  hint,
  size = "sm",
  className,
}: {
  score: number;
  label: React.ReactNode;
  hint?: string;
  size?: "sm" | "lg";
  className?: string;
}) {
  const hsl = scoreHsl(score);
  const isLg = size === "lg";
  const gaugeSize = isLg ? 56 : 40;
  const strokeWidth = isLg ? 4 : 3.5;
  const { radius, circumference } = isLg ? LG : SM;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className="relative shrink-0"
        style={{ width: gaugeSize, height: gaugeSize }}
      >
        <svg
          width={gaugeSize}
          height={gaugeSize}
          viewBox={`0 0 ${gaugeSize} ${gaugeSize}`}
          className="-rotate-90"
        >
          <circle
            cx={gaugeSize / 2}
            cy={gaugeSize / 2}
            r={radius}
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={gaugeSize / 2}
            cy={gaugeSize / 2}
            r={radius}
            fill="none"
            stroke={`hsl(${hsl})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center font-bold tabular-nums",
            isLg ? "text-sm" : "text-[11px]"
          )}
          style={{ color: `hsl(${hsl})` }}
        >
          {score}
        </span>
      </div>
      <div className="flex flex-col">
        <span
          className={cn(
            "leading-tight text-muted-foreground",
            isLg ? "text-xs" : "text-[10px]"
          )}
        >
          {label}
        </span>
        {hint && (
          <span className="hidden italic text-[10px] text-muted-foreground/70 md:block">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}
