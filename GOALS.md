# Metas por actividad 1.2

Pulso permite una meta activa diaria, semanal y mensual por actividad. El objetivo se almacena en segundos y el progreso se calcula desde los mismos `session_segments` que alimentan el temporizador y la analítica, incluidos segmentos abiertos recortados al periodo calendario local.

Inicio muestra hasta tres metas diarias, priorizando incompletas y cercanía al objetivo, con acción para administrar todas. Analíticas selecciona la cadencia correspondiente para día/semana/mes; en 7 días, 30 días y rango personalizado presenta subperiodos intersectados en lugar de inventar un promedio agregado.

## Periodos

- Diaria: medianoche local hasta la siguiente medianoche.
- Semanal: lunes o domingo según la preferencia, durante siete días calendario.
- Mensual: primer día local hasta el primer día del mes siguiente.

Los intervalos son semiabiertos `[inicio, fin)`. Los límites se construyen con calendario local y después se convierten a UTC, respetando días de 23 o 25 horas por DST.

## Historial

Editar una meta archiva la versión activa con `ends_on` y crea otra fila. Restaurar una meta histórica también crea una nueva versión. El índice parcial de SQLite garantiza una sola versión activa por actividad y periodo. Archivar no elimina datos.

## Respaldo

El JSON v2 incluye todas las versiones de `activity_goals`. La restauración valida referencias y rechaza metas activas duplicadas antes de la transacción. Los archivos v1 siguen siendo válidos y se importan sin metas.
