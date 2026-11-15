# Notificación de temporizador en vivo

Pulso mantiene una sola notificación local por sesión, identificada por `pulso-live-timer`. SQLite decide el estado; la notificación nunca es una segunda fuente de tiempo.

## Cronómetro

La base enviada a Android equivale a `ahora - duración acumulada real`. La duración suma segmentos cerrados más el segmento abierto, así que una pausa no se cuenta. Android dibuja el contador mediante `setWhen`, `setUsesChronometer(true)`, `setChronometerCountDown(false)` y `setShowWhen(true)`; JavaScript no actualiza texto cada segundo.

En pausa se desactiva el cronómetro y se presenta `HH:MM:SS` fijo. Reanudar recalcula la base. Finalizar/cancelar retira la notificación y recordatorios.

## Live Update y fallback

El parche `patches/expo-notifications+55.0.25.patch` amplía el builder estándar AndroidX. Solicita `setRequestPromotedOngoing(true)` sólo cuando la sesión corre y el SDK/AndroidX ofrecen esa API. `modules/pulso-native` consulta compatibilidad, permiso, características promovibles y estado observado mediante llamadas condicionadas.

La promoción es una decisión del sistema. Si falta soporte o permiso, permanece una notificación ongoing normal con el mismo cronómetro y acciones. En API 37 se observó el flag `PROMOTED_ONGOING`; esto no garantiza el diseño de Samsung One UI.

La candidata usa `BigTextStyle`, `contentView=null`, no usa `RemoteViews`, `setColorized`, group summary ni foreground service. El canal `pulso-timer` es silencioso, de importancia LOW y no se alerta de nuevo al pausar/reanudar.

## Privacidad y acciones

Ajustes permite contenido completo, genérico u oculto en bloqueo. Las acciones Pausar/Reanudar, Finalizar y Abrir Pulso reutilizan los repositorios transaccionales. Acciones de notificación usan `expo-task-manager`; las del widget abren deep links con `sessionId`, origen y acción validados.

`POST_PROMOTED_NOTIFICATIONS` permite solicitar promoción. `POST_NOTIFICATIONS`, `VIBRATE` y `RECEIVE_BOOT_COMPLETED` proceden de notificaciones locales. No se solicita alarma exacta.

## Reproducibilidad

`npm install` ejecuta `patch-package`. `expo.autolinking.buildFromSource` obliga a compilar `expo-notifications`, evitando que Expo SDK 55 use un AAR precompilado que ignoraría el parche. No existe modificación manual exclusiva en `node_modules`.
