# Android: segundo plano y notificaciones

## Medición

Android puede suspender o matar JavaScript. Pulso no solicita ejecución continua: guarda cada transición en SQLite y calcula contra la hora actual al mostrar datos. Esto funciona con pantalla bloqueada, cambio de app, cierre de proceso y reinicio.

## Notificación 1.2

`expo-notifications` crea el canal silencioso `pulso-timer` con importancia baja. La notificación estándar, ongoing y única usa tag `pulso-live-timer`, abre `/timer` y delega el contador a `NotificationCompat` mediante `when` y cronómetro. En Android compatible solicita promoción; si se rechaza conserva el fallback estándar.

- Ejecución: Pausar / Finalizar / Abrir Pulso.
- Pausa: Reanudar / Finalizar / Abrir Pulso.

`expo-task-manager` registra `pulso-notification-action` en ámbito global para que Android pueda ejecutar la acción sin UI activa. Cada acción vuelve a consultar SQLite antes de mutar y sincroniza notificación, recordatorio y widget. Las mutaciones/proyecciones se serializan; la conexión usa WAL y espera acotada ante contención.

El canal `pulso-reminders` programa sólo el siguiente aviso local. Pausa/final/cancelación lo eliminan; reanudación recalcula contra duración real. No hay alarmas exactas ni ráfagas de avisos vencidos.

## Live Update, widget y por qué no hay foreground service

Un foreground service se reserva para trabajo perceptible que debe seguir ejecutándose. Pulso no necesita computar, obtener ubicación, sensores ni red en segundo plano. La notificación ongoing satisface visibilidad, mientras los timestamps satisfacen medición. El widget usa el `Chronometer` de `RemoteViews`; tampoco ejecuta JavaScript por segundo.

## Modo inmersivo

`expo-navigation-bar` oculta solo la navegación inferior al iniciar y al volver a estado `active`; la barra de estado se declara visible. El ajuste `immersive_mode` está activo por defecto y puede mostrar la barra normal. Tras cerrar el teclado o revelar transitoriamente los controles, Pulso vuelve a aplicar la preferencia. Android 15/16 controla el gesto transitorio bajo edge-to-edge, por lo que no se usan las opciones obsoletas de posición/comportamiento.

En navegación por gestos la API puede no tener efecto visible porque Android no expone una detección fiable del modo activo. En tres botones se validó la ocultación y la barra superior visible. Los fabricantes pueden variar la duración del revelado transitorio.

## Límites reales

- “Forzar detención” cancela trabajo/notificaciones hasta abrir manualmente la app.
- Tras reiniciar, los datos permanecen; Pulso repone la notificación al abrir. No promete autoarranque invisible.
- Android 13+ puede negar notificaciones. El temporizador sigue funcionando y la app no vuelve a preguntar continuamente.
- Fabricantes como Xiaomi, Oppo, Vivo o Samsung pueden aplicar políticas adicionales. Probar con ahorro de batería normal y restringido.
- Expo Go no incluye `pulso-native` ni valida el parche del builder; use un build nativo.
- La ocultación de barras, acciones headless y restricciones en segundo plano requieren una matriz física OEM además del emulador.

## Prueba manual

1. Conceder notificaciones e iniciar una actividad.
2. Verificar texto, estado, canal y apertura al tocar.
3. Bloquear 10 minutos; volver y comparar con reloj externo.
4. Pausar desde la acción, abrir y confirmar que el tiempo pausado no crece.
5. Reanudar y finalizar desde notificación; confirmar desaparición e historial.
6. Cerrar desde recientes durante ejecución y repetir acciones.
7. Reiniciar teléfono, abrir Pulso y confirmar reconstrucción/notificación.
