import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ChronoPanel, ChronoProgress } from '@/components/chrono';
import type { GoalProgress, GoalProgressStatus } from '@/features/goals/goalEngine';
import { goalPeriodLabel } from '@/features/goals/goalEngine';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import type { ActivityGoalDetails } from '@/types/models';
import { formatCompactDuration } from '@/utils/date';

export interface GoalCardItem {
  goal: ActivityGoalDetails;
  progress: GoalProgress;
  status: GoalProgressStatus;
  periodLabel?: string;
}

const statusLabels: Record<GoalProgressStatus, string> = {
  'not-started': 'Sin comenzar',
  'in-progress': 'En progreso',
  reached: 'Alcanzada',
  exceeded: 'Superada',
};

export function GoalProgressCards({ items }: { items: GoalCardItem[] }) {
  return (
    <View style={styles.list}>
      {items.map(({ goal, progress, status, periodLabel }) => {
        const color = categoryAccentOnBlack(goal.categoryColor);
        const difference = progress.elapsedSeconds - progress.targetSeconds;
        return (
          <ChronoPanel
            key={`${goal.id}:${periodLabel ?? 'current'}`}
            accentColor={color}
            style={styles.card}
          >
            <View style={styles.row}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <View style={styles.flex}>
                <AppText variant="label">{goal.activityName}</AppText>
                <AppText variant="caption" muted>
                  {goal.categoryName} · {goalPeriodLabel[goal.periodType]}
                  {periodLabel ? ` · ${periodLabel}` : ''}
                </AppText>
              </View>
              <AppText variant="caption" style={{ color }}>
                {statusLabels[status]}
              </AppText>
            </View>
            <View style={styles.row}>
              <AppText variant="label" style={styles.flex}>
                {formatCompactDuration(progress.elapsedSeconds)} /{' '}
                {formatCompactDuration(progress.targetSeconds)}
              </AppText>
              <AppText variant="label">{progress.percentage.toFixed(0)}%</AppText>
            </View>
            <ChronoProgress
              percentage={progress.percentage}
              color={color}
              accessibilityLabel={`${goal.activityName}, ${progress.percentage.toFixed(0)} por ciento, ${statusLabels[status]}`}
            />
            <AppText variant="caption" muted>
              {difference >= 0
                ? `Excedente ${formatCompactDuration(difference)}`
                : `Faltan ${formatCompactDuration(-difference)}`}
            </AppText>
          </ChronoPanel>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { gap: 9, borderLeftWidth: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  flex: { flex: 1 },
});
