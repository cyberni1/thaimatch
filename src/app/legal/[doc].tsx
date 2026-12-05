import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { st } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { LEGAL, type LegalDoc } from '@/lib/legal';

export default function Legal() {
  const { lang } = useT();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = LEGAL[(doc === 'terms' ? 'terms' : 'privacy') as LegalDoc][lang];
  return (
    <SafeAreaView style={st.screen}>
      <View style={s.top}>
        <Text style={s.title}>{d.title}</Text>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}><Text style={s.close}>✕</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={s.c}>
        <Text style={s.upd}>{d.updated}</Text>
        {d.sections.map(([h, b]) => (
          <View key={h} style={{ gap: 4 }}>
            <Text style={s.h}>{h}</Text>
            <Text style={s.b}>{b}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md },
  title: { fontSize: 22, fontWeight: '800', color: C.ink, flex: 1 },
  close: { color: C.sub, fontSize: 20 },
  c: { padding: S.lg, paddingTop: 0, gap: S.lg, paddingBottom: 48, maxWidth: 720 },
  upd: { color: C.sub, fontSize: 13 },
  h: { fontSize: 16, fontWeight: '700', color: C.ink },
  b: { fontSize: 15, lineHeight: 22, color: C.ink },
});
