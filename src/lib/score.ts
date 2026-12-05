import type { Profile } from './types';

export type Tip = 'tipPhotos' | 'tipJob' | 'tipNat' | 'tipTags' | 'tipVer';

// profile completeness 0–100 and what is still missing
export function profileScore(p: Pick<Profile, 'job' | 'nat' | 'langs' | 'tags' | 'look' | 'rel' | 'verified'>, photoCount: number) {
  const parts: [number, Tip | null][] = [
    [(Math.min(photoCount, 3) / 3) * 30, photoCount < 3 ? 'tipPhotos' : null],
    [p.job ? 10 : 0, p.job ? null : 'tipJob'],
    [p.nat ? 10 : 0, p.nat ? null : 'tipNat'],
    [p.langs?.length ? 10 : 0, null],
    [(Math.min(p.tags?.length ?? 0, 3) / 3) * 15, (p.tags?.length ?? 0) < 3 ? 'tipTags' : null],
    [p.look ? 5 : 0, null],
    [5, null],
    [p.rel ? 5 : 0, null],
    [p.verified ? 10 : 0, p.verified ? null : 'tipVer'],
  ];
  return {
    n: Math.round(parts.reduce((a, x) => a + x[0], 0)),
    tips: parts.map((x) => x[1]).filter((x): x is Tip => x !== null),
  };
}
