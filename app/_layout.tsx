import * as Notifications from 'expo-notifications';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';

import { AppText } from '@/components/AppText';
import { useAppLifecycle } from '@/hooks/useAppLifecycle';
import { useImmersiveNavigation } from '@/hooks/useImmersiveNavigation';
import { registerNotificationActionTask } from '@/services/notifications/backgroundActions';
import {
  configureTimerNotifications,
  ACTION_OPEN,
} from '@/services/notifications/timerNotifications';
import { handleTimerDeepLink } from '@/services/timerDeepLinks';
import { syncTimerProjections } from '@/services/timerProjection';
import { useAppStore } from '@/store/appStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { toUserMessage } from '@/utils/errors';

export default function RootLayout() {
  const initialize = useAppStore((state) => state.initialize);
  const ready = useAppStore((state) => state.ready);
  const error = useAppStore((state) => state.error);
  const { colors, dark } = useAppTheme();
  const immersiveMode = useAppStore((state) => state.settings.immersiveMode);
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });
  useAppLifecycle();
  useImmersiveNavigation(immersiveMode);

  useEffect(() => {
    void initialize().then(async () => {
      if (!useAppStore.getState().ready) return;
      try {
        await configureTimerNotifications(true);
        await registerNotificationActionTask();
        await syncTimerProjections();
      } catch (notificationError) {
        useAppStore.getState().setError(toUserMessage(notificationError));
      }
    });
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      if (
        response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER &&
        response.actionIdentifier !== ACTION_OPEN
      )
        return;
      const url = response.notification.request.content.data?.url;
      if (url === '/timer') {
        router.push('/timer');
        void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
      }
    });
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (
          response?.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
          response.notification.request.content.data?.url === '/timer'
        ) {
          router.push('/timer');
          void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
        }
      })
      .catch((notificationError) => {
        useAppStore.getState().setError(toUserMessage(notificationError));
      });
    const handleUrl = ({ url }: { url: string }) => void handleTimerDeepLink(url);
    const linkingSubscription = Linking.addEventListener('url', handleUrl);
    void Linking.getInitialURL().then((url) => {
      if (url) return handleTimerDeepLink(url);
    });
    return () => {
      subscription.remove();
      linkingSubscription.remove();
    };
  }, [initialize]);

  if (!ready || !fontsLoaded)
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} size="large" />
        <AppText muted>{error ?? 'Preparando Pulso…'}</AppText>
      </View>
    );

  const navigationTheme = dark ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...navigationTheme,
        colors: {
          ...navigationTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
          primary: colors.accent,
        },
      }}
    >
      <StatusBar
        hidden={false}
        style={dark ? 'light' : 'dark'}
        backgroundColor={colors.background}
      />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="timer" options={{ title: 'Temporizador', presentation: 'modal' }} />
        <Stack.Screen name="manual" options={{ title: 'Registro manual', presentation: 'modal' }} />
        <Stack.Screen name="catalog" options={{ title: 'Categorías y actividades' }} />
        <Stack.Screen name="goals" options={{ title: 'Metas por actividad' }} />
        <Stack.Screen name="session/[id]" options={{ title: 'Editar sesión' }} />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 },
});
