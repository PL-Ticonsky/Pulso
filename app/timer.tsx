import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { DateTimeField } from '@/components/DateTimeField';
import { FormInput } from '@/components/FormInput';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { ChronoHeader, ChronoPanel, ChronoProgress, ChronoTimerRing } from '@/components/chrono';
import { getActiveGoalsForActivity, getGoalProgress } from '@/database/repositories/goalRepository';
import {
  cancelSession,
  finishSession,
  pauseSession,
  resumeSession,
  startSession,
  updateSessionNote,
} from '@/database/repositories/sessionRepository';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { goalPeriodLabel, type GoalProgress } from '@/features/goals/goalEngine';
import { LiveSessionClock, useClockNow } from '@/features/timer/LiveSessionClock';
import { dismissTimerNotification } from '@/services/notifications/timerNotifications';
import { syncTimerProjections } from '@/services/timerProjection';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import { formatDuration, formatLocalDateTime } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';
import type { ActivityGoal, GoalPeriod } from '@/types/models';

export default function TimerScreen() {
  const params = useLocalSearchParams<{ activityId?: string }>();
  const { colors } = useAppTheme();
  const categories = useAppStore((state) => state.categories);
  const activities = useAppStore((state) => state.activities);
  const active = useAppStore((state) => state.activeSession);
  const refreshActive = useAppStore((state) => state.refreshActive);
  const weekStart = useAppStore((state) => state.settings.weekStart);
  const [categoryId, setCategoryId] = useState<string>();
  const [activityId, setActivityId] = useState<string | undefined>(params.activityId);
  const [customStart, setCustomStart] = useState(false);
  const [startAt, setStartAt] = useState(() => new Date(Date.now() - 60 * 60 * 1000));
  const [notes, setNotes] = useState(active?.notes ?? '');
  const now = useClockNow();
  const [busy, setBusy] = useState(false);
  const [goals, setGoals] = useState<ActivityGoal[]>([]);
  const [selectedGoalPeriod, setSelectedGoalPeriod] = useState<GoalPeriod>();
  const [goalProgress, setGoalProgress] = useState<GoalProgress>();
  const lock = useRef(false);
  const conflictShown = useRef(false);
  const activeColor = categoryAccentOnBlack(active?.categoryColor);

  useEffect(() => {
    if (activityId) setCategoryId(activities.find((item) => item.id === activityId)?.categoryId);
  }, [activityId, activities]);
  useEffect(() => setNotes(active?.notes ?? ''), [active?.notes]);
  const progressRefreshKey = Math.floor(now.getTime() / 15_000);
  useEffect(() => {
    if (!active) {
      setGoals([]);
      setGoalProgress(undefined);
      return;
    }
    let cancelled = false;
    void getActiveGoalsForActivity(active.activityId).then(async (items) => {
      if (cancelled) return;
      setGoals(items);
      const selected = items.find((item) => item.periodType === selectedGoalPeriod) ?? items[0];
      if (selected && selectedGoalPeriod !== selected.periodType)
        setSelectedGoalPeriod(selected.periodType);
      setGoalProgress(
        selected ? await getGoalProgress(selected, weekStart, new Date()) : undefined,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [active, progressRefreshKey, selectedGoalPeriod, weekStart]);

  const categoryActivities = useMemo(
    () => activities.filter((item) => item.categoryId === categoryId),
    [activities, categoryId],
  );
  const run = useCallback(
    async (operation: () => Promise<void>) => {
      if (lock.current) return;
      lock.current = true;
      setBusy(true);
      try {
        await operation();
        await refreshActive();
        await syncTimerProjections();
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        Alert.alert('No se pudo completar', toUserMessage(error));
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [refreshActive],
  );

  useEffect(() => {
    const requestedId = params.activityId;
    if (!active || !requestedId || requestedId === active.activityId || conflictShown.current)
      return;
    conflictShown.current = true;
    const requested = activities.find((item) => item.id === requestedId);
    Alert.alert(
      'Ya hay una sesión activa',
      `Estás registrando ${active.activityName}. ¿Quieres finalizarla e iniciar ${requested?.name ?? 'la nueva actividad'}?`,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => router.back() },
        { text: 'Volver al temporizador', onPress: () => setActivityId(undefined) },
        {
          text: 'Finalizar e iniciar',
          onPress: () =>
            void run(async () => {
              await finishSession(active.id);
              await startSession(requestedId, new Date());
            }),
        },
      ],
    );
  }, [active, activities, params.activityId, run]);

  if (active) {
    const seconds = sessionDurationSeconds(active.segments, now);
    return (
      <Screen contentContainerStyle={styles.timerScreen}>
        <ChronoHeader
          eyebrow={active.status === 'paused' ? 'Sesión pausada' : 'Registrando ahora'}
          title={active.activityName}
        />
        <AppText muted style={styles.center}>
          {active.categoryName} · desde {formatLocalDateTime(active.startedAtUtc)}
        </AppText>
        <ChronoTimerRing
          color={activeColor}
          progress={goalProgress ? goalProgress.percentage / 100 : 0}
        >
          <View style={styles.ringContent}>
            <LiveSessionClock session={active} style={styles.timer} />
            <AppText variant="caption" muted>
              {active.status === 'paused' ? 'EN PAUSA' : 'EN CURSO'}
            </AppText>
          </View>
        </ChronoTimerRing>
        {goals.length ? (
          <ChronoPanel style={styles.goalPanel}>
            <ChoiceChips
              choices={goals.map((item) => ({
                id: item.periodType,
                label: goalPeriodLabel[item.periodType],
              }))}
              selectedId={selectedGoalPeriod}
              onSelect={(id) => setSelectedGoalPeriod(id as GoalPeriod)}
            />
            {goalProgress ? (
              <>
                <View style={styles.goalRow}>
                  <AppText variant="caption" muted>
                    PROGRESO DE META
                  </AppText>
                  <AppText variant="label">{goalProgress.percentage.toFixed(0)}%</AppText>
                </View>
                <ChronoProgress
                  percentage={goalProgress.percentage}
                  color={goalProgress.completed ? colors.success : activeColor}
                  accessibilityLabel={`Progreso de meta ${goalProgress.percentage.toFixed(0)} por ciento`}
                />
                <AppText variant="caption" muted>
                  {formatDuration(goalProgress.elapsedSeconds)} de{' '}
                  {formatDuration(goalProgress.targetSeconds)}
                </AppText>
              </>
            ) : null}
          </ChronoPanel>
        ) : null}
        <View style={styles.actions}>
          {active.status === 'running' ? (
            <AppButton
              label="Pausar"
              icon="pause"
              variant="secondary"
              loading={busy}
              onPress={() => void run(() => pauseSession(active.id))}
              style={styles.flex}
            />
          ) : (
            <AppButton
              label="Reanudar"
              icon="play"
              loading={busy}
              onPress={() => void run(() => resumeSession(active.id))}
              style={styles.flex}
            />
          )}
          <AppButton
            label="Finalizar"
            icon="stop"
            loading={busy}
            onPress={() =>
              Alert.alert('Finalizar sesión', `Se guardarán ${formatDuration(seconds)}.`, [
                { text: 'Volver', style: 'cancel' },
                {
                  text: 'Finalizar',
                  onPress: () =>
                    void run(async () => {
                      await finishSession(active.id);
                      await dismissTimerNotification();
                      Alert.alert(
                        'Sesión guardada',
                        `${active.activityName} · ${formatDuration(seconds)}`,
                        [
                          { text: 'Ver historial', onPress: () => router.replace('/history') },
                          { text: 'Cerrar', onPress: () => router.back() },
                        ],
                      );
                    }),
                },
              ])
            }
            style={styles.flex}
          />
        </View>
        <SectionHeader title="Nota" />
        <FormInput
          label="Nota de la sesión"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
          placeholder="¿En qué trabajaste?"
        />
        <AppButton
          label="Guardar nota"
          variant="secondary"
          onPress={() => void run(() => updateSessionNote(active.id, notes))}
        />
        <AppButton
          label="Cancelar sesión"
          variant="ghost"
          onPress={() =>
            Alert.alert('Cancelar sesión', 'Se eliminará esta sesión y todos sus segmentos.', [
              { text: 'Volver', style: 'cancel' },
              {
                text: 'Cancelar sesión',
                style: 'destructive',
                onPress: () =>
                  void run(async () => {
                    await cancelSession(active.id);
                    await dismissTimerNotification();
                    router.back();
                  }),
              },
            ])
          }
        />
      </Screen>
    );
  }

  const selectedActivity = activities.find((item) => item.id === activityId);
  const elapsedPreview = Math.max(0, Math.floor((Date.now() - startAt.getTime()) / 1000));
  return (
    <Screen>
      <ChronoHeader eyebrow="Nueva sesión" title="¿A qué dedicarás tiempo?" />
      <SectionHeader title="Categoría" />
      <ChoiceChips
        choices={categories.map((item) => ({ id: item.id, label: item.name, color: item.color }))}
        selectedId={categoryId}
        onSelect={(id) => {
          setCategoryId(id);
          setActivityId(undefined);
        }}
      />
      <SectionHeader title="Actividad" />
      <ChoiceChips
        choices={categoryActivities.map((item) => ({ id: item.id, label: item.name }))}
        selectedId={activityId}
        onSelect={setActivityId}
      />
      <SectionHeader title="Hora de inicio" />
      <View style={styles.actions}>
        <AppButton
          label="Ahora"
          variant={!customStart ? 'primary' : 'secondary'}
          onPress={() => setCustomStart(false)}
          style={styles.flex}
        />
        <AppButton
          label="Otra hora"
          variant={customStart ? 'primary' : 'secondary'}
          onPress={() => setCustomStart(true)}
          style={styles.flex}
        />
      </View>
      {customStart ? (
        <>
          <DateTimeField
            label="Inicio"
            value={startAt}
            onChange={setStartAt}
            maximumDate={new Date()}
          />
          <AppText muted>
            Al iniciar, el contador mostrará aproximadamente {formatDuration(elapsedPreview)}.
          </AppText>
        </>
      ) : null}
      <FormInput
        label="Nota opcional"
        value={notes}
        onChangeText={setNotes}
        placeholder="Añade contexto"
      />
      <ChronoPanel style={styles.preview}>
        <AppText variant="label" muted>
          LISTO PARA COMENZAR
        </AppText>
        <AppText variant="heading">{selectedActivity?.name ?? 'Selecciona una actividad'}</AppText>
        <AppText muted>
          {categories.find((item) => item.id === categoryId)?.name ?? 'Sin categoría'}
        </AppText>
      </ChronoPanel>
      <AppButton
        label="Iniciar temporizador"
        icon="play"
        loading={busy}
        disabled={!activityId}
        style={styles.start}
        onPress={() =>
          void run(async () => {
            if (!activityId) return;
            await startSession(activityId, customStart ? startAt : new Date(), notes);
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  timerScreen: { alignItems: 'stretch' },
  center: { textAlign: 'center' },
  timer: { textAlign: 'center', fontSize: 38, lineHeight: 48 },
  ringContent: { alignItems: 'center', gap: 4 },
  goalPanel: { gap: 12, marginVertical: 18 },
  goalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  flex: { flex: 1 },
  preview: { gap: 4, marginTop: 18 },
  start: { marginTop: 14, minHeight: 58 },
});
