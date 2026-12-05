import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Badge, Chip, Empty, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { shortTime } from '@/lib/date';
import { useT } from '@/lib/i18n';
import { useSignedUrls } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import { filterMatches, GRADE_COLOR, type Filter } from '@/lib/matches';
import type { MatchRow } from '@/lib/types';

export default function Matches() {
  const { t, lang } = useT();
  const { session } = useAuth();
  const me = session?.user.id;
  const [rows, setRows] = useState<MatchRow[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.rpc('my_matches');
    setRows((data as MatchRow[] | null) ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const list = useMemo(() => filterMatches(rows, filter), [rows, filter]);
  const urls = useSignedUrls(rows.map((r) => r.profile.photos[0]).filter((p): p is string => !!p));

  const filters: [Filter, string][] = [['all', t.all], ['fav', `★ ${t.fav}`], [1, `1 · ${t.g[1]}`], [2, `2 · ${t.g[2]}`], [3, `3 · ${t.g[3]}`], ['none', t.noGr]];

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <View style={s.head}>
        <Text style={s.title}>{t.matches}</Text>
        <Text style={s.cnt}>{t.cnt(rows.length)}</Text>
      </View>
      {rows.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.filters}>
          {filters.map(([k, l]) => <Chip key={String(k)} label={l} on={filter === k} onPress={() => setFilter(k)} />)}
        </ScrollView>
      )}
      <FlatList
        data={list}
        keyExtractor={(r) => r.match_id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.red} />}
        contentContainerStyle={list.length ? { padding: S.lg, gap: S.sm } : { flexGrow: 1 }}
        ListEmptyComponent={loading ? undefined : <Empty img={require('@/assets/images/ui/empty-matches.png')} title={rows.length ? t.noneF : t.noMatches} />}
        renderItem={({ item: r }) => {
          const ph = r.profile.photos[0];
          // show the partner's last message in my language when a translation exists
          const lastText = r.last ? (r.last.sender !== me && r.last.translations?.[lang]) || r.last.body : '';
          const preview = r.last ? (r.last.sender === me ? t.you : '') + lastText : t.newM;
          return (
            <Pressable style={s.row} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: r.match_id } })}>
              <Avatar uri={ph ? urls[ph] : undefined} name={r.profile.name} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={s.nameRow}>
                  <Text style={s.name} numberOfLines={1}>{r.profile.name}, {r.profile.age}</Text>
                  {r.profile.verified ? <Badge /> : null}
                  {r.favorite ? <Text style={{ color: '#E5A400' }}>★</Text> : null}
                  {r.grade ? <View style={[s.grade, { backgroundColor: GRADE_COLOR[r.grade] }]}><Text style={s.gradeT}>{r.grade}</Text></View> : null}
                </View>
                <Text style={[s.prev, r.unread > 0 && s.prevNew]} numberOfLines={1}>{preview}</Text>
                {r.note ? <Text style={s.note} numberOfLines={1}>📝 {r.note}</Text> : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={s.time}>{shortTime(r.last?.created_at ?? r.created_at, lang)}</Text>
                {r.unread > 0 ? <View style={s.unread}><Text style={s.unreadT}>{r.unread}</Text></View> : null}
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingTop: S.md },
  title: { fontSize: 28, fontWeight: '800', color: C.ink },
  cnt: { color: C.sub },
  filters: { gap: S.sm, paddingHorizontal: S.lg, paddingVertical: S.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.white, borderRadius: R.md, padding: S.md, borderWidth: 1, borderColor: C.line },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 16, fontWeight: '700', color: C.ink, flexShrink: 1 },
  grade: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  gradeT: { color: C.white, fontSize: 12, fontWeight: '800' },
  prev: { color: C.sub, fontSize: 14 },
  prevNew: { color: C.ink, fontWeight: '700' },
  note: { color: C.plum, fontSize: 12 },
  time: { color: C.sub, fontSize: 12 },
  unread: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadT: { color: C.white, fontSize: 12, fontWeight: '800' },
});
