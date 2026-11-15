# Estado y pendientes

## Cierre Pulso 1.2.0 — 28 de julio de 2026

El alcance 1.2 está implementado y la candidata local cumple los 25 criterios técnicos de aceptación en pruebas automáticas y Pixel 7 AVD API 37. Pasaron TypeScript, ESLint, Prettier, 14 suites/65 pruebas, Expo Doctor 19/19, export Android, prebuild limpio y Gradle debug/release. El APK release local se instaló sobre los datos existentes y arrancó sin Metro; logcat no mostró ANR, fatal ni nuevo bloqueo SQLite.

Pendientes reales de liberación: Samsung físico/One UI; matriz física Android 13–16 y OEM; firma de distribución/actualización desde la versión publicada; AAB y Play Internal testing. El APK local usa certificado Android Debug y no debe publicarse. La promoción observada en API 37 AOSP no certifica la apariencia Samsung.

SHA-256 del APK 1.2 local: `b8cdb60e9ed17563aec0bd0c5d67a9f098cf1d87c6f677c1b15d3aa3c5a3caac`.

El informe 1.1 que sigue se conserva como auditoría histórica; sus afirmaciones de “no implementado” no describen las áreas cerradas arriba.

## Resumen ejecutivo de la auditoría 1.1

Pulso 1.1.0 es una aplicación Android local-first funcional, con un modelo temporal sólido: segmentos persistidos, transacciones, restricciones SQLite, recorte por intervalos, cálculo civil con DST y respaldo validado. La auditoría no encontró corrupción ni fallos en la batería automatizada. El recorrido Android disponible confirmó el ciclo iniciar/pausar/reanudar/finalizar, recuperación tras cierre de proceso y acciones headless de la notificación.

No está lista aún para declarar cierre de producción. Hay dos defectos de ajustes, varios flujos con cobertura sólo estática, una incompatibilidad de versión recomendada por Expo y no existe un AAB de producción verificado. El donut es correcto en su cálculo central, pero le faltan pruebas integradas de estados y pulido de redondeo/texto.

## Resultado de controles

Ejecutados el 27 de julio de 2026 sobre `b2d8561`:

| Control                                   | Resultado                     | Evidencia                                                                                                                                   |
| ----------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status`                              | Aprobado con observación      | `main`; sólo `local-build/` sin seguimiento, preservado como artefacto del usuario.                                                         |
| `npm run typecheck`                       | Aprobado                      | Exit 0.                                                                                                                                     |
| `npm run lint`                            | Aprobado                      | Exit 0.                                                                                                                                     |
| `npm run format:check`                    | Aprobado                      | Exit 0 después de formatear los seis informes y el README.                                                                                  |
| `npm test`                                | Aprobado                      | 10 suites, 46 pruebas, 0 snapshots, 0 fallos.                                                                                               |
| Pruebas de análisis/donut/metas           | Aprobado                      | Incluidas en la batería: `analytics`, `donut`, `goals`, `goal-repository`.                                                                  |
| `npx expo export --platform android`      | Aprobado                      | Bundle Android generado en `/tmp`, sin modificar artefactos del repositorio.                                                                |
| `EXPO_OFFLINE=1 npx expo install --check` | Advertencia                   | React Native instalado 0.83.6; Expo espera 0.83.10.                                                                                         |
| Expo Doctor                               | No ejecutado                  | `expo-doctor` no está instalado localmente y `npx --no-install` no pudo resolverlo sin red. No se marca como aprobado.                      |
| SQLite `integrity_check`                  | Aprobado                      | `ok` sobre copia extraída de la ejecución Android.                                                                                          |
| SQLite `foreign_key_check`                | Aprobado                      | Sin filas reportadas; esquema v2.                                                                                                           |
| Recorrido Android API 37                  | Aprobado con alcance limitado | Emulador: flujo temporal, relanzamiento en frío, acciones headless, barra de estado y navegación inmersiva. No sustituye matriz física/OEM. |

## Defectos confirmados

### P0 — ninguno observado

No se encontró pérdida silenciosa de datos, corrupción, duración negativa, doble sesión activa ni crash en las pruebas ejecutadas.

### P1

1. **Formato 24 horas sin efecto.** El interruptor persiste `use24Hour`, pero todos los consumidores llaman los formateadores con su valor por defecto y `DateTimeField` fuerza 24 horas. Confirmado por trazado estático; falta una prueba UI que lo capture.
2. **Inicio de semana ignorado en Historial.** Análisis y Metas pasan el ajuste; Historial llama el rango semanal sin él, de modo que siempre comienza el lunes. Confirmado por trazado estático.

### P2

3. **Texto vacío de Análisis contradice el cálculo.** Solicita finalizar una sesión, aunque el repositorio incluye segmentos de sesiones activas/pausadas.
4. **Edición permite intervalos futuros.** La pantalla de detalle no limita los selectores y la actualización del repositorio sólo exige `fin > inicio`.
5. **Solapamientos incompletos.** Inicio retroactivo y registro manual no advierten de todos los casos: el primero no consulta solapamientos y el segundo ignora la sesión activa.

## Riesgos no confirmados como bug

- El porcentaje entero visible del donut puede no sumar 100%; la geometría interna sí se normaliza. Los milisegundos redondeados por categoría también pueden diferir unos segundos del total redondeado.
- Restaurar una actividad mientras su categoría continúa archivada puede producir una proyección incoherente del catálogo activo. Requiere prueba de integración.
- El rango personalizado no tiene una prueba UI que intente dejar “Hasta” antes de “Desde”.
- `userInterfaceStyle: dark` puede impedir que el tema “Sistema” siga un dispositivo claro; falta validación nativa.
- Un objetivo activo de una actividad recién archivada puede seguir visible en la lista global de metas.
- El respaldo incluye un ID efímero de notificación en `settings`; la sincronización posterior debería limpiarlo, pero no debería transportarse.
- La validación estructural de respaldo merece casos adversariales adicionales para el orden del segmento abierto.
- La comparación anterior por milisegundos puede ser poco intuitiva alrededor de DST o en mes/semana en curso, aunque coincide con su implementación documentada.

## Estado de Android y distribución

Se encontraron dos APK y ningún AAB:

| Artefacto                                           | Tipo comprobable                                       |        Tamaño | SHA-256                                                            | Firma                                  |
| --------------------------------------------------- | ------------------------------------------------------ | ------------: | ------------------------------------------------------------------ | -------------------------------------- |
| `local-build/build-1785178814980.apk`               | APK instalable; perfil exacto no demostrable desde Git | 105,794,482 B | `bada950cd0ed0ac880867778a3290d49f73777a561a60fd295f3c15e1072046b` | cert. `398bf1fb…c74b2ff`               |
| `android/app/build/outputs/apk/debug/app-debug.apk` | APK debug                                              | 244,468,967 B | `cf5fb2bbb74950c5a857301e91658a682dfc40a78e52c2faf8fb8b573cad37a1` | Android Debug, cert. `fac61745…033b9c` |

Ambos declaran `com.ticonsky.pulso`, 1.1.0, `versionCode` 2, minSdk 24 y targetSdk 36, pero sus certificados difieren: uno no puede actualizar una instalación hecha con el otro. Una actualización futura necesita el mismo package y certificado y un `versionCode` superior para distribución. La continuidad de la firma del APK `local-build` no puede probarse sin un artefacto anterior o acceso a la configuración de firma, que no se consultó.

`eas.json` define:

- development: APK con development client;
- preview: APK interno instalable;
- production: AAB con autoincremento.

No se ejecutó EAS, no se consumieron créditos y no se tocaron credenciales.

## Backlog priorizado

### Antes de la siguiente candidata interna

1. Cablear `use24Hour` en todos los formateadores y selectores; añadir prueba de UI.
2. Propagar `weekStart` a Historial y probar lunes/domingo.
3. Actualizar React Native a la versión esperada por Expo SDK 55, retirar/revisar el parche Gradle y ejecutar Expo Doctor con dependencias disponibles.
4. Añadir validación común de fechas futuras e intervalos a repositorio, no sólo UI.
5. Unificar detección de solapamientos para manual, edición e inicio retroactivo, incluyendo la sesión activa.
6. Corregir texto vacío de Análisis y añadir prueba de sesión running/paused en el donut.

### Antes de producción

7. Generar y validar AAB `production` con estrategia de firma documentada; probar actualización desde la última versión distribuida.
8. Ejecutar matriz Android 13–16 y al menos dos dispositivos físicos/OEM, incluida denegación de notificaciones, reinicio y ahorro agresivo.
9. Completar pruebas UI de filtros, personalizado, edición, borrado/deshacer, catálogo, metas y restauración.
10. Definir la expectativa de comparación anterior (ventana equivalente frente a periodo civil anterior) y hacerla explícita en UI.
11. Normalizar etiquetas del donut con una estrategia de porcentajes que cierre visualmente en 100% y usar el total agregado para el centro.
12. Impedir restaurar una actividad con padre archivado, o restaurar explícitamente la jerarquía.
13. Excluir ajustes efímeros del backup y ampliar pruebas adversariales del validador.
14. Añadir política de privacidad, revisión Data safety, recursos finales de Play y pruebas del AAB en Internal testing.

### Evolución posterior

15. Elegir si el historial debe partir sesiones por día o mantener el agrupamiento por inicio, y comunicarlo.
16. Considerar exportación filtrada y exportación de metas/catalogo a formatos tabulares.
17. Considerar respaldo cifrado/automático sólo con una decisión explícita de producto y privacidad.
18. Internacionalización real si se requiere otro idioma; hoy la UI es española y algunos formatos dependen del locale del dispositivo.

## Criterio de salida recomendado

Una versión candidata debería exigir: todos los checks base y Expo Doctor aprobados, cero defectos P1, pruebas UI de ajustes/periodos, APK preview firmado con continuidad demostrada y recorrido manual físico. Producción añade AAB verificado, actualización desde versión previa, matriz OEM y requisitos de Google Play.
