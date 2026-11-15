# Widget Android: Pulso — Temporizador

El widget nativo vive en `modules/pulso-native`, módulo Expo local versionado. Contiene `PulsoWidgetProvider`, manifiesto, XML de tamaños 2×2/4×2, recursos oscuros y descripciones accesibles.

## Estados

- Vacío: tiempo de hoy, meta diaria prioritaria si existe espacio y acción Comenzar.
- Activo: actividad, categoría, acento heredado, `Chronometer`, Pausar y Finalizar.
- Pausado: duración fija, EN PAUSA, Reanudar y Finalizar.

`RemoteViews` y `Chronometer` son APIs propias de AppWidget. No hay `setInterval`, alarma por segundo, servicio artificial ni base nativa paralela.

## Flujo de datos y acciones

JavaScript consulta SQLite y entrega una instantánea a `PulsoNative.updateWidget`. `SharedPreferences` guarda únicamente esa proyección para que Android pueda reconstruir vistas; nunca modifica sesiones.

Los botones crean `PendingIntent` inmutables y únicos hacia `pulso:///timer?...&source=widget`. La app valida origen, acción y `sessionId`, serializa la operación y usa el repositorio existente. El launcher abre brevemente Pulso para ejecutar la acción: es la alternativa segura a duplicar SQLite en Kotlin.

## Añadir y regenerar

En Ajustes, “Añadir widget” llama a `requestPinAppWidget` cuando launcher/API lo soportan. También puede mantener pulsado Inicio, elegir Widgets y buscar “Pulso — Temporizador”.

La integración sobrevive a:

```bash
npm install
npx expo prebuild --clean --platform android --no-install
```

`expo.autolinking.nativeModulesDir=./modules` descubre el módulo y fusiona su receiver. Tras el prebuild final, Gradle mostró `pulso-native (1.2.0)` como proyecto fuente y el manifiesto fusionado declaró el receiver exportado con `APPWIDGET_UPDATE`.

Los launchers controlan dimensiones, redondeo y frecuencia de callbacks; Samsung físico sigue pendiente de comprobación.
