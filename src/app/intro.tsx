import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { useFinishIntro } from './_layout';

const ART = [
  require('@/assets/images/ui/intro-match.png'), require('@/assets/images/ui/intro-translate.png'),
  require('@/assets/images/ui/intro-grades.png'), require('@/assets/images/ui/empty-nearby.png'),
  require('@/assets/images/ui/verified.png'),
];

export default function Intro() {
  const { t, lang, setLang } = useT();
  const finish = useFinishIntro();
  const { width } = useWindowDimensions();
  const [splash, setSplash] = useState(true);
  const [i, setI] = useState(0);
  const list = useRef<FlatList<[string, string]>>(null);

  useEffect(() => {
    const id = setTimeout(() => setSplash(false), 3000);
    return () => clearTimeout(id);
  }, []);

  if (splash) {
    return (
      <Pressable style={s.splash} onPress={() => setSplash(false)}>
        <Image source={require('@/assets/images/mark-white.png')} style={{ width: 120, height: 120 }} contentFit="contain" />
        <Text style={s.brand}>ThaiMatch</Text>
        <Text style={s.tag}>{t.tag}</Text>
      </Pressable>
    );
  }

  const last = i === t.onb.length - 1;
  const goTo = (n: number) => {
    list.current?.scrollToIndex({ index: n, animated: true });
    setI(n);
  };

  return (
    <SafeAreaView style={s.wrap}>
      <View style={s.top}>
        <View style={s.lang}>
          {(['th', 'en'] as const).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} style={[s.lb, lang === l && s.lbOn]}>
              <Text style={[s.lbT, lang === l && { color: C.white }]}>{l.toUpperCase()}</Text>
            </Pressable>
          ))}
        </View>
        {!last ? <Pressable onPress={finish} hitSlop={12}><Text style={s.skip}>{t.skip}</Text></Pressable> : <View />}
      </View>
      <FlatList
        ref={list}
        data={t.onb}
        keyExtractor={(_, k) => String(k)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, k) => ({ length: width, offset: width * k, index: k })}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index }) => (
          <View style={[s.slide, { width }]}>
            <View style={s.art}><Image source={ART[index]} style={{ width: 200, height: 200 }} contentFit="contain" /></View>
            <Text style={s.h}>{item[0]}</Text>
            <Text style={s.p}>{item[1]}</Text>
          </View>
        )}
      />
      <View style={s.dots}>
        {t.onb.map((_, k) => <View key={k} style={[s.dot, k === i && s.dotOn]} />)}
      </View>
      <Btn style={{ marginHorizontal: S.xl, marginBottom: S.lg }} title={last ? t.go : t.next} onPress={() => (last ? finish() : goTo(i + 1))} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  splash: { flex: 1, backgroundColor: C.plum, alignItems: 'center', justifyContent: 'center', gap: S.lg },
  brand: { color: C.white, fontSize: 40, fontWeight: '800', letterSpacing: 0.5 },
  tag: { color: '#F3D3E1', fontSize: 17 },
  wrap: { flex: 1, backgroundColor: C.cream },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.xl, paddingTop: S.sm },
  lang: { flexDirection: 'row', backgroundColor: C.plumBg, borderRadius: R.pill, padding: 3 },
  lb: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: R.pill },
  lbOn: { backgroundColor: C.plum },
  lbT: { fontWeight: '700', color: C.plum, fontSize: 13 },
  skip: { color: C.sub, fontSize: 16, fontWeight: '600' },
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.xxl, gap: S.lg },
  art: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center', marginBottom: S.xl },
  h: { fontSize: 26, fontWeight: '800', color: C.ink, textAlign: 'center' },
  p: { fontSize: 17, color: C.sub, textAlign: 'center', lineHeight: 24 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: S.xl },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.line },
  dotOn: { width: 24, backgroundColor: C.red },
});
