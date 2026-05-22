"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Trend } from "@/types";

interface ChartDataPoint {
  date: string;
  count: number;
  avgPertinence: number | null;
  avgFrance: number | null;
}

function aggregateTrends(trends: Trend[]): ChartDataPoint[] {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 28);

  // Group by day
  const byDay = new Map<string, { pertinence: number[]; france: number[] }>();

  for (const t of trends) {
    const d = new Date(t.detected_at);
    if (d < cutoff) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!byDay.has(key)) byDay.set(key, { pertinence: [], france: [] });
    const bucket = byDay.get(key)!;
    bucket.pertinence.push(t.score_pertinence);
    bucket.france.push(t.france_score);
  }

  // Build all 28 days
  const points: ChartDataPoint[] = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = byDay.get(key);

    if (bucket && bucket.pertinence.length > 0) {
      const avg = (arr: number[]) =>
        Math.round(arr.reduce((s, v) => s + v, 0) / arr.length);
      points.push({
        date: label,
        count: bucket.pertinence.length,
        avgPertinence: avg(bucket.pertinence),
        avgFrance: avg(bucket.france),
      });
    } else {
      points.push({ date: label, count: 0, avgPertinence: null, avgFrance: null });
    }
  }

  return points;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { color: string; name: string; value: number | null }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-card-foreground">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name} : {entry.value ?? "—"}
        </p>
      ))}
    </div>
  );
}

interface TrendChartProps {
  trends: Trend[];
  isLoading: boolean;
}

export function TrendChart({ trends, isLoading }: TrendChartProps) {
  const data = useMemo(() => aggregateTrends(trends), [trends]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[260px] w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Évolution des scores</CardTitle>
        <CardDescription className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: "hsl(var(--chart-1))" }}
            />
            Pertinence moy.
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-full"
              style={{ backgroundColor: "hsl(var(--chart-3))" }}
            />
            France score moy.
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsl(var(--border))"
              strokeOpacity={0.5}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="avgPertinence"
              name="Pertinence"
              stroke="hsl(var(--chart-1))"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="avgFrance"
              name="France score"
              stroke="hsl(var(--chart-3))"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
