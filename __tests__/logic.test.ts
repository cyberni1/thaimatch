/// <reference types="jest" />
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => null), setItem: jest.fn(async () => undefined) }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'de' }] }));

import { ageFrom, daysIn, isAdult } from '@/lib/date';
import { detectLang, DICTS } from '@/lib/i18n';
import { filterMatches } from '@/lib/matches';
import { isMoneyText } from '@/lib/money';
import { OPT, optLabel, stayPatch } from '@/lib/options';
import { LEGAL } from '@/lib/legal';
import { radarPos } from '@/lib/radar';
import { profileScore } from '@/lib/score';
import type { MatchRow } from '@/lib/types';

describe('i18n', () => {
  it('Thai and English have exactly the same keys', () => {
    const shape = (o: object): string[] => Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === 'object' && !Array.isArray(v) ? shape(v).map((x) => `${k}.${x}`) : [k]).sort();
    expect(shape(DICTS.th)).toEqual(shape(DICTS.en));
  });
  it('no empty strings', () => {
    for (const d of Object.values(DICTS)) {
      for (const [k, v] of Object.entries(d)) if (typeof v === 'string' && k !== 'away') expect(v.length).toBeGreaterThan(0);
    }
  });
  it('onboarding has 5 slides in both languages', () => {
    expect(DICTS.en.onb).toHaveLength(5);
    expect(DICTS.th.onb).toHaveLength(5);
  });
  it('non-Thai phones get English', () => {
    expect(detectLang()).toBe('en');
  });
  it('only th and en exist', () => {
    expect(Object.keys(DICTS).sort()).toEqual(['en', 'th']);
  });
});

describe('options', () => {
  it('every option has English and Thai labels', () => {
    for (const [f, d] of Object.entries(OPT)) {
      for (const [k, v] of Object.entries(d)) {
        expect([f, k, v[0].length > 0 && v[1].length > 0]).toEqual([f, k, true]);
      }
    }
  });
  it('looking for has all six choices', () => {
    expect(Object.keys(OPT.look)).toEqual(['rel', 'mar', 'fri', 'fun', 'adv', 'open']);
  });
  it('gender has woman, man, ladyboy', () => {
    expect(Object.keys(OPT.gender)).toEqual(['w', 'm', 'lb']);
  });
  it('optLabel handles null and unknown keys', () => {
    expect(optLabel('job', null, 'en')).toBe('');
    expect(optLabel('job', 'nope', 'th')).toBe('');
    expect(optLabel('job', 'teach', 'th')).toBe('ครู');
  });
});

describe('money warning', () => {
  it.each(['Please send money', 'Can you transfer 5000?', 'โอนเงินให้หน่อย', 'my PromptPay is', 'Western Union'])('flags %s', (m) => {
    expect(isMoneyText(m)).toBe(true);
  });
  it.each(['Coffee at 6?', 'สวัสดีค่ะ', '', null, undefined])('does not flag %s', (m) => {
    expect(isMoneyText(m)).toBe(false);
  });
});

describe('dates', () => {
  const now = new Date(2026, 11, 5);
  it('18th birthday today counts as adult', () => {
    expect(isAdult(2008, 12, 5, now)).toBe(true);
    expect(isAdult(2008, 12, 6, now)).toBe(false);
  });
  it('days in month incl. leap year', () => {
    expect(daysIn(2024, 2)).toBe(29);
    expect(daysIn(2025, 2)).toBe(28);
    expect(daysIn(2025, 4)).toBe(30);
  });
  it('age respects birthday', () => {
    expect(ageFrom('1990-12-05', now)).toBe(36);
    expect(ageFrom('1990-12-06', now)).toBe(35);
  });
});

describe('profile score', () => {
  const base = { job: null, nat: null, langs: [], tags: [], look: null, rel: null, verified: false };
  it('empty profile only gets the base 5', () => {
    expect(profileScore(base, 0).n).toBe(5);
    expect(profileScore(base, 0).tips).toEqual(['tipPhotos', 'tipJob', 'tipNat', 'tipTags', 'tipVer']);
  });
  it('full profile is 100 with no tips', () => {
    const r = profileScore({ job: 'it', nat: 'de', langs: ['en'], tags: ['a', 'b', 'c'], look: 'rel', rel: 'none', verified: true }, 3);
    expect(r).toEqual({ n: 100, tips: [] });
  });
});

describe('radar', () => {
  it('dots stay inside the circle for all ranges', () => {
    for (const range of [1, 5, 15]) {
      for (let i = 0; i < 60; i++) {
        const { x, y } = radarPos(i, (i % 20) + 0.2, range, 100);
        expect(Math.hypot(x - 100, y - 100)).toBeLessThanOrEqual(100);
      }
    }
  });
  it('farther people sit farther out', () => {
    const near = radarPos(0, 1, 15, 100);
    const far = radarPos(0, 14, 15, 100);
    expect(Math.hypot(far.x - 100, far.y - 100)).toBeGreaterThan(Math.hypot(near.x - 100, near.y - 100));
  });
});

describe('match filter', () => {
  const m = (id: string, grade: 1 | 2 | 3 | null, favorite: boolean) =>
    ({ match_id: id, grade, favorite, created_at: '', note: null, last: null, unread: 0, profile: {} }) as unknown as MatchRow;
  const rows = [m('a', 1, false), m('b', null, true), m('c', 3, false), m('d', 1, true)];
  it('favourites come first', () => {
    expect(filterMatches(rows, 'all').map((r) => r.match_id)).toEqual(['b', 'd', 'a', 'c']);
  });
  it('grade filter is independent of favourite', () => {
    expect(filterMatches(rows, 1).map((r) => r.match_id)).toEqual(['d', 'a']);
    expect(filterMatches(rows, 'none').map((r) => r.match_id)).toEqual(['b']);
    expect(filterMatches(rows, 'fav').map((r) => r.match_id)).toEqual(['b', 'd']);
  });
});

describe('stayPatch', () => {
  it('holiday/live/work count as in Thailand, away and none do not', () => {
    expect(stayPatch('holiday')).toEqual({ stay: 'holiday', in_th: true });
    expect(stayPatch('live').in_th).toBe(true);
    expect(stayPatch('away')).toEqual({ stay: 'away', in_th: false });
    expect(stayPatch(null)).toEqual({ stay: null, in_th: false });
  });
});

describe('legal texts', () => {

  it('EN and TH have the same number of sections and no empty text', () => {
    for (const doc of ['privacy', 'terms'] as const) {
      expect(LEGAL[doc].th.sections.length).toBe(LEGAL[doc].en.sections.length);
      for (const l of ['en', 'th'] as const) for (const [h, b] of LEGAL[doc][l].sections) expect(h.length && b.length).toBeTruthy();
    }
  });
});
