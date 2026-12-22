# Diferencias visuales pendientes con la maqueta

El 2026-12-22 el usuario pidió terminar toda la implementación visual para que la aplicación se parezca a la maqueta (`design/foxmind-rediseno/`). Esta lista reúne lo que faltaba después de los cortes de la [revisión de fidelidad](2026-12-18-rediseno-fidelidad.md). Sale de comparar capturas de las dos a 1366 px y de leer el código de cada pantalla.

Rige la regla del 2026-12-07: se conservan las reglas vigentes y se ajusta el diseño. Las diferencias por decisión de la sección 6 de la revisión no se tocan. Ningún corte cambia contratos ni datos.

Todos los cortes están hechos; el último es el [cierre](../work-log/2026-12-22-root-rediseno-cierre-visual.md). El estado de cada uno está en el [tablero](../../odd/tasks/rediseno-fidelidad.md).

## A. Base común

- Borde claro en botones, filtros y zonas de subida; el borde oscuro queda en campos y casillas.
- Sombra suave en las tarjetas, sin borde.
- Botones oscuro y de peligro, interruptor, avatar de colores, desplegable compacto y zona de subida de la maqueta.
- Títulos de los diálogos más grandes, pie claro y alertas centradas con Foxy.
- Nunito en WOFF2, con cursiva real.
- Ancho y márgenes de página, tamaño de los títulos y del saldo en el menú.
- El menú sigue a la vista dentro de una actividad.
- Páginas propias para una dirección que no existe, para una falla y para la espera de la sesión.

## B. Mi estudio y Foxy

- El texto de las respuestas de Foxy se ve en 13 px; en la maqueta tiene el tamaño del resto.
- Las creaciones se dibujan dentro de otra caja y con botones del tema anterior.
- Temas, práctica, repaso, historial por día, compartir y consejos («Seguí con») no siguen la maqueta.
- Contexto, fuentes, visuales y avisos de Foxy conservan estilos anteriores.

## C. Esquemas y documentos

- Los esquemas en pantalla usan un dibujo genérico en lugar del de cada tipo.
- Los controles, el lector del apunte y las etiquetas de los bloques del PDF difieren.

## D. Biblioteca y crear una actividad

- Subir un material usa el formulario anterior; las filas de la Biblioteca van en tarjetas sueltas.
- El pedido a Foxy, las preguntas, la propuesta, la creación a mano y la rúbrica conservan partes del diseño anterior.

## E. Entregar, corregir y ver la nota

- La página de la actividad, las entregas, el quiz, la corrección y la nota publicada no siguen la disposición de la maqueta.

## F. Aulas

- Plan, muro, estudiantes, ajustes, invitar, el asistente y la ficha tienen diferencias de medidas, colores y controles.

## G. Inicio, Agenda, Notificaciones, Perfil y Acceso

- Alineaciones, contadores, la vista de día, las filas de avisos y la ayuda de la contraseña.

## H. Cierre

- Revisión de todas las pantallas a 1366 y 390 px, y retiro del CSS que quede sin uso.
