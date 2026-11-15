import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { useAppTheme } from '@/theme/useAppTheme';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import type { DailyAnalyticsItem, DistributionItem } from '@/features/analytics/analyticsEngine';
import { formatCompactDuration } from '@/utils/date';

export function DailyBarChart({
  values,
  goalSeconds,
}: {
  values: DailyAnalyticsItem[];
  goalSeconds?: number;
}) {
  const { colors } = useAppTheme();
  const [selectedDay, setSelectedDay] = useState(values.at(-1)?.day);
  const selected = values.find((item) => item.day === selectedDay) ?? values.at(-1);
  const max = Math.max(1, goalSeconds ?? 0, ...values.map((item) => item.durationSeconds));
  const stateFor = (seconds: number) => {
    if (seconds === 0) return { label: 'Sin datos', color: colors.border };
    if (!goalSeconds || seconds < goalSeconds)
      return { label: goalSeconds ? 'Por debajo de meta' : 'Con registro', color: colors.accent };
    if (seconds === goalSeconds) return { label: 'Meta alcanzada', color: colors.success };
    return { label: 'Meta superada', color: '#F59E0B' };
  };
  return (
    <View accessibilityLabel={`Gráfica diaria con ${values.length} días`}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.dailyScroll}
      >
        {values.map((item) => {
          const barHeight = Math.max(
            item.durationSeconds > 0 ? 3 : 1,
            (item.durationSeconds / max) * 130,
          );
          const goalBottom = goalSeconds ? (goalSeconds / max) * 130 : 0;
          const state = stateFor(item.durationSeconds);
          return (
            <Pressable
              key={item.day}
              accessibilityRole="button"
              accessibilityState={{ selected: item.day === selected?.day }}
              accessibilityLabel={`${new Intl.DateTimeFormat('es', { dateStyle: 'full' }).format(new Date(`${item.day}T12:00:00`))}, ${formatCompactDuration(item.durationSeconds)}, ${state.label}`}
              onPress={() => setSelectedDay(item.day)}
              style={styles.dailySlot}
            >
              <AppText variant="caption" style={styles.dailyDuration}>
                {formatCompactDuration(item.durationSeconds)}
              </AppText>
              <View style={[styles.dailyPlot, { borderBottomColor: colors.border }]}>
                {goalSeconds ? (
                  <View
                    style={[
                      styles.goalLine,
                      { bottom: goalBottom, backgroundColor: colors.textMuted },
                    ]}
                  />
                ) : null}
                <View
                  style={[
                    styles.dailyBar,
                    {
                      height: barHeight,
                      backgroundColor: state.color,
                      borderColor: item.day === selected?.day ? colors.text : state.color,
                    },
                  ]}
                />
              </View>
              <AppText variant="caption" muted style={styles.dailyDate}>
                {item.day.slice(5)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
      {goalSeconds ? (
        <View style={styles.goalLegend}>
          <View style={[styles.goalLegendLine, { backgroundColor: colors.textMuted }]} />
          <AppText variant="caption" muted>
            Referencia de metas diarias · {formatCompactDuration(goalSeconds)}
          </AppText>
        </View>
      ) : null}
      {selected ? (
        <View style={[styles.dailyDetail, { borderColor: colors.border }]}>
          <AppText variant="label">
            {new Intl.DateTimeFormat('es', { dateStyle: 'full' }).format(
              new Date(`${selected.day}T12:00:00`),
            )}
          </AppText>
          <AppText>{formatCompactDuration(selected.durationSeconds)} registrados</AppText>
          <AppText variant="caption" muted>
            {selected.sessionCount} {selected.sessionCount === 1 ? 'sesión' : 'sesiones'} ·{' '}
            {selected.topCategory ?? 'Sin categoría principal'} ·{' '}
            {stateFor(selected.durationSeconds).label}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

export function DistributionBars({ items }: { items: DistributionItem[] }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View
          key={item.id}
          style={styles.item}
          accessible
          accessibilityLabel={`${item.name}, ${item.percentage.toFixed(1)} por ciento`}
        >
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: categoryAccentOnBlack(item.color) }]} />
            <AppText variant="label" style={styles.flex}>
              {item.name}
            </AppText>
            <AppText variant="caption" muted>
              {formatCompactDuration(item.durationSeconds)} · {item.percentage.toFixed(0)}%
            </AppText>
          </View>
          <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: categoryAccentOnBlack(item.color),
                  width: `${Math.max(2, item.percentage)}%`,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

export interface DonutSegment extends DistributionItem {
  startFraction: number;
  fraction: number;
}

export function buildDonutSegments(items: DistributionItem[]): DonutSegment[] {
  const positive = items.filter((item) => item.durationSeconds > 0);
  const total = positive.reduce((sum, item) => sum + item.durationSeconds, 0);
  let cursor = 0;
  return positive.map((item) => {
    const fraction = total > 0 ? item.durationSeconds / total : 0;
    const segment = { ...item, startFraction: cursor, fraction };
    cursor += fraction;
    return segment;
  });
}

export function CategoryDonutChart({ items }: { items: DistributionItem[] }) {
  const { colors } = useAppTheme();
  const segments = buildDonutSegments(items);
  const size = 210;
  const stroke = 24;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const totalSeconds = segments.reduce((sum, item) => sum + item.durationSeconds, 0);
  const label = segments
    .map(
      (item) =>
        `${item.name}, ${item.percentage.toFixed(0)} por ciento, ${formatCompactDuration(item.durationSeconds)}`,
    )
    .join('; ');

  return (
    <View
      style={styles.donutBlock}
      accessible
      accessibilityLabel={`Tiempo por categoría: ${label}`}
    >
      <View style={styles.donutWrap}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={colors.surfaceMuted}
            strokeWidth={stroke}
          />
          {segments.map((item) => (
            <Circle
              key={item.id}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={categoryAccentOnBlack(item.color)}
              strokeWidth={stroke}
              strokeDasharray={`${item.fraction * circumference} ${circumference}`}
              rotation={-90 + item.startFraction * 360}
              origin={`${size / 2}, ${size / 2}`}
            />
          ))}
        </Svg>
        <View pointerEvents="none" style={styles.donutCenter}>
          <AppText variant="caption" muted>
            TOTAL
          </AppText>
          <AppText variant="heading">{formatCompactDuration(totalSeconds)}</AppText>
        </View>
      </View>
      <View style={styles.legend}>
        {segments.map((item) => (
          <View key={item.id} style={styles.legendRow}>
            <View
              style={[styles.legendLine, { backgroundColor: categoryAccentOnBlack(item.color) }]}
            />
            <AppText variant="caption" style={styles.flex}>
              {item.name}
            </AppText>
            <AppText variant="caption" muted>
              {item.percentage.toFixed(0)}% · {formatCompactDuration(item.durationSeconds)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  dailyScroll: { minWidth: '100%', gap: 8, paddingTop: 8, paddingBottom: 4 },
  dailySlot: { width: 64, alignItems: 'center' },
  dailyDuration: { minHeight: 32, textAlign: 'center' },
  dailyPlot: {
    height: 132,
    width: 52,
    borderBottomWidth: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  dailyBar: { width: 28, borderWidth: 1, borderRadius: 4 },
  dailyDate: { marginTop: 5, textAlign: 'center' },
  goalLine: { position: 'absolute', height: 1, left: 0, right: 0 },
  goalLegend: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 8 },
  goalLegendLine: { width: 22, height: 1 },
  dailyDetail: { borderWidth: 1, borderRadius: 8, padding: 12, gap: 4, marginTop: 12 },
  list: { gap: 15 },
  item: { gap: 7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  flex: { flex: 1 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4 },
  donutBlock: { alignItems: 'center', gap: 18 },
  donutWrap: { width: 210, height: 210, alignItems: 'center', justifyContent: 'center' },
  donutCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: { width: '100%', gap: 9 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  legendLine: { width: 16, height: 3, borderRadius: 2 },
});
