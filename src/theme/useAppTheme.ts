import { useColorScheme } from 'react-native';

import { useAppStore } from '@/store/appStore';
import { darkColors, lightColors } from '@/theme/tokens';

export function useAppTheme() {
  const system = useColorScheme();
  const preference = useAppStore((state) => state.settings.theme);
  const dark = preference === 'dark' || (preference === 'system' && system === 'dark');
  return { dark, colors: dark ? darkColors : lightColors };
}
