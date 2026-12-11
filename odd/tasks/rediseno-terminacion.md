# Feature: Terminación del rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Cierre de lo que la revisión del 2026-12-11 encontró abierto tras los cortes 1–16 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md). El usuario lo pidió el 2026-12-11 («Terminá todo lo que haya quedado inconcluso para dejar cerrado este refactor del diseño») y eligió las piezas. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-11-root-rediseno-terminacion.md). Las reglas del mapa siguen vigentes: ante una contradicción entre la maqueta y la especificación se conserva la regla y se ajusta el diseño, y cada cambio de contrato va en su propia parte, con su migración aditiva.

## Especificacion

- **REQ-001:** Las islas del tema anterior pasan al diseño nuevo:
  - Foxy (`foxy-screen.tsx`), la carpeta de Mi estudio (`study-screen.tsx`) y los avisos de Inicio (`home-screen.tsx`) dejan de envolver contenido en `#foxmind-product.fm3d-theme`;
  - sus títulos usan Bricolage Grotesque y sus colores, las variables del rediseño;
  - después se retiran las hojas, reglas, variables, imágenes y la fuente Fredoka que queden sin consumidores, comprobado con búsquedas.
- **REQ-002:** Ajustes de fidelidad elegidos por el usuario:
  - Agenda: el editor muestra la frase que resume la repetición, y los selectores usan el componente del rediseño;
  - Mi estudio: el error de cupo no habla en dólares; el riel del asistente también deja avanzar a pasos ya habilitados; «Organizar mi repaso» con el diseño nuevo;
  - las tablas separan filas con espacio y no con líneas;
  - una actividad abierta desde Foxy ofrece «Volver a Foxy».
- **REQ-003:** Corregir como la maqueta: «Guardar borrador» y «Publicar devolución», y la devolución debajo de la entrega en lugar de una pestaña lateral. Se conservan las reglas de la corrección: privada hasta publicar, confirmación al publicar y conflicto de revisión.
- **REQ-004:** Los estados que la maqueta no dibuja (AT-23) con el lenguaje nuevo: plazo cerrado, reentrega habilitada, sólo consulta, aula archivada y ausentes.
- **REQ-005:** Las tarjetas de Foxy ofrecen PDF, Word y «Convertir en actividad», y Biblioteca permite retirar un material. Cada acción respeta los permisos vigentes.
- **REQ-006:** El PDF publicado en Biblioteca (DO-3) sale con la hoja FoxMind.
- **REQ-007:** Integración en `main`: la punta de la pila se integra, se resuelve el conflicto de `docs/engineering/study/README.md`, las suites pasan, se hace push a `main` y se cierran los pull requests de la pila. Sin despliegue.

## Diseno tecnico

- `Verification` y `Scope` de cada tarea son provisionales: se completan con los archivos reales al empezarla.

- Una rama y un pull request por tarea, desde `claude/rediseno-terminacion`. Las tareas sin archivos compartidos pueden avanzar en paralelo en worktrees propios.
- Cada tarea: reproducción o lectura de la maqueta, prueba en rojo, cambio, suite rápida y lo que corresponda de navegador.
- La integración en `main` (TASK-009) va al final, sobre la suma de todas las ramas.

### TASK-001 — Islas: Foxy con el diseño nuevo
- **State:** PLANNED
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-foxy-cascara.test.mjs
- **Scope:** ["apps/web/src/screens/foxy-screen.tsx"]
- **Acceptance:** Foxy no renderiza `fm3d-theme`; títulos en Bricolage; la conversación, las tarjetas y los estados conservan su comportamiento.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-002 — Islas: carpeta de Mi estudio con el diseño nuevo
- **State:** PLANNED
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002
- **Verification:** tests/rediseno-estudio-carpeta.test.mjs
- **Scope:** ["apps/web/src/screens/study-screen.tsx"]
- **Acceptance:** La carpeta no renderiza `fm3d-theme`; el error de cupo no habla en dólares; «Organizar mi repaso» con el diseño nuevo; el riel del asistente deja avanzar a pasos habilitados.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-003 — Islas: avisos de Inicio con el diseño nuevo
- **State:** PLANNED
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-inicio-docente.test.mjs
- **Scope:** ["apps/web/src/screens/home-screen.tsx"]
- **Acceptance:** Inicio no renderiza `fm3d-theme` y los avisos conservan sus reglas.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-004 — Retiro de lo que las islas dejan sin uso, Fredoka incluida
- **State:** PLANNED
- **Depends on:** TASK-001, TASK-002, TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-cierre.test.mjs
- **Scope:** ["apps/web/src/application/shell/styles/product.css"]
- **Acceptance:** Ninguna hoja, variable, imagen o fuente retirada tiene consumidores; una prueba impide que vuelva `fm3d-theme` a las pantallas.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-005 — Fidelidad: Agenda, tablas y «Volver a Foxy»
- **State:** IN_PROGRESS
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-agenda-evento.test.mjs, tests/rediseno-agenda-browser.test.mjs, tests/brujula-material-agenda-browser.test.mjs
- **Scope:** ["apps/web/src/features/agenda/rediseno/CamposEvento.tsx", "apps/web/src/features/agenda/rediseno/EditorEvento.tsx", "apps/web/src/features/agenda/rediseno/modelo.ts", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/shared-ui/rediseno/capas.tsx"]
- **Acceptance:** El editor resume la repetición en una frase y usa los selectores del rediseño; las tablas no tienen líneas entre filas; una actividad abierta desde Foxy ofrece volver a la conversación.
- **Evidence:** parte Agenda (frase de la serie y desplegables): rediseno-agenda-evento 22/22 con RED previo; tsc web sin errores; fast 2368 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro), resto 1394/0. Faltan tablas y «Volver a Foxy».
- **Blocker:** none

### TASK-006 — Corregir como la maqueta
- **State:** PLANNED
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Scope:** ["apps/web/src/features/grading/editing/GradingEditor.tsx"]
- **Acceptance:** Textos «Guardar borrador» y «Publicar devolución»; la devolución debajo de la entrega; las reglas de privacidad, confirmación y conflicto siguen probadas.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-007 — Estados sin dibujo (AT-23)
- **State:** PLANNED
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Scope:** ["apps/web/src/features/grading/editing/GradingEditor.tsx"]
- **Acceptance:** Los cinco estados se muestran con componentes del rediseño y una prueba por estado.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-008 — Tarjetas de Foxy, retiro en Biblioteca y PDF con hoja FoxMind
- **State:** PLANNED
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-005, REQ-006
- **Verification:** tests/rediseno-foxy-cascara.test.mjs
- **Scope:** ["apps/web/src/screens/foxy-screen.tsx"]
- **Acceptance:** PDF, Word y «Convertir en actividad» desde las tarjetas; retirar material con permisos vigentes; el PDF de Biblioteca con la hoja FoxMind.
- **Evidence:** pendiente
- **Blocker:** none

### TASK-009 — Integración en main
- **State:** PLANNED
- **Depends on:** TASK-001, TASK-002, TASK-003, TASK-004, TASK-005, TASK-006, TASK-007, TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** scripts/run-complete-suite.mjs
- **Scope:** ["docs/engineering/study/README.md"]
- **Acceptance:** `main` contiene la pila y las ramas de este tablero; fast, owned-db y wrappers en verde; push a `main`; pull requests de la pila cerrados.
- **Evidence:** pendiente
- **Blocker:** none
