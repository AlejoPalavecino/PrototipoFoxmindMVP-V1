# 2026-12-11 · Terminación del rediseño

- **Pedido:** «Terminá todo lo que haya quedado inconcluso para dejar cerrado este refactor del diseño de la app de foxmind.»
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-terminacion.md](../../odd/tasks/rediseno-terminacion.md).
- **Worktree:** `ProtipoFoxMind-revision-rediseno`; rama base `claude/rediseno-terminacion`, sobre #155.

## Decisiones del usuario (2026-12-11)

- **Islas:** se migran ahora (Foxy, la carpeta de Mi estudio y los avisos de Inicio), y después se retira lo que quede sin uso, Fredoka incluida.
- **Fidelidad:** entran la repetición de Agenda, el cupo, el asistente y el repaso de Mi estudio, las tablas sin líneas y «Volver a Foxy».
- **Producto:** entran Corregir como la maqueta, los estados de AT-23, las tarjetas de Foxy (PDF, Word, «Convertir en actividad») con retirar material en Biblioteca, y DO-3.
- **Main:** autoriza integrar la punta en `main`, resolver el conflicto de `docs/engineering/study/README.md`, correr las suites, hacer push a `main` y cerrar los pull requests de la pila. Sin despliegue.

## Fuera de alcance

AU-11 («Escribirle»), AT-4, AT-19 y AT-21 no se eligieron y siguen como estaban en el mapa.

## Segunda ronda de decisiones (2026-12-11)

Después del mapeo de producto, el usuario decidió:

- **Retirar en Biblioteca:** «Retirar» con «Deshacer». El borrado se manda recién cuando se cierra el aviso, como el descarte de borradores de Mi estudio. No hay cambio en la API y se conserva el bloqueo por actividades vinculadas.
- **«Volver a Foxy»:** se lleva en la URL (`&desde=foxy` con la conversación). Cambia la gramática de destinos de la web, no la API.
- **Ausentes (AT-23):** se usa «Sin entrega», que ya existe. No hay dato nuevo de ausencia.
- **Tarjetas de Foxy y DO-3:**
  - PDF y Word con los generadores existentes;
  - «Convertir en actividad» guarda el recurso y usa `POST /resources/:id/activity-draft`;
  - DO-3 mueve el armado de la hoja FoxMind a `src/core`, con una versión de render nueva, y los PDF ya publicados no se regeneran.
- La decisión de hoy sobre DO-3 reemplaza la del 2026-12-10 («queda como está»).

## Mapeo (exploradores de sólo lectura)

- **Islas:**
  - Foxy es grande: recursos, lector, compartir, quiz y visuales tienen 0 clases `fmr-`.
  - La carpeta de Mi estudio es grande: riel, biblioteca, contexto, progreso y práctica.
  - Inicio es mediano: el aviso y dos diálogos, sobre `Dialog` y `Notice` de `shared-ui/feedback.tsx`.
- **Corrección:** el mapa de textos de Corregir lista unas 20 pruebas de integración y navegador con «Guardar corrección privada» y «Publicar calificación».

## TASK-005 · parte Agenda

- **Cambio:**
  - El editor muestra la frase de la serie en un pozo, como `.ev-resumen` de la maqueta («Todos los martes, hasta el 29 de diciembre, de 10:00 a 11:00.»). Cada semana nombra el día del inicio; el resto usa la frase del detalle.
  - Tipo, Repetición, Avisarme y el alcance «Aplicar a» usan `Desplegable`. El componente común suma `botonId` (para el `<label>` visible), `disabled`, `invalido` y `describedBy`, sin cambiar a los consumidores existentes.
- **Pruebas:**
  - una nueva (RED: había `<select>`);
  - tres pruebas leen ahora las opciones del desplegable;
  - las de navegador de Agenda y Brújula eligen con el combobox y la opción, y leen el tipo del `input` oculto.
- **Resultados:**
  - `rediseno-agenda-evento` y `rediseno-components` dan 30/30;
  - `tsc` de web sin errores;
  - fast: pasan 2368 y fallan 3, sólo en Windows; los 280 archivos restantes dan 1394/0.
- **Límite:** las pruebas de navegador ajustadas sólo corren en la CI.

## Tercera ronda de decisiones (DO-3)

- El implementador de DO-3 movió el dibujo de la hoja a `src/core/render` y llevó la versión vigente a `foxy-pdf-v3`, con una migración aditiva en el CHECK de `foxy_publications`. La API lee las fuentes desde `apps/web/public/foxmind/` (no hay imagen Docker de la API que lo impida) y sube a 10 s el plazo del generador. El usuario aprobó todo eso.
- La primera versión de v3 no llevaba el árbol de etiquetas de v2 (`StructTreeRoot`). El usuario decidió que v3 lo tenga antes de integrarse.
- La carpeta de Mi estudio se había resuelto con un puente de estilos: reglas del tema anterior copiadas bajo `.fmr-estudio-isla`, con títulos en `--fm-font-heading`. No cumple REQ-001, así que se pidió migrarla de verdad y quitar el puente.
