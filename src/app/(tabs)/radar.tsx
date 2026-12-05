import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { kmText, ProfileCard } from '@/components/profile-card';
import { Btn, Chip, Empty, ToggleRow, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useLocation } from '@/lib/location';
import { useSignedUrls } from '@/lib/photos';
import { radarPos, RANGES, type Range } from '@/lib/radar';
import { supabase } from '@/lib/supabase';
import type { Card } from '@/lib/types';

const DOT = 44;

export default function Radar() {
  const { t } = useT();
  const { profile, update } = useAuth();
  const { width } = useWindowDimensions();
  const loc = useLocation(false);
  const [range, setRange] = useState<Range>(5);
  const [people, setPeople] = useState<Card[]>([]);
  const [open, setOpen] = useState<Card | null>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const visible = profile?.radar_visible ?? true;
  const size = Math.min(width - S.lg * 2, 380);
  const rad = size / 2;

  const load = useCallback(async () => {
    if (!visible || loc.state !== 'granted') { setPeople([]); return; }
    const { data } = await supabase.rpc('nearby', { km: range });
    setPeople((data as Card[] | null) ?? []);
  }, [range, visible, loc.state]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const urls = useSignedUrls(people.map((p) => p.photos[0]).filter((x): x is string => !!x));

  const like = async (p: Card) => {
    setLiked((l) => ({ ...l, [p.id]: true }));
    await supabase.rpc('swipe', { target_id: p.id, like_it: true });
  };

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.c}>
        <Text style={s.title}>{t.rTitle}</Text>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          {RANGES.map((r) => <Chip key={r} label={t.km(r)} on={range === r} onPress={() => setRange(r)} />)}
        </View>

        {loc.state !== 'granted' ? (
          <Empty img={require('@/assets/images/ui/empty-nearby.png')} title={t.rNoLoc} sub={loc.state === 'denied' ? t.locHelp : undefined}><Btn title={t.rAllow} onPress={loc.ask} /></Empty>
        ) : !visible ? (
          <Empty img={require('@/assets/images/ui/empty-nearby.png')} title={t.rHidden} />
        ) : (
          <>
            <View style={[s.radar, { width: size, height: size, borderRadius: rad }]}>
              {[0.33, 0.66].map((f) => (
                <View key={f} style={[s.ring, { width: size * f, height: size * f, borderRadius: (size * f) / 2, left: rad - (size * f) / 2, top: rad - (size * f) / 2 }]} />
              ))}
              <View style={[s.me, { left: rad - 9, top: rad - 9 }]} />
              {people.map((p, i) => {
                const { x, y } = radarPos(i, p.km, range, rad - DOT / 2);
                const ph = p.photos[0];
                return (
                  <Pressable key={p.id} onPress={() => setOpen(p)} style={[s.dot, { left: x, top: y }]}>
                    {ph && urls[ph] ? <Image source={{ uri: urls[ph] }} style={s.dotImg} /> : <Text style={s.dotT}>{p.name[0]}</Text>}
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.count}>{people.length ? t.rCount(people.length, range) : t.rNone}</Text>
            {people.map((p) => (
              <Pressable key={p.id} style={s.row} onPress={() => setOpen(p)}>
                <Text style={s.rowN}>{p.name}, {p.age}{p.verified ? ' ✓' : ''}</Text>
                <Text style={s.rowK}>{kmText(p.km, t)}</Text>
              </Pressable>
            ))}
          </>
        )}

        <View style={s.box}>
          <ToggleRow label={t.rVis} value={visible} onChange={(v) => update({ radar_visible: v })} />
          <Text style={s.priv}>{t.rPriv}</Text>
        </View>
      </ScrollView>

      <Modal visible={!!open} animationType="slide" transparent onRequestClose={() => setOpen(null)}>
        <View style={s.sheetWrap}>
          <View style={s.sheet}>
            <ScrollView contentContainerStyle={{ gap: S.md }}>
              {open ? <ProfileCard p={open} expanded /> : null}
              {open ? (
                <Btn title={liked[open.id] ? `♥ ${t.like}` : t.like} disabled={liked[open.id]} onPress={() => like(open)} />
              ) : null}
              <Btn kind="ghost" title={t.close} onPress={() => setOpen(null)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  c: { padding: S.lg, gap: S.lg, alignItems: 'stretch', paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', color: C.ink },
  radar: { alignSelf: 'center', backgroundColor: C.plumBg, borderWidth: 1, borderColor: '#E8CFDB' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: '#E8CFDB' },
  me: { position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: C.red, borderWidth: 3, borderColor: C.white },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: C.white, borderWidth: 2, borderColor: C.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  dotImg: { width: '100%', height: '100%' },
  dotT: { color: C.plum, fontWeight: '800', fontSize: 18 },
  count: { textAlign: 'center', color: C.sub },
  row: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.white, padding: S.md, borderRadius: R.sm, borderWidth: 1, borderColor: C.line },
  rowN: { color: C.ink, fontWeight: '600' },
  rowK: { color: C.sub },
  box: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg, gap: S.sm, borderWidth: 1, borderColor: C.line },
  priv: { color: C.sub, fontSize: 13 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { maxHeight: '90%', backgroundColor: C.cream, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg, padding: S.lg },
});
