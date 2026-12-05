// dot position on the radar: real bearing is never known to the client,
// so angles are spread with the golden angle; radius follows sqrt(km/range)
export function radarPos(index: number, km: number | null, range: number, radius: number) {
  const angle = index * 137.508 * (Math.PI / 180);
  const f = Math.sqrt(Math.min(Math.max(km ?? 1, 0.5), range) / range);
  const r = 0.18 * radius + f * 0.78 * radius;
  return { x: radius + r * Math.cos(angle), y: radius + r * Math.sin(angle) };
}
export const RANGES = [1, 5, 15] as const;
export type Range = (typeof RANGES)[number];
