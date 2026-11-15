# Changelog

## 1.1.0 — 2026-07-27

- Metas diarias, semanales y mensuales con progreso e historial de versiones.
- Migración SQLite v2 que preserva catálogo, sesiones, segmentos y ajustes.
- Respaldo JSON v2 compatible con importación v1.
- Sistema visual Chrono Monochrome con Inter y JetBrains Mono.
- Donut accesible de distribución por categorías.
- Navegación Android inmersiva configurable, activa por defecto.
- Corrección de la carrera que podía lanzar `NEGATIVE_DURATION` al iniciar.
- Notificación fija serializada y publicada explícitamente en `pulso-timer`, sin duplicados huérfanos.
- Restauración JSON reforzada: corrige la inserción de actividades y rechaza IDs, rangos o estados incoherentes.
- Promedios por días calendario correctos en cambios DST y formularios de metas más estrictos.
- Compilación reproducible Gradle 9/JDK 21 de RN 0.83.6.
- `versionCode` 2, pruebas ampliadas y validación real en emulador.
