# Pulso · Time tracking for Android

[Español](README.md) · **English** · [简体中文](README.zh-Hans.md)

Track how much time you spend on each activity. Start a timer and leave it running while you use your phone. Review your history and analytics, set goals, and keep your data on-device.

## Features and design

- Create activities and start, pause, or resume a session. Use the Android notification or widget to see the current timer.
- Review analytics and goals, export history as CSV, and back up or restore data in JSON.
- SQLite stores the start and end of each segment. Pulso reconstructs elapsed time from closed segments and the open one, even if Android closes the interface.
- Expo Router provides screens and navigation in `app/`. SQLite code lives in `src/database/` and Android device integration in `modules/pulso-native/`.

## Build locally

Use Node.js compatible with Expo SDK 55, npm, the Android SDK, and an emulator or phone with USB debugging.

```sh
npm ci
npm run prebuild
npm run android
```

Use a development build to test notification actions and the widget. With the build installed, you can restart Metro with `npx expo start --dev-client`.

## Validation and references

Run the type checker and test suite. The project’s acceptance report covers debug and local release APKs and a Pixel 7 emulator. It tracks physical-device validation and signed Google Play distribution separately.

```sh
npm run typecheck
npm test
```

[User guide](docs/MANUAL_DE_USUARIO.md) · [Technical architecture](docs/ARQUITECTURA_TECNICA.md) · [Android widget](docs/ANDROID_WIDGET.md) · [Release acceptance](docs/PULSO_1_2_ACCEPTANCE.md)
