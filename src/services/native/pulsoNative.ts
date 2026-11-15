import { Platform } from 'react-native';

import PulsoNative, { type LiveUpdateStatus } from '../../../modules/pulso-native';

export interface WidgetSnapshot {
  state: 'empty' | 'running' | 'paused';
  localDay: string;
  sessionId?: string;
  activity?: string;
  category?: string;
  color: string;
  durationSeconds?: number;
  todaySeconds?: number;
  goalLabel?: string;
}

const unavailableStatus: LiveUpdateStatus = {
  compatible: false,
  allowed: false,
  requested: false,
  promotable: false,
  promoted: false,
  settingsAvailable: false,
};

export async function updateNativeWidget(snapshot: WidgetSnapshot): Promise<void> {
  if (Platform.OS !== 'android') return;
  await PulsoNative?.updateWidgetAsync(JSON.stringify(snapshot));
}

export async function isWidgetPinningSupported(): Promise<boolean> {
  return Platform.OS === 'android' && Boolean(await PulsoNative?.isWidgetPinningSupportedAsync());
}

export async function requestPinWidget(): Promise<boolean> {
  return Platform.OS === 'android' && Boolean(await PulsoNative?.requestPinWidgetAsync());
}

export async function getLiveUpdateStatus(): Promise<LiveUpdateStatus> {
  return Platform.OS === 'android' && PulsoNative
    ? PulsoNative.getLiveUpdateStatusAsync()
    : unavailableStatus;
}

export async function openLiveUpdateSettings(): Promise<boolean> {
  return Platform.OS === 'android' && Boolean(await PulsoNative?.openLiveUpdateSettingsAsync());
}
