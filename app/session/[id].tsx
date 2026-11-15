import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { DateTimeField } from '@/components/DateTimeField';
import { EmptyState } from '@/components/EmptyState';
import { FormInput } from '@/components/FormInput';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import {
  editCompletedSession,
  findOverlaps,
  getSession,
} from '@/database/repositories/sessionRepository';
import { useAppStore } from '@/store/appStore';
import type { SessionDetails } from '@/types/models';
import { toUserMessage } from '@/utils/errors';

export default function EditSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const categories = useAppStore((state) => state.categories);
  const activities = useAppStore((state) => state.activities);
  const [session, setSession] = useState<SessionDetails | null>();
  const [categoryId, setCategoryId] = useState<string>();
  const [activityId, setActivityId] = useState<string>();
  const [start, setStart] = useState(new Date());
  const [end, setEnd] = useState(new Date());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const available = useMemo(
    () => activities.filter((item) => item.categoryId === categoryId),
    [activities, categoryId],
  );

  useEffect(() => {
    if (!id) return;
    void getSession(id).then((value) => {
      setSession(value);
      if (!value) return;
      setCategoryId(value.categoryId);
      setActivityId(value.activityId);
      setStart(new Date(value.startedAtUtc));
      setEnd(new Date(value.endedAtUtc ?? Date.now()));
      setNotes(value.notes ?? '');
    });
  }, [id]);

  const commit = async (confirmedSegments = false, confirmedOverlap = false) => {
    if (!session || !activityId || lock.current) return;
    if (end <= start) {
      Alert.alert('Intervalo inválido', 'La hora final debe ser posterior a la inicial.');
      return;
    }
    if (session.segments.length > 1 && !confirmedSegments) {
      Alert.alert(
        'Simplificar segmentos',
        'Al corregir inicio o final, las pausas anteriores se convertirán en un único segmento continuo.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Continuar', onPress: () => void commit(true, confirmedOverlap) },
        ],
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const overlap = await findOverlaps(start.toISOString(), end.toISOString(), session.id);
      if (overlap > 0 && !confirmedOverlap) {
        Alert.alert('Hay tiempo solapado', 'La corrección coincide con otro registro.', [
          { text: 'Revisar', style: 'cancel' },
          { text: 'Guardar de todos modos', onPress: () => void commit(true, true) },
        ]);
        return;
      }
      await editCompletedSession({ id: session.id, activityId, start, end, notes });
      router.back();
    } catch (error) {
      Alert.alert('No se pudo actualizar', toUserMessage(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  if (session === undefined)
    return (
      <Screen>
        <AppText muted>Cargando sesión…</AppText>
      </Screen>
    );
  if (session === null)
    return (
      <Screen>
        <EmptyState
          title="Sesión no encontrada"
          message="Puede que el registro ya se haya eliminado."
        />
      </Screen>
    );
  return (
    <Screen>
      <AppText variant="title">Corregir registro</AppText>
      {session.segments.length > 1 ? (
        <View style={styles.notice}>
          <AppText muted>
            Esta sesión tiene {session.segments.length} segmentos por pausas. Cambiar las horas la
            simplificará a uno.
          </AppText>
        </View>
      ) : null}
      <SectionHeader title="Categoría" />
      <ChoiceChips
        choices={categories.map((item) => ({ id: item.id, label: item.name, color: item.color }))}
        selectedId={categoryId}
        onSelect={(value) => {
          setCategoryId(value);
          setActivityId(undefined);
        }}
      />
      <SectionHeader title="Actividad" />
      <ChoiceChips
        choices={available.map((item) => ({ id: item.id, label: item.name }))}
        selectedId={activityId}
        onSelect={setActivityId}
      />
      <SectionHeader title="Intervalo" />
      <View style={styles.fields}>
        <DateTimeField label="Inicio" value={start} onChange={setStart} />
        <DateTimeField label="Final" value={end} onChange={setEnd} />
      </View>
      <FormInput label="Nota" value={notes} onChangeText={setNotes} multiline numberOfLines={4} />
      <AppButton
        label="Guardar cambios"
        loading={busy}
        disabled={!activityId || end <= start}
        onPress={() => void commit()}
        style={styles.save}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  notice: { paddingVertical: 12 },
  fields: { gap: 10 },
  save: { marginTop: 22 },
});
