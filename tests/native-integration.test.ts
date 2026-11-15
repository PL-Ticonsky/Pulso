import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('integración Android reproducible', () => {
  it('autolinking apunta al módulo local versionado', () => {
    const packageJson = JSON.parse(read('package.json')) as {
      expo: { autolinking: { nativeModulesDir: string } };
    };
    expect(packageJson.expo.autolinking.nativeModulesDir).toBe('./modules');
    expect(read('modules/pulso-native/expo-module.config.json')).toContain('PulsoNativeModule');
    expect(read('modules/pulso-native/android/src/main/AndroidManifest.xml')).toContain(
      'PulsoWidgetProvider',
    );
  });

  it('el parche aporta cronómetro/promoción sin RemoteViews a la candidata', () => {
    const patch = read('patches/expo-notifications+55.0.25.patch');
    expect(patch).toContain('setUsesChronometer(running)');
    expect(patch).toContain('setRequestPromotedOngoing(true)');
    expect(patch).toContain('Notification.CATEGORY_STOPWATCH');
    expect(patch).not.toContain('RemoteViews');
  });

  it('el widget usa Chronometer, RemoteViews y PendingIntent inmutable', () => {
    expect(read('modules/pulso-native/android/src/main/res/layout/pulso_widget.xml')).toContain(
      '<Chronometer',
    );
    const provider = read(
      'modules/pulso-native/android/src/main/java/com/ticonsky/pulso/nativebridge/PulsoWidgetProvider.kt',
    );
    expect(provider).toContain('RemoteViews');
    expect(provider).toContain('PendingIntent.FLAG_IMMUTABLE');
  });
});
