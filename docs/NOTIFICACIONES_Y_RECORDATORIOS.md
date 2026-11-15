# Notificaciones y recordatorios

La notificación en vivo es persistente y muestra el estado. Un recordatorio es una alerta local separada que llama la atención tras un intervalo; no reemplaza ni duplica la notificación en vivo.

## Configuración

- Activados por defecto.
- Primer aviso: 30 minutos, 1 hora, 2 horas o personalizado.
- Repetición: nunca, 15/30/60 minutos o personalizada.
- Personalizados: mínimo 5 minutos y máximo 24 horas.
- Sonido y vibración configurables en el canal `pulso-reminders`.

Android conserva decisiones del usuario sobre un canal ya creado. Cambiar sonido/vibración en Pulso actualiza la solicitud, pero ciertos dispositivos requieren modificar o recrear el canal desde Ajustes del sistema para que el cambio efectivo coincida.

## Reconciliación

Se agenda sólo el siguiente aviso con ID determinístico `pulso-reminder-{sessionId}`. Pausar cancela, reanudar calcula el próximo umbral desde duración real y Finalizar/Cancelar elimina programados y presentados. `Continuar` descarta el aviso y agenda el siguiente. No se emiten avisos atrasados en ráfaga.

Al abrir o volver a estado activo se cancelan huérfanos por ID guardado, prefijo y datos de contenido. El ID que devuelve Android queda en `settings`, pero se excluye del respaldo porque es una proyección del dispositivo.

No se usan push, tokens, backend, red ni permiso de alarmas exactas. AlarmManager/Expo despierta para un único aviso futuro, nunca cada segundo.

## Forzar detención y reinicio

Forzar detención bloquea tareas y alarmas de la app hasta que el usuario la abre de nuevo; Pulso no intenta eludir esa política. Después de un reinicio los datos siguen íntegros en SQLite. Al abrir Pulso se reconstruyen notificación, recordatorio y widget desde esos datos; no se promete autoarranque invisible antes de la apertura.
