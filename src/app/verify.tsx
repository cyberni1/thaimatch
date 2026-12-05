import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, Empty, ToggleRow, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { uploadImage } from '@/lib/photos';
import { supabase } from '@/lib/supabase';

export default function Verify() {
  const { t } = useT();
  const { session, reload } = useAuth();
  const [perm, requestPerm] = useCameraPermissions();
  const [pose] = useState(() => Math.floor(Math.random() * 4));
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const cam = useRef<CameraView>(null);
  const poseText = t.poses[pose] ?? t.poses[0];

  const take = async () => {
    if (!session || !cam.current || !consent) return;
    setBusy(true); setErr(null);
    try {
      const pic = await cam.current.takePictureAsync({ quality: 0.7 });
      if (!pic?.uri) throw new Error(t.errGeneric);
      const path = await uploadImage('selfies', session.user.id, pic.uri);
      const { error } = await supabase.from('verifications').insert({ user_id: session.user.id, pose: String(pose), selfie_path: path });
      if (error) throw error;
      // automatic check; without it the selfie waits for manual review
      await supabase.functions.invoke('verify-selfie', { body: {} }).catch(() => null);
      await reload();
      setDone(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : t.errGeneric);
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={st.screen}>
      <View style={s.top}>
        <Text style={s.title}>{t.vTitle}</Text>
        <Pressable hitSlop={12} onPress={() => router.back()}><Text style={s.close}>{t.close}</Text></Pressable>
      </View>
      {done ? (
        <Empty img={require('@/assets/images/ui/verified.png')} title={t.vSentT} sub={t.vSent}><Btn title={t.done} onPress={() => router.back()} /></Empty>
      ) : !perm ? null : !perm.granted ? (
        <Empty title={t.camDenied}><Btn title={t.camAllow} onPress={requestPerm} /></Empty>
      ) : (
        <View style={s.body}>
          <Text style={s.intro}>{t.vIntro(poseText)}</Text>
          <View style={s.camBox}>
            <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="front" />
            <View style={s.pose}><Text style={s.poseT}>{poseText}</Text></View>
          </View>
          <ToggleRow label={t.cons} value={consent} onChange={setConsent} />
          {err ? <Text style={s.err}>{err}</Text> : null}
          <Btn title={busy ? t.checking : t.take} onPress={take} disabled={!consent} busy={busy} />
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S.lg, paddingVertical: S.md },
  title: { fontSize: 20, fontWeight: '800', color: C.ink },
  close: { color: C.red, fontSize: 17, fontWeight: '700' },
  body: { flex: 1, padding: S.lg, gap: S.lg },
  intro: { color: C.ink, fontSize: 15, lineHeight: 21 },
  camBox: { flex: 1, borderRadius: R.lg, overflow: 'hidden', backgroundColor: '#000', justifyContent: 'flex-end' },
  pose: { alignSelf: 'center', marginBottom: S.lg, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: R.pill, paddingHorizontal: 16, paddingVertical: 8 },
  poseT: { color: C.white, fontSize: 18, fontWeight: '700' },
  err: { color: C.redDark },
});
