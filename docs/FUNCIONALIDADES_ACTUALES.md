# Funcionalidades actuales de Pulso

## Actualización Pulso 1.2.0 — 28 de julio de 2026

Sobre la base auditada se añadieron y verificaron: notificación única con cronómetro nativo y promoción oportunista; fallback ongoing; privacidad de bloqueo; recordatorios configurables; widget nativo 2×2/4×2; `LiveSessionClock` compartido; acentos heredados de categoría; evolución diaria exacta y seleccionable; metas diarias en Inicio; metas por cadencia/subperiodo en Analíticas; ajustes de Live Update/widget; migración 003 y reconciliación tras restauración/ciclo de vida.

La evidencia final está en [PULSO_1_2_ACCEPTANCE.md](PULSO_1_2_ACCEPTANCE.md). La auditoría 1.1 que sigue se conserva como línea base histórica; donde difiera, prevalece esta actualización.

Auditoría base realizada el 27 de julio de 2026 sobre `main` en `b2d8561fcec200cf2df97a048e6430bc1f77f778`.

## Criterio de estado

- **Implementado y verificado**: existe en el código y cuenta con prueba automatizada o ejecución Android satisfactoria.
- **Implementado sin prueba suficiente**: el flujo existe, pero falta cobertura representativa del comportamiento completo.
- **Parcial**: existe una parte útil, con una limitación funcional relevante.
- **Defectuoso**: el comportamiento está conectado de forma incorrecta y la evidencia permite identificar el fallo.
- **No implementado**: no existe flujo, API o pantalla que lo proporcione.

## Matriz funcional

| Área            | Capacidad actual                                                                           | Estado                             | Evidencia y límites                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inicio          | Resumen de tiempo de hoy, saludo, sesión activa, accesos rápidos y tres sesiones recientes | Implementado y verificado          | `app/(tabs)/index.tsx`; usa el mismo agregador de análisis para el total diario.                                                                             |
| Temporizador    | Iniciar ahora o con hora pasada                                                            | Implementado y verificado          | `app/timer.tsx`, `startSession`; la fecha futura se rechaza.                                                                                                 |
| Temporizador    | Una única sesión activa                                                                    | Implementado y verificado          | Guardia transaccional más índice parcial único en SQLite.                                                                                                    |
| Temporizador    | Pausar, reanudar, finalizar y cancelar                                                     | Implementado y verificado          | Pruebas de repositorio/motor y recorrido Android. Cancelar elimina la sesión y sus segmentos.                                                                |
| Temporizador    | Recuperación tras segundo plano o cierre de proceso                                        | Implementado y verificado          | Se reconstruye desde timestamps y segmentos SQLite; validado en emulador con relanzamiento en frío.                                                          |
| Temporizador    | Reinicio del teléfono                                                                      | Parcial                            | Los datos sobreviven; al abrir la aplicación se recuperan. No hay receptor propio que vuelva a publicar la notificación inmediatamente después del arranque. |
| Temporizador    | Evitar solapamiento al iniciar retroactivamente                                            | No implementado                    | `startSession` no consulta solapamientos con sesiones finalizadas.                                                                                           |
| Registro manual | Crear intervalo completo con categoría, actividad y nota                                   | Implementado y verificado          | Valida fin posterior a inicio y detecta solapamientos con sesiones completadas.                                                                              |
| Registro manual | Detectar solapamiento con una sesión actualmente activa                                    | No implementado                    | La consulta de solapamientos considera únicamente sesiones `completed`.                                                                                      |
| Historial       | Búsqueda por actividad, categoría o nota                                                   | Implementado sin prueba suficiente | Existe en `app/(tabs)/history.tsx`; no hay prueba de UI.                                                                                                     |
| Historial       | Filtros Hoy/Semana/Mes/30 días/Personalizado/Todo, categoría y actividad                   | Implementado sin prueba suficiente | El intervalo personalizado incluye ambos días civiles.                                                                                                       |
| Historial       | Respetar “primer día de la semana”                                                         | Defectuoso                         | La pantalla llama `getPeriodRange('week')` sin el ajuste; siempre usa lunes. Análisis y metas sí lo respetan.                                                |
| Historial       | Ordenamiento configurable                                                                  | No implementado                    | El orden es fijo, más reciente primero.                                                                                                                      |
| Historial       | Agrupar sesiones que cruzan medianoche                                                     | Parcial                            | La sesión completa aparece bajo el día de inicio; no se divide visualmente entre días.                                                                       |
| Historial       | Editar una sesión                                                                          | Implementado y verificado          | Permite cambiar actividad, intervalo y nota. Una sesión con pausas se reemplaza, previa confirmación, por un segmento continuo.                              |
| Historial       | Impedir edición hacia el futuro                                                            | No implementado                    | Los selectores de edición no fijan `maximumDate` y el repositorio no lo rechaza.                                                                             |
| Historial       | Eliminar y deshacer                                                                        | Implementado sin prueba suficiente | El borrado es real y en cascada; “Deshacer” vive sólo en memoria mientras permanece la pantalla.                                                             |
| Catálogo        | Crear, editar, archivar y restaurar categorías/actividades                                 | Implementado sin prueba suficiente | Nombres activos únicos sin distinguir mayúsculas; se conserva el historial. No existe borrado definitivo.                                                    |
| Catálogo        | Archivar categoría con sus actividades                                                     | Implementado y verificado          | Operación transaccional. Restaurar la categoría no restaura automáticamente sus actividades.                                                                 |
| Catálogo        | Impedir actividad activa dentro de categoría archivada                                     | Parcial                            | La UI permite restaurar una actividad desde el catálogo archivado aunque su categoría siga archivada; requiere prueba de UI y corrección de regla.           |
| Metas           | Meta diaria, semanal o mensual por actividad                                               | Implementado y verificado          | Un objetivo activo por actividad/periodo, garantizado por SQLite.                                                                                            |
| Metas           | Progreso por intersección temporal, incluso sesión activa                                  | Implementado y verificado          | Pruebas de rangos, segmentos abiertos, DST y transacciones.                                                                                                  |
| Metas           | Renovación al cambiar de periodo civil                                                     | Implementado y verificado          | No hay tarea de reinicio: el progreso se calcula contra el rango civil vigente.                                                                              |
| Metas           | Editar, archivar y restaurar con historial                                                 | Implementado y verificado          | Editar/restaurar crea una nueva versión y cierra la anterior. No hay borrado definitivo.                                                                     |
| Metas           | Ocultar metas de actividades archivadas                                                    | Parcial                            | No se pueden crear para actividades archivadas, pero una meta ya activa puede seguir apareciendo en la vista global.                                         |
| Ajustes         | Tema claro/oscuro/sistema                                                                  | Implementado sin prueba suficiente | Preferencia persistida; `app.json` fija `userInterfaceStyle: dark`, por lo que falta validar “Sistema” en Android real.                                      |
| Ajustes         | Formato de 24 horas                                                                        | Defectuoso                         | El valor se guarda, pero ningún formateador recibe `settings.use24Hour`; `DateTimeField` fuerza 24 h.                                                        |
| Ajustes         | Primer día lunes/domingo                                                                   | Parcial                            | Funciona en análisis y metas; falla en Historial.                                                                                                            |
| Ajustes         | Navegación inferior inmersiva y barra de estado visible                                    | Implementado y verificado          | Reaplica al volver a primer plano/ruta/teclado; validado en emulador API 37.                                                                                 |
| Notificaciones  | Notificación fija con pausar/reanudar/finalizar                                            | Implementado y verificado          | Acciones procesadas en segundo plano y tras terminar la UI; recorrido headless satisfactorio en emulador.                                                    |
| Notificaciones  | Funcionamiento después de “Forzar detención”                                               | No implementado                    | Android bloquea la entrega; se restaura al volver a abrir Pulso.                                                                                             |
| Exportación     | CSV del historial completado                                                               | Implementado sin prueba suficiente | Incluye todas las sesiones finalizadas, sin aplicar filtros de pantalla; no incluye catálogo, metas ni ajustes.                                              |
| Respaldo        | JSON v2 completo y restauración combinar/reemplazar                                        | Implementado y verificado          | Esquema y referencias validados; transacción y rollback probados. Lee respaldos v1 con metas vacías.                                                         |
| Respaldo        | Cifrado, copia automática o nube                                                           | No implementado                    | Archivo local compartido mediante el selector del sistema.                                                                                                   |
| Plataforma      | Android                                                                                    | Implementado y verificado          | Configuración y exportación Android correctas. No existen destinos iOS o web.                                                                                |

## Auditoría prioritaria del donut de análisis

### Origen único de datos

La pantalla construye un solo `range` y ejecuta una sola llamada a `getAnalytics(range)`. El resultado `AnalyticsResult` alimenta el resumen, las barras diarias, el donut por categorías y la distribución por actividades. Por tanto, en una carga concreta todos comparten exactamente el mismo intervalo y el mismo conjunto de segmentos recortados.

El flujo es:

```text
selector de periodo
  -> getPeriodRange / rango personalizado [inicio, fin exclusivo)
  -> analyticsRepository.getSegments (intersección SQL)
  -> buildAnalytics (recorte y agregación)
  -> total + días + categorías + actividades
  -> resumen + barras + donut + lista
```

### Respuesta a los 15 puntos críticos

1. **Día, semana y mes:** implementados. Día ofrece Hoy y Ayer. También existen últimos 7/30 días.
2. **Rango personalizado:** implementado como días civiles inclusivos en UI y fin exclusivo internamente. Falta una prueba de UI de inversión de fechas; el selector “Desde” limita contra “Hasta”, pero “Hasta” no declara un mínimo.
3. **Mismo periodo que las barras:** sí. Ambos reciben el mismo objeto `data` de una sola consulta.
4. **Cambio sincronizado:** sí por diseño. Cambiar cualquier dependencia recrea `load` y `useFocusEffect` recalcula el objeto completo. Falta una prueba de integración visual para cada chip.
5. **Qué representa:** cada porción es una **categoría**. El porcentaje interno es `duración recortada de la categoría / duración total recortada`. Las actividades se muestran aparte como barras horizontales.
6. **Estados y archivado:** la consulta se basa en segmentos existentes y no filtra estado ni banderas de archivado. Incluye el tiempo acumulado de sesiones `running` y `paused`, y conserva categorías/actividades archivadas. Sesiones canceladas o eliminadas no aparecen porque sus segmentos se borran en cascada; las editadas reflejan el intervalo/actividad nuevo.
7. **Cruce de medianoche:** cada segmento se recorta al rango. Las barras lo parten por medianoche local; el donut conserva el total recortado por categoría, que es consistente aunque no muestre el reparto diario.
8. **Zona horaria y DST:** el corte diario usa calendario local (`setDate`), no bloques rígidos de 24 horas. Existe prueba de un día de 23 horas en `America/New_York`.
9. **Porcentajes internos:** con duraciones positivas suman 100% matemáticamente, salvo precisión flotante normal. Las pruebas cubren un reparto 75/25.
10. **Redondeo visible:** el donut normaliza su geometría usando segundos redondeados por categoría y muestra porcentajes enteros con `toFixed(0)`. Es posible que las etiquetas visibles no sumen 100%, o que el centro difiera unos segundos del total si hubiera milisegundos fraccionarios. Es un riesgo de presentación, no un fallo reproducido por las pruebas actuales.
11. **Días sin datos:** no se generan barras de cero; sólo aparecen días con algún segmento. Con total cero se muestra el estado vacío y se ocultan las gráficas.
12. **Mensaje vacío:** dice “Finaliza una sesión…”, pero el cálculo sí incluye segmentos de una sesión activa o pausada. Es una discrepancia de texto confirmada por el trazado.
13. **Número y sesión más larga:** `sessionCount` cuenta IDs únicos con alguna intersección; `longestSessionSeconds` suma los segmentos recortados por sesión dentro del rango.
14. **Comparación anterior:** usa un intervalo inmediatamente anterior de idéntica duración en milisegundos. Para semana/mes en curso compara ventanas de igual longitud, no necesariamente semanas o meses civiles completos; cerca de DST puede desalinearse del calendario.
15. **Cobertura:** existen pruebas de agregación, recorte, comparación, archivado, DST, geometría vacía/una/múltiples categorías y accesibilidad. Faltan pruebas integradas de UI para todos los periodos y pruebas explícitas del donut con sesión activa, pausada, editada y eliminada.

### Veredicto del donut

**Implementado y verificado** para cálculo por categorías, rango compartido, intersección temporal, archivado, múltiples porciones, geometría y DST. **Implementado sin prueba suficiente** para la sincronización visual de todos los selectores y los estados de sesión en una prueba de extremo a extremo. El redondeo visible y el texto del estado vacío deben corregirse antes de considerar la presentación completamente cerrada.

## Reglas de negocio observadas

- Los timestamps se guardan en UTC ISO-8601; los límites de día/semana/mes se construyen en hora local.
- Una sesión se compone de segmentos. Pausar cierra el segmento abierto; reanudar crea otro.
- Las consultas de análisis y metas trabajan por intersección: sólo cuentan la parte dentro del rango.
- Archivar conserva las referencias históricas. El catálogo no expone borrado definitivo.
- El historial lista sólo sesiones completadas; análisis y metas pueden contar segmentos de la sesión activa.
- El borrado total deja la base vacía, incluidos los datos semilla; sólo vuelve a crear ajustes por defecto.
