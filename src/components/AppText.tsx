import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { useAppTheme } from '@/theme/useAppTheme';

interface Props extends TextProps, PropsWithChildren {
  variant?: 'title' | 'heading' | 'body' | 'caption' | 'label' | 'timer';
  muted?: boolean;
}

export function AppText({ variant = 'body', muted, style, children, ...props }: Props) {
  const { colors } = useAppTheme();
  return (
    <Text
      allowFontScaling
      style={[styles[variant], { color: muted ? colors.textMuted : colors.text }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  heading: { fontFamily: 'Inter_600SemiBold', fontSize: 20, lineHeight: 26 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 23 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 20, letterSpacing: 0.2 },
  timer: {
    fontFamily: 'JetBrainsMono_400Regular',
    fontSize: 48,
    lineHeight: 58,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1.5,
  },
});
