import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

export function DateTimeField({
  label,
  value,
  onChange,
  maximumDate,
}: {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
}) {
  const { colors } = useAppTheme();
  const open = () =>
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      maximumDate,
      onChange: (event, selectedDate) => {
        if (event.type !== 'set' || !selectedDate) return;
        const combined = new Date(selectedDate);
        combined.setHours(value.getHours(), value.getMinutes(), 0, 0);
        DateTimePickerAndroid.open({
          value: combined,
          mode: 'time',
          is24Hour: true,
          onChange: (timeEvent, selectedTime) => {
            if (timeEvent.type === 'set' && selectedTime) onChange(selectedTime);
          },
        });
      },
    });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value.toLocaleString()}`}
      onPress={open}
      style={({ pressed }) => [
        styles.field,
        {
          borderColor: colors.border,
          backgroundColor: colors.surface,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Ionicons name="calendar-outline" size={21} color={colors.textMuted} />
      <AppText>
        <AppText variant="label">{label}: </AppText>
        {value.toLocaleString()}
      </AppText>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  field: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
