# 2026-12-09 · Actividades con el rediseño

- **Alcance autorizado:** corte 7 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, autorizo el corte 7» el 2026-12-09. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-actividades.md](../../odd/tasks/rediseno-actividades.md).
- **Decisiones del usuario (2026-12-09):**
  - Alcance: diseño nuevo más «Cómo se corrige» (AT-12), con migración aditiva.
  - AT-12: con rúbrica, con nota o sin nota; se elige al crear y se cambia hasta la primera entrega. Sin nota: cuenta para el cumplimiento, no para promedios, «Para reforzar» ni la distribución de notas; nunca como cero.
  - AT-2: desarrollo, selección simple y múltiple con puntos; verdadero o falso como atajo que crea una selección simple.
  - AT-22: guardado explícito, aviso de cambios sin guardar y el conflicto actual, sin cambiar el contrato.
  - AT-13: Logrado, En proceso e Inicial como 10, 6,5 y 3 en `rubricMarks`; un puntaje que no coincide se muestra como número.
- **Por las reglas del mapa:** se conservan AT-5, AT-7, AT-9, AT-14, AT-15, AT-17, AT-18 y D-P4. No entran AT-20, el modo de entrega, las consignas estructuradas, el archivo extra, PowerPoint ni el aviso de Foxy terminada. La corrección con IA a pedido es el corte 14. Cada cambio de contrato va en su propia parte, con su migración aditiva; las migraciones llegan al entorno local del usuario sólo cuando él corre `local:up`.
- **Partes previstas:** 7.0 direcciones; 7a contrato de «Cómo se corrige» y creación; 7b ver la actividad y sus entregas; 7c resolver como estudiante; 7d corregir; al final, retiro de la isla, `ClassroomWorkspace` y los estilos anteriores.

## Parte 7.0 · Una dirección por actividad

Rama `claude/rediseno-actividades-rutas`, apilada sobre la 5k. Tarea TASK-001.

### Qué se hizo

- `aula-rutas.ts`: `aulaHref(id, 'activities', '', actividad)` arma `/aulas/<id>/actividades/<actividad>` y `rutaAula` la lee con `actividad` y la forma vieja `/mis-aulas?aula=<id>&actividad=<actividad>`. La actividad no admite consulta.
- La pantalla le pasa esa forma vieja a `useAgendaTarget`, que ya abría la actividad: `Activities.tsx` no cambia.
- `aulaDesdeVieja` convierte `?aula=…&actividad=…` en la dirección de la actividad; `aulaPageProps` también manda ahí `/aulas/<id>/actividades?actividad=…`, la forma que dejaba la 5a.
- La agenda abre la actividad con la dirección nueva. Volver a la misma pestaña conserva la actividad.

### Límites

- Abrir o cerrar una actividad desde la lista todavía no cambia la dirección: pasa lo mismo que con `?actividad=`. Va con la 7b, que rehace esa vista.
- Las subvistas de entregas y corrección se agregan con sus partes.

## Parte 7a.1 · «Cómo se corrige» en la actividad

Rama `claude/rediseno-actividades-correccion`, apilada sobre la 7.0. Tarea TASK-002. Sólo la API y el contrato: el editor lo usa en la 7a.3 y publicar sin nota es la 7a.2.

### Qué se hizo

- **Migración aditiva `202612090004_activity_grading_mode`:**
  - tipo `GradingMode` y columna `activities.grading_mode`, no nula, con nota por defecto;
  - lo que ya tenía rúbrica pasa a con rúbrica;
  - el disparador `preserve_grading_mode_after_submission` rechaza cambiar el modo cuando hay una entrega. Es sólo `BEFORE UPDATE OF grading_mode`, así que no interfiere con la retención ni con el borrado de cuenta.
- `schema.prisma` y `rows.generated.ts` (regenerado con `scripts/generate-row-types.mjs`) siguen a la migración.
- **API:**
  - `create` acepta `gradingMode` opcional;
  - `save` lo acepta dentro del contenido;
  - el comando nuevo `gradingMode` cubre el tramo entre el primer intento, que ya bloquea el guardado, y la primera entrega;
  - publicar con rúbrica exige rúbrica;
  - las propuestas generadas nacen con rúbrica si la traen.
- `changeActivities` superaba el tope de complejidad (30): guardar, publicar y cambiar el modo pasaron a métodos propios, sin cambiar su orden ni sus SQL.
- **Contrato:** `ActivitySummary.gradingMode`, `ActivityDetail.gradingModeLocked` (sólo docente) y `GradingActivity.gradingMode` opcional en el lector de corrección.
- **Documentación:** se actualizaron la especificación §6 (la rúbrica se exige sólo con rúbrica) y `engineering/activities/authoring.md`.

### Regresión del corte 5 encontrada aquí

- **Qué pasó:** la suite de base propia (`owned-db`), corrida localmente para esta parte, falló en `foxy-shared-admission`: 9 pruebas del candidato «student».
- **Origen:** la parte 5f.1 (`6902c2f`, «Pedir lectura», AU-10) hizo que el worker genere sólo la lectura que el docente pidió. El control positivo de la prueba no tenía pedido y quedaba vacío.
- **Comprobación:** falla igual sobre la 7.0, sin la migración de esta parte. El CI de los pull requests no corre ese archivo, por eso no se vio antes.
- **Corrección:** las pruebas crean el pedido en cola como lo hace «Pedir lectura», y `reset` lo repone. No cambia código de producto.
  - `foxy-shared-admission`: 30 de 30.
  - `foxy-visual-cross-admission` tenía el mismo control y la misma falla; también se corrigió.
- **Suite de base propia completa:** corrió en tres tramos, porque se detiene en la primera falla. Pasan los 181 archivos:
  - 297 pruebas antes de la primera falla;
  - 138 hasta la segunda;
  - 596 desde la segunda hasta el final, con las dos correcciones.

### Límites

- El editor web todavía exige siempre la rúbrica y crea con nota: cambia en la 7a.3. Hasta entonces la API admite más de lo que ofrece la pantalla, como ya pasaba con las actividades sin rúbrica.
- «Sin nota» todavía no se puede publicar: es la 7a.2.

## Parte 7a.2 · Publicar sin nota

Rama `claude/rediseno-actividades-sin-nota`, apilada sobre la 7a.1. Tarea TASK-003. Sólo la API, el contrato y la lectura web del resultado: la mesa de corrección lo ofrece en la 7d.

### Qué se hizo

- **Migración aditiva `202612090005_ungraded_feedback`:**
  - columna `attempt_grades.ungraded`, no nula, falsa por defecto;
  - `grade_publication_check` se rehízo para admitir una publicada sin nota (`NOT VALID` y después `VALIDATE`);
  - `ungraded_without_grade_check`: una calificación sin nota no tiene nota final, nota a mano ni sugerida;
  - el disparador `ungraded_matches_activity` exige, al publicar, que `ungraded` coincida con la forma de la actividad.
- **API:**
  - guardar la corrección de una actividad sin nota rechaza nota, nota a mano y rúbrica (INVALID_INPUT), y guarda la devolución y los puntos por pregunta;
  - la vista de corrección no calcula nota y queda pendiente hasta tener devolución;
  - publicar exige la devolución (CONFLICT si falta) y deja la nota final nula;
  - la bandeja de Inicio considera lista una corrección sin nota cuando tiene devolución;
  - la corrección con IA no se encola para estas actividades;
  - Mi progreso lee las devoluciones sin nota publicadas, sin sumarlas al rendimiento ni a «Para reforzar».
- **Contrato:** `finalGrade` del resultado publicado y de «Devoluciones nuevas» puede ser nulo; el resultado y las filas de progreso traen `gradingMode` opcional. `validateDetails` superaba el tope de complejidad y separó `validateFeedback`; su entrada de la línea base se quitó.
- **Web:** el resultado del estudiante, «Devoluciones nuevas» y Mi progreso muestran «Sin nota».
- **Documentación:** especificación §8, `engineering/grading/README.md` y `progress.md`.

### Decisión a confirmar

Publicar sin nota exige una devolución escrita. No lo decidió el usuario: sin nota ni devolución, la publicación no le diría nada al estudiante. Se señala en el pull request.

### Límites

- La mesa de corrección todavía no ofrece publicar sin nota: es la 7d.
- Rectificar no aplica a una devolución sin nota, porque exige una nota con motivo.

## Parte 7a.3a · «Cómo se corrige» y verdadero o falso en el editor

Rama `claude/rediseno-actividades-editor-correccion`, apilada sobre la 7a.2. Tarea TASK-004. El pedido «seguí con la 7a.3» se partió en tres, porque el editor actual tiene 843 líneas y 17 archivos de prueba dependen de sus textos:

- 7a.3a: lo funcional en el editor actual;
- 7a.3b: el diseño nuevo de «Crear a mano»;
- 7a.4: el de «Crear con Foxy».

### Qué se hizo

- **«Cómo se corrige»:**
  - la pestaña «Rúbrica» pasa a llamarse «Corrección» y tiene el selector con los textos de la maqueta;
  - una actividad nueva arranca con rúbrica, como en la maqueta;
  - la rúbrica se exige y se envía sólo con rúbrica;
  - con la actividad iniciada, el modo se cambia con el comando `gradingMode` hasta la primera entrega.
- **Verdadero o falso:** «Agregar verdadero o falso» crea una selección simple con esas dos opciones.
- **Guardado explícito (AT-22):** ya lo era; el editor no autoguarda.
- **Tamaño:** el índice de preguntas pasó a `QuestionsWorkspace`. El editor quedó en 826 líneas y bajó su tope.
- **Pruebas:** cuatro pruebas que abrían «Rúbrica» ahora abren «Corrección» y eligen «Con rúbrica». Un fixture de borrador con rúbrica declara su modo.

### Defecto encontrado y corregido

Con una actividad que no trae `gradingMode`, el editor comparaba contra `undefined` y mandaba el comando aunque no hubiera cambio. Lo mostró `frontend-authoring-cases`. Ahora compara contra el valor por defecto de la API, con nota.

### Límites

- No hay una prueba de navegador que elija «Sin nota» de punta a punta. El modo está cubierto por las unitarias del borrador y por las pruebas de base de la 7a.1.
- La mesa de corrección todavía no publica sin nota: es la 7d.

## Parte 7a.3b · «Crear a mano» con el diseño nuevo

Rama `claude/rediseno-actividades-crear-a-mano`, apilada sobre la 7a.3a. Tarea TASK-005.

### Qué se hizo

- **«Nueva actividad»:** «Crear actividad» abre un diálogo con «Crear con Foxy» y «Crear a mano», como en la maqueta. También lo abren el Plan, la biblioteca e Inicio. Antes, esos lugares abrían el editor directo y la elección de Foxy estaba dentro del editor.
  - Desde el Plan, los dos caminos conservan el tema: Foxy lo recibe preseleccionado y no genera hasta que se pida.
  - «Crear con Foxy» abre la propuesta de Foxy actual hasta la 7a.4.
- **El editor, en dos pasos:**
  - «La actividad»: tipo, temas, consigna, preguntas, materiales y comentario docente.
  - «Corrección y entrega»: «Cómo se corrige», la rúbrica, el plazo y un resumen («Antes de publicar») con la vista previa.
  - Desaparece el paso «Revisión». La vista previa pasa a un diálogo que separa lo que ve el grupo de la clave docente.
- **Reglas que no cambian:** tipo, temas, título, objetivo y consignas siguen siendo obligatorios para avanzar, y las preguntas inválidas abren la primera con problema. La rúbrica se pide al publicar, no al avanzar, porque vive en el segundo paso. Guardar sigue siendo explícito en los dos pasos (AT-22) y publicar pide confirmación.
- **Fuera de la isla:** el editor se dibuja en un lugar del aula que está fuera de la isla del tema anterior, con su hoja `crear.css`. Mientras está abierto, la sección de Actividades cede su título.
- **Código retirado:** `use-generation-request.ts`, que sólo usaba el editor anterior para elegir Foxy dentro de él.
- **Tamaño:** el editor quedó en 226 líneas y salió de la línea base. `Activities.tsx` y `ClassroomWorkspace.tsx` bajaron sus topes.

### Pruebas

- Nueva: `tests/rediseno-actividades-crear-a-mano.test.mjs`.
- El renderizador de prueba expande las piezas sin estado nuevas, y busca los botones de los diálogos y paneles del rediseño también en su pie.
- Se actualizaron las pruebas que recorrían los pasos «Alcance», «Contenido» y «Revisión», las que elegían el método dentro del editor y las de navegador que creaban a mano.

### Límites

- La propuesta de Foxy todavía tenía su diseño anterior: lo cambia la 7a.4.
- El encabezado y las pestañas del aula siguen ocultos mientras se edita, igual que antes.

## Parte 7a.4 · «Crear con Foxy» con el diseño nuevo

Rama `claude/rediseno-actividades-crear-con-foxy`, apilada sobre la 7a.3b. Tarea TASK-006.

### Qué se hizo

- **Dos pasos a la vista:** «Pedido a Foxy» y «Revisá la propuesta», con la misma cabecera, el mismo recorrido y el mismo pie que «Crear a mano».
  - El pedido agrupa en tarjetas el alcance, el tipo, «Tu idea para Foxy», el material y nivel, las fuentes y la extensión.
  - Mientras Foxy trabaja se ve a Foxy pensando junto al progreso real.
- **La revisión:**
  - un aviso dice cuántos materiales leyó Foxy, contados desde la evidencia de la propuesta;
  - la consigna, las preguntas y la rúbrica se editan en una tarjeta;
  - las fuentes de cada ítem y la vista del estudiante siguen a un botón antes de usarla (AT-9).
- **El pie:** «Generaciones recientes» y «Actualizar fuentes y generaciones» quedan en el pie, junto a «Usar propuesta revisada como borrador».
- **Ventanas:** usan el diálogo del rediseño (historial, lectura de fuentes, información faltante, fuentes por ítem, vista del estudiante y salir).
- **Reglas que no cambian:**
  - la propuesta desactualizada no se puede usar;
  - regenerar tras un resultado incierto pide confirmar el posible cargo;
  - reemplazar ediciones pide confirmación;
  - la generación sólo empieza con «Generar propuesta».

### Pruebas

- Nueva: `tests/rediseno-actividades-crear-con-foxy.test.mjs`.
- Se ajustaron dos pruebas que reconocían el diálogo anterior o la clase exacta de la sección de ajustes.

### Límites

- «Material y nivel» y «Extensión» conservan sus campos y textos actuales. La maqueta tiene menos campos, pero quitarlos cambiaría lo que se le pide a Foxy.
- El aviso de que Foxy terminó fuera de la pantalla (AT-8) no entra en este corte.

## Parte 7b · Lista de actividades y vista con consigna y entregas

Rama `claude/rediseno-actividades-ver`, apilada sobre la 7a.4. Tarea TASK-007.

### Qué se hizo

- **La lista:**
  - se dibuja fuera de la isla del tema anterior, con su hoja `actividades.css`;
  - el docente filtra por compartidas, borradores privados y retiradas, con la cantidad de cada una;
  - cada fila muestra el tipo, el cierre, las entregas y el estado. El docente ve «Sólo vos · Borrador», «Retirada», «N sin corregir» o «Compartida»; el estudiante, su situación.
- **La vista de una actividad:**
  - cabecera con estado, título, fecha y las acciones vigentes;
  - pestañas «Consigna» y «Entregas» (el estudiante ve «Mis intentos»), que reemplazan al botón «Ver entregas» / «Ver la consigna» del pie anterior.
- **La consigna:**
  - muestra «Para qué lo hacemos», «Tu desafío» y el material de la actividad;
  - al costado, «Qué se va a valorar» según cómo se corrige (rúbrica, nota o sin nota) y el plazo;
  - las referencias de respuesta de las preguntas siguen visibles sólo para el docente.
- **Las entregas:** el semáforo de tres niveles (con devolución, por corregir, sin entregar), los filtros vigentes y «En camino».
- **La dirección:** sigue a la actividad abierta (`/aulas/<id>/actividades/<actividad>`), y atrás y adelante la abren o la cierran. Las actividades abiertas adentro del aula no vuelven a pasar por la comprobación de acceso de la agenda.

### Pruebas

- Nueva: `tests/rediseno-actividades-ver.test.mjs`.
- Se ajustaron:
  - las pruebas que reconocían la estructura, los tonos o las clases anteriores de la lista y del historial;
  - las pruebas de navegador que tocaban «Ver entregas», que ahora usan la pestaña «Entregas».

### Límites

- Resolver como estudiante (7c), consultar un intento y corregir (7d) siguen en la isla con su estilo anterior.
- Los estilos anteriores de la lista quedan sin uso y se retiran en 7e.

## Parte 7c · Resolver como estudiante con el diseño nuevo

Rama `claude/rediseno-actividades-resolver`, apilada sobre la 7b. Tarea TASK-008.

### Qué se hizo

- **La pantalla de trabajo:**
  - se dibuja fuera de la isla del tema anterior, con su hoja `resolver.css`;
  - tiene una barra con volver, el título, el aula y las herramientas: consigna y criterios, materiales, actualizar;
  - antes de empezar, la consigna y el contexto quedan uno al lado del otro.
- **Trabajo práctico:** una zona para subir archivos, la lista de archivos con su estado y la respuesta escrita.
- **Cuestionario:** la navegación por preguntas marca las respondidas y la actual. Las opciones se resaltan al elegirlas y el texto para desarrollar usa el campo del rediseño.
- **Pie de trabajo:** el estado del guardado y las acciones quedan fijos abajo mientras se trabaja.
- **Diálogos:** usan el del rediseño la revisión antes de entregar, la respuesta escrita, «Ver lo que entregué», la consigna, los materiales y la salida con cambios sin guardar.
- **Comprobante:** confirma la entrega con la hora de recepción, el contenido y si llegó a tiempo.
- **Lo que no cambia:**
  - el guardado explícito y la transferencia entre pestañas;
  - el límite de caracteres;
  - la confirmación de entrega incompleta;
  - la hora del servidor como referencia del plazo.
- Se retiró `Participation.module.css`, que quedó sin uso.

### Pruebas

- Nueva: `tests/rediseno-actividades-resolver.test.mjs`.
- Se ajustaron las pruebas que reconocían el diálogo anterior o la marca exacta del botón «Comenzar».
- En el navegador, tres pruebas buscaban el diálogo anterior: el botón «Cerrar diálogo» y la confirmación dentro de la región. Ahora cierran con «Cerrar» y confirman desde el pie del diálogo.

### Resultados

- Suite rápida: 3596 pruebas pasan y ninguna falla; `tsc` sin errores.
- Navegador: pasan las 12 pruebas, entre ellas participación, trabajo práctico, cuestionario y su recuperación, plazos, consulta, historial, vista previa, brujula-browser, brujula-complete-browser, publicación y corrección.

### Límites

- Consultar un intento ya entregado y corregir siguen en la isla hasta 7d.
- «Habilitar primera entrega», del docente, se pasa al diseño nuevo en 7d.

## Parte 7d · Corregir con la rúbrica por niveles y publicar sin nota

Rama `claude/rediseno-actividades-corregir`, apilada sobre la 7c. Tarea TASK-009.

### Qué se hizo

- **Fuera de la isla:** la corrección y el intento consultado se abren en el lugar de la actividad, con el marco del rediseño. Se retiró `ActivityScreen`, que quedó sin uso.
- **Rúbrica por niveles (AT-13):**
  - cada criterio se califica Logrado, En proceso o Inicial;
  - se guardan como 10, 6,5 y 3 en `rubricMarks`, sin cambiar el contrato;
  - un puntaje anterior que no coincide con un nivel se muestra como número, con el aviso de que se reemplaza al elegir un nivel;
  - la rúbrica publicada muestra el nombre del nivel junto al puntaje.
- **Nota final:** sigue de 0 a 10 (AT-14), y la sugerencia ponderada sólo se aplica con «Usar nota sugerida».
- **Sin nota (AT-12):**
  - la corrección es sólo la devolución: no hay rúbrica, nota ni pestañas, y la devolución general deja de ser opcional;
  - al guardar no se manda nota, rúbrica ni nota a mano, como exige la API de 7a.2;
  - «Publicar devolución» se habilita con la devolución guardada;
  - la confirmación muestra «Sin nota» y aclara que no cuenta para promedios.
- **Lo que no cambia:** publicar pide confirmación, y una nota publicada se corrige con motivo y no se despublica (AT-15). La propuesta de corrección con IA queda como estaba, salvo en las actividades sin nota, donde no se ofrece; la corrección a pedido es el corte 14.
- **Diálogos:** usan el del rediseño la consigna, la confirmación de publicación, los cambios sin guardar, «Confirmar nuevo intento», «Habilitar primera entrega» y las respuestas del resultado publicado.
- Hoja nueva: `features/grading/styles/rediseno/corregir.css`.

### Pruebas

- Nueva: `tests/rediseno-actividades-corregir.test.mjs`.
- Se ajustaron:
  - las pruebas que reconocían el diálogo anterior por su nombre;
  - la del widget de rúbrica;
  - las de navegador que llenaban puntajes a mano: ahora eligen niveles, y la nota sugerida pasa de 6,80 a 8,60.

### Resultados

- Suite rápida: 3600 pruebas pasan y ninguna falla; `tsc` sin errores.
- Navegador: pasan las 9 pruebas: brujula-browser, brujula-complete-browser, corrección, publicación (cuestionario y trabajo práctico), historial y las tres de correcciones publicadas.

### Límites

- La biblioteca, los diálogos del aula y la isla en sí se retiran en 7e.

## Parte 7e · Retirar la isla, ClassroomWorkspace y los estilos sin uso

Rama `claude/rediseno-actividades-isla`, apilada sobre la 7d. Tarea TASK-010. Cierra el corte 7.

### Qué se hizo

- **Sin isla:** el aula ya no reproduce `#foxmind-product` ni `#classroom-main` para el contenido de las pestañas. Todo lo de cada pestaña usa la capa `.fmr`.
- **`ClassroomWorkspace` pasa a llamarse `Aula`.** `ClassroomsApp` deja de armar las clases de la isla.
- **Actividades sin portal:** la lista, la vista, el editor, la pantalla para resolver y la corrección se dibujan directamente en el lugar de Actividades. Ya no hacen falta `editorHost`, `inHost` ni `enLugar`.
- **Al diálogo y los botones del rediseño pasan:**
  - el lector de un material del plan, que ahora es el mismo `LectorMaterial` de la Biblioteca nueva;
  - subir un material, con su elección de archivo o apunte;
  - el registro de un estudiante desde Historial o Progreso, y su recorrido;
  - invitar estudiantes y las confirmaciones del aula;
  - «Preparar otra actividad», «Publicar actividad» y «Retirar actividad».
- **Estilos retirados:**
  - `activity-session.module.css`;
  - `expedition-room`, `expedition-library`, `expedition-settings` y `expedition-activities`, que sólo alcanzaban el interior de la isla;
  - las reglas de `crear.css` y `aula.css` que preparaban la isla.

### Pruebas

- Nueva: `tests/rediseno-actividades-isla.test.mjs`.
- Se retiró `tests/expedition-activities.test.mjs`, que sólo revisaba la hoja retirada, y las pruebas de hoja de `expedition-library` y `expedition-classrooms`.
- Se ajustaron:
  - las pruebas que comprobaban el orden respecto de la isla: ahora comprueban que la isla no existe;
  - las que buscaban el portal de Actividades;
  - las que reconocían el diálogo anterior o el lector anterior por su nombre;
  - la prueba de navegador de la cabecera, que ahora comprueba que el aula no tiene isla.
- En el navegador, dos pruebas dependían de la isla y se ajustaron:
  - `p5-integration` esperaba el título oculto de la sección; ahora espera la lista de Historial. También cierra el diálogo de invitar con el «Cerrar» del pie, porque el diálogo del rediseño suma su propio botón para cerrar;
  - `student-summary-scroll` esperaba la sección con `data-classroom-tab`; ahora espera que la pestaña elegida quede marcada.

### Resultados

- Suite rápida: 3600 pruebas pasan y ninguna falla; `tsc` sin errores; la revisión de límites del frontend pasa.
- Navegador: pasan las 15 pruebas. Son las de cabecera, direcciones y colección del aula, p5-integration, la biblioteca, student-summary-scroll, progreso, historial, participación, trabajo práctico, brujula-browser y brujula-complete-browser, corrección, publicación y correcciones publicadas. Las dos que dependían de la isla pasan después del ajuste.
- Con esta parte termina el corte 7. El corte 8 necesita su propia autorización.

### Límites

- `MaterialCatalog` y `MaterialReader` siguen en el código, pero el aula no los usa. Retirarlos, junto con otras reglas anteriores ancladas en `#classroom-main`, queda para una limpieza aparte.
- Mis aulas conserva `<main id="classroom-main">`, así que las reglas anteriores que sólo dependen de ese id se revisan en esa limpieza.
