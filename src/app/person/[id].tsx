import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileCard } from '@/components/profile-card';
import { Empty, st } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { Card } from '@/lib/types';

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useT();
  const { session } = useAuth();
  const self = id === session?.user.id;
  const [card, setCard] = useState<Card | null | undefined>(undefined);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    // own preview uses the same server card others see
    supabase.rpc('get_profile', { uid: id }).then(({ data }) => {
      if (alive) setCard((data as Card | null) ?? null);
    });
    return () => { alive = false; };
  }, [id]);

  return (
    <SafeAreaView style={st.screen}>
      <View style={s.top}>
        <Text style={s.title}>{self ? t.previewT : ''}</Text>
        <Pressable hitSlop={12} onPress={() => router.back()}><Text style={s.close}>{t.close}</Text></Pressable>
      </View>
      {card === undefined ? <ActivityIndicator color={C.red} style={{ marginTop: 40 }} /> : card === null ? <Empty title="—" /> : (
        <ScrollView contentContainerStyle={{ padding: S.lg, paddingTop: 0 }}>
          <ProfileCard p={card} expanded />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md },
  title: { fontSize: 18, fontWeight: '800', color: C.ink },
  close: { color: C.red, fontSize: 17, fontWeight: '700' },
});
