# Pulso 1.2.0 — aceptación

Fecha de cierre técnico: 28 de julio de 2026. Rama: `feat/pulso-1.2`. Base auditada: `b2d8561`.

## Arquitectura adoptada

- SQLite y sus segmentos continúan como única fuente de verdad. Notificación, recordatorio y widget son proyecciones reconstruibles.
- `LiveSessionClock` comparte el cálculo puro de segmentos y muestra `HH:MM:SS`; ningún tick se persiste ni se usa para medir.
- `expo-notifications` publica una sola notificación estándar con tag estable `pulso-live-timer`. El parche versionado añade cronómetro y promoción al builder AndroidX.
- `modules/pulso-native` aporta estado de promoción, acceso condicionado a ajustes y `AppWidgetProvider`. Expo Autolinking lo descubre desde `./modules`.
- El widget usa `RemoteViews` y `Chronometer`, como exige AppWidget. La notificación candidata a Live Update no usa `RemoteViews` ni vista personalizada.
- Las mutaciones y proyecciones del temporizador se serializan para evitar carreras al entregar un deep link mientras la app vuelve a primer plano. SQLite usa WAL y `busy_timeout=5000`.

## Criterios de aceptación

|     # | Criterio                                                                         | Estado                        | Evidencia                                                                                     |
| ----: | -------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------- |
|   1–6 | Una notificación; actividad/categoría; cronómetro nativo; pausa/reanuda/finaliza | Aprobado                      | `dumpsys notification`: tag único, `showChronometer=true`; pausa `false`; final sin registro. |
|     7 | Solicitud de Live Update compatible                                              | Aprobado                      | API 37: `requestPromotedOngoing=true` y flag real `PROMOTED_ONGOING`.                         |
|     8 | Fallback Android anterior/no permitido                                           | Aprobado por código y pruebas | Builder conserva ongoing/cronómetro; todas las APIs recientes están condicionadas.            |
|     9 | Sin `RemoteViews` en candidata                                                   | Aprobado                      | `contentView=null`; parche sólo usa plantilla estándar `BigTextStyle`.                        |
|    10 | Recordatorios sin duplicados                                                     | Aprobado                      | Una alarma activa al reanudar; ninguna al pausar/finalizar; IDs por `sessionId`.              |
|    11 | Inicio/Temporizador mismo reloj                                                  | Aprobado                      | Ambos consumen `LiveSessionClock` y `sessionDurationSeconds`.                                 |
|    12 | Widget activo/pausado/vacío                                                      | Aprobado en emulador          | `Chronometer`, Pausar/Reanudar/Finalizar y retorno a “Sin actividad en curso”.                |
| 13–16 | Colores, evolución, metas Inicio y Analíticas                                    | Aprobado                      | Utilidad central, barras exactas/seleccionables y progreso por cadencia.                      |
|    17 | Datos 1.1 conservados                                                            | Aprobado                      | Actualización `adb install -r`; `user_version=3`, sesiones previas presentes.                 |
|    18 | Prebuild conserva integración                                                    | Aprobado                      | Prebuild limpio; Gradle lista `expo-notifications` y `pulso-native` como proyectos fuente.    |
|    19 | Pruebas                                                                          | Aprobado                      | 14 suites, 65 casos; typecheck, lint y formato verdes; Expo Doctor 19/19.                     |
|    20 | APK compila e instala                                                            | Aprobado                      | `assembleDebug` y `assembleRelease`; instalación release exitosa sin Metro.                   |
| 21–24 | Sin ANR/fatal; SQLite íntegra; duraciones/segmentos válidos                      | Aprobado                      | logcat limpio, `integrity_check=ok`; guardias y tests de repositorio.                         |
|    25 | Límites OEM honestos                                                             | Aprobado                      | Samsung/One UI físico figura pendiente, no validado por emulador.                             |

## Evidencia de compilación y artefacto

- Prebuild: `npx expo prebuild --clean --platform android --no-install`.
- Gradle debug: 551 tareas, `BUILD SUCCESSFUL`.
- Gradle release local: 907 tareas, `BUILD SUCCESSFUL`.
- APK: `local-build/pulso-1.2.0-local-release.apk`, 105849178 bytes.
- SHA-256: `b8cdb60e9ed17563aec0bd0c5d67a9f098cf1d87c6f677c1b15d3aa3c5a3caac`.
- Package: `com.ticonsky.pulso`; `versionName=1.2.0`; `versionCode=3`; min 24; target 36.
- Firma: APK Signature Scheme v2, certificado Android Debug. Es una candidata local instalable, no un artefacto de Play.

## Alcance de dispositivo

Probado en Pixel 7 AVD, Android API 37. No se probó un Samsung físico, Android 13–16 por separado, actualización desde la firma publicada ni AAB de Play. La promoción observada en AOSP no certifica presentación Samsung One UI.
