import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

export interface Choice {
  id: string;
  label: string;
  color?: string;
}

export function ChoiceChips({
  choices,
  selectedId,
  onSelect,
}: {
  choices: Choice[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {choices.map((choice) => {
        const selected = selectedId === choice.id;
        return (
          <Pressable
            key={choice.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(choice.id)}
            style={({ pressed }) => [
              styles.chip,
              {
                borderColor: selected ? (choice.color ?? colors.accent) : colors.border,
                backgroundColor: selected ? colors.surfaceMuted : colors.surface,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            {choice.color ? (
              <Pressable
                pointerEvents="none"
                style={[styles.dot, { backgroundColor: choice.color }]}
              />
            ) : null}
            <AppText variant="label">{choice.label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 4 },
  chip: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
