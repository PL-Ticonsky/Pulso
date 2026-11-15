# Manual de usuario

Pulso registra en el teléfono el tiempo dedicado a actividades. No requiere cuenta ni conexión para medir, consultar o respaldar los datos.

## Novedades 1.2

Durante una sesión, la notificación muestra un contador nativo y controles. Pausar congela el valor; Reanudar continúa desde los segmentos; Finalizar lo retira. Que Android la muestre como Live Update depende del sistema y se consulta en **Ajustes → Temporizador en vivo**.

En **Ajustes → Recordatorios del temporizador** puede elegir primer aviso, repetición, sonido y vibración. El sistema Android puede conservar opciones propias de un canal ya creado.

Para añadir **Pulso — Temporizador**, use el botón de Ajustes o mantenga pulsada la pantalla de inicio y abra Widgets. El widget muestra el tiempo de hoy sin sesión y permite Pausar/Reanudar/Finalizar durante una sesión. Sus acciones abren brevemente Pulso para modificar SQLite de forma segura.

Inicio muestra “Metas de hoy”. Analíticas añade progreso de metas compatible con el filtro y permite seleccionar barras diarias para ver total, sesiones, categoría principal y estado de meta.

En privacidad puede mostrar actividad/categoría, sólo “Actividad en curso” u ocultar contenido sensible en la pantalla bloqueada.

## Primer inicio

Pulso crea un catálogo de ejemplo con categorías y actividades. Puede usarlo, editarlo o archivarlo desde **Ajustes → Categorías/Actividades**. La barra inferior contiene Inicio, Historial, Análisis y Ajustes.

En Android 13 o posterior, conceda notificaciones si desea controlar una sesión fuera de la aplicación. Negar el permiso no impide medir tiempo.

## Registrar con el temporizador

1. En **Inicio**, pulse **Comenzar una actividad**, o elija un acceso rápido.
2. Seleccione categoría y actividad.
3. Elija comenzar ahora o establezca una hora pasada.
4. Añada una nota opcional y pulse **Iniciar**.
5. Use **Pausar**, **Reanudar** o **Finalizar** desde Pulso o desde la notificación Android.

Sólo puede existir una sesión activa. Si usa un acceso rápido mientras otra está activa, Pulso permite volver o finalizar la actual antes de comenzar la nueva.

**Cancelar** descarta por completo la sesión. **Finalizar** la conserva en Historial. Si comenzó con una hora pasada, revise que no se superponga con otro registro: actualmente el inicio retroactivo del temporizador no muestra la advertencia de solapamiento.

### Segundo plano y cierres

Puede bloquear la pantalla o cerrar la interfaz. Pulso calcula por las horas guardadas, no contando segundos en segundo plano. Al abrir de nuevo, reconstruye el tiempo exacto. Después de reiniciar el teléfono, los datos siguen disponibles; abra Pulso para recuperar la sesión y sincronizar la notificación.

“Forzar detención” desde Ajustes de Android bloquea las tareas de la aplicación hasta volver a abrirla. Algunas marcas también pueden retirar notificaciones por ahorro de batería. Esto afecta el control desde la notificación, no los timestamps ya guardados.

## Registrar tiempo manualmente

1. En **Inicio**, pulse **Registrar tiempo manualmente**.
2. Elija categoría y actividad.
3. Establezca inicio y fin; el fin debe ser posterior y no puede estar en el futuro desde este formulario.
4. Añada una nota opcional y guarde.

Si el intervalo se cruza con otra sesión completada, Pulso muestra una advertencia y permite cancelar o continuar. Una sesión activa no se incluye hoy en esa advertencia.

## Consultar y editar el historial

Historial muestra sesiones finalizadas, de más reciente a más antigua. Puede:

- buscar por actividad, categoría o nota;
- filtrar por Hoy, Semana, Mes, 30 días, rango personalizado o Todo;
- filtrar por categoría y actividad;
- tocar un registro para ver y editar su detalle;
- mantenerlo pulsado para eliminarlo y usar **Deshacer** mientras la pantalla siga abierta.

Al editar una sesión con pausas, Pulso avisa que reemplazará los segmentos por un intervalo continuo. El historial agrupa una sesión que cruza medianoche bajo el día en que comenzó. El ajuste domingo/lunes aún no modifica el filtro Semana de esta pantalla: actualmente usa lunes.

## Leer Análisis

Elija Hoy, Ayer, Semana, Mes, 7 días, 30 días o Personalizado. El rango personalizado incluye completos tanto el día inicial como el final.

- **Tiempo total**: suma exacta dentro del rango.
- **Comparación**: diferencia frente a la ventana inmediatamente anterior de igual duración.
- **Barras diarias**: tiempo por día; sólo se dibujan días con datos.
- **Donut**: distribución del tiempo por **categorías**.
- **Distribución por actividad**: detalle separado por actividades.

Si una sesión atraviesa medianoche o el límite del filtro, sólo se cuenta en cada parte el tiempo que corresponde. El análisis puede mostrar tiempo de una sesión en curso o pausada, aunque el texto del estado vacío todavía hable de “finalizar”. Las categorías archivadas siguen apareciendo si tienen historia en el periodo.

## Crear y seguir metas

Abra **Ajustes → Metas por actividad** y cree un objetivo diario, semanal o mensual. Indique actividad, horas y minutos. Sólo puede haber una meta activa de cada periodo para una actividad.

El progreso se calcula automáticamente con el tiempo real de esa actividad dentro del periodo civil actual, incluida la parte válida de una sesión en curso. No es necesario reiniciar la meta al cambiar de día, semana o mes.

Editar o restaurar crea una versión nueva y conserva la anterior en Historial. Archivar una actividad no archiva automáticamente su meta activa; revise la sección de metas si reorganiza el catálogo.

## Organizar categorías y actividades

Desde Catálogo puede crear, renombrar, mover actividades de categoría, archivar y restaurar. Los nombres activos deben ser únicos dentro de su ámbito sin distinguir mayúsculas.

Archivar una categoría archiva también sus actividades. Restaurarla no restaura automáticamente cada actividad: hágalo de forma individual. No existe borrado definitivo del catálogo; así se preservan las referencias de sesiones antiguas.

## Ajustes de apariencia

- **Tema:** claro, oscuro o sistema. Conviene validar “Sistema” en su dispositivo, pues la configuración nativa actual parte de estilo oscuro.
- **Formato de 24 horas:** la opción se guarda, pero en la versión 1.1.0 todavía no cambia los relojes; éstos siguen en 24 horas.
- **Primer día de la semana:** lunes o domingo. Afecta Análisis y Metas; Historial aún usa lunes.
- **Modo inmersivo:** oculta la navegación inferior de Android manteniendo visible la barra de estado. Deslice desde el borde inferior para mostrarla temporalmente.

## Exportar y respaldar

En **Ajustes → Tus datos**:

- **Exportar historial CSV** comparte todas las sesiones finalizadas. No aplica los filtros visibles ni incluye metas/ajustes.
- **Crear respaldo JSON** incluye catálogo, metas y versiones, sesiones, segmentos y ajustes.
- **Restaurar respaldo** valida el archivo y permite **Combinar** o **Reemplazar**.

**Combinar** añade IDs que no existan y conserva los ya presentes. **Reemplazar** sustituye todo dentro de una transacción. Haga un respaldo actual antes de reemplazar. El archivo no está cifrado: guárdelo como información privada.

## Eliminar todos los datos

En **Ajustes → Zona de riesgo**, pulse **Eliminar todos los datos** y escriba `ELIMINAR`. Se borran categorías, actividades, metas, sesiones y segmentos; la aplicación queda vacía y no vuelve a insertar automáticamente el catálogo de ejemplo. Esta operación no tiene deshacer.
