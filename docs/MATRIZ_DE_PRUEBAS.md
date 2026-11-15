# Matriz de pruebas

Fecha de cierre 1.2: 28 de julio de 2026. “Automática” indica Jest; “Android” indica Pixel 7 AVD API 37; “Pendiente” no es un fallo confirmado.

## Adenda de aceptación 1.2.0

| Área              | Escenarios ejecutados                                                             | Resultado              |
| ----------------- | --------------------------------------------------------------------------------- | ---------------------- |
| Calidad JS        | TypeScript, ESLint, Prettier, 14 suites/65 casos                                  | Aprobado               |
| Expo              | Doctor 19/19 y export Android (1524 módulos)                                      | Aprobado               |
| Reproducibilidad  | `npm install` aplica `expo-notifications@55.0.25`; prebuild limpio                | Aprobado               |
| Autolinking       | `expo-notifications` y `pulso-native` compilados desde fuente                     | Aprobado               |
| Notificación      | Tag único; actividad/categoría; cronómetro nativo; 3 acciones; `contentView=null` | Aprobado API 37        |
| Promoción         | `requestPromotedOngoing=true` y flag observado `PROMOTED_ONGOING`                 | Aprobado API 37        |
| Pausa/reanudación | Duración fija al pausar; promoción/cronómetro al reanudar                         | Aprobado               |
| Recordatorios     | Una alarma al correr; cero al pausar/finalizar; huérfanos cancelados              | Aprobado               |
| Widget            | Pin, activo, pausado, reanudado, finalizado y vacío; deep links reales            | Aprobado               |
| Concurrencia      | Repetición tras serializar AppState/deep link; sin nuevo `database is locked`     | Aprobado               |
| Datos             | Actualización `install -r`, migración 003, `integrity_check=ok`                   | Aprobado               |
| Build             | Gradle debug 551 tareas; release 907; instalación release sin Metro               | Aprobado               |
| Runtime           | Arranque en frío 1.2.0/3; sin ANR, fatal ni bloqueo SQLite nuevo                  | Aprobado               |
| Samsung/One UI    | Dispositivo físico y apariencia OEM                                               | Pendiente, no afirmado |

## Ejecución automatizada

| Suite                                 |             Casos | Resultado                  | Cobertura principal                                                                        |
| ------------------------------------- | ----------------: | -------------------------- | ------------------------------------------------------------------------------------------ |
| `tests/timer-engine.test.ts`          | incluida en total | Aprobada                   | Duración por segmentos, pausa, segmento abierto, medianoche, guardia de duración negativa. |
| `tests/critical-flows.test.ts`        | incluida en total | Aprobada                   | Flujos críticos de temporizador, sesiones y persistencia simulada.                         |
| `tests/repository-guards.test.ts`     | incluida en total | Aprobada                   | Guardias de repositorio, estado activo y restricciones.                                    |
| `tests/analytics.test.ts`             | incluida en total | Aprobada                   | Agregación, recorte, categorías archivadas, comparación y DST.                             |
| `tests/donut.test.tsx`                | incluida en total | Aprobada                   | Cero/una/múltiples categorías, círculo completo y accesibilidad.                           |
| `tests/goals.test.ts`                 | incluida en total | Aprobada                   | Rangos diarios/semanales/mensuales, progreso y DST.                                        |
| `tests/goal-repository.test.ts`       | incluida en total | Aprobada                   | Versiones, unicidad, segmentos abiertos y archivado.                                       |
| `tests/export-backup.test.ts`         | incluida en total | Aprobada                   | JSON v1/v2, validación, referencias, rollback y restauración.                              |
| `tests/notifications.test.ts`         | incluida en total | Aprobada                   | Canal, acciones background, cola y limpieza de huérfanas.                                  |
| `tests/components/AppButton.test.tsx` | incluida en total | Aprobada                   | Interacción y estado accesible del botón.                                                  |
| **Total `npm test` 1.2**              |            **65** | **14/14 suites aprobadas** | Ejecución serial, zona `America/New_York`.                                                 |

## Matriz funcional ejecutada y pendiente

| ID     | Área         | Escenario                             | Nivel                      | Estado                        | Resultado/criterio                                                         |
| ------ | ------------ | ------------------------------------- | -------------------------- | ----------------------------- | -------------------------------------------------------------------------- |
| TMR-01 | Timer        | Iniciar sesión ahora                  | Automática + Android       | Aprobado                      | Se crea sesión running y un segmento abierto.                              |
| TMR-02 | Timer        | Rechazar segunda sesión activa        | Automática                 | Aprobado                      | Guardia e índice único impiden duplicado.                                  |
| TMR-03 | Timer        | Pausar y reanudar                     | Automática + Android       | Aprobado                      | Se cierra/abre segmento sin contar la pausa.                               |
| TMR-04 | Timer        | Finalizar                             | Automática + Android       | Aprobado                      | Sesión completed, fin y segmentos cerrados.                                |
| TMR-05 | Timer        | Cancelar                              | Automática                 | Aprobado                      | Sesión y segmentos ausentes.                                               |
| TMR-06 | Timer        | Recuperar tras terminar proceso       | Android                    | Aprobado                      | Tiempo reconstruido desde SQLite al relanzar.                              |
| TMR-07 | Timer        | Inicio pasado no futuro               | Automática/estática        | Aprobado                      | Repositorio rechaza fecha futura.                                          |
| TMR-08 | Timer        | Inicio pasado sobre sesión completada | Integración                | Pendiente                     | Debe definir/mostrar advertencia; hoy no existe.                           |
| TMR-09 | Timer        | Cambio de zona horaria durante sesión | Android físico             | Pendiente                     | Timestamps deben conservar duración; revisar presentación de días.         |
| TMR-10 | Timer        | Reinicio completo del teléfono        | Android                    | Pendiente parcial             | Datos deben recuperarse; comprobar cuándo reaparece la notificación.       |
| MAN-01 | Manual       | Intervalo válido                      | Automática                 | Aprobado                      | Sesión completed/manual con segmento continuo.                             |
| MAN-02 | Manual       | Fin anterior/igual o futuro           | Automática/estática        | Aprobado                      | Se rechaza o se bloquea en UI.                                             |
| MAN-03 | Manual       | Solapamiento con completada           | Automática                 | Aprobado                      | Detecta; UI permite confirmar excepción.                                   |
| MAN-04 | Manual       | Solapamiento con activa               | Integración                | Pendiente                     | Debe advertir; consulta actual no la incluye.                              |
| HIS-01 | Historial    | Buscar actividad/categoría/nota       | UI                         | Pendiente                     | Resultados deben coincidir sin sensibilidad de caso.                       |
| HIS-02 | Historial    | Filtros temporales y catálogo         | UI                         | Pendiente                     | Verificar chips y composición de filtros.                                  |
| HIS-03 | Historial    | Semana con domingo como inicio        | UI                         | Defecto confirmado            | El código usa lunes; prueba debe quedar roja antes del arreglo.            |
| HIS-04 | Historial    | Personalizado, ambos días incluidos   | UI                         | Pendiente                     | Inicio 00:00 y fin 23:59:59.999 locales.                                   |
| HIS-05 | Historial    | Editar simple                         | Automática                 | Aprobado                      | Se actualiza sesión/segmento y análisis se recalcula al consultar.         |
| HIS-06 | Historial    | Editar sesión con pausas              | UI                         | Pendiente                     | Debe pedir confirmación y convertir a un segmento.                         |
| HIS-07 | Historial    | Editar a fecha futura                 | Integración                | Defecto confirmado            | Actualmente se acepta; añadir validación de dominio.                       |
| HIS-08 | Historial    | Eliminar y deshacer                   | UI/integración             | Pendiente                     | Restaurar exactamente sesión y segmentos mientras el undo esté disponible. |
| HIS-09 | Historial    | Sesión cruza medianoche               | Estática                   | Aprobado según diseño actual  | Se agrupa bajo fecha de inicio. Validar que producto lo acepta.            |
| ANL-01 | Análisis     | Hoy y Ayer                            | Automática motor           | Aprobado                      | Rangos civiles correctos. Falta integración de chips.                      |
| ANL-02 | Análisis     | Semana lunes/domingo                  | Automática                 | Aprobado                      | Respeta preferencia en esta pantalla.                                      |
| ANL-03 | Análisis     | Mes                                   | Automática                 | Aprobado                      | Desde primer día hasta ahora/fin configurado.                              |
| ANL-04 | Análisis     | Últimos 7/30 días                     | Automática motor           | Aprobado                      | Rango móvil disponible. Falta integración de chips.                        |
| ANL-05 | Análisis     | Personalizado                         | UI                         | Pendiente                     | Comprobar inclusión de ambos días y orden inválido.                        |
| ANL-06 | Donut        | Mismo rango que barras                | Estática + automática      | Aprobado                      | Ambos consumen el único `AnalyticsResult`.                                 |
| ANL-07 | Donut        | Cero datos                            | Automática componente      | Aprobado                      | Sin segmentos/gráfica; UI muestra estado vacío.                            |
| ANL-08 | Donut        | Una categoría                         | Automática componente      | Aprobado                      | Arco/círculo completo accesible.                                           |
| ANL-09 | Donut        | Varias categorías 75/25               | Automática                 | Aprobado                      | Porciones correctas, también archivadas.                                   |
| ANL-10 | Donut        | Sesión running                        | Integración repositorio/UI | Pendiente                     | Debe sumar hasta `now` y actualizar visualmente.                           |
| ANL-11 | Donut        | Sesión paused                         | Integración repositorio/UI | Pendiente                     | Debe sumar segmentos cerrados, sin pausa.                                  |
| ANL-12 | Donut        | Sesión eliminada/cancelada            | Integración                | Pendiente                     | Debe desaparecer por cascada y recalcular.                                 |
| ANL-13 | Donut        | Sesión editada/cambiada de categoría  | Integración                | Pendiente                     | Debe mover todo el intervalo al destino nuevo.                             |
| ANL-14 | Análisis     | Cruce de medianoche                   | Automática                 | Aprobado                      | Barras dividen; donut conserva total.                                      |
| ANL-15 | Análisis     | Cambio DST de 23 horas                | Automática                 | Aprobado                      | División por calendario local correcta.                                    |
| ANL-16 | Donut        | Porcentajes visibles suman 100        | Componente                 | Pendiente                     | Definir reparto de residuo de redondeo.                                    |
| ANL-17 | Análisis     | Días sin datos                        | Estática                   | Aprobado según diseño actual  | No se emiten barras cero; validar expectativa de producto.                 |
| ANL-18 | Análisis     | Comparación periodo anterior          | Automática                 | Aprobado según implementación | Ventana anterior de igual duración; validar semántica deseada.             |
| CAT-01 | Catálogo     | Crear/editar categoría y actividad    | UI                         | Pendiente                     | Persistencia, normalización y unicidad amigable.                           |
| CAT-02 | Catálogo     | Archivar categoría                    | Automática repositorio     | Aprobado                      | Archiva hijos en transacción y conserva historia.                          |
| CAT-03 | Catálogo     | Restaurar categoría e hijos           | UI                         | Pendiente                     | Hoy los hijos quedan archivados; verificar mensaje/flujo.                  |
| CAT-04 | Catálogo     | Restaurar hijo con padre archivado    | Integración                | Pendiente de riesgo           | Debe bloquearse o restaurar jerarquía de forma explícita.                  |
| GOL-01 | Metas        | Crear diaria/semanal/mensual          | Automática repositorio     | Aprobado                      | Target positivo y unicidad activa.                                         |
| GOL-02 | Metas        | Progreso de sesión abierta            | Automática                 | Aprobado                      | Recorta hasta `now`.                                                       |
| GOL-03 | Metas        | Cruce de límite civil/DST             | Automática                 | Aprobado                      | Sólo cuenta intersección vigente.                                          |
| GOL-04 | Metas        | Editar/archivar/restaurar             | Automática                 | Aprobado                      | Versiona en transacción.                                                   |
| GOL-05 | Metas        | Actividad archivada                   | UI                         | Pendiente                     | Meta activa puede seguir visible en vista global.                          |
| NOT-01 | Notificación | Publicación única y acciones          | Automática + Android       | Aprobado                      | Canal correcto, sin duplicados observados.                                 |
| NOT-02 | Notificación | Acción tras UI terminada              | Android                    | Aprobado                      | Pausa/reanuda/finaliza sin abrir UI.                                       |
| NOT-03 | Notificación | Permiso denegado                      | Android 13+                | Pendiente                     | Timer debe seguir funcionando sin notificación.                            |
| NOT-04 | Notificación | Forzar detención                      | Android                    | Pendiente documentado         | Android no entrega hasta reapertura.                                       |
| NOT-05 | Notificación | Reinicio y políticas OEM              | Dispositivo físico         | Pendiente                     | Comprobar recuperación y ausencia de duplicados.                           |
| SET-01 | Ajustes      | Tema claro/oscuro                     | UI                         | Pendiente                     | Colores y persistencia tras relanzamiento.                                 |
| SET-02 | Ajustes      | Tema sistema                          | Android                    | Pendiente de riesgo           | Verificar dispositivo claro por configuración nativa oscura.               |
| SET-03 | Ajustes      | Formato 12/24 horas                   | UI                         | Defecto confirmado            | El interruptor no cambia salidas actuales.                                 |
| SET-04 | Ajustes      | Modo inmersivo                        | Android                    | Aprobado                      | Status visible, navegación oculta/reaplicada.                              |
| BAK-01 | Backup       | Crear/parsear JSON v2                 | Automática                 | Aprobado                      | Datos y referencias válidos.                                               |
| BAK-02 | Backup       | Importar v1                           | Automática                 | Aprobado                      | Normaliza metas vacías.                                                    |
| BAK-03 | Backup       | Merge                                 | Automática                 | Aprobado                      | Añade IDs ausentes y conserva existentes.                                  |
| BAK-04 | Backup       | Replace y rollback                    | Automática                 | Aprobado                      | Todo o nada ante fallo.                                                    |
| BAK-05 | Backup       | Archivo malicioso/adversarial         | Seguridad                  | Pendiente                     | Ampliar límites de tamaño, segmento abierto y strings extremos.            |
| EXP-01 | CSV          | Columnas y escapado                   | Automática/estática        | Aprobado parcial              | Falta compartir/abrir en dispositivo y revisar Excel/Sheets.               |
| APK-01 | Build        | Exportar bundle Android               | Build local                | Aprobado                      | Metro exporta sin errores.                                                 |
| APK-02 | Build        | Verificar APK local                   | Herramientas Android       | Aprobado                      | Firma v2, package/SDK/version correctos.                                   |
| APK-03 | Update       | Actualizar sobre APK debug            | Metadatos                  | No compatible                 | Certificados diferentes.                                                   |
| APK-04 | Release      | Generar/instalar AAB producción       | EAS/Play                   | Pendiente                     | No existe AAB y no se ejecutó EAS.                                         |

## Recorrido manual Android registrado

En un emulador API 37 se comprobó, sobre el código actual:

1. inicio de sesión;
2. pausa y reanudación;
3. terminación y relanzamiento en frío;
4. acciones pausar/reanudar/finalizar desde la notificación con la UI terminada;
5. una sola notificación `pulso-timer` durante la actividad y ninguna al finalizar;
6. ausencia de `NEGATIVE_DURATION` y ANR observables;
7. barra de estado visible y navegación inferior oculta;
8. base extraída con esquema v2, `integrity_check=ok`, sin violaciones FK, sesión completada, tres segmentos cerrados y cero abiertos.

Este resultado es evidencia de un emulador, no certificación para fabricantes, versiones anteriores ni reinstalación/actualización firmada.

## Comandos de regresión

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npx expo export --platform android
npx expo-doctor
```

Antes de release, añadir instalación del APK/AAB firmado, actualización sobre la versión publicada y el recorrido manual físico descrito en esta matriz.
