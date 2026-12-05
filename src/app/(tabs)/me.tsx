import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Badge, Btn, Chip, Field, Section, ToggleRow, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { ageFrom } from '@/lib/date';
import { useT } from '@/lib/i18n';
import { OPT, optLabel } from '@/lib/options';
import { useSignedUrls } from '@/lib/photos';
import { profileScore } from '@/lib/score';
import { supabase } from '@/lib/supabase';
import type { Gender } from '@/lib/types';

export default function Me() {
  const { t, lang } = useT();
  const { profile: p, photos, verification, update, signOut } = useAuth();
  const urls = useSignedUrls(photos[0] ? [photos[0].path] : []);
  // local slider state so the thumb moves smoothly; saved on release
  const [ageMin, setAgeMin] = useState(p?.age_min ?? 18);
  const [ageMax, setAgeMax] = useState(p?.age_max ?? 60);
  const [km, setKm] = useState(p?.max_km ?? 30);
  if (!p) return null;

  const age = ageFrom(p.birthdate);
  const sc = profileScore(p, photos.length);
  const where = [optLabel('nat', p.nat, lang), p.in_th && p.th_city ? `${t.currently} ${optLabel('th_city', p.th_city, lang)}` : '', p.stay && p.stay !== 'away' ? optLabel('stay', p.stay, lang) : ''].filter(Boolean).join(' · ');

  const del = () => Alert.alert(t.del, t.delQ, [
    { text: t.cancel, style: 'cancel' },
    {
      text: t.delYes, style: 'destructive', onPress: async () => {
        const { error } = await supabase.functions.invoke('delete-account');
        if (error) Alert.alert(t.errGeneric); else await signOut();
      },
    },
  ]);

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.c}>
        <View style={s.head}>
          <Avatar uri={photos[0] ? urls[photos[0].path] : undefined} name={p.name} size={76} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.name}>{p.name}, {age}</Text>
              {p.verified ? <Badge /> : null}
            </View>
            {where ? <Text style={s.sub}>{where}</Text> : null}
            {p.paused ? <Text style={s.paused}>{t.paused}</Text> : null}
          </View>
        </View>

        <View style={s.score}>
          <Text style={s.scoreT}>{t.complete(sc.n)}</Text>
          <View style={s.track}><View style={[s.fill, { width: `${sc.n}%` }]} /></View>
          {sc.tips.length ? <Text style={s.tips}>{sc.tips.map((k) => t[k]).join(' · ')}</Text> : null}
        </View>

        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Btn style={{ flex: 1 }} title={t.edit} onPress={() => router.push('/edit')} />
          <Btn style={{ flex: 1 }} kind="secondary" title={t.preview} onPress={() => router.push({ pathname: '/person/[id]', params: { id: p.id } })} />
        </View>

        <Section title={t.vBox}>
          {p.verified ? <Text style={s.ok}>✓ {t.vOk}</Text> : verification === 'pending' ? <Text style={s.body}>{t.vPending}</Text> : (
            <>
              <Text style={s.body}>{t.vNo}</Text>
              <Btn kind="secondary" title={t.vStart} onPress={() => router.push('/verify')} />
            </>
          )}
        </Section>

        <Section title={t.search}>
          <Field label={t.showMe}>
            <View style={st.wrap}>
              {(Object.keys(OPT.gender) as Gender[]).map((g) => {
                const on = p.show_me.includes(g);
                return <Chip key={g} label={optLabel('gender', g, lang)} on={on} onPress={() => {
                  const next = on ? p.show_me.filter((x) => x !== g) : [...p.show_me, g];
                  if (next.length) update({ show_me: next });
                }} />;
              })}
            </View>
          </Field>
          <Field label={`${t.ageRange}: ${ageMin} – ${ageMax}`}>
            <Slider minimumValue={18} maximumValue={99} step={1} value={ageMin} minimumTrackTintColor={C.red} thumbTintColor={C.red}
              onValueChange={(v) => setAgeMin(Math.min(v, ageMax))} onSlidingComplete={(v) => update({ age_min: Math.min(v, ageMax) })} />
            <Slider minimumValue={18} maximumValue={99} step={1} value={ageMax} minimumTrackTintColor={C.red} thumbTintColor={C.red}
              onValueChange={(v) => setAgeMax(Math.max(v, ageMin))} onSlidingComplete={(v) => update({ age_max: Math.max(v, ageMin) })} />
          </Field>
          <Field label={`${t.kmTo}: ${t.km(km)}`}>
            <Slider minimumValue={1} maximumValue={200} step={1} value={km} minimumTrackTintColor={C.red} thumbTintColor={C.red}
              onValueChange={setKm} onSlidingComplete={(v) => update({ max_km: v })} />
          </Field>
          <ToggleRow label={t.onlyV} value={p.only_verified} onChange={(v) => update({ only_verified: v })} />
        </Section>

        <Section title={t.app}>
          <Field label={t.appLang}>
            <View style={st.wrap}>
              {(['th', 'en'] as const).map((l) => <Chip key={l} label={t.L[l]} on={p.ui_lang === l} onPress={() => update({ ui_lang: l })} />)}
            </View>
          </Field>
          <ToggleRow label={t.autoTr} value={p.auto_translate} onChange={(v) => update({ auto_translate: v })} />
        </Section>

        <Section title={t.account}>
          <ToggleRow label={t.pause} hint={t.pauseHint} value={p.paused} onChange={(v) => update({ paused: v })} />
          <Btn kind="secondary" title={t.logout} onPress={signOut} />
          <Pressable onPress={del}><Text style={s.del}>{t.del}</Text></Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: S.lg }}>
            <Pressable onPress={() => router.push('/legal/privacy')}><Text style={s.legal}>{t.privacyL}</Text></Pressable>
            <Pressable onPress={() => router.push('/legal/terms')}><Text style={s.legal}>{t.termsL}</Text></Pressable>
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  c: { padding: S.lg, gap: S.lg, paddingBottom: 48 },
  head: { flexDirection: 'row', alignItems: 'center', gap: S.lg, marginTop: S.sm },
  name: { fontSize: 24, fontWeight: '800', color: C.ink },
  sub: { color: C.sub },
  paused: { alignSelf: 'flex-start', backgroundColor: C.plumBg, color: C.plum, paddingHorizontal: 10, paddingVertical: 3, borderRadius: R.pill, overflow: 'hidden', fontSize: 12, fontWeight: '700' },
  score: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg, gap: S.sm, borderWidth: 1, borderColor: C.line },
  scoreT: { fontWeight: '700', color: C.ink },
  track: { height: 8, borderRadius: 4, backgroundColor: C.plumBg, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: C.red },
  tips: { color: C.sub, fontSize: 13 },
  ok: { color: C.green, fontWeight: '600' },
  body: { color: C.ink, fontSize: 15, lineHeight: 21 },
  legal: { color: C.sub, fontSize: 13, textDecorationLine: 'underline' },
  del: { color: C.redDark, textAlign: 'center', paddingVertical: S.sm, fontWeight: '600' },
});
