import { Image } from 'expo-image';
import { Tabs } from 'expo-router/js-tabs';
import { Platform } from 'react-native';

import { C } from '@/constants/theme';
import { useT } from '@/lib/i18n';

const icon = (on: number, off: number) => function TabIcon({ focused }: { focused: boolean }) {
  return <Image source={focused ? on : off} style={{ width: 28, height: 28 }} contentFit="contain" />;
};
const ICONS = {
  discover: icon(require('@/assets/images/ui/tab-discover.png'), require('@/assets/images/ui/tab-discover-off.png')),
  matches: icon(require('@/assets/images/ui/tab-matches.png'), require('@/assets/images/ui/tab-matches-off.png')),
  nearby: icon(require('@/assets/images/ui/tab-nearby.png'), require('@/assets/images/ui/tab-nearby-off.png')),
  profile: icon(require('@/assets/images/ui/tab-profile.png'), require('@/assets/images/ui/tab-profile-off.png')),
};

export default function TabsLayout() {
  const { t } = useT();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.red,
      tabBarInactiveTintColor: C.sub,
      tabBarStyle: { backgroundColor: C.white, borderTopColor: C.line, ...(Platform.OS === 'web' ? { height: 70, paddingTop: 6, paddingBottom: 10 } : null) },
      tabBarLabelStyle: { fontSize: 11, lineHeight: 16, fontWeight: '600', paddingBottom: 2 },
    }}>
      <Tabs.Screen name="index" options={{ title: t.discover, tabBarIcon: ICONS.discover }} />
      <Tabs.Screen name="matches" options={{ title: t.matches, tabBarIcon: ICONS.matches }} />
      <Tabs.Screen name="radar" options={{ title: t.radar, tabBarIcon: ICONS.nearby }} />
      <Tabs.Screen name="me" options={{ title: t.profile, tabBarIcon: ICONS.profile }} />
    </Tabs>
  );
}
