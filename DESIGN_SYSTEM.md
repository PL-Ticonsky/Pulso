# Chrono Monochrome 1.2

La interfaz usa fondo `#000000`, paneles `#050505`, superficies secundarias `#111111`, bordes `#1A1A1A` y énfasis `#333333`. No usa sombras. Los radios se limitan a 4 y 8 px.

Inter se usa para navegación, etiquetas y contenido; JetBrains Mono para contadores y duraciones. Los colores funcionales son índigo `#6366F1`, teal `#14B8A6`, ámbar `#F59E0B` y rose `#F43F5E`. Comunican categoría o estado y nunca sustituyen una etiqueta textual.

En 1.2, `categoryColor` es la política central: valida hex, usa índigo como fallback y eleva el contraste sobre negro. La actividad hereda siempre `activity.category.color`. El color aparece en puntos, iconos, bordes, barras, progreso, reloj, widget y acento de notificación; no llena superficies grandes ni reemplaza el texto blanco.

`LiveSessionClock` presenta `HH:MM:SS` con JetBrains Mono en Inicio y Temporizador, incluyendo más de 24 horas. La evolución diaria mantiene un acento común porque cada barra puede agregar categorías y combina color con icono/etiqueta de cumplimiento.

Los bloques compartidos están en `src/components/chrono`: encabezado, panel, divisor, progreso, anillo de temporizador y estados de carga/error. El donut y las barras incluyen descripciones accesibles. Las áreas interactivas mantienen al menos 46 px de alto.

La barra de estado Android permanece visible. La navegación inferior del sistema se oculta por defecto mediante `expo-navigation-bar`, se puede desactivar en Ajustes y Android permite revelarla temporalmente con su gesto de sistema.
