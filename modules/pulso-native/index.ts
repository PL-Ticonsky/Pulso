import { requireOptionalNativeModule } from 'expo-modules-core';

export interface LiveUpdateStatus {
  compatible: boolean;
  allowed: boolean;
  requested: boolean;
  promotable: boolean;
  promoted: boolean;
  settingsAvailable: boolean;
}

interface PulsoNativeModuleType {
  updateWidgetAsync(snapshot: string): Promise<void>;
  isWidgetPinningSupportedAsync(): Promise<boolean>;
  requestPinWidgetAsync(): Promise<boolean>;
  getLiveUpdateStatusAsync(): Promise<LiveUpdateStatus>;
  openLiveUpdateSettingsAsync(): Promise<boolean>;
}

export default requireOptionalNativeModule<PulsoNativeModuleType>('PulsoNative');
