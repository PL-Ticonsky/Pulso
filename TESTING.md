# Pruebas

## Automatizadas

```bash
npm run typecheck
npm run lint
npm test
npx expo export --platform android --output-dir /tmp/pulso-dist
npx expo-doctor
```

Jest usa reloj explícito; ninguna prueba duerme o espera tiempo real. Hay 46 pruebas: temporizador y su carrera de render, segmentos, medianoche/DST, analítica, donut accesible, periodos/progreso de metas, canal y serialización de notificaciones, CSV, respaldo v1/v2, rollback, migración y garantías transaccionales.

## Matriz manual Android

- Android 13, 14, 15 y 16 cuando estén disponibles.
- Pantalla compacta y grande; fuentes 100% y 200%; claro/oscuro.
- Navegación por gestos y tres botones; teclado abierto.
- TalkBack: pestañas, botones, chips, fechas y gráficas.
- Permiso de notificación concedido y denegado.
- Segundo plano, bloqueo, cierre desde recientes, “Forzar detención” y reinicio.
- Sesión de 23:30 a 01:00; confirmar 30/60 minutos por día.
- Exportar/compartir CSV; reemplazar/combinar JSON válido e intentar JSON corrupto.
- Solapamiento manual, doble pulsación e intento de segunda sesión.

## APK

Con SDK/emulador:

```bash
npm run prebuild
npm run android
cd android && JAVA_HOME=/ruta/al/jdk21 ANDROID_HOME=/ruta/al/sdk ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Validado localmente en emulador Android: instalación sobre datos v1, migración v2, iniciar/pausar/reanudar/finalizar, historial, creación/edición con versiones de metas, donut accesible, una sola notificación en el canal `pulso-timer`, barra superior visible y navegación inferior oculta. APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
