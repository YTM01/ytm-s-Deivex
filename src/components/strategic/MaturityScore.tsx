"use client";

const CIRCUMFERENCE = 2 * Math.PI * 50;

function getStrokeColor(score: number): string {
  if (score < 30) return "#ef4444";
  if (score < 70) return "#f59e0b";
  return "#10b981";
}

interface MaturityScoreProps {
  score: number;
  size?: number;
}

export function MaturityScore({ score, size = 120 }: MaturityScoreProps) {
  const clamped = Math.min(Math.max(score, 0), 100);
  const offset = CIRCUMFERENCE - (CIRCUMFERENCE * clamped) / 100;
  const strokeColor = getStrokeColor(clamped);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full">
        {/* Background circle */}
        <circle
          cx={60}
          cy={60}
          r={50}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={10}
        />
        {/* Foreground circle */}
        <circle
          cx={60}
          cy={60}
          r={50}
          fill="none"
          stroke={strokeColor}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
          style={{ transition: "stroke-dashoffset 1s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-3xl font-bold">{clamped}%</span>
        <span className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
          Maturité
        </span>
      </div>
    </div>
  );
}
