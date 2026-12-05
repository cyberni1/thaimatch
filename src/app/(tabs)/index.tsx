import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Modal, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileCard } from '@/components/profile-card';
import { Btn, Empty, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useLocation } from '@/lib/location';
import { supabase } from '@/lib/supabase';
import type { Card } from '@/lib/types';

export default function Discover() {
  const { t } = useT();
  const { photos } = useAuth();
  const { width, height } = useWindowDimensions();
  const loc = useLocation(true);
  const [deck, setDeck] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [match, setMatch] = useState<{ id: string; card: Card } | null>(null);
  const [pos] = useState(() => new Animated.ValueXY());
  const busy = useRef(false);

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('discover', { lim: 20 });
    setDeck((data as Card[] | null) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.rpc('discover', { lim: 20 }).then(({ data }) => {
      if (!alive) return;
      setDeck((data as Card[] | null) ?? []);
      setLoading(false);
    });
    return () => { alive = false; };
  }, [loc.state]);

  const top = deck[0];

  const done = useRef<Card[]>([]);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const h = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(h);
  }, [note]);

  const decide = useCallback(async (kind: 'no' | 'yes' | 'super') => {
    if (!top || busy.current) return;
    busy.current = true;
    const to = kind === 'super' ? { x: 0, y: -height * 1.2 } : { x: (kind === 'yes' ? 1 : -1) * width * 1.4, y: 0 };
    Animated.timing(pos, { toValue: to, duration: 220, useNativeDriver: true }).start(async () => {
      setDeck((d) => d.slice(1));
      pos.setValue({ x: 0, y: 0 });
      busy.current = false;
      const like = kind !== 'no';
      const { data, error } = await supabase.rpc('swipe', { target_id: top.id, like_it: like, is_super: kind === 'super' });
      if (error) {
        if (error.message.includes('super_limit')) setNote(t.superLimit);
        setDeck((d) => (d.some((x) => x.id === top.id) ? d : [top, ...d]));
        return;
      }
      done.current = [top, ...done.current].slice(0, 10);
      if (like && typeof data === 'string') setMatch({ id: data, card: top });
    });
  }, [top, pos, width, height, t]);

  const rewind = useCallback(async () => {
    if (busy.current) return;
    const { data } = await supabase.rpc('rewind');
    const back = typeof data === 'string' ? done.current.find((c) => c.id === data) : undefined;
    if (!back) { setNote(t.rewindNo); return; }
    done.current = done.current.filter((c) => c.id !== back.id);
    pos.setValue({ x: -width, y: 0 });
    setDeck((d) => [back, ...d.filter((x) => x.id !== back.id)]);
    Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
  }, [pos, width, t]);

  const decideRef = useRef(decide);
  useEffect(() => { decideRef.current = decide; }, [decide]);

  // handlers run on gestures, not during render; the ref keeps them on the latest `decide`
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => (Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy)) || (g.dy < -12 && -g.dy > Math.abs(g.dx)),
    onPanResponderMove: (_, g) => pos.setValue({ x: g.dx, y: g.dy < 0 ? g.dy : g.dy * 0.2 }),
    onPanResponderRelease: (_, g) => {
      if (g.dx > 110) decideRef.current('yes');
      else if (g.dx < -110) decideRef.current('no');
      else if (g.dy < -140) decideRef.current('super');
      else Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
    },
  }));

  useEffect(() => {
    if (deck.length === 3) {
      supabase.rpc('discover', { lim: 20 }).then(({ data }) => {
        const more = (data as Card[] | null) ?? [];
        setDeck((d) => [...d, ...more.filter((m) => !d.some((x) => x.id === m.id))]);
      });
    }
  }, [deck.length]);

  const rotate = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-12deg', '0deg', '12deg'] });
  const likeO = pos.x.interpolate({ inputRange: [0, 100], outputRange: [0, 1], extrapolate: 'clamp' });
  const nopeO = pos.x.interpolate({ inputRange: [-100, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const superO = pos.y.interpolate({ inputRange: [-120, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <View style={s.head}>
        <Image source={require('@/assets/images/logo.png')} style={{ width: 140, height: 44 }} contentFit="contain" />
      </View>
      {!photos.length && (
        <Pressable style={s.nudge} onPress={() => router.push('/edit')}>
          <Text style={s.nudgeT}>{t.needPhoto}</Text><Text style={s.nudgeB}>{t.addPhoto} ›</Text>
        </Pressable>
      )}
      <View style={s.stage}>
        {loading && !deck.length ? <ActivityIndicator color={C.red} /> : !top ? (
          <Empty img={require('@/assets/images/ui/empty-discover.png')} title={t.none} sub={t.widen}><Btn title={t.reload} kind="secondary" onPress={() => { setLoading(true); load(); }} /></Empty>
        ) : (
          <>
            {deck[1] ? <View style={[s.cardWrap, s.under]}><ProfileCard p={deck[1]} fill /></View> : null}
            <Animated.View {...pan.panHandlers} style={[s.cardWrap, { transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate }] }]}>
              <Pressable style={{ flex: 1 }} onLongPress={() => router.push({ pathname: '/person/[id]', params: { id: top.id } })}>
                <ProfileCard p={top} fill />
              </Pressable>
              <Animated.Text style={[s.stamp, s.like, { opacity: likeO }]}>LIKE</Animated.Text>
              <Animated.Text style={[s.stamp, s.nope, { opacity: nopeO }]}>NOPE</Animated.Text>
              <Animated.Text style={[s.stamp, s.super, { opacity: superO }]}>SUPER</Animated.Text>
            </Animated.View>
          </>
        )}
      </View>
      {top ? (
        <View style={s.actions}>
          <Pressable accessibilityLabel="Rewind" style={[s.act, s.actSm]} onPress={rewind}><Text style={[s.actSmT, { color: C.amber }]}>↺</Text></Pressable>
          <Pressable accessibilityLabel="Nope" style={[s.act, s.actNo]} onPress={() => decide('no')}><Text style={s.actNoT}>✕</Text></Pressable>
          <Pressable accessibilityLabel="Super Like" style={[s.act, s.actSm]} onPress={() => decide('super')}><Text style={[s.actSmT, { color: C.blue }]}>★</Text></Pressable>
          <Pressable accessibilityLabel="Like" style={[s.act, s.actYes]} onPress={() => decide('yes')}>
            <Image source={require('@/assets/images/mark-glossy.png')} style={{ width: 40, height: 40 }} contentFit="contain" />
          </Pressable>
          <Pressable accessibilityLabel="Info" style={[s.act, s.actSm]} onPress={() => router.push({ pathname: '/person/[id]', params: { id: top.id } })}><Text style={s.actInfoT}>i</Text></Pressable>
        </View>
      ) : null}

      {note ? <View style={s.note} pointerEvents="none"><Text style={s.noteT}>{note}</Text></View> : null}

      <Modal visible={!!match} transparent animationType="fade" onRequestClose={() => setMatch(null)}>
        <View style={s.mWrap}>
          <Image source={require('@/assets/images/mark-white.png')} style={{ width: 90, height: 90 }} contentFit="contain" />
          <Text style={s.mT}>{t.itsMatch}</Text>
          <Text style={s.mS}>{match ? t.liked(match.card.name) : ''}</Text>
          <Btn style={{ alignSelf: 'stretch' }} title={t.write} onPress={() => {
            const id = match?.id; setMatch(null);
            if (id) router.push({ pathname: '/chat/[id]', params: { id } });
          }} />
          <Pressable accessibilityRole="button" style={({ pressed }) => [s.mLater, pressed && { opacity: 0.7 }]} onPress={() => setMatch(null)}>
            <Text style={s.mLaterT}>{t.keep}</Text>
          </Pressable>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { alignItems: 'center', paddingVertical: 2 },
  nudge: { marginHorizontal: S.lg, padding: S.md, borderRadius: R.md, backgroundColor: C.plumBg, flexDirection: 'row', justifyContent: 'space-between', gap: S.sm },
  nudgeT: { color: C.plum, flex: 1 },
  nudgeB: { color: C.plum, fontWeight: '700' },
  stage: { flex: 1, padding: S.lg, justifyContent: 'center' },
  cardWrap: { position: 'absolute', left: S.md, right: S.md, top: S.sm, bottom: S.md },
  under: { transform: [{ scale: 0.96 }], opacity: 0.9 },
  stamp: { position: 'absolute', top: 40, fontSize: 36, fontWeight: '900', borderWidth: 4, borderRadius: 8, paddingHorizontal: 10, overflow: 'hidden' },
  like: { left: 24, color: C.green, borderColor: C.green, transform: [{ rotate: '-14deg' }] },
  nope: { right: 24, color: C.redDark, borderColor: C.redDark, transform: [{ rotate: '14deg' }] },
  super: { alignSelf: 'center', left: '30%', bottom: 140, top: undefined, color: C.blue, borderColor: C.blue, transform: [{ rotate: '-8deg' }] },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: S.md, paddingBottom: S.lg },
  actSm: { width: 46, height: 46, borderRadius: 23 },
  actSmT: { fontSize: 22, fontWeight: '800' },
  note: { position: 'absolute', left: S.xl, right: S.xl, bottom: 110, backgroundColor: 'rgba(30,18,22,0.92)', borderRadius: R.md, padding: S.md },
  noteT: { color: C.white, fontSize: 15, textAlign: 'center' },
  act: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  actNo: { width: 64, height: 64, borderRadius: 32 },
  actNoT: { fontSize: 26, color: C.sub, fontWeight: '700' },
  actInfoT: { fontSize: 20, color: C.plum, fontWeight: '800', fontStyle: 'italic' },
  actYes: { width: 72, height: 72, borderRadius: 36 },
  mWrap: { flex: 1, backgroundColor: 'rgba(94,1,50,0.94)', alignItems: 'center', justifyContent: 'center', padding: S.xxl, gap: S.lg },
  mT: { color: C.white, fontSize: 34, fontWeight: '900' },
  mS: { color: '#F3D3E1', fontSize: 17, textAlign: 'center', marginBottom: S.lg },
  mLater: { alignSelf: 'stretch', minHeight: 52, borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' },
  mLaterT: { color: C.white, fontSize: 17, fontWeight: '700' },
});
