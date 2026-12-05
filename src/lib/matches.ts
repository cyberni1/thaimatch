import { C } from '@/constants/theme';

import type { MatchRow } from './types';

export type Filter = 'all' | 'fav' | 1 | 2 | 3 | 'none';

export function filterMatches(rows: MatchRow[], f: Filter): MatchRow[] {
  const out = rows.filter((r) => f === 'all' || (f === 'fav' ? r.favorite : f === 'none' ? r.grade === null : r.grade === f));
  // favourites first, rest keeps server order (latest activity)
  return [...out.filter((r) => r.favorite), ...out.filter((r) => !r.favorite)];
}

export const GRADE_COLOR: Record<1 | 2 | 3, string> = { 1: C.green, 2: C.blue, 3: '#C98A00' };

