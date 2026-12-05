import { Tabs } from 'expo-router/js-tabs';
import { Platform, Text, type ColorValue } from 'react-native';

import { C } from '@/constants/theme';
import { useT } from '@/lib/i18n';

const icon = (g: string) => function TabIcon({ color }: { color: ColorValue }) {
  return <Text style={{ color, fontSize: 18, lineHeight: 20, height: 20 }}>{g}</Text>;
};

export default function TabsLayout() {
  const { t } = useT();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.red,
      tabBarInactiveTintColor: C.sub,
      tabBarStyle: { backgroundColor: C.white, borderTopColor: C.line, ...(Platform.OS === 'web' ? { height: 64, paddingTop: 6, paddingBottom: 8 } : null) },
      tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{ title: t.discover, tabBarIcon: icon('♥') }} />
      <Tabs.Screen name="matches" options={{ title: t.matches, tabBarIcon: icon('✉') }} />
      <Tabs.Screen name="radar" options={{ title: t.radar, tabBarIcon: icon('◎') }} />
      <Tabs.Screen name="me" options={{ title: t.profile, tabBarIcon: icon('☺') }} />
    </Tabs>
  );
}
