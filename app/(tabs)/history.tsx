import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { DateTimeField } from '@/components/DateTimeField';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { ChronoHeader } from '@/components/chrono';
import {
  deleteCompletedSession,
  listSessions,
  restoreDeletedSession,
} from '@/database/repositories/sessionRepository';
import { getPeriodRange, type AnalyticsPeriod } from '@/features/analytics/periods';
import { groupSessionsByLocalDay } from '@/features/history/groupSessions';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import type { SessionDetails } from '@/types/models';
import { formatCompactDuration, formatLocalTime } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';

type HistoryPeriod = AnalyticsPeriod | 'all' | 'custom';

export default function HistoryScreen() {
  const { colors } = useAppTheme();
  const categories = useAppStore((state) => state.categories);
  const activities = useAppStore((state) => state.activities);
  const [sessions, setSessions] = useState<SessionDetails[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>();
  const [activityId, setActivityId] = useState<string>();
  const [period, setPeriod] = useState<HistoryPeriod>('last7');
  const [customStart, setCustomStart] = useState(() => new Date(Date.now() - 6 * 86_400_000));
  const [customEnd, setCustomEnd] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [deleted, setDeleted] = useState<SessionDetails | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const range =
        period === 'all'
          ? undefined
          : period === 'custom'
            ? {
                startUtc: new Date(new Date(customStart).setHours(0, 0, 0, 0)).toISOString(),
                endUtc: new Date(new Date(customEnd).setHours(23, 59, 59, 999)).toISOString(),
              }
            : getPeriodRange(period);
      setSessions(
        await listSessions({
          search: search.trim() || undefined,
          categoryId,
          activityId,
          ...range,
        }),
      );
    } catch (error) {
      Alert.alert('No se pudo cargar', toUserMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activityId, categoryId, customEnd, customStart, period, search]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const grouped = groupSessionsByLocalDay(sessions);

  const remove = (session: SessionDetails) =>
    Alert.alert('Eliminar registro', 'Podrás deshacerlo mientras permanezcas en esta pantalla.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          void deleteCompletedSession(session.id)
            .then((value) => {
              setDeleted(value);
              void load();
            })
            .catch((error) => Alert.alert('No se pudo eliminar', toUserMessage(error))),
      },
    ]);

  return (
    <Screen>
      <ChronoHeader eyebrow="Registro técnico" title="Historial" />
      <View
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Ionicons name="search" size={20} color={colors.textMuted} />
        <TextInput
          accessibilityLabel="Buscar en historial"
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => void load()}
          placeholder="Actividad, categoría o nota"
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>
      <ChoiceChips
        choices={[
          { id: 'today', label: 'Hoy' },
          { id: 'week', label: 'Semana' },
          { id: 'month', label: 'Mes' },
          { id: 'last30', label: '30 días' },
          { id: 'custom', label: 'Personalizado' },
          { id: 'all', label: 'Todo' },
        ]}
        selectedId={period}
        onSelect={(id) => setPeriod(id as HistoryPeriod)}
      />
      <ChoiceChips
        choices={[
          { id: 'all', label: 'Todas' },
          ...categories.map((item) => ({ id: item.id, label: item.name, color: item.color })),
        ]}
        selectedId={categoryId ?? 'all'}
        onSelect={(id) => {
          setCategoryId(id === 'all' ? undefined : id);
          setActivityId(undefined);
        }}
      />
      <ChoiceChips
        choices={[
          { id: 'all', label: 'Todas las actividades' },
          ...activities
            .filter((item) => !categoryId || item.categoryId === categoryId)
            .map((item) => ({ id: item.id, label: item.name })),
        ]}
        selectedId={activityId ?? 'all'}
        onSelect={(id) => setActivityId(id === 'all' ? undefined : id)}
      />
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
      {deleted ? (
        <View style={[styles.undo, { backgroundColor: colors.surfaceMuted }]}>
          <AppText style={styles.flex}>Registro eliminado</AppText>
          <AppButton
            label="Deshacer"
            variant="ghost"
            onPress={() =>
              void restoreDeletedSession(deleted).then(() => {
                setDeleted(null);
                void load();
              })
            }
          />
        </View>
      ) : null}
      {loading ? (
        <AppText muted style={styles.loading}>
          Cargando registros…
        </AppText>
      ) : grouped.length === 0 ? (
        <EmptyState
          title="Sin registros"
          message="El tiempo que finalices aparecerá aquí."
          icon="calendar-outline"
        />
      ) : (
        grouped.map(([day, items]) => (
          <View key={day} style={styles.group}>
            <AppText variant="label" muted>
              {new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })
                .format(new Date(`${day}T12:00:00`))
                .toUpperCase()}
            </AppText>
            {items.map((session) => (
              <Pressable
                key={session.id}
                onPress={() =>
                  router.push({ pathname: '/session/[id]', params: { id: session.id } })
                }
                onLongPress={() => remove(session)}
                style={({ pressed }) => [
                  styles.item,
                  { borderColor: colors.border, opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <View style={[styles.color, { backgroundColor: session.categoryColor }]} />
                <View style={styles.flex}>
                  <View style={styles.row}>
                    <AppText variant="label" style={styles.flex}>
                      {session.activityName}
                    </AppText>
                    {session.entryType === 'manual' ? (
                      <AppText variant="caption" muted>
                        MANUAL
                      </AppText>
                    ) : null}
                  </View>
                  <AppText variant="caption" muted>
                    {session.categoryName} · {formatLocalTime(session.startedAtUtc)}–
                    {session.endedAtUtc ? formatLocalTime(session.endedAtUtc) : '—'}
                  </AppText>
                  {session.notes ? (
                    <AppText numberOfLines={1} muted>
                      {session.notes}
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="label">
                  {formatCompactDuration(
                    sessionDurationSeconds(
                      session.segments,
                      new Date(session.endedAtUtc ?? Date.now()),
                    ),
                  )}
                </AppText>
              </Pressable>
            ))}
          </View>
        ))
      )}
      <AppText variant="caption" muted style={styles.hint}>
        Mantén pulsado un registro para eliminarlo.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    marginVertical: 18,
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 16 },
  custom: { gap: 8, marginTop: 10 },
  group: { marginTop: 24, gap: 4 },
  item: {
    minHeight: 78,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1,
    borderRadius: 8,
  },
  color: { width: 4, height: 42, borderRadius: 2 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loading: { textAlign: 'center', paddingVertical: 50 },
  undo: {
    marginTop: 12,
    padding: 8,
    paddingLeft: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  hint: { textAlign: 'center', marginTop: 28 },
});
