# Motor temporal

## Fuente de verdad

Un segmento cerrado aporta `fin - inicio`. El único segmento abierto aporta `ahora - inicio`. No existe un contador persistido ni escrituras por segundo.

## Operaciones

- **Iniciar**: crea sesión `running` y primer segmento abierto en la misma transacción.
- **Pausar**: cierra el segmento abierto y cambia a `paused`.
- **Reanudar**: cambia a `running` y crea otro segmento.
- **Finalizar**: cierra el segmento si existe, fija fin de sesión y estado `completed`.
- **Cancelar**: borra la sesión activa; sus segmentos se eliminan por FK.

Todas las operaciones comprueban el estado esperado para ser seguras ante doble navegación o pulsación repetida.

## Segundo plano y cambios del reloj

`setInterval` solo refresca UI. Al regresar, una nueva instancia de `Date` recalcula. Un segmento cerrado con duración negativa sigue produciendo error. Para un segmento recién abierto, una muestra de render tomada milisegundos antes de su inserción aporta temporalmente cero; evita una carrera de UI sin ocultar corrupción persistida. Después de cada mutación la pantalla toma un nuevo `Date`.

## Regresión corregida en 1.1.0

`adb logcat` mostró una excepción JavaScript `NEGATIVE_DURATION`, no un ANR ni un `FATAL EXCEPTION` nativo. `TimerScreen` conservaba un `now` muestreado antes de que `startSession` insertara el nuevo segmento; durante el primer render, el inicio persistido podía ser unos milisegundos posterior a esa muestra. La solución actualiza el reloj inmediatamente después de cada mutación y trata únicamente ese caso transitorio de segmento abierto como cero. La prueba de regresión conserva el error para segmentos cerrados realmente corruptos.

## Medianoche y DST

Para estadísticas se recorta primero el segmento contra el intervalo. Después se avanza por límites de medianoche construidos en calendario local (`setDate`), no sumando 24 horas. Así un día de cambio DST puede medir 23 o 25 horas. El ejemplo lunes 23:30–martes 01:00 produce 30 minutos el lunes y 60 el martes.
