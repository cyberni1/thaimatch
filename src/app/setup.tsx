import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, Chip, ChipSelect, Field, Section, st } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { daysIn, isAdult } from '@/lib/date';
import { useT } from '@/lib/i18n';
import { OPT, optLabel, stayPatch } from '@/lib/options';
import { supabase } from '@/lib/supabase';
import type { Gender } from '@/lib/types';

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];


export default function Setup() {
  const { t, lang } = useT();
  const { session, reload } = useAuth();
  const thisYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: 63 }, (_, k) => thisYear - 18 - k), [thisYear]);

  const [name, setName] = useState('');
  const [y, setY] = useState<number | null>(null);
  const [m, setM] = useState<number | null>(null);
  const [d, setD] = useState<number | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [showMe, setShowMe] = useState<Gender[]>([]);
  const [stay, setStay] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const maxDay = y && m ? daysIn(y, m) : 31;
  const dateOk = y !== null && m !== null && d !== null && d <= maxDay;
  const adult = dateOk && isAdult(y, m, d);
  const ok = name.trim().length > 0 && adult && gender !== null && showMe.length > 0;

  const create = async () => {
    if (!session || !ok || y === null || m === null || d === null || !gender) return;
    setBusy(true); setErr(null);
    const birthdate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const { error } = await supabase.from('profiles').insert({
      id: session.user.id, name: name.trim().slice(0, 30), birthdate, gender, show_me: showMe, ui_lang: lang,
      nat: lang === 'th' ? 'th' : null, langs: lang === 'th' ? ['th'] : ['en'], ...stayPatch(stay),
    });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    await reload();
  };

  return (
    <SafeAreaView style={st.screen}>
      <ScrollView contentContainerStyle={s.c} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>{t.setupTitle}</Text>
        <Section title={t.basics}>
          <Field label={t.name}>
            <TextInput style={st.input} value={name} onChangeText={setName} maxLength={30} autoComplete="given-name" placeholder={t.name} />
          </Field>
          <Field label={`${t.birth} · ${t.year}`}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.h}>
              {years.map((v) => <Chip key={v} label={String(v)} on={y === v} onPress={() => setY(v)} />)}
            </ScrollView>
          </Field>
          <Field label={t.month}>
            <View style={st.wrap}>
              {(lang === 'th' ? MONTHS_TH : MONTHS_EN).map((lbl, k) => (
                <Chip key={lbl} label={lbl} on={m === k + 1} onPress={() => setM(k + 1)} />
              ))}
            </View>
          </Field>
          <Field label={t.day}>
            <View style={st.wrap}>
              {Array.from({ length: maxDay }, (_, k) => k + 1).map((v) => (
                <Chip key={v} label={String(v)} on={d === v} onPress={() => setD(v)} />
              ))}
            </View>
          </Field>
          {dateOk && !adult ? <Text style={s.err}>{t.mustBe18}</Text> : null}
          <Field label={t.F.gender}>
            <ChipSelect field="gender" value={gender} allowNone={false} onChange={(v) => {
              const g = v as Gender;
              setGender(g);
              if (!showMe.length) setShowMe(g === 'm' ? ['w'] : ['m']);
            }} />
          </Field>
          <Field label={t.showMe}>
            <View style={st.wrap}>
              {(Object.keys(OPT.gender) as Gender[]).map((g) => {
                const on = showMe.includes(g);
                return <Chip key={g} label={optLabel('gender', g, lang)} on={on}
                  onPress={() => setShowMe(on ? showMe.filter((x) => x !== g) : [...showMe, g])} />;
              })}
            </View>
          </Field>
          <Field label={t.stay}><ChipSelect field="stay" value={stay} onChange={setStay} /></Field>
        </Section>
        {err ? <Text style={s.err}>{err}</Text> : null}
        <Btn title={t.create} onPress={create} disabled={!ok} busy={busy} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  c: { padding: S.lg, gap: S.lg, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', color: C.ink, marginTop: S.md },
  h: { gap: S.sm, paddingRight: S.lg },
  err: { color: C.redDark, fontSize: 14 },
});
