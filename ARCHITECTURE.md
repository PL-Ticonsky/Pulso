# Arquitectura

## Objetivos

Pulso separa UI, estado, dominio y persistencia para que el tiempo siga siendo correcto sin proceso JavaScript activo. La arquitectura es local-first y Android-only.

## Capas

1. **Rutas (`app/`)**: componen componentes, muestran validaciones y navegan. No contienen SQL.
2. **Estado (`src/store`)**: Zustand conserva catálogo, sesión activa y preferencias; SQLite sigue siendo la autoridad.
3. **Dominio (`src/features`)**: funciones puras para duración, intersecciones, días, metas, periodos y agregación.
4. **Persistencia (`src/database`)**: abre SQLite, migra, siembra, parametriza consultas y agrupa operaciones compuestas en transacciones exclusivas.
5. **Servicios (`src/services`)**: notificaciones y archivos, sin reglas de cálculo duplicadas.

## Flujo del temporizador

```text
Pantalla → repositorio (transacción) → sessions + session_segments
                  ↓
             Zustand refresca
                  ↓
       motor puro calcula desde timestamps
                  ↓
     UI y notificación presentan el estado
```

Los repositorios rechazan estados obsoletos (`WHERE status = ...`) y la UI usa un candado para dobles pulsaciones. El índice parcial de SQLite es la defensa final contra dos sesiones activas.

## Inicio de aplicación

`app/_layout.tsx` abre/migra/siembra la base mediante el store, registra la tarea de notificación, crea canal/categorías de acciones y restaura la notificación si existe sesión activa. `useAppLifecycle` relee la sesión al volver a `active`.

## Decisiones

- **Zustand**: menor superficie que Context + reducers para este MVP.
- **ISO UTC**: comparación lexicográfica segura y presentación local con `Intl`.
- **Funciones puras**: reloj inyectable y pruebas rápidas sin esperar tiempo real.
- **Expo Prebuild/CNG**: configuración nativa reproducible desde `app.json`; no hay parches Java/Kotlin manuales.
- **Compatibilidad Gradle**: `patch-package` actualiza únicamente Foojay 0.5 a 1.0 en el plugin de RN 0.83.6; no depende de un `node_modules` local ni modifica código de la app.
- **Notificación sticky, sin FGS**: no existe trabajo continuo que justifique un foreground service; SQLite/timestamps conservan precisión.
- **Edición simplificada**: cambiar inicio/fin de una sesión multisegmento requiere confirmación y la normaliza a un segmento.

## Manejo de errores

`AppError` aporta código y mensaje en español. Los repositorios traducen violaciones esperadas (duplicados, estados y rangos). `toUserMessage` evita mostrar errores internos en producción y registra detalles solo en desarrollo.
