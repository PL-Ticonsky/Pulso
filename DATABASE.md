# Base de datos

Archivo: `pulso.db`, administrado por `expo-sqlite`, con `foreign_keys = ON` y WAL.

## Esquema v2

- `categories`: UUID, nombre, color, icono, orden, archivado y auditoría.
- `activities`: UUID, FK de categoría, nombre/descripción, orden, archivado y auditoría.
- `activity_goals`: UUID, FK de actividad, periodo, objetivo, vigencia local, estado e historial.
- `sessions`: UUID, FK de actividad, inicio/fin UTC, estado, nota, tipo y auditoría.
- `session_segments`: UUID, FK de sesión con cascade, inicio/fin UTC, zona capturada y auditoría.
- `settings`: clave/valor y actualización.

## Restricciones

- `CHECK` impide nombres vacíos, estados/tipos desconocidos y fin no posterior al inicio.
- `idx_one_active_session` es un índice único parcial sobre sesiones `running`/`paused`.
- `idx_one_open_segment_per_session` impide dos segmentos abiertos de la misma sesión.
- `idx_one_active_goal_per_period` impide dos metas activas del mismo periodo para una actividad.
- Nombres activos de categorías y nombres de actividades dentro de una categoría son únicos sin distinguir mayúsculas.
- Las FK usan `RESTRICT` para catálogo con historial y `CASCADE` solo de sesión a segmentos.

## Migraciones y semilla

Las migraciones `001_initial.ts` y `002_goals.ts` son idempotentes. `PRAGMA user_version` controla la versión; v2 añade metas y la preferencia inmersiva sin tocar sesiones existentes.

## Operaciones compuestas

Inicio, pausa, reanudación, finalización, registro manual, edición, borrado total y restauración usan transacciones exclusivas. Todas las entradas de usuario usan parámetros; `execAsync` se reserva para SQL estático de migración/limpieza.

## Respaldo

V2 incorpora metas; v1 se migra en memoria a v2 con `goals: []`. Se comprueban IDs únicos, fechas, referencias, duraciones, coherencia entre estado y fin de sesión, vigencias de metas, metas activas duplicadas y máximo de una sesión activa antes de restaurar. La sustitución completa ocurre dentro de una sola transacción, por lo que un error conserva los datos anteriores.
