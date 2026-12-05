import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Badge, Chip, ToggleRow } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { GRADE_COLOR } from '@/lib/matches';
import { isMoneyText } from '@/lib/money';
import { useSignedUrls } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import type { MatchRow, Message } from '@/lib/types';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useT();
  const { session, profile } = useAuth();
  const me = session?.user.id;
  const [row, setRow] = useState<MatchRow | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [panel, setPanel] = useState(false);
  const [note, setNote] = useState('');
  const [orig, setOrig] = useState<Record<string, boolean>>({});
  const list = useRef<FlatList<Message>>(null);
  const verified = !!profile?.verified;
  const autoTr = profile?.auto_translate ?? true;

  const urls = useSignedUrls(row?.profile.photos[0] ? [row.profile.photos[0]] : []);

  const markRead = useCallback(async () => {
    if (!id || !me) return;
    await supabase.from('messages').update({ read_at: new Date().toISOString() })
      .eq('match_id', id).neq('sender', me).is('read_at', null);
  }, [id, me]);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    (async () => {
      const [m, x] = await Promise.all([
        supabase.rpc('my_matches'),
        supabase.from('messages').select('*').eq('match_id', id).order('created_at', { ascending: true }).limit(500),
      ]);
      if (!alive) return;
      const r = ((m.data as MatchRow[] | null) ?? []).find((v) => v.match_id === id) ?? null;
      setRow(r);
      setNote(r?.note ?? '');
      setMsgs((x.data as Message[] | null) ?? []);
      markRead();
    })();
    const ch = supabase.channel(`chat:${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${id}` }, (p) => {
        const n = p.new as Message;
        setMsgs((cur) => (cur.some((v) => v.id === n.id) ? cur : [...cur, n]));
        if (n.sender !== me) markRead();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `match_id=eq.${id}` }, (p) => {
        const n = p.new as Message;
        setMsgs((cur) => cur.map((v) => (v.id === n.id ? n : v)));
      })
      .subscribe();
    return () => { alive = false; supabase.removeChannel(ch); };
  }, [id, me, markRead]);

  const saveNote = useCallback(async (patch: Partial<Pick<MatchRow, 'grade' | 'favorite' | 'note'>>) => {
    if (!row || !me) return;
    const next = { grade: row.grade, favorite: row.favorite, note: row.note, ...patch };
    setRow({ ...row, ...next });
    await supabase.from('match_notes').upsert({
      owner: me, match_id: row.match_id, grade: next.grade, favorite: next.favorite,
      note: next.note?.trim() ? next.note.trim().slice(0, 200) : null, updated_at: new Date().toISOString(),
    });
  }, [row, me]);

  const send = async () => {
    const body = text.trim();
    if (!body || !id || !me) return;
    setText('');
    const { data, error } = await supabase.from('messages').insert({ match_id: id, sender: me, body, lang }).select().single();
    if (error) { setText(body); Alert.alert(t.errGeneric); return; }
    const m = data as Message;
    setMsgs((cur) => (cur.some((v) => v.id === m.id) ? cur : [...cur, m]));
    // translation runs server-side; result arrives via the UPDATE subscription
    supabase.functions.invoke('translate', { body: { message_id: m.id } }).catch(() => {});
  };

  const report = () => {
    if (!row || !me) return;
    const reasons = Object.keys(t.reasons);
    Alert.alert(t.reportQ, undefined, [
      ...reasons.map((k) => ({
        text: t.reasons[k],
        onPress: async () => {
          await supabase.from('reports').insert({ reporter: me, target: row.profile.id, reason: k });
          Alert.alert(t.reported);
        },
      })),
      { text: t.cancel, style: 'cancel' as const },
    ]);
  };

  const block = async () => {
    if (!row || !me) return;
    await supabase.from('blocks').insert({ blocker: me, blocked: row.profile.id });
    router.back();
  };

  const unmatch = async () => {
    if (!row) return;
    await supabase.from('matches').delete().eq('id', row.match_id);
    router.back();
  };

  const moneyWarn = msgs.some((m) => m.sender !== me && (m.flagged_money || isMoneyText(m.body)));
  const p = row?.profile;

  return (
    <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
      <View style={s.head}>
        <Pressable hitSlop={12} onPress={() => router.back()}><Text style={s.back}>‹</Text></Pressable>
        <Pressable style={s.who} onPress={() => p && router.push({ pathname: '/person/[id]', params: { id: p.id } })}>
          <Avatar uri={p?.photos[0] ? urls[p.photos[0]] : undefined} name={p?.name} size={40} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={s.name} numberOfLines={1}>{p ? `${p.name}, ${p.age}` : ''}</Text>
              {p?.verified ? <Badge /> : null}
            </View>
            {autoTr ? <Text style={s.sub}>🌐 TH ↔ EN</Text> : null}
          </View>
        </Pressable>
        <Pressable hitSlop={8} style={s.iconBtn} onPress={() => row && saveNote({ favorite: !row.favorite })}>
          <Text style={{ fontSize: 22, color: row?.favorite ? '#E5A400' : C.line }}>★</Text>
        </Pressable>
        <Pressable hitSlop={8} style={[s.iconBtn, row?.grade ? { backgroundColor: GRADE_COLOR[row.grade], borderRadius: 14 } : null]} onPress={() => setPanel((v) => !v)}>
          <Text style={[s.gBtn, row?.grade ? { color: C.white } : null]}>{row?.grade ?? '⋯'}</Text>
        </Pressable>
      </View>

      {panel && row && (
        <View style={s.panel}>
          <Text style={s.pl}>{t.grLbl}</Text>
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            {([1, 2, 3] as const).map((g) => (
              <Chip key={g} label={`${g} · ${t.g[g]}`} on={row.grade === g} onPress={() => saveNote({ grade: row.grade === g ? null : g })} />
            ))}
          </View>
          <ToggleRow label={`★ ${t.favorite}`} value={row.favorite} onChange={(v) => saveNote({ favorite: v })} />
          <TextInput style={s.note} value={note} onChangeText={setNote} onBlur={() => saveNote({ note })}
            placeholder={t.notePh} maxLength={200} multiline />
          <View style={{ flexDirection: 'row', gap: S.lg, justifyContent: 'flex-end' }}>
            <Pressable onPress={report}><Text style={s.danger}>{t.report}</Text></Pressable>
            <Pressable onPress={block}><Text style={s.danger}>{t.block}</Text></Pressable>
            <Pressable onPress={unmatch}><Text style={s.danger}>{t.unmatch}</Text></Pressable>
          </View>
        </View>
      )}

      {moneyWarn && (
        <View style={s.warn}>
          <Text style={s.warnT}>⚠️ {t.warnT}</Text>
          <Text style={s.warnB}>{t.warnB}</Text>
        </View>
      )}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
        <FlatList
          ref={list}
          data={msgs}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: S.lg, gap: S.sm, flexGrow: 1 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={<Text style={s.first}>{t.first}</Text>}
          renderItem={({ item: m }) => {
            const mine = m.sender === me;
            const tr = !mine && autoTr && m.lang !== lang ? m.translations?.[lang] : undefined;
            const showOrig = orig[m.id];
            return (
              <View style={[s.bubble, mine ? s.mine : s.theirs]}>
                <Text style={[s.bt, mine && { color: C.white }]}>{tr && !showOrig ? tr : m.body}</Text>
                {tr ? (
                  <Pressable onPress={() => setOrig((o) => ({ ...o, [m.id]: !o[m.id] }))}>
                    <Text style={s.trT}>🌐 {showOrig ? t.showT : `${t.translated} · ${t.showO}`}</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
        {!verified ? (
          <Pressable style={s.lock} onPress={() => router.push('/verify')}>
            <Text style={s.lockT}>☑️ {t.lock}</Text>
            <Text style={s.lockB}>{t.verifyNow} ›</Text>
          </Pressable>
        ) : null}
        <View style={s.bar}>
          <TextInput style={s.input} value={text} onChangeText={setText} placeholder={t.msgPh} multiline maxLength={2000} />
          <Pressable style={[s.send, !text.trim() && { opacity: 0.4 }]} disabled={!text.trim()} onPress={send}>
            <Text style={s.sendT}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.cream },
  head: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.md, paddingVertical: S.sm, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { fontSize: 34, color: C.plum, paddingHorizontal: 6, lineHeight: 36 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.sm },
  name: { fontSize: 17, fontWeight: '700', color: C.ink, flexShrink: 1 },
  sub: { fontSize: 12, color: C.sub },
  iconBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  gBtn: { fontSize: 16, fontWeight: '800', color: C.plum },
  panel: { backgroundColor: C.white, padding: S.lg, gap: S.md, borderBottomWidth: 1, borderBottomColor: C.line },
  pl: { color: C.sub, fontSize: 13, fontWeight: '600' },
  note: { borderWidth: 1, borderColor: C.line, borderRadius: R.sm, padding: S.md, minHeight: 60, fontSize: 15, color: C.ink, textAlignVertical: 'top' },
  danger: { color: C.redDark, fontWeight: '600' },
  warn: { backgroundColor: C.warnBg, padding: S.md, gap: 2 },
  warnT: { color: C.warn, fontWeight: '800' },
  warnB: { color: C.warn, fontSize: 13 },
  first: { textAlign: 'center', color: C.sub, marginTop: 'auto', marginBottom: 'auto' },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: C.red, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: C.white, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: C.line },
  bt: { fontSize: 16, color: C.ink, lineHeight: 21 },
  trT: { fontSize: 11, color: C.sub },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: S.sm, padding: S.sm, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line },
  input: { flex: 1, maxHeight: 120, minHeight: 42, borderRadius: 21, backgroundColor: C.cream, paddingHorizontal: S.lg, paddingTop: 11, paddingBottom: 11, fontSize: 16, color: C.ink },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  sendT: { color: C.white, fontSize: 18 },
  lock: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.lg, paddingVertical: S.sm, backgroundColor: C.plumBg },
  lockT: { flex: 1, color: C.plum },
  lockB: { color: C.plum, fontWeight: '800' },
});
