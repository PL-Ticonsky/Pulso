import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { FormInput } from '@/components/FormInput';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { ChronoHeader } from '@/components/chrono';
import { BRAND } from '@/constants/brand';
import { deleteAllUserData } from '@/database/database';
import {
  createBackup,
  parseBackup,
  restoreBackup,
  serializeBackup,
  summarizeBackup,
} from '@/services/export/backup';
import { exportHistoryCsv, shareBackupJson } from '@/services/export/files';
import { dismissTimerNotification } from '@/services/notifications/timerNotifications';
import { validateReminderMinutes } from '@/services/notifications/timerReminders';
import {
  getLiveUpdateStatus,
  isWidgetPinningSupported,
  openLiveUpdateSettings,
  requestPinWidget,
} from '@/services/native/pulsoNative';
import { syncTimerProjections } from '@/services/timerProjection';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import type { LockscreenPrivacy, ThemePreference, WeekStart } from '@/types/models';
import { formatLocalDateTime } from '@/utils/date';
import { toUserMessage } from '@/utils/errors';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const settings = useAppStore((state) => state.settings);
  const setTheme = useAppStore((state) => state.setTheme);
  const setUse24Hour = useAppStore((state) => state.setUse24Hour);
  const setWeekStart = useAppStore((state) => state.setWeekStart);
  const setImmersiveMode = useAppStore((state) => state.setImmersiveMode);
  const setLiveTimerEnabled = useAppStore((state) => state.setLiveTimerEnabled);
  const setLockscreenPrivacy = useAppStore((state) => state.setLockscreenPrivacy);
  const setRemindersEnabled = useAppStore((state) => state.setRemindersEnabled);
  const setReminderFirstMinutes = useAppStore((state) => state.setReminderFirstMinutes);
  const setReminderRepeatMinutes = useAppStore((state) => state.setReminderRepeatMinutes);
  const setReminderSound = useAppStore((state) => state.setReminderSound);
  const setReminderVibration = useAppStore((state) => state.setReminderVibration);
  const initialize = useAppStore((state) => state.initialize);
  const [busy, setBusy] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [liveStatus, setLiveStatus] = useState<Awaited<ReturnType<typeof getLiveUpdateStatus>>>();
  const [widgetPinning, setWidgetPinning] = useState(false);
  const [firstCustom, setFirstCustom] = useState(String(settings.reminderFirstMinutes));
  const [repeatCustom, setRepeatCustom] = useState(String(settings.reminderRepeatMinutes ?? 30));
  const [firstCustomMode, setFirstCustomMode] = useState(
    ![30, 60, 120].includes(settings.reminderFirstMinutes),
  );
  const [repeatCustomMode, setRepeatCustomMode] = useState(
    settings.reminderRepeatMinutes !== null &&
      ![15, 30, 60].includes(settings.reminderRepeatMinutes),
  );

  useEffect(() => {
    void Promise.all([getLiveUpdateStatus(), isWidgetPinningSupported()]).then(
      ([status, canPin]) => {
        setLiveStatus(status);
        setWidgetPinning(canPin);
      },
    );
  }, [settings.liveTimerEnabled]);

  const updateProjectionSetting = async (operation: () => Promise<void>) => {
    await operation();
    await syncTimerProjections();
    setLiveStatus(await getLiveUpdateStatus());
  };

  const saveCustomMinutes = async (kind: 'first' | 'repeat', raw: string) => {
    const value = validateReminderMinutes(Number(raw));
    if (kind === 'first') await setReminderFirstMinutes(value);
    else await setReminderRepeatMinutes(value);
    await syncTimerProjections();
  };

  const run = async (key: string, operation: () => Promise<void>) => {
    setBusy(key);
    try {
      await operation();
    } catch (error) {
      Alert.alert('No se pudo completar', toUserMessage(error));
    } finally {
      setBusy(undefined);
    }
  };

  const importBackup = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    const file = new File(asset.uri);
    const payload = parseBackup(await file.text());
    const summary = summarizeBackup(payload);
    Alert.alert(
      'Respaldo válido',
      `${formatLocalDateTime(summary.createdAtUtc)}\n${summary.categories} categorías · ${summary.activities} actividades · ${summary.goals} metas\n${summary.sessions} sesiones · ${summary.segments} segmentos`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Combinar',
          onPress: () =>
            void run('restore', async () => {
              await restoreBackup(payload, 'merge');
              await initialize();
              await syncTimerProjections();
              Alert.alert('Restauración terminada');
            }),
        },
        {
          text: 'Reemplazar',
          style: 'destructive',
          onPress: () =>
            Alert.alert(
              'Reemplazar todos los datos',
              'Esta operación se ejecuta en una transacción; si falla, nada se borrará.',
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Reemplazar',
                  style: 'destructive',
                  onPress: () =>
                    void run('restore', async () => {
                      await restoreBackup(payload, 'replace');
                      await initialize();
                      await syncTimerProjections();
                      Alert.alert('Restauración terminada');
                    }),
                },
              ],
            ),
        },
      ],
    );
  };

  const erase = async () => {
    if (confirmation.trim().toUpperCase() !== 'ELIMINAR') return;
    await run('erase', async () => {
      await dismissTimerNotification();
      await deleteAllUserData();
      await initialize();
      await syncTimerProjections();
      setConfirmOpen(false);
      setConfirmation('');
      Alert.alert('Datos eliminados', 'Pulso quedó vacío y listo para comenzar de nuevo.');
    });
  };

  return (
    <Screen>
      <ChronoHeader eyebrow="Sistema" title="Ajustes" />
      <SectionHeader title="Organización" />
      <SettingsRow
        icon="albums-outline"
        label="Categorías"
        description="Crear, editar, archivar y restaurar categorías"
        onPress={() => router.push('/catalog')}
      />
      <SettingsRow
        icon="list-outline"
        label="Actividades"
        description="Administrar actividades dentro de cada categoría"
        onPress={() => router.push('/catalog')}
      />
      <SettingsRow
        icon="flag-outline"
        label="Metas por actividad"
        description="Objetivos diarios, semanales y mensuales"
        onPress={() => router.push('/goals')}
      />

      <SectionHeader title="Apariencia y formato" />
      <AppText variant="label">Tema</AppText>
      <ChoiceChips
        choices={[
          { id: 'system', label: 'Sistema' },
          { id: 'light', label: 'Claro' },
          { id: 'dark', label: 'Oscuro' },
        ]}
        selectedId={settings.theme}
        onSelect={(id) => void setTheme(id as ThemePreference)}
      />

      <SectionHeader title="Temporizador en vivo" subtitle="Notificación Android ongoing" />
      <View style={[styles.option, { borderBottomColor: colors.border }]}>
        <View style={styles.flex}>
          <AppText variant="label">Activado</AppText>
          <AppText muted variant="caption">
            Cronómetro nativo y controles sin actualizaciones JavaScript por segundo.
          </AppText>
        </View>
        <Switch
          value={settings.liveTimerEnabled}
          onValueChange={(value) =>
            void run('live-timer', () => updateProjectionSetting(() => setLiveTimerEnabled(value)))
          }
          trackColor={{ true: colors.success }}
        />
      </View>
      <AppText variant="label" style={styles.label}>
        Contenido en pantalla bloqueada
      </AppText>
      <ChoiceChips
        choices={[
          { id: 'full', label: 'Actividad y categoría' },
          { id: 'generic', label: 'Sólo actividad en curso' },
          { id: 'hidden', label: 'Ocultar sensible' },
        ]}
        selectedId={settings.lockscreenPrivacy}
        onSelect={(id) =>
          void run('privacy', () =>
            updateProjectionSetting(() => setLockscreenPrivacy(id as LockscreenPrivacy)),
          )
        }
      />
      {liveStatus ? (
        <AppText variant="caption" muted style={styles.statusText}>
          {liveStatus.compatible
            ? `Live Updates compatibles · ${liveStatus.allowed ? 'permitidas' : 'sin permiso'} · ${liveStatus.requested ? 'solicitada' : 'aún no solicitada'} · ${liveStatus.promoted ? 'promovida por Android' : 'fallback estándar'}`
            : 'Este Android usa la notificación ongoing estándar con cronómetro.'}
        </AppText>
      ) : null}
      {liveStatus?.settingsAvailable ? (
        <AppButton
          label="Gestionar Live Updates"
          variant="secondary"
          onPress={() =>
            void run('live-settings', async () => void (await openLiveUpdateSettings()))
          }
        />
      ) : null}

      <SectionHeader
        title="Recordatorios del temporizador"
        subtitle="Alertas locales independientes de la notificación en vivo"
      />
      <View style={[styles.option, { borderBottomColor: colors.border }]}>
        <View style={styles.flex}>
          <AppText variant="label">Activar recordatorios</AppText>
          <AppText muted variant="caption">
            Un próximo aviso por sesión, sin duplicados.
          </AppText>
        </View>
        <Switch
          value={settings.remindersEnabled}
          onValueChange={(value) =>
            void run('reminders', () => updateProjectionSetting(() => setRemindersEnabled(value)))
          }
          trackColor={{ true: colors.success }}
        />
      </View>
      {settings.remindersEnabled ? (
        <>
          <AppText variant="label" style={styles.label}>
            Primer aviso
          </AppText>
          <ChoiceChips
            choices={[
              { id: '30', label: '30 min' },
              { id: '60', label: '1 hora' },
              { id: '120', label: '2 horas' },
              { id: 'custom', label: 'Personalizado' },
            ]}
            selectedId={
              !firstCustomMode && [30, 60, 120].includes(settings.reminderFirstMinutes)
                ? String(settings.reminderFirstMinutes)
                : 'custom'
            }
            onSelect={(id) => {
              if (id === 'custom') {
                setFirstCustomMode(true);
                return;
              }
              setFirstCustomMode(false);
              void run('first-reminder', () =>
                updateProjectionSetting(() => setReminderFirstMinutes(Number(id))),
              );
            }}
          />
          {firstCustomMode ? (
            <FormInput
              label="Minutos para el primer aviso (5–1440)"
              value={firstCustom}
              onChangeText={setFirstCustom}
              keyboardType="number-pad"
              onEndEditing={() =>
                void run('first-custom', () => saveCustomMinutes('first', firstCustom))
              }
            />
          ) : null}
          <AppText variant="label" style={styles.label}>
            Repetición
          </AppText>
          <ChoiceChips
            choices={[
              { id: 'none', label: 'No repetir' },
              { id: '15', label: 'Cada 15 min' },
              { id: '30', label: 'Cada 30 min' },
              { id: '60', label: 'Cada hora' },
              { id: 'custom', label: 'Personalizado' },
            ]}
            selectedId={
              settings.reminderRepeatMinutes === null
                ? 'none'
                : !repeatCustomMode && [15, 30, 60].includes(settings.reminderRepeatMinutes)
                  ? String(settings.reminderRepeatMinutes)
                  : 'custom'
            }
            onSelect={(id) => {
              if (id === 'custom') {
                setRepeatCustomMode(true);
                return;
              }
              setRepeatCustomMode(false);
              void run('repeat-reminder', () =>
                updateProjectionSetting(() =>
                  setReminderRepeatMinutes(id === 'none' ? null : Number(id)),
                ),
              );
            }}
          />
          {repeatCustomMode ? (
            <FormInput
              label="Minutos entre avisos (5–1440)"
              value={repeatCustom}
              onChangeText={setRepeatCustom}
              keyboardType="number-pad"
              onEndEditing={() =>
                void run('repeat-custom', () => saveCustomMinutes('repeat', repeatCustom))
              }
            />
          ) : null}
          <BooleanSetting
            label="Sonido"
            value={settings.reminderSound}
            onChange={(value) =>
              void run('sound', () => updateProjectionSetting(() => setReminderSound(value)))
            }
          />
          <BooleanSetting
            label="Vibración"
            value={settings.reminderVibration}
            onChange={(value) =>
              void run('vibration', () =>
                updateProjectionSetting(() => setReminderVibration(value)),
              )
            }
          />
        </>
      ) : null}

      <SectionHeader title="Widget" />
      <AppText muted>
        Añade “Pulso — Temporizador” desde el selector de widgets. Refleja el estado guardado y abre
        Pulso para ejecutar acciones con el mismo motor SQLite.
      </AppText>
      <AppText variant="caption" muted style={styles.statusText}>
        {widgetPinning
          ? 'El launcher permite solicitar el widget desde Pulso.'
          : 'Disponible desde el selector de widgets del launcher.'}
      </AppText>
      {widgetPinning ? (
        <AppButton
          label="Añadir widget"
          icon="add-circle-outline"
          variant="secondary"
          onPress={() => void run('widget', async () => void (await requestPinWidget()))}
        />
      ) : null}
      <View style={[styles.option, { borderBottomColor: colors.border }]}>
        <View style={styles.flex}>
          <AppText variant="label">Formato de 24 horas</AppText>
          <AppText muted variant="caption">
            Usar 18:30 en lugar de 6:30 p. m.
          </AppText>
        </View>
        <Switch
          value={settings.use24Hour}
          onValueChange={(value) => void setUse24Hour(value)}
          trackColor={{ true: colors.accent }}
        />
      </View>
      <View style={[styles.option, { borderBottomColor: colors.border }]}>
        <View style={styles.flex}>
          <AppText variant="label">Modo inmersivo</AppText>
          <AppText muted variant="caption">
            Mantiene la barra superior; desliza desde abajo para revelar la navegación
            temporalmente.
          </AppText>
        </View>
        <Switch
          value={settings.immersiveMode}
          onValueChange={(value) => void setImmersiveMode(value)}
          trackColor={{ true: colors.success }}
        />
      </View>
      <AppText variant="label" style={styles.label}>
        Primer día de la semana
      </AppText>
      <ChoiceChips
        choices={[
          { id: 'monday', label: 'Lunes' },
          { id: 'sunday', label: 'Domingo' },
        ]}
        selectedId={settings.weekStart}
        onSelect={(id) => void setWeekStart(id as WeekStart)}
      />

      <SectionHeader title="Tus datos" subtitle="Los archivos se generan localmente." />
      <View style={styles.buttonList}>
        <AppButton
          label="Exportar historial CSV"
          icon="document-text-outline"
          variant="secondary"
          loading={busy === 'csv'}
          onPress={() =>
            void run('csv', async () => {
              await exportHistoryCsv();
            })
          }
        />
        <AppButton
          label="Crear respaldo JSON"
          icon="save-outline"
          variant="secondary"
          loading={busy === 'backup'}
          onPress={() =>
            void run('backup', async () => {
              await shareBackupJson(serializeBackup(await createBackup()));
            })
          }
        />
        <AppButton
          label="Restaurar respaldo"
          icon="cloud-upload-outline"
          variant="secondary"
          loading={busy === 'restore'}
          onPress={() => void run('picker', importBackup)}
        />
      </View>

      <SectionHeader title="Zona de riesgo" />
      <AppButton
        label="Eliminar todos los datos"
        variant="danger"
        icon="trash-outline"
        onPress={() => setConfirmOpen(true)}
      />
      <SectionHeader title="Acerca de" />
      <AppText variant="label">Pulso {BRAND.version}</AppText>
      <AppText muted>
        Registro de tiempo privado, local y sin cuenta. Android · Expo SDK 55.
      </AppText>

      <Modal
        visible={confirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmOpen(false)}
      >
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
            <AppText variant="heading">Eliminar todo</AppText>
            <AppText>
              Esta acción borra categorías, actividades, metas y sesiones. Escribe ELIMINAR para
              confirmar.
            </AppText>
            <FormInput
              label="Confirmación"
              value={confirmation}
              onChangeText={setConfirmation}
              autoCapitalize="characters"
            />
            <View style={styles.dialogActions}>
              <AppButton
                label="Cancelar"
                variant="secondary"
                onPress={() => setConfirmOpen(false)}
                style={styles.flex}
              />
              <AppButton
                label="Eliminar"
                variant="danger"
                loading={busy === 'erase'}
                disabled={confirmation.trim().toUpperCase() !== 'ELIMINAR'}
                onPress={() => void erase()}
                style={styles.flex}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function SettingsRow({
  icon,
  label,
  description,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.border, opacity: pressed ? 0.65 : 1 },
      ]}
    >
      <Ionicons name={icon} size={24} color={colors.accent} />
      <View style={styles.flex}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" muted>
          {description}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

function BooleanSetting({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.option, { borderBottomColor: colors.border }]}>
      <AppText variant="label" style={styles.flex}>
        {label}
      </AppText>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.success }} />
    </View>
  );
}
const styles = StyleSheet.create({
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1 },
  option: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    marginTop: 6,
  },
  flex: { flex: 1 },
  label: { marginTop: 16 },
  statusText: { marginTop: 8 },
  buttonList: { gap: 10 },
  overlay: { flex: 1, justifyContent: 'center', padding: 22 },
  dialog: { borderRadius: 8, padding: 20, gap: 14 },
  dialogActions: { flexDirection: 'row', gap: 10 },
});
