import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChipMulti, ChipSelect, Field, Section, ToggleRow, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth, type Photo } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { MAX_PHOTOS, MAX_TAGS } from '@/lib/options';
import { uploadImage, useSignedUrls } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import type { Gender, ProfileUpdate } from '@/lib/types';

// rewrite positions 0..n-1 in one statement (unique constraint is deferred)
async function savePositions(uid: string, list: Photo[]) {
  if (!list.length) return;
  await supabase.from('photos').upsert(list.map((p, i) => ({ id: p.id, user_id: uid, path: p.path, position: i })));
}

export default function Edit() {
  const { t } = useT();
  const { session, profile: p, photos, update, reload } = useAuth();
  const urls = useSignedUrls(photos.map((x) => x.path));
  const [height, setHeight] = useState(p?.height ?? 170);
  // multi-select lists live locally so fast taps build on each other
  const [langs, setLangs] = useState<string[]>(p?.langs ?? []);
  const [tags, setTags] = useState<string[]>(p?.tags ?? []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!p || !session) return null;
  const uid = session.user.id;

  const set = async (patch: ProfileUpdate) => {
    const e = await update(patch);
    setErr(e);
  };

  const add = async () => {
    if (photos.length >= MAX_PHOTOS) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 4], quality: 1 });
    if (r.canceled || !r.assets?.[0]) return;
    setBusy(true); setErr(null);
    try {
      const img = await ImageManipulator.manipulate(r.assets[0].uri).resize({ width: 1080 }).renderAsync();
      const out = await img.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
      const path = await uploadImage('photos', uid, out.uri);
      const { error } = await supabase.from('photos').insert({ user_id: uid, path, position: photos.length });
      if (error) throw error;
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : t.errGeneric);
    } finally { setBusy(false); }
  };

  const makeMain = async (ph: Photo) => {
    if (ph.position === 0) return;
    setBusy(true);
    await savePositions(uid, [ph, ...photos.filter((x) => x.id !== ph.id)]);
    await reload(); setBusy(false);
  };

  const remove = (ph: Photo) => Alert.alert(t.photos, undefined, [
    { text: t.cancel, style: 'cancel' },
    {
      text: '🗑', style: 'destructive', onPress: async () => {
        setBusy(true);
        await supabase.from('photos').delete().eq('id', ph.id);
        await supabase.storage.from('photos').remove([ph.path]);
        await savePositions(uid, photos.filter((x) => x.id !== ph.id));
        await reload(); setBusy(false);
      },
    },
  ]);

  return (
    <SafeAreaView style={st.screen}>
      <View style={s.top}>
        <Text style={s.title}>{t.edit}</Text>
        <Pressable hitSlop={12} onPress={() => router.back()}><Text style={s.done}>{t.done}</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={s.c}>
        {err ? <Text style={s.err}>{err}</Text> : null}
        <Section title={t.photos} hint={`${photos.length}/${MAX_PHOTOS}`}>
          <Text style={s.hint}>{t.photosHint}</Text>
          <View style={s.grid}>
            {photos.map((ph) => (
              <Pressable key={ph.id} style={s.cell} onPress={() => makeMain(ph)} onLongPress={() => remove(ph)}>
                {urls[ph.path] ? <Image source={{ uri: urls[ph.path] }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                {ph.position === 0 ? <Text style={s.main}>{t.main}</Text> : null}
              </Pressable>
            ))}
            {photos.length < MAX_PHOTOS && (
              <Pressable style={[s.cell, s.add]} onPress={add} disabled={busy}>
                {busy ? <ActivityIndicator color={C.red} /> : <Text style={s.addT}>{t.add}</Text>}
              </Pressable>
            )}
          </View>
        </Section>

        <Section title={t.basics}>
          <Field label={t.F.gender}>
            <ChipSelect field="gender" value={p.gender} allowNone={false} onChange={(v) => v && set({ gender: v as Gender })} />
          </Field>
          <Field label={`${t.height}: ${t.cm(height)}`}>
            <Slider minimumValue={140} maximumValue={210} step={1} value={height} minimumTrackTintColor={C.red} thumbTintColor={C.red}
              onValueChange={setHeight} onSlidingComplete={(v) => set({ height: v })} />
          </Field>
          <Field label={t.F.job}><ChipSelect field="job" value={p.job} onChange={(v) => set({ job: v })} /></Field>
          <Field label={t.F.nat}><ChipSelect field="nat" value={p.nat} onChange={(v) => set({ nat: v })} /></Field>
          <Field label={t.F.edu}><ChipSelect field="edu" value={p.edu} onChange={(v) => set({ edu: v })} /></Field>
          <Field label={t.F.look}><ChipSelect field="look" value={p.look} onChange={(v) => set({ look: v })} /></Field>
        </Section>

        <Section title={t.where}>
          <ToggleRow label={t.inTh} value={p.in_th} onChange={(v) => set({ in_th: v })} />
          {p.in_th && (
            <>
              <ChipSelect field="th_city" value={p.th_city} onChange={(v) => set({ th_city: v })} />
              <Field label={t.stay}><ChipSelect field="stay" value={p.stay} onChange={(v) => set({ stay: v })} /></Field>
            </>
          )}
        </Section>

        <Section title={t.langs}>
          <ChipMulti field="langs" value={langs} onChange={(v) => { setLangs(v); set({ langs: v }); }} />
        </Section>

        <Section title={t.tags} hint={`${t.tagsMax} · ${tags.length}/${MAX_TAGS}`}>
          <ChipMulti field="tags" value={tags} max={MAX_TAGS} onChange={(v) => { setTags(v); set({ tags: v }); }} />
        </Section>

        <Section title={t.values}>
          <Field label={t.F.rel}><ChipSelect field="rel" value={p.rel} onChange={(v) => set({ rel: v })} /></Field>
          <Field label={t.F.rel_imp}><ChipSelect field="rel_imp" value={p.rel_imp} onChange={(v) => set({ rel_imp: v })} /></Field>
          <Field label={t.F.kids}><ChipSelect field="kids" value={p.kids} onChange={(v) => set({ kids: v })} /></Field>
          <Field label={t.F.want_kids}><ChipSelect field="want_kids" value={p.want_kids} onChange={(v) => set({ want_kids: v })} /></Field>
        </Section>

        <Section title={t.life}>
          <Field label={t.F.smoke}><ChipSelect field="smoke" value={p.smoke} onChange={(v) => set({ smoke: v })} /></Field>
          <Field label={t.F.drink}><ChipSelect field="drink" value={p.drink} onChange={(v) => set({ drink: v })} /></Field>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md },
  title: { fontSize: 22, fontWeight: '800', color: C.ink },
  done: { color: C.red, fontSize: 17, fontWeight: '700' },
  c: { padding: S.lg, paddingTop: 0, gap: S.lg, paddingBottom: 48 },
  err: { color: C.redDark },
  hint: { color: C.sub, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  cell: { width: '31.5%', aspectRatio: 3 / 4, borderRadius: R.sm, overflow: 'hidden', backgroundColor: C.plumBg, justifyContent: 'flex-end' },
  main: { backgroundColor: C.red, color: C.white, fontSize: 11, fontWeight: '800', textAlign: 'center', paddingVertical: 3 },
  add: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: '#E3C5D3', backgroundColor: C.white },
  addT: { color: C.plum, fontWeight: '700' },
});
