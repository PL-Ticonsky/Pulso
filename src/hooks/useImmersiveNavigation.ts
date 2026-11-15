import * as NavigationBar from 'expo-navigation-bar';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Keyboard, Platform } from 'react-native';

export function useImmersiveNavigation(enabled: boolean) {
  const pathname = usePathname();
  const rehideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    await NavigationBar.setVisibilityAsync(enabled ? 'hidden' : 'visible');
  }, [enabled]);

  useEffect(() => {
    void apply();
  }, [apply, pathname]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void apply();
    });
    const keyboard = Keyboard.addListener('keyboardDidHide', () => void apply());
    const visibility = NavigationBar.addVisibilityListener((event) => {
      if (!enabled || event.visibility !== 'visible') return;
      if (rehideTimer.current) clearTimeout(rehideTimer.current);
      rehideTimer.current = setTimeout(() => void apply(), 2200);
    });
    return () => {
      appState.remove();
      keyboard.remove();
      visibility.remove();
      if (rehideTimer.current) clearTimeout(rehideTimer.current);
    };
  }, [apply, enabled]);
}
