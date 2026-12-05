import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { C, R, S } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { OPT, optLabel, type OptField } from '@/lib/options';

export function Btn({ title, onPress, kind = 'primary', disabled, busy, style, icon }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; icon?: ReactNode;
}) {
  const bg = kind === 'primary' ? C.red : kind === 'danger' ? C.white : kind === 'secondary' ? C.plumBg : 'transparent';
  const fg = kind === 'primary' ? C.white : kind === 'danger' ? C.redDark : C.plum;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [st.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        kind === 'danger' && { borderWidth: 1, borderColor: C.line }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={st.row}>{icon}<Text style={[st.btnT, { color: fg }]}>{title}</Text></View>
      )}
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[st.chip, on && st.chipOn]}>
      <Text style={[st.chipT, on && st.chipTOn]}>{label}</Text>
    </Pressable>
  );
}

// single-select chip row bound to an OPT field
export function ChipSelect({ field, value, onChange, allowNone = true }: {
  field: OptField; value: string | null; onChange: (v: string | null) => void; allowNone?: boolean;
}) {
  const { lang } = useT();
  return (
    <View style={st.wrap}>
      {Object.keys(OPT[field]).map((k) => (
        <Chip key={k} label={optLabel(field, k, lang)} on={value === k}
          onPress={() => onChange(value === k && allowNone ? null : k)} />
      ))}
    </View>
  );
}

// multi-select chip row
export function ChipMulti({ field, value, onChange, max }: {
  field: OptField; value: string[]; onChange: (v: string[]) => void; max?: number;
}) {
  const { lang } = useT();
  return (
    <View style={st.wrap}>
      {Object.keys(OPT[field]).map((k) => {
        const on = value.includes(k);
        const full = !on && max !== undefined && value.length >= max;
        return (
          <Chip key={k} label={optLabel(field, k, lang)} on={on}
            onPress={() => { if (!full) onChange(on ? value.filter((x) => x !== k) : [...value, k]); }} />
        );
      })}
    </View>
  );
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={st.section}>
      <Text style={st.h}>{title}{hint ? <Text style={st.hint}>  {hint}</Text> : null}</Text>
      {children}
    </View>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: S.sm }}>
      <Text style={st.label}>{label}</Text>
      {children}
    </View>
  );
}

export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={st.toggle}>
      <View style={{ flex: 1 }}>
        <Text style={st.toggleT}>{label}</Text>
        {hint ? <Text style={st.hint}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.red, false: C.line }} thumbColor={C.white} />
    </View>
  );
}

export function Badge() {
  return (
    <View style={st.badge} accessibilityLabel="verified">
      <Text style={{ color: C.white, fontSize: 11, fontWeight: '800' }}>✓</Text>
    </View>
  );
}

export function Avatar({ uri, size = 48, name }: { uri?: string; size?: number; name?: string }) {
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.plumBg }} contentFit="cover" />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.plumBg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.plum, fontWeight: '700', fontSize: size / 2.4 }}>{name?.[0]?.toUpperCase() ?? '?'}</Text>
    </View>
  );
}

export function Empty({ title, sub, img, children }: { title: string; sub?: string; img?: number; children?: ReactNode }) {
  return (
    <View style={st.empty}>
      {img ? <Image source={img} style={{ width: 150, height: 150 }} contentFit="contain" /> : null}
      <Text style={st.emptyT}>{title}</Text>
      {sub ? <Text style={st.emptyS}>{sub}</Text> : null}
      {children}
    </View>
  );
}

export const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  btn: { minHeight: 50, borderRadius: R.pill, paddingHorizontal: S.xl, alignItems: 'center', justifyContent: 'center' },
  btnT: { fontSize: 16, fontWeight: '700' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.white },
  chipOn: { backgroundColor: C.plum, borderColor: C.plum },
  chipT: { color: C.ink, fontSize: 14, fontWeight: '500' },
  chipTOn: { color: C.white },
  section: { backgroundColor: C.white, borderRadius: R.md, padding: S.lg, gap: S.lg, borderWidth: 1, borderColor: C.line },
  h: { fontSize: 17, fontWeight: '800', color: C.ink },
  hint: { fontSize: 13, color: C.sub, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '600', color: C.sub },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  toggleT: { fontSize: 15, color: C.ink, fontWeight: '500' },
  badge: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: S.xxl, gap: S.md },
  emptyT: { fontSize: 18, fontWeight: '700', color: C.ink, textAlign: 'center' },
  emptyS: { fontSize: 15, color: C.sub, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: R.sm, paddingHorizontal: S.md, paddingVertical: 12, fontSize: 16, backgroundColor: C.white, color: C.ink },
  screen: { flex: 1, backgroundColor: C.cream },
});
