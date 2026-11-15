# Compilación Android

Pulso mantiene `com.ticonsky.pulso`, el proyecto EAS existente y los perfiles de `eas.json`. La versión es 1.1.0 y `versionCode` 2.

## Verificación local

```bash
npm install
npx expo-doctor
npm run typecheck
npm run lint
npm test
npx expo prebuild --platform android
cd android
JAVA_HOME=/ruta/al/jdk21 ANDROID_HOME=/ruta/al/sdk ./gradlew assembleDebug
```

APK local: `android/app/build/outputs/apk/debug/app-debug.apk`. Es un Development Build/debug; no sustituye el APK universal firmado del perfil preview.

Última compilación local verificada: 244.468.967 bytes, SHA-256 `cf5fb2bbb74950c5a857301e91658a682dfc40a78e52c2faf8fb8b573cad37a1`.

## APK preview

Comando sugerido, no ejecutado automáticamente:

```bash
npx eas-cli@latest build --platform android --profile preview
```

EAS gestiona las credenciales del keystore estable asociadas al proyecto. No se deben crear ni subir keystores o contraseñas al repositorio.

## Auditoría de dependencias

`expo install --check` en modo offline propone React Native 0.83.10 para Expo 55.0.28. Esta entrega conserva 0.83.6 porque incluye el parche versionado y ya validado para el resolvedor de toolchains de Gradle 9/JDK 21; la actualización debe probar de nuevo compilación nativa, migración y tarea headless antes de retirar el parche.

`npm audit --omit=dev` reporta avisos transitivos en `brace-expansion` y `uuid` dentro de las herramientas de React Native/Expo/Jest y configuración nativa. No forman parte de rutas que procesen datos del usuario dentro de la app. La corrección automática propuesta fuerza React Native 0.86 y versiones incompatibles con Expo SDK 55, por lo que no se aplicó `npm audit fix --force`. Deben reevaluarse al actualizar el SDK soportado.
