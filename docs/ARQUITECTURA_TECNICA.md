# Arquitectura técnica

Estado: Pulso 1.2.0, Expo SDK 55, React Native 0.83.6 fijado desde la base auditada, Android, TypeScript estricto.

## Extensiones 1.2

`timerProjection` deriva desde SQLite tres salidas: Live Timer, próximo recordatorio y widget. `timerOperations` serializa proyecciones y acciones externas para que AppState, arranque en frío y deep links no compitan por SQLite. Las pantallas sólo refrescan el store; no existe otro motor temporal.

El parche de `expo-notifications` es reproducible mediante `postinstall`; `buildFromSource` impide usar su AAR precompilado. El módulo Expo local `modules/pulso-native` contiene APIs condicionadas de promoción y AppWidget. Ambos aparecen como proyectos fuente después de prebuild limpio. Android generado permanece ignorado por Git.

La migración 003 inserta defaults idempotentes en `settings`. Los IDs de notificación/recordatorio se excluyen del respaldo por ser proyecciones. JSON v1/v2 sigue siendo aceptado y la restauración mantiene rollback transaccional.

## Vista general

```mermaid
flowchart TD
  UI[Expo Router: pantallas y modales] --> Store[Zustand: catálogo, sesión activa y ajustes]
  UI --> Repo[Repositorios de dominio]
  Store --> Repo
  Repo --> DB[(SQLite pulso.db)]
  UI --> Engines[Motores puros: tiempo, periodos, análisis y metas]
  Repo --> Engines
  Lifecycle[AppState y navegación] --> Store
  Lifecycle --> Notify[Servicio de notificación]
  Task[expo-task-manager headless] --> Repo
  Task --> Notify
  Export[CSV / respaldo JSON] --> Repo
  Export --> DB
  UI --> Export
```

## Capas y responsabilidades

| Capa          | Ubicación               | Responsabilidad                                                                                         |
| ------------- | ----------------------- | ------------------------------------------------------------------------------------------------------- |
| Rutas/UI      | `app/`                  | Tabs Inicio, Historial, Análisis y Ajustes; modales de temporizador, manual, catálogo, metas y detalle. |
| Componentes   | `src/components/`       | Botones, texto, chips, selectores y componentes visuales Chrono.                                        |
| Estado        | `src/store/appStore.ts` | Estado global pequeño: categorías/actividades activas, sesión activa y ajustes persistidos.             |
| Persistencia  | `src/database/`         | Apertura, migraciones, semilla, mapeadores, transacciones y repositorios SQLite.                        |
| Dominio puro  | `src/features/`         | Duraciones, intersecciones, rangos, agregación analítica, metas y agrupación de historial.              |
| Servicios     | `src/services/`         | Notificaciones y acciones headless; CSV, backup, validación y restauración.                             |
| Ciclo de vida | `src/hooks/`            | Recuperación al volver a primer plano y navegación inmersiva.                                           |
| Pruebas       | `tests/`                | Motores, repositorios con dobles SQLite, backup, notificaciones y componentes.                          |

Expo Router crea un stack raíz sobre cuatro tabs. La inicialización abre/migra SQLite, carga catálogo/ajustes/sesión activa, configura notificaciones y registra la tarea de acciones. Tocar el cuerpo de la notificación navega a `/timer`; tocar una acción se procesa en segundo plano sin navegación forzada.

## Modelo SQLite

La base `pulso.db` usa WAL, claves foráneas y `PRAGMA user_version = 2`.

```mermaid
erDiagram
  CATEGORIES ||--o{ ACTIVITIES : contiene
  ACTIVITIES ||--o{ SESSIONS : clasifica
  SESSIONS ||--|{ SESSION_SEGMENTS : compone
  ACTIVITIES ||--o{ ACTIVITY_GOALS : tiene

  CATEGORIES {
    text id PK
    text name
    text color
    integer is_archived
  }
  ACTIVITIES {
    text id PK
    text category_id FK
    text name
    integer is_archived
  }
  SESSIONS {
    text id PK
    text activity_id FK
    text status
    text started_at_utc
    text ended_at_utc
    text entry_type
  }
  SESSION_SEGMENTS {
    text id PK
    text session_id FK
    text started_at_utc
    text ended_at_utc
    text timezone
  }
  ACTIVITY_GOALS {
    text id PK
    text activity_id FK
    text period_type
    integer target_seconds
    text starts_on_local
    text ends_on_local
    integer is_active
  }
```

La tabla `settings` es clave/valor. Las restricciones más importantes son:

- un único `running` o `paused` global mediante índice parcial;
- un solo segmento abierto por sesión;
- estados y fechas de sesión coherentes;
- intervalos positivos;
- nombres activos únicos sin distinguir mayúsculas;
- una meta activa por actividad y tipo de periodo;
- cascada de sesión a segmentos y restricción de catálogo con historial.

Las migraciones se ejecutan en una transacción exclusiva. La v1 crea catálogo, sesiones, segmentos y ajustes; la v2 añade metas. La semilla inicial contiene 4 categorías y 13 actividades y se inserta sólo en una base nueva.

## Motor temporal

El cronómetro no depende de ejecución continua:

```text
duración = suma(segmentos cerrados) + max(0, ahora - inicio abierto)
```

El intervalo de JavaScript sólo refresca la pantalla. La fuente de verdad son timestamps y segmentos en SQLite. Las operaciones de iniciar, pausar, reanudar y finalizar son transaccionales. El cálculo diario divide por medianoches locales mediante aritmética de calendario, por lo que maneja días DST de 23 o 25 horas.

El historial filtra sesiones completadas. Análisis y metas consultan segmentos que intersectan el rango `[inicio, fin)`; por ello pueden incluir una sesión en curso y recortan correctamente los bordes.

## Estado y concurrencia

Zustand no sustituye a SQLite: mantiene una proyección para la UI. `initialize` y `refreshActive` vuelven a leer persistencia. Las restricciones de base son la última barrera frente a dobles pulsaciones o dos intentos de sesión activa. La UI añade bloqueos con `useRef` a las acciones críticas.

No existe sincronización remota, cuenta ni backend. La aplicación es local-first y funciona sin red para su dominio principal.

## Notificaciones y segundo plano

- Canal Android: `pulso-timer`, importancia baja, sin sonido.
- Notificación persistente: actividad, categoría, inicio, estado y acciones contextuales.
- Acciones: pausar/reanudar/finalizar mediante `expo-task-manager`.
- Sin foreground service: la precisión proviene de timestamps.
- Una cola en memoria serializa publicaciones dentro de cada runtime; antes de publicar se limpian IDs almacenados y notificaciones de ruta `/timer` para evitar duplicados.
- Al abrir o recuperar la app se sincroniza la notificación con SQLite.

Límites: Android puede impedir tareas/notificaciones tras “Forzar detención”; no hay lógica propia de arranque para repostear antes de abrir la app; las políticas OEM no están cubiertas por una prueba física.

## Análisis y metas

`analyticsRepository` obtiene segmentos intersectados. `buildAnalytics` los recorta y produce:

- total y comparación con ventana anterior;
- sesiones únicas y sesión más larga dentro del rango;
- acumulados diarios;
- acumulados por categoría y actividad.

Las gráficas son consumidores del mismo resultado. El donut usa categorías; las actividades se representan en barras separadas.

Las metas reutilizan la misma semántica de intersección para el rango civil vigente. Editar o restaurar una meta crea una versión nueva; no hay un trabajo nocturno de “reset”.

## Exportación y restauración

CSV exporta sesiones completadas. El respaldo JSON v2 incluye catálogo activo/archivado, metas e historial, sesiones, segmentos y ajustes. Zod valida forma y una segunda fase comprueba referencias, rangos, coherencia de sesiones y unicidades. `replace` y `merge` se ejecutan dentro de una transacción; `merge` conserva filas con IDs ya existentes mediante `INSERT OR IGNORE`.

No hay cifrado, almacenamiento cloud ni programación automática. El JSON contiene todos los ajustes, incluido el ID interno de notificación; al restaurar en otro dispositivo la siguiente sincronización lo limpia, pero sería preferible excluir ese valor efímero.

## Configuración Android y artefactos

- Paquete: `com.ticonsky.pulso`.
- Versión: `1.1.0`; `versionCode` 2.
- `minSdk` 24, `targetSdk`/`compileSdk` 36 en los APK inspeccionados.
- Orientación vertical, Android-only, gesto predictivo atrás habilitado.
- Permisos explícitos: notificaciones, vibración y arranque; dependencias añaden red, wake lock, FCM y permisos de insignias.
- `eas.json`: development APK, preview APK y production AAB.

El APK de `local-build/` está firmado y es instalable, pero Git no prueba qué comando/perfil lo creó. El APK debug usa otro certificado; no son actualizaciones compatibles entre sí. No hay AAB en el árbol de trabajo.

## Decisiones y deuda técnica

- Editar una sesión con pausas la simplifica a un único segmento; la UI lo advierte.
- Archivar preserva historia y análisis; restaurar una categoría no restaura sus actividades.
- El ajuste de 24 horas está persistido pero no cableado a los formateadores.
- Historial no propaga el ajuste de inicio semanal.
- React Native 0.83.6 requiere un parche del plugin Gradle; la comprobación de Expo recomienda 0.83.10.
- La comparación analítica anterior usa milisegundos equivalentes, no periodos civiles completos.
