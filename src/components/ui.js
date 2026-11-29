import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '../theme';

export function SectionLabel({ children, tone = 'default', count }) {
  const color = tone === 'danger' ? colors.danger : tone === 'gold' ? colors.gold : colors.textFaint;
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.sectionText, { color }]}>{children}</Text>
      {count != null ? <Text style={[styles.sectionCount, { color }]}>{count}</Text> : null}
      <View style={styles.sectionLine} />
    </View>
  );
}

export function IconButton({ name, onPress, size = 20, color = colors.textDim, style, accessibilityLabel }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6, transform: [{ scale: 0.96 }] }, style]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

export function CheckCircle({ onPress, tone = 'gold', done = false }) {
  const c = tone === 'danger' ? colors.danger : tone === 'rose' ? colors.rose : colors.gold;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityLabel="Mark as done"
      style={({ pressed }) => [
        styles.check,
        { borderColor: c },
        (pressed || done) && { backgroundColor: c },
      ]}
    >
      {({ pressed }) => (
        <Ionicons name="checkmark" size={16} color={pressed || done ? colors.bg : 'transparent'} />
      )}
    </Pressable>
  );
}

export function Tag({ label, tone = 'default', icon }) {
  const map = {
    default: [colors.surface2, colors.textDim],
    gold: [colors.goldSoft, colors.gold],
    danger: [colors.dangerSoft, colors.danger],
    rose: [colors.roseSoft, colors.rose],
    success: [colors.successSoft, colors.success],
  };
  const [bg, fg] = map[tone] || map.default;
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={11} color={fg} style={{ marginRight: 4 }} /> : null}
      <Text style={[styles.tagText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({ icon, title, subtitle }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={26} color={colors.gold} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySub}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 10 },
  sectionText: { fontSize: 11, letterSpacing: 2, fontFamily: fonts.sansMedium, fontWeight: '600' },
  sectionCount: { fontSize: 11, marginLeft: 8, fontFamily: fonts.sansMedium, opacity: 0.8 },
  sectionLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 12 },

  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
  },

  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  tagText: { fontSize: 11, fontFamily: fonts.sansMedium, fontWeight: '600', letterSpacing: 0.3 },

  empty: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 40 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldLine,
    marginBottom: 18,
  },
  emptyTitle: { color: colors.text, fontFamily: fonts.serif, fontSize: 22, marginBottom: 8, textAlign: 'center' },
  emptySub: { color: colors.textDim, fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
