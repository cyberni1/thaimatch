import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { optLabel } from '@/lib/options';
import { useSignedUrls } from '@/lib/photos';
import type { Card } from '@/lib/types';

export function kmText(km: number | null, t: ReturnType<typeof useT>['t']): string {
  if (km === null) return '';
  return km <= 1 ? t.lt1 : t.km(km);
}

// full-size card with photo pager; details below when `expanded`
export function ProfileCard({ p, expanded = false, fill = false }: { p: Card; expanded?: boolean; fill?: boolean }) {
  const { t, lang } = useT();
  const urls = useSignedUrls(p.photos);
  const [i, setI] = useState(0);
  const n = p.photos.length;
  const cur = p.photos[Math.min(i, Math.max(n - 1, 0))];
  const where = [optLabel('nat', p.nat, lang), p.in_th && p.th_city ? `${t.currently} ${optLabel('th_city', p.th_city, lang) || p.th_city}` : '', p.stay && p.stay !== 'away' ? optLabel('stay', p.stay, lang) : '']
    .filter(Boolean).join(' · ');
  const facts = [
    p.height ? t.cm(p.height) : '', optLabel('job', p.job, lang), optLabel('edu', p.edu, lang), optLabel('rel', p.rel, lang),
    optLabel('kids', p.kids, lang), optLabel('smoke', p.smoke, lang) && `🚬 ${optLabel('smoke', p.smoke, lang)}`,
    optLabel('drink', p.drink, lang) && `🍷 ${optLabel('drink', p.drink, lang)}`,
  ].filter(Boolean);

  return (
    <View style={[s.card, fill && { flex: 1 }]}>
      <View style={[s.photoBox, fill && { flex: 1, aspectRatio: undefined }]}>
        {cur && urls[cur] ? <Image source={{ uri: urls[cur] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : (
          <View style={[StyleSheet.absoluteFill, s.ph]}><Text style={s.phT}>{p.name[0]}</Text></View>
        )}
        {n > 1 && (
          <>
            <View style={s.bars}>{p.photos.map((_, k) => <View key={k} style={[s.bar, k === i && s.barOn]} />)}</View>
            <Pressable style={[s.tap, { left: 0 }]} onPress={() => setI((v) => Math.max(0, v - 1))} />
            <Pressable style={[s.tap, { right: 0 }]} onPress={() => setI((v) => Math.min(n - 1, v + 1))} />
          </>
        )}
        {p.super_me ? <View style={s.superB} pointerEvents="none"><Text style={s.superT}>★ {t.superMe}</Text></View> : null}
        <View style={s.shade} pointerEvents="none">
          <View style={s.nameRow}>
            <Text style={s.name}>{p.name}, {p.age}</Text>
            {p.verified ? <Badge /> : null}
          </View>
          {where ? <Text style={s.sub}>{where}</Text> : null}
          <Text style={s.sub}>{[kmText(p.km, t) && `${kmText(p.km, t)} ${t.away}`.trim(), p.active_recently ? `● ${t.online}` : ''].filter(Boolean).join(' · ')}</Text>
          {p.look ? <View style={s.look}><Text style={s.lookT}>{optLabel('look', p.look, lang)}</Text></View> : null}
        </View>
      </View>
      {expanded && (
        <View style={s.details}>
          {facts.length ? <View style={s.wrap}>{facts.map((f) => <Text key={f} style={s.fact}>{f}</Text>)}</View> : null}
          {p.langs.length ? <Text style={s.line}>🗣 {p.langs.map((l) => optLabel('langs', l, lang)).join(', ')}</Text> : null}
          {p.tags.length ? <View style={s.wrap}>{p.tags.map((g) => <Text key={g} style={[s.fact, s.tag]}>{optLabel('tags', g, lang)}</Text>)}</View> : null}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  photoBox: { aspectRatio: 3 / 4, backgroundColor: C.plumBg, justifyContent: 'flex-end' },
  ph: { alignItems: 'center', justifyContent: 'center' },
  phT: { fontSize: 96, color: C.plum, fontWeight: '800', opacity: 0.4 },
  bars: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)' },
  barOn: { backgroundColor: C.white },
  tap: { position: 'absolute', top: 0, bottom: 120, width: '40%' },
  shade: { padding: S.lg, gap: 4, backgroundColor: 'rgba(30,18,22,0.45)' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  name: { color: C.white, fontSize: 26, fontWeight: '800' },
  sub: { color: '#F5ECEF', fontSize: 14 },
  look: { alignSelf: 'flex-start', backgroundColor: C.red, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4 },
  superB: { position: 'absolute', top: 22, left: 12, backgroundColor: C.blue, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 6 },
  superT: { color: C.white, fontSize: 14, fontWeight: '800' },
  lookT: { color: C.white, fontSize: 13, fontWeight: '700' },
  details: { padding: S.lg, gap: S.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  fact: { backgroundColor: C.cream, color: C.ink, paddingHorizontal: 10, paddingVertical: 6, borderRadius: R.pill, fontSize: 13, overflow: 'hidden' },
  tag: { backgroundColor: C.plumBg, color: C.plum },
  line: { color: C.ink, fontSize: 14 },
});
