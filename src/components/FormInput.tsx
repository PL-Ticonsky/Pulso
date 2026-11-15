import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

export function FormInput({ label, style, ...props }: TextInputProps & { label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.group}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          style,
        ]}
        {...props}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  group: { gap: 7 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    textAlignVertical: 'top',
  },
});
