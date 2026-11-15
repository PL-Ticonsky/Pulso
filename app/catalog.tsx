import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { EmptyState } from '@/components/EmptyState';
import { FormInput } from '@/components/FormInput';
import { Screen } from '@/components/Screen';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/constants/brand';
import {
  createActivity,
  createCategory,
  setActivityArchived,
  setCategoryArchived,
  updateActivity,
  updateCategory,
} from '@/database/repositories/catalogRepository';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import { syncTimerProjections } from '@/services/timerProjection';
import type { Activity, Category } from '@/types/models';
import { toUserMessage } from '@/utils/errors';

type Mode = 'categories' | 'activities';

export default function CatalogScreen() {
  const { colors } = useAppTheme();
  const categories = useAppStore((state) => state.categories);
  const activities = useAppStore((state) => state.activities);
  const refresh = useAppStore((state) => state.refreshCatalog);
  const [mode, setMode] = useState<Mode>('categories');
  const [showArchived, setShowArchived] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>();
  const [editingActivity, setEditingActivity] = useState<Activity | null>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [icon, setIcon] = useState<string>(CATEGORY_ICONS[0]);
  const [categoryId, setCategoryId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const modalOpen = editingCategory !== undefined || editingActivity !== undefined;

  const openNew = () => {
    setName('');
    setDescription('');
    setColor(CATEGORY_COLORS[0]);
    setIcon(CATEGORY_ICONS[0]);
    setCategoryId(categories.find((item) => !item.isArchived)?.id);
    if (mode === 'categories') {
      setEditingCategory(null);
      setEditingActivity(undefined);
    } else {
      setEditingActivity(null);
      setEditingCategory(undefined);
    }
  };
  const openCategory = (item: Category) => {
    setEditingCategory(item);
    setEditingActivity(undefined);
    setName(item.name);
    setColor(item.color);
    setIcon(item.icon);
  };
  const openActivity = (item: Activity) => {
    setEditingActivity(item);
    setEditingCategory(undefined);
    setName(item.name);
    setDescription(item.description ?? '');
    setCategoryId(item.categoryId);
  };
  const close = () => {
    setEditingCategory(undefined);
    setEditingActivity(undefined);
  };

  const save = async () => {
    setBusy(true);
    try {
      if (mode === 'categories') {
        if (editingCategory) await updateCategory(editingCategory.id, { name, color, icon });
        else await createCategory({ name, color, icon });
      } else {
        if (!categoryId) throw new Error('Selecciona una categoría');
        if (editingActivity)
          await updateActivity(editingActivity.id, { categoryId, name, description });
        else await createActivity({ categoryId, name, description });
      }
      await refresh(showArchived);
      await syncTimerProjections();
      close();
    } catch (error) {
      Alert.alert('No se pudo guardar', toUserMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleArchived = async (id: string, archived: boolean) => {
    try {
      if (mode === 'categories') await setCategoryArchived(id, archived);
      else await setActivityArchived(id, archived);
      await refresh(showArchived);
      await syncTimerProjections();
    } catch (error) {
      Alert.alert('No se pudo cambiar el estado', toUserMessage(error));
    }
  };
  const items = mode === 'categories' ? categories : activities;

  return (
    <Screen>
      <AppText variant="title">Organización</AppText>
      <ChoiceChips
        choices={[
          { id: 'categories', label: 'Categorías' },
          { id: 'activities', label: 'Actividades' },
        ]}
        selectedId={mode}
        onSelect={(id) => setMode(id as Mode)}
      />
      <View style={styles.toolbar}>
        <AppButton
          label={showArchived ? 'Ocultar archivados' : 'Mostrar archivados'}
          variant="ghost"
          icon="archive-outline"
          onPress={() => {
            const next = !showArchived;
            setShowArchived(next);
            void refresh(next);
          }}
        />
        <AppButton label="Crear" icon="add" onPress={openNew} />
      </View>
      {items.length === 0 ? (
        <EmptyState title="No hay elementos" message="Crea el primero para comenzar." />
      ) : (
        items.map((raw) => {
          const isCategory = mode === 'categories';
          const item = raw as Category | Activity;
          const category = isCategory
            ? (raw as Category)
            : categories.find((value) => value.id === (raw as Activity).categoryId);
          return (
            <Pressable
              key={item.id}
              onPress={() =>
                isCategory ? openCategory(raw as Category) : openActivity(raw as Activity)
              }
              style={({ pressed }) => [
                styles.item,
                {
                  borderBottomColor: colors.border,
                  opacity: pressed ? 0.65 : item.isArchived ? 0.55 : 1,
                },
              ]}
            >
              <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons
                  name={
                    (isCategory
                      ? (raw as Category).icon
                      : 'time-outline') as keyof typeof Ionicons.glyphMap
                  }
                  size={21}
                  color={categoryAccentOnBlack(category?.color)}
                />
              </View>
              <View style={styles.flex}>
                <AppText variant="label">{item.name}</AppText>
                <AppText variant="caption" muted>
                  {item.isArchived
                    ? 'Archivado'
                    : isCategory
                      ? `${activities.filter((value) => value.categoryId === item.id && !value.isArchived).length} actividades`
                      : category?.name}
                </AppText>
              </View>
              <AppButton
                label={item.isArchived ? 'Restaurar' : 'Archivar'}
                variant="ghost"
                onPress={() => void toggleArchived(item.id, !item.isArchived)}
              />
            </Pressable>
          );
        })
      )}

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={close}>
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: colors.background }]}>
            <AppText variant="heading">
              {editingCategory || editingActivity ? 'Editar' : 'Crear'}{' '}
              {mode === 'categories' ? 'categoría' : 'actividad'}
            </AppText>
            <FormInput
              label="Nombre"
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={60}
            />
            {mode === 'categories' ? (
              <>
                <AppText variant="label">Color</AppText>
                <View style={styles.palette}>
                  {CATEGORY_COLORS.map((value) => (
                    <Pressable
                      accessibilityLabel={`Color ${value}`}
                      key={value}
                      onPress={() => setColor(value)}
                      style={[
                        styles.swatch,
                        {
                          backgroundColor: value,
                          borderColor: color === value ? colors.text : 'transparent',
                        },
                      ]}
                    />
                  ))}
                </View>
                <AppText variant="label">Icono</AppText>
                <View style={styles.palette}>
                  {CATEGORY_ICONS.map((value) => (
                    <Pressable
                      accessibilityLabel={`Icono ${value}`}
                      key={value}
                      onPress={() => setIcon(value)}
                      style={[
                        styles.iconChoice,
                        { borderColor: icon === value ? colors.accent : colors.border },
                      ]}
                    >
                      <Ionicons name={value} size={22} color={colors.text} />
                    </Pressable>
                  ))}
                </View>
              </>
            ) : (
              <>
                <AppText variant="label">Categoría</AppText>
                <ChoiceChips
                  choices={categories
                    .filter((item) => !item.isArchived)
                    .map((item) => ({ id: item.id, label: item.name, color: item.color }))}
                  selectedId={categoryId}
                  onSelect={setCategoryId}
                />
                <FormInput
                  label="Descripción opcional"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                />
              </>
            )}
            <View style={styles.modalActions}>
              <AppButton label="Cancelar" variant="secondary" onPress={close} style={styles.flex} />
              <AppButton
                label="Guardar"
                loading={busy}
                disabled={!name.trim() || (mode === 'activities' && !categoryId)}
                onPress={() => void save()}
                style={styles.flex}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 18,
  },
  item: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
  },
  icon: { width: 42, height: 42, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  flex: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  modal: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 22,
    paddingBottom: 34,
    gap: 14,
  },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 3 },
  iconChoice: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
});
