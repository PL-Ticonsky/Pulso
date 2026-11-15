import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';

export function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.container}>
      <AppText variant="heading">{title}</AppText>
      {subtitle ? <AppText muted>{subtitle}</AppText> : null}
    </View>
  );
}
const styles = StyleSheet.create({ container: { gap: 4, marginTop: 28, marginBottom: 12 } });
