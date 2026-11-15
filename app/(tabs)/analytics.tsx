import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { DateTimeField } from '@/components/DateTimeField';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { ChronoHeader, ChronoPanel } from '@/components/chrono';
import { getAnalytics } from '@/database/repositories/analyticsRepository';
import {
  listGoalProgressForRange,
  listGoals,
  type AnalyticsGoalProgress,
} from '@/database/repositories/goalRepository';
import { CategoryDonutChart, DailyBarChart, DistributionBars } from '@/features/analytics/Charts';
import type { AnalyticsResult } from '@/features/analytics/analyticsEngine';
import { getPeriodRange, type AnalyticsPeriod } from '@/features/analytics/periods';
import { GoalProgressCards } from '@/features/goals/GoalProgressCards';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatCompactDuration } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';

type SelectedPeriod = AnalyticsPeriod | 'custom';
const periodLabels = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
  { id: 'last7', label: '7 días' },
  { id: 'last30', label: '30 días' },
  { id: 'custom', label: 'Personalizado' },
];

export default function AnalyticsScreen() {
  const { colors } = useAppTheme();
  const weekStart = useAppStore((state) => state.settings.weekStart);
  const [period, setPeriod] = useState<SelectedPeriod>('week');
  const [customStart, setCustomStart] = useState(() => new Date(Date.now() - 6 * 86_400_000));
  const [customEnd, setCustomEnd] = useState(() => new Date());
  const [data, setData] = useState<AnalyticsResult>();
  const [goalItems, setGoalItems] = useState<AnalyticsGoalProgress[]>([]);
  const [dailyGoalReference, setDailyGoalReference] = useState<number>();
  const load = useCallback(async () => {
    try {
      const customEndExclusive = new Date(customEnd);
      customEndExclusive.setHours(0, 0, 0, 0);
      customEndExclusive.setDate(customEndExclusive.getDate() + 1);
      const range =
        period === 'custom'
          ? {
              startUtc: new Date(new Date(customStart).setHours(0, 0, 0, 0)).toISOString(),
              endUtc: customEndExclusive.toISOString(),
            }
          : getPeriodRange(period, new Date(), weekStart === 'monday');
      const goalPeriods =
        period === 'today' || period === 'yesterday'
          ? (['daily'] as const)
          : period === 'week'
            ? (['weekly'] as const)
            : period === 'month'
              ? (['monthly'] as const)
              : (['daily', 'weekly', 'monthly'] as const);
      const [analytics, progress, activeGoals] = await Promise.all([
        getAnalytics(range),
        listGoalProgressForRange({
          range,
          periods: [...goalPeriods],
          weekStart,
        }),
        listGoals(),
      ]);
      setData(analytics);
      setGoalItems(progress);
      const dailyTarget = activeGoals
        .filter((goal) => goal.periodType === 'daily')
        .reduce((sum, goal) => sum + goal.targetSeconds, 0);
      setDailyGoalReference(dailyTarget || undefined);
    } catch (error) {
      Alert.alert('No se pudo calcular', toUserMessage(error));
    }
  }, [customEnd, customStart, period, weekStart]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen>
      <ChronoHeader eyebrow="Análisis" title="Tu tiempo" />
      <AppText muted>Calculado desde los segmentos reales.</AppText>
      <View style={styles.periods}>
        <ChoiceChips
          choices={periodLabels}
          selectedId={period}
          onSelect={(id) => setPeriod(id as SelectedPeriod)}
        />
      </View>
      {period === 'custom' ? (
        <View style={styles.custom}>
          <DateTimeField
            label="Desde"
            value={customStart}
            onChange={setCustomStart}
            maximumDate={customEnd}
          />
          <DateTimeField
            label="Hasta"
            value={customEnd}
            onChange={setCustomEnd}
            maximumDate={new Date()}
          />
        </View>
      ) : null}
      {!data ? (
        <AppText muted style={styles.loading}>
          Calculando…
        </AppText>
      ) : data.totalSeconds === 0 ? (
        <EmptyState
          title="Aún no hay datos"
          message="Registra tiempo dentro de este periodo para ver el análisis."
          icon="bar-chart-outline"
        />
      ) : (
        <>
          <ChronoPanel style={styles.total}>
            <AppText variant="label" muted>
              TIEMPO TOTAL
            </AppText>
            <AppText variant="title">{formatCompactDuration(data.totalSeconds)}</AppText>
            <AppText muted>
              {data.sessionCount} sesiones · promedio{' '}
              {formatCompactDuration(data.averageDailySeconds)} al día
            </AppText>
            {data.comparisonPercentage === null ? (
              <AppText variant="caption" muted>
                Sin periodo anterior comparable
              </AppText>
            ) : (
              <AppText
                variant="caption"
                style={{ color: data.comparisonPercentage >= 0 ? colors.success : colors.danger }}
              >
                {data.comparisonPercentage >= 0 ? '↑' : '↓'}{' '}
                {Math.abs(data.comparisonPercentage).toFixed(0)}% frente al periodo anterior
              </AppText>
            )}
          </ChronoPanel>
          <View style={styles.metrics}>
            <Metric label="Categoría principal" value={data.topCategory ?? '—'} />
            <Metric label="Actividad principal" value={data.topActivity ?? '—'} />
            <Metric
              label="Sesión más larga"
              value={formatCompactDuration(data.longestSessionSeconds)}
            />
            <Metric label="Día más activo" value={data.busiestDay ?? '—'} />
          </View>
          <SectionHeader title="Evolución diaria" />
          <DailyBarChart values={data.daily} goalSeconds={dailyGoalReference} />
          <SectionHeader title="Por categoría" />
          <ChronoPanel>
            <CategoryDonutChart items={data.categories} />
          </ChronoPanel>
          <SectionHeader title="Actividades" subtitle="Ordenadas por tiempo" />
          <DistributionBars items={data.activities} />
        </>
      )}
      {data ? (
        <>
          <SectionHeader
            title="Progreso de metas"
            subtitle="Cadencia y subperiodos que intersectan el filtro"
          />
          {goalItems.length ? (
            <GoalProgressCards
              items={goalItems.map((item) => ({
                goal: item,
                progress: item.progress,
                status: item.progressStatus,
                periodLabel: item.periodLabel,
              }))}
            />
          ) : (
            <ChronoPanel>
              <AppText muted>No hay metas vigentes que intersecten este periodo.</AppText>
            </ChronoPanel>
          )}
        </>
      ) : null}
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.metric, { borderColor: colors.border }]}>
      <AppText variant="caption" muted>
        {label}
      </AppText>
      <AppText variant="label">{value}</AppText>
    </View>
  );
}
const styles = StyleSheet.create({
  periods: { marginVertical: 18 },
  custom: { gap: 8, marginBottom: 16 },
  loading: { textAlign: 'center', paddingVertical: 50 },
  total: { gap: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  metric: {
    width: '48%',
    minHeight: 84,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    justifyContent: 'center',
    gap: 5,
  },
});
