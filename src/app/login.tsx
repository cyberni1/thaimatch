import * as AppleAuthentication from 'expo-apple-authentication';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoogleWebButton } from '@/components/google-web-button';
import { Btn, st } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { t, lang, setLang } = useT();
  const [mode, setMode] = useState<'start' | 'email' | 'code'>('start');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [apple, setApple] = useState(false);

  // email link on native: thaimatch://?code=… (web: detectSessionInUrl handles it)
  const link = Linking.useLinkingURL();
  useEffect(() => {
    if (Platform.OS === 'web' || !link) return;
    const c = new URL(link).searchParams.get('code');
    if (c) supabase.auth.exchangeCodeForSession(c).then(({ error }) => { if (error) setErr(error.message); });
  }, [link]);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setApple).catch(() => setApple(false));
  }, []);

  const run = async (key: string, fn: () => Promise<void>) => {
    setErr(null); setBusy(key);
    try { await fn(); } catch (e) { setErr(e instanceof Error && e.message ? e.message : t.errGeneric); } finally { setBusy(null); }
  };

  const google = () => run('google', async () => {
    const redirectTo = Linking.createURL('/');
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google', options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web' },
    });
    if (error) throw error;
    if (Platform.OS === 'web' || !data?.url) return;
    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== 'success') return;
    const authCode = new URL(res.url).searchParams.get('code');
    if (!authCode) throw new Error(t.errGeneric);
    const { error: e2 } = await supabase.auth.exchangeCodeForSession(authCode);
    if (e2) throw e2;
  });

  const appleSignIn = () => run('apple', async () => {
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!cred.identityToken) throw new Error(t.errGeneric);
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
    if (error) throw error;
  });

  const sendCode = () => run('email', async () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) throw new Error(t.errEmail);
    const { error } = await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true, emailRedirectTo: Linking.createURL('/') } });
    if (error) throw error;
    setEmail(e); setMode('code');
  });

  const verify = () => run('code', async () => {
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
    if (error) throw error;
  });

  return (
    <SafeAreaView style={st.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.top}>
          <View style={s.lang}>
            {(['th', 'en'] as const).map((l) => (
              <Pressable key={l} onPress={() => setLang(l)} style={[s.lb, lang === l && s.lbOn]}>
                <Text style={[s.lbT, lang === l && { color: C.white }]}>{l.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={s.body}>
          <Image source={require('@/assets/images/logo.png')} style={{ width: 220, height: 68 }} contentFit="contain" />
          <Text style={s.tag}>{t.tag}</Text>

          {mode === 'start' && (
            <View style={s.stack}>
              {Platform.OS === 'web'
                ? <GoogleWebButton lang={lang} onError={setErr} />
                : <Btn title={t.withGoogle} kind="secondary" onPress={google} busy={busy === 'google'} />}
              {apple && (
                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                  buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                  cornerRadius={25}
                  style={{ height: 50 }}
                  onPress={appleSignIn}
                />
              )}
              <Btn title={t.withEmail} onPress={() => setMode('email')} />
            </View>
          )}

          {mode === 'email' && (
            <View style={s.stack}>
              <TextInput style={st.input} placeholder={t.email} value={email} onChangeText={setEmail}
                autoCapitalize="none" autoComplete="email" keyboardType="email-address" autoFocus
                onSubmitEditing={sendCode} returnKeyType="send" />
              <Btn title={t.sendCode} onPress={sendCode} busy={busy === 'email'} />
              <Btn title={t.back} kind="ghost" onPress={() => { setMode('start'); setErr(null); }} />
            </View>
          )}

          {mode === 'code' && (
            <View style={s.stack}>
              <Text style={s.info}>{t.codeSent(email)}</Text>
              <TextInput style={[st.input, s.code]} placeholder="000000" value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus maxLength={6} />
              <Btn title={t.verifyCode} onPress={verify} busy={busy === 'code'} disabled={code.length !== 6} />
              <Btn title={t.back} kind="ghost" onPress={() => { setMode('email'); setCode(''); setErr(null); }} />
            </View>
          )}

          {err ? <Text style={s.err}>{err}</Text> : null}
        </View>
        <Text style={s.terms}>
          {t.terms} <Text style={s.link} onPress={() => router.push('/legal/terms')}>{t.termsL}</Text> {t.and}{' '}
          <Text style={s.link} onPress={() => router.push('/legal/privacy')}>{t.privacyL}</Text>.
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  link: { color: C.plum, textDecorationLine: 'underline' },
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: S.xl, paddingTop: S.sm },
  lang: { flexDirection: 'row', backgroundColor: C.plumBg, borderRadius: R.pill, padding: 3 },
  lb: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: R.pill },
  lbOn: { backgroundColor: C.plum },
  lbT: { fontWeight: '700', color: C.plum, fontSize: 13 },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: S.xl, gap: S.lg, alignItems: 'stretch' },
  tag: { textAlign: 'center', color: C.sub, fontSize: 16, marginBottom: S.xl, alignSelf: 'center' },
  stack: { gap: S.md },
  info: { color: C.ink, fontSize: 15, textAlign: 'center' },
  code: { fontSize: 28, letterSpacing: 8, textAlign: 'center' },
  err: { color: C.redDark, textAlign: 'center', fontSize: 14 },
  terms: { textAlign: 'center', color: C.sub, fontSize: 12, padding: S.lg },
});
