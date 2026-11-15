import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { EmptyState } from '@/components/EmptyState';
import { FormInput } from '@/components/FormInput';
import { Screen } from '@/components/Screen';
import { ChronoHeader, ChronoPanel, ChronoProgress } from '@/components/chrono';
import {
  archiveActivityGoal,
  getGoalProgress,
  listGoals,
  replaceActivityGoal,
  restoreActivityGoal,
} from '@/database/repositories/goalRepository';
import { goalPeriodLabel, type GoalProgress } from '@/features/goals/goalEngine';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import type { ActivityGoalDetails, GoalPeriod } from '@/types/models';
import { formatCompactDuration } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';

const periods = (['daily', 'weekly', 'monthly'] as const).map((id) => ({
  id,
  label: goalPeriodLabel[id],
}));

export default function GoalsScreen() {
  const { colors } = useAppTheme();
  const activities = useAppStore((state) => state.activities).filter((item) => !item.isArchived);
  const categories = useAppStore((state) => state.categories);
  const weekStart = useAppStore((state) => state.settings.weekStart);
  const [showHistory, setShowHistory] = useState(false);
  const [activityFilter, setActivityFilter] = useState('all');
  const [goals, setGoals] = useState<ActivityGoalDetails[]>([]);
  const [progress, setProgress] = useState<Record<string, GoalProgress>>({});
  const [editing, setEditing] = useState<ActivityGoalDetails | null>();
  const [activityId, setActivityId] = useState('');
  const [periodType, setPeriodType] = useState<GoalPeriod>('daily');
  const [hours, setHours] = useState('1');
  const [minutes, setMinutes] = useState('0');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await listGoals({
        includeHistory: showHistory,
        activityId: activityFilter === 'all' ? undefined : activityFilter,
      });
      setGoals(next);
      const entries = await Promise.all(
        next
          .filter((goal) => goal.isActive)
          .map(async (goal) => [goal.id, await getGoalProgress(goal, weekStart)] as const),
      );
      setProgress(Object.fromEntries(entries));
    } catch (error) {
      Alert.alert('No se pudieron cargar las metas', toUserMessage(error));
    }
  }, [activityFilter, showHistory, weekStart]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openNew = () => {
    setEditing(null);
    setActivityId(activities[0]?.id ?? '');
    setPeriodType('daily');
    setHours('1');
    setMinutes('0');
  };
  const openEdit = (goal: ActivityGoalDetails) => {
    setEditing(goal);
    setActivityId(goal.activityId);
    setPeriodType(goal.periodType);
    setHours(String(Math.floor(goal.targetSeconds / 3600)));
    setMinutes(String(Math.floor((goal.targetSeconds % 3600) / 60)));
  };
  const close = () => setEditing(undefined);

  const save = async () => {
    if (!validTarget) return;
    setBusy(true);
    try {
      await replaceActivityGoal({ activityId, periodType, targetSeconds });
      close();
      await load();
    } catch (error) {
      Alert.alert('No se pudo guardar la meta', toUserMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const mutate = async (operation: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await operation();
      await load();
    } catch (error) {
      Alert.alert('No se pudo actualizar la meta', toUserMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const parsedHours = Number(hours);
  const parsedMinutes = Number(minutes);
  const validTarget =
    /^\d+$/.test(hours.trim()) &&
    /^\d+$/.test(minutes.trim()) &&
    Number.isSafeInteger(parsedHours) &&
    Number.isSafeInteger(parsedMinutes) &&
    parsedMinutes >= 0 &&
    parsedMinutes <= 59 &&
    parsedHours >= 0 &&
    parsedHours * 60 + parsedMinutes > 0;
  const targetSeconds = validTarget ? (parsedHours * 60 + parsedMinutes) * 60 : 0;
  const selectedActivity = activities.find((activity) => activity.id === activityId);
  return (
    <Screen>
      <ChronoHeader
        eyebrow="Objetivos"
        title="Metas"
        trailing={<AppButton label="Nueva" icon="add" onPress={openNew} />}
      />
      <AppText muted>Objetivos por actividad con historial de cambios.</AppText>
      <ChoiceChips
        choices={[
          { id: 'active', label: 'Activas' },
          { id: 'history', label: 'Historial' },
        ]}
        selectedId={showHistory ? 'history' : 'active'}
        onSelect={(id) => setShowHistory(id === 'history')}
      />
      <ChoiceChips
        choices={[
          { id: 'all', label: 'Todas las actividades' },
          ...activities.map((activity) => ({ id: activity.id, label: activity.name })),
        ]}
        selectedId={activityFilter}
        onSelect={setActivityFilter}
      />

      {goals.length === 0 ? (
        <EmptyState
          icon="flag-outline"
          title={showHistory ? 'Sin historial de metas' : 'Aún no tienes metas'}
          message="Crea una meta diaria, semanal o mensual para una actividad."
        />
      ) : (
        <View style={styles.list}>
          {goals.map((goal) => {
            const itemProgress = progress[goal.id];
            return (
              <ChronoPanel
                key={goal.id}
                style={styles.card}
                accentColor={goal.isActive ? colors.borderActive : colors.border}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.dot, { backgroundColor: goal.categoryColor }]} />
                  <View style={styles.flex}>
                    <AppText variant="heading">{goal.activityName}</AppText>
                    <AppText variant="caption" muted>
                      {goal.categoryName} · {goalPeriodLabel[goal.periodType]}
                    </AppText>
                  </View>
                  <AppText variant="label" muted={!goal.isActive}>
                    {goal.isActive ? 'ACTIVA' : 'ARCHIVADA'}
                  </AppText>
                </View>
                <View style={styles.targetRow}>
                  <AppText variant="timer" style={styles.target}>
                    {formatCompactDuration(goal.targetSeconds)}
                  </AppText>
                  {itemProgress ? (
                    <AppText variant="caption" muted>
                      {formatCompactDuration(itemProgress.elapsedSeconds)} registrados ·{' '}
                      {itemProgress.percentage.toFixed(0)}%
                    </AppText>
                  ) : (
                    <AppText variant="caption" muted>
                      Vigente {goal.startsOn} {goal.endsOn ? `→ ${goal.endsOn}` : ''}
                    </AppText>
                  )}
                </View>
                {itemProgress ? (
                  <>
                    <ChronoProgress
                      percentage={itemProgress.percentage}
                      color={goal.categoryColor}
                      accessibilityLabel={`Progreso ${itemProgress.percentage.toFixed(0)} por ciento`}
                    />
                    <AppText variant="caption" muted>
                      {itemProgress.completed
                        ? `Excedente ${formatCompactDuration(itemProgress.elapsedSeconds - itemProgress.targetSeconds)}`
                        : `Faltan ${formatCompactDuration(itemProgress.remainingSeconds)}`}
                    </AppText>
                  </>
                ) : null}
                <View style={styles.actions}>
                  {goal.isActive ? (
                    <>
                      <AppButton
                        label="Editar"
                        variant="secondary"
                        onPress={() => openEdit(goal)}
                        style={styles.flex}
                      />
                      <AppButton
                        label="Archivar"
                        variant="ghost"
                        loading={busy}
                        onPress={() => void mutate(() => archiveActivityGoal(goal.id))}
                        style={styles.flex}
                      />
                    </>
                  ) : (
                    <AppButton
                      label="Restaurar como nueva versión"
                      variant="secondary"
                      loading={busy}
                      onPress={() => void mutate(() => restoreActivityGoal(goal.id))}
                      style={styles.flex}
                    />
                  )}
                </View>
              </ChronoPanel>
            );
          })}
        </View>
      )}

      <Modal
        visible={editing !== undefined}
        transparent
        animationType="slide"
        onRequestClose={close}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'android' ? 'height' : 'padding'}
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modalScroll}
          >
            <View
              style={[
                styles.modal,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={styles.cardHeader}>
                <AppText variant="heading">
                  {editing ? 'Nueva versión de meta' : 'Crear meta'}
                </AppText>
                <Pressable accessibilityLabel="Cerrar" onPress={close}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </Pressable>
              </View>
              <AppText variant="label">Actividad</AppText>
              {editing ? (
                <AppText>{editing.activityName}</AppText>
              ) : (
                <ChoiceChips
                  choices={activities.map((activity) => ({
                    id: activity.id,
                    label: activity.name,
                    color: categories.find((item) => item.id === activity.categoryId)?.color,
                  }))}
                  selectedId={activityId}
                  onSelect={setActivityId}
                />
              )}
              <AppText variant="label">Periodo</AppText>
              {editing ? (
                <AppText>{goalPeriodLabel[editing.periodType]}</AppText>
              ) : (
                <ChoiceChips
                  choices={periods}
                  selectedId={periodType}
                  onSelect={(id) => setPeriodType(id as GoalPeriod)}
                />
              )}
              <View style={styles.actions}>
                <FormInput
                  label="Horas"
                  keyboardType="number-pad"
                  value={hours}
                  onChangeText={setHours}
                  style={styles.flex}
                />
                <FormInput
                  label="Minutos"
                  keyboardType="number-pad"
                  value={minutes}
                  onChangeText={setMinutes}
                  style={styles.flex}
                />
              </View>
              {!validTarget ? (
                <AppText variant="caption" style={{ color: colors.danger }}>
                  Usa horas enteras y minutos entre 0 y 59; el total debe ser mayor que cero.
                </AppText>
              ) : (
                <ChronoPanel style={styles.summary}>
                  <AppText variant="caption" muted>
                    RESUMEN ANTES DE GUARDAR
                  </AppText>
                  <AppText variant="label">
                    Meta {goalPeriodLabel[periodType].toLowerCase()} de{' '}
                    {formatCompactDuration(targetSeconds)} para{' '}
                    {selectedActivity?.name ?? 'la actividad'}.
                  </AppText>
                </ChronoPanel>
              )}
              <AppText variant="caption" muted>
                Editar cierra la versión actual hoy y conserva su historial.
              </AppText>
              <View style={styles.actions}>
                <AppButton
                  label="Cancelar"
                  variant="secondary"
                  onPress={close}
                  style={styles.flex}
                />
                <AppButton
                  label="Guardar meta"
                  loading={busy}
                  disabled={!activityId || !validTarget}
                  onPress={() => void save()}
                  style={styles.flex}
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: 12, marginTop: 18 },
  card: { gap: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  targetRow: { gap: 2 },
  target: { fontSize: 30, lineHeight: 38 },
  actions: { flexDirection: 'row', gap: 10 },
  overlay: { flex: 1 },
  modalScroll: { flexGrow: 1, justifyContent: 'flex-end' },
  modal: { borderWidth: 1, borderRadius: 8, padding: 20, gap: 14 },
  summary: { gap: 4 },
});
