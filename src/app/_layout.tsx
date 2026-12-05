import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { C } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { LangProvider } from '@/lib/i18n';

SplashScreen.preventAutoHideAsync().catch(() => {});

const INTRO_KEY = 'thaimatch.introSeen';
const IntroCtx = createContext<() => void>(() => {});
export const useFinishIntro = () => useContext(IntroCtx);

function Nav() {
  const { ready, session, profile } = useAuth();
  const [introSeen, setIntroSeen] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(INTRO_KEY).then((v) => setIntroSeen(v === '1')).catch(() => setIntroSeen(false));
  }, []);

  const finishIntro = useCallback(() => {
    setIntroSeen(true);
    AsyncStorage.setItem(INTRO_KEY, '1').catch(() => {});
  }, []);

  const loaded = ready && introSeen !== null;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  if (!loaded) return null;

  const signedIn = !!session;
  const hasProfile = !!profile;

  return (
    <IntroCtx.Provider value={finishIntro}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.cream } }}>
        <Stack.Screen name="legal/[doc]" />
        <Stack.Protected guard={!introSeen}>
          <Stack.Screen name="intro" />
        </Stack.Protected>
        <Stack.Protected guard={!!introSeen && !signedIn}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !hasProfile}>
          <Stack.Screen name="setup" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && hasProfile}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="verify" options={{ presentation: 'modal' }} />
          <Stack.Screen name="person/[id]" options={{ presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </IntroCtx.Provider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LangProvider>
        <AuthProvider>
          <Nav />
        </AuthProvider>
      </LangProvider>
    </GestureHandlerRootView>
  );
}
