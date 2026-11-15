import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { ChronoHeader, ChronoPanel, ChronoProgress, ChronoTimerRing } from '@/components/chrono';
import { getAnalytics } from '@/database/repositories/analyticsRepository';
import {
  getActiveGoalsForActivity,
  getGoalProgress,
  listGoals,
} from '@/database/repositories/goalRepository';
import {
  finishSession,
  listSessions,
  pauseSession,
  resumeSession,
} from '@/database/repositories/sessionRepository';
import { getPeriodRange } from '@/features/analytics/periods';
import { GoalProgressCards, type GoalCardItem } from '@/features/goals/GoalProgressCards';
import {
  goalPeriodLabel,
  goalProgressStatus,
  type GoalProgress,
} from '@/features/goals/goalEngine';
import { LiveSessionClock, useClockNow } from '@/features/timer/LiveSessionClock';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { dismissTimerNotification } from '@/services/notifications/timerNotifications';
import { syncTimerProjections } from '@/services/timerProjection';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import { formatCompactDuration } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';
import type { ActivityGoal, GoalPeriod, SessionDetails } from '@/types/models';

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const active = useAppStore((state) => state.activeSession);
  const activities = useAppStore((state) => state.activities);
  const categories = useAppStore((state) => state.categories);
  const refreshActive = useAppStore((state) => state.refreshActive);
  const weekStart = useAppStore((state) => state.settings.weekStart);
  const [todaySeconds, setTodaySeconds] = useState(0);
  const now = useClockNow();
  const [recentSessions, setRecentSessions] = useState<SessionDetails[]>([]);
  const [goals, setGoals] = useState<ActivityGoal[]>([]);
  const [selectedGoalPeriod, setSelectedGoalPeriod] = useState<GoalPeriod>();
  const [goal, setGoal] = useState<ActivityGoal>();
  const [goalProgress, setGoalProgress] = useState<GoalProgress>();
  const [dailyGoals, setDailyGoals] = useState<GoalCardItem[]>([]);
  const [dailyGoalCount, setDailyGoalCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const actionLock = useRef(false);

  const progressRefreshKey = Math.floor(now.getTime() / 15_000);

  const loadDailyGoals = useCallback(
    async (refreshAt: Date) => {
      const items = (await listGoals()).filter((item) => item.periodType === 'daily');
      const withProgress = await Promise.all(
        items.map(async (item) => {
          const progress = await getGoalProgress(item, weekStart, refreshAt);
          return {
            goal: item,
            progress,
            status: goalProgressStatus(progress),
          } satisfies GoalCardItem;
        }),
      );
      withProgress.sort((left, right) => {
        if (left.progress.completed !== right.progress.completed)
          return left.progress.completed ? 1 : -1;
        return right.progress.percentage - left.progress.percentage;
      });
      setDailyGoalCount(withProgress.length);
      setDailyGoals(withProgress.slice(0, 3));
    },
    [weekStart],
  );

  const loadGoal = useCallback(
    async (refreshAt: Date) => {
      if (!active?.activityId) {
        setGoals([]);
        setGoal(undefined);
        setGoalProgress(undefined);
        return;
      }
      const items = await getActiveGoalsForActivity(active.activityId);
      setGoals(items);
      const nextGoal = items.find((item) => item.periodType === selectedGoalPeriod) ?? items[0];
      if (nextGoal && selectedGoalPeriod !== nextGoal.periodType)
        setSelectedGoalPeriod(nextGoal.periodType);
      setGoal(nextGoal);
      setGoalProgress(nextGoal ? await getGoalProgress(nextGoal, weekStart, refreshAt) : undefined);
    },
    [active?.activityId, selectedGoalPeriod, weekStart],
  );

  useFocusEffect(
    useCallback(() => {
      void refreshActive();
      void getAnalytics(getPeriodRange('today')).then((result) =>
        setTodaySeconds(result.totalSeconds),
      );
      void listSessions().then((items) => setRecentSessions(items.slice(0, 3)));
      void loadDailyGoals(new Date());
    }, [loadDailyGoals, refreshActive]),
  );
  useEffect(() => {
    void loadGoal(new Date());
    void loadDailyGoals(new Date());
  }, [loadDailyGoals, loadGoal, progressRefreshKey]);
  useEffect(() => {
    if (!active) return;
    void getAnalytics(getPeriodRange('today')).then((result) =>
      setTodaySeconds(result.totalSeconds),
    );
  }, [active, progressRefreshKey]);

  const runTimerAction = async (operation: () => Promise<void>) => {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    try {
      await operation();
      await refreshActive();
      await syncTimerProjections();
    } catch (error) {
      Alert.alert('No se pudo completar', toUserMessage(error));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  };

  const recent = activities.slice(0, 4);
  const activeColor = categoryAccentOnBlack(active?.categoryColor);
  return (
    <Screen>
      <ChronoHeader eyebrow="Panel diario" title={greeting()} />
      <AppText muted>
        {new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' }).format(
          new Date(),
        )}
      </AppText>

      <View style={[styles.today, { borderColor: colors.border }]}>
        <AppText muted variant="label">
          TIEMPO REGISTRADO HOY
        </AppText>
        <AppText variant="title">{formatCompactDuration(todaySeconds)}</AppText>
      </View>

      {active ? (
        <ChronoPanel style={styles.active} accentColor={activeColor}>
          <View style={styles.activeTop}>
            <View style={[styles.dot, { backgroundColor: activeColor }]} />
            <AppText variant="label">{active.status === 'paused' ? 'PAUSADA' : 'EN CURSO'}</AppText>
          </View>
          <AppText variant="heading">{active.activityName}</AppText>
          <AppText muted>{active.categoryName}</AppText>
          <ChronoTimerRing
            size={210}
            color={activeColor}
            progress={goalProgress ? goalProgress.percentage / 100 : 0}
          >
            <LiveSessionClock session={active} style={styles.compactTimer} />
          </ChronoTimerRing>
          {goal && goalProgress ? (
            <View style={styles.goal}>
              {goals.length > 1 ? (
                <ChoiceChips
                  choices={goals.map((item) => ({
                    id: item.periodType,
                    label:
                      item.periodType === 'daily'
                        ? 'DÍA'
                        : item.periodType === 'weekly'
                          ? 'SEMANA'
                          : 'MES',
                  }))}
                  selectedId={selectedGoalPeriod}
                  onSelect={(id) => setSelectedGoalPeriod(id as GoalPeriod)}
                />
              ) : null}
              <View style={styles.row}>
                <AppText variant="caption" muted style={styles.flex}>
                  META {goalPeriodLabel[goal.periodType].toUpperCase()} ·{' '}
                  {active.activityName.toUpperCase()}
                </AppText>
                <AppText variant="caption">{goalProgress.percentage.toFixed(0)}%</AppText>
              </View>
              <AppText variant="label">
                {formatCompactDuration(goalProgress.elapsedSeconds)} /{' '}
                {formatCompactDuration(goalProgress.targetSeconds)}
              </AppText>
              <ChronoProgress
                percentage={goalProgress.percentage}
                color={goalProgress.completed ? colors.success : activeColor}
                accessibilityLabel={`Progreso de meta ${goalProgress.percentage.toFixed(0)} por ciento`}
              />
              <AppText variant="caption" muted>
                {goalProgress.completed
                  ? `Excedente ${formatCompactDuration(goalProgress.elapsedSeconds - goalProgress.targetSeconds)}`
                  : `Faltan ${formatCompactDuration(goalProgress.remainingSeconds)}`}
              </AppText>
            </View>
          ) : null}
          <View style={styles.actions}>
            <AppButton
              label={active.status === 'running' ? 'Pausar' : 'Reanudar'}
              icon={active.status === 'running' ? 'pause' : 'play'}
              variant="secondary"
              loading={busy}
              style={styles.flex}
              onPress={() =>
                void runTimerAction(() =>
                  active.status === 'running' ? pauseSession(active.id) : resumeSession(active.id),
                )
              }
            />
            <AppButton
              label="Finalizar"
              icon="stop"
              loading={busy}
              style={styles.flex}
              onPress={() =>
                Alert.alert(
                  'Finalizar sesión',
                  'El tiempo registrado se guardará en el historial.',
                  [
                    { text: 'Volver', style: 'cancel' },
                    {
                      text: 'Finalizar',
                      onPress: () =>
                        void runTimerAction(async () => {
                          await finishSession(active.id);
                          await dismissTimerNotification();
                        }),
                    },
                  ],
                )
              }
            />
          </View>
          <Pressable onPress={() => router.push('/timer')} accessibilityRole="button">
            <AppText variant="label" style={{ color: colors.accent }}>
              Abrir detalle del temporizador →
            </AppText>
          </Pressable>
        </ChronoPanel>
      ) : (
        <AppButton
          label="Comenzar una actividad"
          icon="play"
          onPress={() => router.push('/timer')}
          style={styles.primary}
        />
      )}

      <AppButton
        label="Registrar tiempo manualmente"
        icon="create-outline"
        variant="secondary"
        onPress={() => router.push('/manual')}
      />

      <SectionHeader title="Metas de hoy" subtitle="Progreso diario incluido el tiempo activo" />
      {dailyGoals.length ? (
        <>
          <GoalProgressCards items={dailyGoals} />
          {dailyGoalCount > 3 ? (
            <AppButton label="Ver todas" variant="ghost" onPress={() => router.push('/goals')} />
          ) : null}
        </>
      ) : (
        <ChronoPanel style={styles.emptyGoals}>
          <AppText muted>No tienes metas diarias activas.</AppText>
          <AppButton
            label="Crear una meta"
            variant="secondary"
            onPress={() => router.push('/goals')}
          />
        </ChronoPanel>
      )}

      <SectionHeader title="Accesos rápidos" subtitle="Tus actividades disponibles" />
      <View style={styles.quickGrid}>
        {recent.map((activity) => {
          const category = categories.find((item) => item.id === activity.categoryId);
          return (
            <Pressable
              key={activity.id}
              onPress={() =>
                router.push({ pathname: '/timer', params: { activityId: activity.id } })
              }
              style={({ pressed }) => [
                styles.quick,
                { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Ionicons
                name="time-outline"
                size={22}
                color={categoryAccentOnBlack(category?.color)}
              />
              <AppText variant="label">{activity.name}</AppText>
              <AppText variant="caption" muted>
                {category?.name}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <SectionHeader title="Actividad reciente" subtitle="Últimas sesiones finalizadas" />
      {recentSessions.map((session) => (
        <Pressable
          key={session.id}
          onPress={() => router.push({ pathname: '/session/[id]', params: { id: session.id } })}
          style={[styles.recentItem, { borderBottomColor: colors.border }]}
        >
          <View
            style={[styles.dot, { backgroundColor: categoryAccentOnBlack(session.categoryColor) }]}
          />
          <View style={styles.flex}>
            <AppText variant="label">{session.activityName}</AppText>
            <AppText variant="caption" muted>
              {session.categoryName}
            </AppText>
          </View>
          <AppText variant="label">
            {formatCompactDuration(
              sessionDurationSeconds(session.segments, new Date(session.endedAtUtc!)),
            )}
          </AppText>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  today: { marginTop: 26, paddingVertical: 18, borderTopWidth: 1, borderBottomWidth: 1, gap: 4 },
  primary: { marginTop: 24, minHeight: 58 },
  active: {
    marginTop: 22,
    padding: 18,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: 8,
    gap: 3,
  },
  activeTop: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  compactTimer: { fontSize: 28, lineHeight: 38, textAlign: 'center' },
  emptyGoals: { gap: 10 },
  goal: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 10, marginVertical: 10 },
  flex: { flex: 1 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quick: {
    width: '48%',
    minHeight: 108,
    borderWidth: 1,
    borderRadius: 8,
    padding: 13,
    justifyContent: 'center',
    gap: 3,
  },
  recentItem: {
    minHeight: 64,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
