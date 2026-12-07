# Pulso · Registro de tiempo para Android

**Español** · [English](README.en.md) · [简体中文](README.zh-Hans.md)

<img src="assets/brand/pulso-icon.png" width="96" height="96" alt="Icono de Pulso">

Pulso te ayuda a saber en qué empleas tu tiempo. Inicia una sesión por actividad, pausa desde la notificación o el widget y revisa cuánto avanzaste hacia tus metas. El historial se guarda en el teléfono y funciona sin cuenta ni conexión.

![Android](https://img.shields.io/badge/Android-App%20nativa-303f79?logo=android&logoColor=white)
![Expo SDK 55](https://img.shields.io/badge/Expo-SDK%2055-303f79?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Tipado%20estricto-4d58a8?logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Datos%20locales-4d58a8?logo=sqlite&logoColor=white)

[Funcionalidades](#qué-puedes-hacer) · [Inicio local](#inicio-local) · [Manual de usuario](docs/MANUAL_DE_USUARIO.md) · [Validación 1.2](docs/PULSO_1_2_ACCEPTANCE.md)

## Qué puedes hacer

| Área | Funcionalidad |
| --- | --- |
| Temporizador | Inicia, pausa, reanuda o finaliza sesiones desde la app, la notificación o el widget. |
| Historial | Busca y edita sesiones. Añade registros manuales y revisa posibles solapamientos. |
| Analíticas | Explora la evolución diaria, la distribución por categorías y los periodos personalizados. |
| Metas | Define objetivos diarios, semanales o mensuales y consulta el progreso por actividad. |
| Portabilidad | Exporta el historial a CSV o respalda y restaura tus datos mediante JSON. |

## Cómo mantiene el tiempo

SQLite guarda el inicio y el final de cada segmento. Al volver a la app, Pulso suma los segmentos cerrados y calcula el tiempo del que sigue abierto. Así recupera la duración aunque Android haya cerrado la interfaz. La notificación, los recordatorios y el widget se actualizan desde el mismo estado persistido.

```mermaid
flowchart LR
    A["Acción del usuario"] --> B["Sesiones y segmentos en SQLite"]
    B --> C["Reloj dentro de Pulso"]
    B --> D["Notificación Android"]
    B --> E["Widget Android"]
    B --> F["Historial y analíticas"]
```

- `app/` contiene las pantallas y la navegación con Expo Router.
- `src/database/` reúne las migraciones, transacciones y repositorios SQLite.
- `src/features/` contiene el cálculo de tiempo, analíticas y metas.
- `modules/pulso-native/` integra el widget y las funciones nativas de Android.

## Inicio local

Necesitas Node.js compatible con Expo SDK 55, npm, el SDK de Android y un emulador o teléfono con depuración USB.

```bash
npm ci
npm run prebuild
npm run android
```

Usa un *Development Build* para probar el widget y las acciones de notificación. Con ese build instalado, puedes reiniciar Metro con `npx expo start --dev-client`.

## Validación

```bash
npm run typecheck
npm test
```

La versión 1.2.0 pasó 14 suites y 65 casos. El informe de aceptación registra la compilación de APK debug y release local, y la prueba en un Pixel 7 emulado. Quedan pendientes la matriz de teléfonos físicos, la validación en Samsung One UI y la distribución firmada para Google Play.

Consulta la [arquitectura técnica](docs/ARQUITECTURA_TECNICA.md), el [manual del widget](docs/ANDROID_WIDGET.md) y el [informe de aceptación](docs/PULSO_1_2_ACCEPTANCE.md).
