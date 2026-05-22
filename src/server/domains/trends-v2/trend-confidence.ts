import "server-only";

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function normalizeCount(value: number, saturationPoint: number) {
  if (saturationPoint <= 0) return 0;
  return clamp01(value / saturationPoint);
}

export function recencyScore(lastSeenAt: string, now = new Date()) {
  const lastSeen = new Date(lastSeenAt).getTime();
  const ageHours = Math.max(0, (now.getTime() - lastSeen) / 3_600_000);
  return clamp01(1 - ageHours / 168);
}

export function weightedScore(
  factors: Record<string, number>,
  weights: Record<string, number>
) {
  const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  if (totalWeight === 0) return 0;

  const weighted = Object.entries(weights).reduce(
    (sum, [name, weight]) => sum + clamp01(factors[name] ?? 0) * weight,
    0
  );

  return clamp01(weighted / totalWeight);
}
