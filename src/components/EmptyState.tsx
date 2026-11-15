import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

export function EmptyState({
  title,
  message,
  icon = 'time-outline',
}: {
  title: string;
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={34} color={colors.textMuted} />
      <AppText variant="heading">{title}</AppText>
      <AppText muted style={styles.center}>
        {message}
      </AppText>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 42, paddingHorizontal: 20, gap: 8 },
  center: { textAlign: 'center' },
});
