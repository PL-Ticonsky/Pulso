# Changelog real reconstruido

## 2026-07-28 — Pulso 1.2.0 — rama `feat/pulso-1.2`

Versión declarada: **1.2.0**, Android `versionCode` **3**.

- Añade notificación única con cronómetro nativo, privacidad y solicitud de Live Update promovida con fallback.
- Añade recordatorios locales configurables y reconciliación sin duplicados.
- Añade módulo Expo local con estado de promoción y widget Android nativo.
- Unifica Inicio/Temporizador con `LiveSessionClock` y política central de colores.
- Amplía evolución diaria y metas en Inicio/Analíticas.
- Añade migración 003 compatible, preserva backup v1/v2 y excluye IDs efímeros.
- Serializa acciones/proyecciones para evitar contención SQLite al abrir desde widget.
- Añade pruebas hasta 14 suites/65 casos y documentación de integración/aceptación.
- Valida prebuild limpio, Gradle debug/release e instalación API 37. Samsung físico queda pendiente.

Este registro se deriva exclusivamente del historial Git y de los archivos presentes en cada commit. Los mensajes originales son escuetos; las descripciones siguientes son una síntesis verificable del diff, no versiones inventadas.

## 2026-07-27 — `b2d8561` — `new rebrand`

Versión declarada: **1.1.0**, Android `versionCode` **2**.

- Refinó el rediseño Chrono y las pantallas Inicio, Ajustes, Catálogo, Metas y Análisis.
- Reforzó la recuperación de ciclo de vida y el registro/navegación desde notificaciones.
- Serializó y limpió notificaciones para evitar duplicados/huérfanos.
- Extendió el backup con validaciones de coherencia y casos de error.
- Ajustó análisis y metas para segmentos abiertos y recortes temporales.
- Amplió pruebas de análisis, donut, metas, backup, repositorios y añadió la suite de notificaciones.
- Actualizó documentación Android y de pruebas.

Diff registrado: 27 archivos, 730 inserciones y 156 eliminaciones.

## 2026-07-27 — `aac8d5d` — `avance`

Versión declarada: **1.1.0**, Android `versionCode` **2**.

- Introdujo el rediseño visual Chrono Monochrome y nuevos componentes de panel, progreso y temporizador.
- Añadió metas diarias, semanales y mensuales, migración SQLite v2, repositorio, motor, pantalla e historial de versiones.
- Añadió el donut SVG accesible y su cobertura de geometría.
- Incorporó modo inmersivo Android y ajustes de inicio semanal.
- Amplió el backup JSON a formato v2 compatible con v1.
- Actualizó recursos de marca, splash, iconos y navegación.
- Añadió documentación de build, diseño, metas y changelog inicial.
- Añadió el parche versionado del plugin Gradle de React Native 0.83.6.

Diff registrado: 52 archivos, 1,979 inserciones y 157 eliminaciones, además de un ZIP de referencia visual.

## 2026-07-27 — `1e6cece` — `todo`

Versión declarada: **1.0.0**, Android `versionCode` **1**.

- Creó la aplicación Expo Router Android con tabs Inicio, Historial, Análisis y Ajustes.
- Implementó catálogo de categorías/actividades, semilla, SQLite v1 y ajustes.
- Implementó temporizador segmentado con inicio pasado, pausa, reanudación, finalización y cancelación.
- Implementó registro manual, edición, historial, búsqueda, filtros, eliminación y deshacer.
- Implementó análisis por días/categorías/actividades y recorte temporal.
- Implementó notificación Android con acciones y recuperación por ciclo de vida.
- Implementó CSV y respaldo/restauración JSON v1.
- Añadió pruebas iniciales y documentación técnica/operativa.

Commit inicial registrado: 98 archivos y 22,007 inserciones.

## Estado sin commit al auditar

- `local-build/` ya existía sin seguimiento al comenzar la auditoría y se preservó sin cambios.
- La auditoría añade únicamente documentación bajo `docs/` y actualiza `README.md`; no modifica código de producción, configuración, datos ni artefactos.

## Versionado observable

| Commit    | `package.json` | `app.json` | Android `versionCode` |
| --------- | -------------- | ---------- | --------------------: |
| `1e6cece` | 1.0.0          | 1.0.0      |                     1 |
| `aac8d5d` | 1.1.0          | 1.1.0      |                     2 |
| `b2d8561` | 1.1.0          | 1.1.0      |                     2 |

No hay tags Git ni releases versionadas en el historial local inspeccionado. Por ello no se atribuyen fechas de publicación, canales ni artefactos concretos a estos commits.
