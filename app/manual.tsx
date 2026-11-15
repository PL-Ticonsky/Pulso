import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { DateTimeField } from '@/components/DateTimeField';
import { FormInput } from '@/components/FormInput';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { createManualSession, findOverlaps } from '@/database/repositories/sessionRepository';
import { useAppStore } from '@/store/appStore';
import { formatCompactDuration } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';

export default function ManualScreen() {
  const categories = useAppStore((state) => state.categories);
  const activities = useAppStore((state) => state.activities);
  const [categoryId, setCategoryId] = useState<string>();
  const [activityId, setActivityId] = useState<string>();
  const [end, setEnd] = useState(() => new Date());
  const [start, setStart] = useState(() => new Date(Date.now() - 60 * 60 * 1000));
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const available = useMemo(
    () => activities.filter((item) => item.categoryId === categoryId),
    [activities, categoryId],
  );
  const duration = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));

  const save = async (confirmedOverlap = false) => {
    if (lock.current || !activityId) return;
    if (end <= start) {
      Alert.alert('Intervalo inválido', 'La hora final debe ser posterior a la inicial.');
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const overlaps = await findOverlaps(start.toISOString(), end.toISOString());
      if (overlaps > 0 && !confirmedOverlap) {
        Alert.alert(
          'Hay tiempo solapado',
          `Este registro coincide con ${overlaps} segmento(s). Puedes guardarlo de todos modos.`,
          [
            { text: 'Revisar', style: 'cancel' },
            { text: 'Guardar de todos modos', onPress: () => void save(true) },
          ],
        );
        return;
      }
      await createManualSession({ activityId, start, end, notes });
      Alert.alert('Registro guardado', `Se añadieron ${formatCompactDuration(duration)}.`, [
        { text: 'Ver historial', onPress: () => router.replace('/history') },
      ]);
    } catch (error) {
      Alert.alert('No se pudo guardar', toUserMessage(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppText variant="title">Añadir tiempo</AppText>
      <AppText muted>Registra una sesión que ya terminó.</AppText>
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
        choices={available.map((item) => ({ id: item.id, label: item.name }))}
        selectedId={activityId}
        onSelect={setActivityId}
      />
      <SectionHeader title="Intervalo" />
      <View style={styles.fields}>
        <DateTimeField label="Inicio" value={start} onChange={setStart} maximumDate={new Date()} />
        <DateTimeField label="Final" value={end} onChange={setEnd} maximumDate={new Date()} />
      </View>
      <AppText variant="heading">{formatCompactDuration(duration)}</AppText>
      <FormInput
        label="Nota opcional"
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={4}
      />
      <AppButton
        label="Guardar registro"
        icon="checkmark"
        loading={busy}
        disabled={!activityId || duration <= 0}
        onPress={() => void save()}
        style={styles.save}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  fields: { gap: 10, marginBottom: 12 },
  save: { marginTop: 20 },
});
