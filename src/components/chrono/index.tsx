import { Ionicons } from '@expo/vector-icons';
import type { PropsWithChildren, ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

export function ChronoHeader({
  eyebrow,
  title,
  trailing,
}: {
  eyebrow?: string;
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.flex}>
        {eyebrow ? (
          <AppText variant="label" muted style={styles.eyebrow}>
            {eyebrow.toUpperCase()}
          </AppText>
        ) : null}
        <AppText variant="title">{title}</AppText>
      </View>
      {trailing}
    </View>
  );
}

export function ChronoPanel({
  children,
  style,
  accentColor,
}: PropsWithChildren<{ style?: ViewStyle; accentColor?: string }>) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: colors.surface, borderColor: accentColor ?? colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ChronoDivider() {
  const { colors } = useAppTheme();
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

export function ChronoProgress({
  percentage,
  color,
  accessibilityLabel,
}: {
  percentage: number;
  color: string;
  accessibilityLabel?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}
    >
      <View
        style={[
          styles.progressFill,
          { width: `${Math.max(2, Math.min(100, percentage))}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}

export function ChronoTimerRing({
  children,
  progress = 0,
  color,
  size = 250,
}: PropsWithChildren<{ progress?: number; color: string; size?: number }>) {
  const { colors } = useAppTheme();
  const stroke = 5;
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(1, progress)));
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colors.border}
          strokeWidth={stroke}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function ChronoLoading({ label = 'Cargando…' }: { label?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.state}>
      <ActivityIndicator color={colors.accent} />
      <AppText muted>{label}</AppText>
    </View>
  );
}

export function ChronoError({ message }: { message: string }) {
  const { colors } = useAppTheme();
  return (
    <ChronoPanel style={styles.error}>
      <Ionicons name="warning-outline" size={22} color={colors.danger} />
      <AppText style={styles.flex}>{message}</AppText>
    </ChronoPanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  eyebrow: { letterSpacing: 1.6, marginBottom: 2 },
  panel: { borderWidth: 1, borderRadius: 8, padding: 16 },
  divider: { height: StyleSheet.hairlineWidth, width: '100%' },
  progressTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 3 },
  ring: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  state: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 10 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
