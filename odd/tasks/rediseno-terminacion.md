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
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-foxy-cascara.test.mjs
- **Scope:** ["apps/web/src/screens/foxy-screen.tsx"]
- **Acceptance:** Foxy no renderiza `fm3d-theme`; títulos en Bricolage; la conversación, las tarjetas y los estados conservan su comportamiento.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "PR #160 (Foxy fuera del tema anterior) y #163; pruebas rediseno-foxy-* en verde; CI de los PR en verde; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores.", "candidate": "sha256:212352fc3ab776ab0beff3044a5d27907f77c2929b1276dac620a6e012454823"}
- **Blocker:** none

### TASK-002 — Islas: carpeta de Mi estudio con el diseño nuevo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002
- **Verification:** tests/rediseno-estudio-carpeta.test.mjs
- **Scope:** ["apps/web/src/screens/study-screen.tsx"]
- **Acceptance:** La carpeta no renderiza `fm3d-theme`; el error de cupo no habla en dólares; «Organizar mi repaso» con el diseño nuevo; el riel del asistente deja avanzar a pasos habilitados.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "PR #164: carpeta sin puente de estilos ni Dialog anterior, guardas en rediseno-estudio-carpeta (RED previo), «clic afuera» con RED→GREEN en rediseno-components, revisión visual con capturas estáticas en Chromium a 1280 y 390 px; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores. Límite: sin app real (Docker apagado).", "candidate": "sha256:2166a3a47bb615e673162149b657f0b5ab9d0c5f18b2d0bf61bcef7375f59b21"}
- **Blocker:** none

### TASK-003 — Islas: avisos de Inicio con el diseño nuevo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-inicio-docente.test.mjs
- **Scope:** ["apps/web/src/screens/home-screen.tsx"]
- **Acceptance:** Inicio no renderiza `fm3d-theme` y los avisos conservan sus reglas.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "PR #158: Inicio sin envoltorio del tema anterior, avisos y selector de aula con componentes del rediseño; CI del PR en verde; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores.", "candidate": "sha256:05f3ae50b46bc9212bec4a53a04a495e0f5407d44846885a5f9ee2335bd8eaae"}
- **Blocker:** none

### TASK-004 — Retiro de lo que las islas dejan sin uso, Fredoka incluida
- **State:** DONE
- **Depends on:** TASK-001, TASK-002, TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-cierre.test.mjs
- **Scope:** ["apps/web/src/application/shell/styles/product.css"]
- **Acceptance:** Ninguna hoja, variable, imagen o fuente retirada tiene consumidores; una prueba impide que vuelva `fm3d-theme` a las pantallas.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "Rama claude/rediseno-term-retiro: 27 hojas retiradas, reglas vivas en hojas heredado-* del rediseño, Fredoka y variables --fm-/--xp- fuera; guarda tests/rediseno-retiro-tema.test.mjs con RED previo y 12/12 GREEN; estilos computados de 5 escenas a 1280 y 390 px sin diferencias; docs check 0 issues; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores.", "candidate": "sha256:92193625ee7f54ab97e218c76f96dcd7652d89dc793dcaf0b9023ffa08ae1a37"}
- **Blocker:** none

### TASK-005 — Fidelidad: Agenda, tablas y «Volver a Foxy»
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-agenda-evento.test.mjs, tests/rediseno-agenda-browser.test.mjs, tests/brujula-material-agenda-browser.test.mjs
- **Scope:** ["apps/web/src/features/agenda/rediseno/CamposEvento.tsx", "apps/web/src/features/agenda/rediseno/EditorEvento.tsx", "apps/web/src/features/agenda/rediseno/modelo.ts", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/shared-ui/rediseno/capas.tsx"]
- **Acceptance:** El editor resume la repetición en una frase y usa los selectores del rediseño; las tablas no tienen líneas entre filas; una actividad abierta desde Foxy ofrece volver a la conversación.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "Agenda en PR #157 (rediseno-agenda-evento 22/22 con RED previo); tablas sin rayas en PR #161 (RED en 6 reglas → GREEN, Chromium sin bordes entre filas); «Volver a Foxy» en PR #163 (4 pruebas de rutas con RED, origen validado en forma canónica); suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores.", "candidate": "sha256:574bef11721a4b0abab6293cfc0ba6380988a7367e45ff345de1e55a87ef5ba7"}
- **Blocker:** none

### TASK-006 — Corregir como la maqueta
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Scope:** ["apps/web/src/features/grading/editing/GradingEditor.tsx"]
- **Acceptance:** Textos «Guardar borrador» y «Publicar devolución»; la devolución debajo de la entrega; las reglas de privacidad, confirmación y conflicto siguen probadas.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "PR #159: «Guardar borrador» y «Publicar devolución», devolución debajo de la entrega, sin pestañas; CI del PR en verde; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores.", "candidate": "sha256:2e2c8f732d37bf5ec794ba8b6088e6e6dad857c80e890361a730c79fb6540b07"}
- **Blocker:** none

### TASK-007 — Estados sin dibujo (AT-23)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Scope:** ["apps/web/src/features/grading/editing/GradingEditor.tsx"]
- **Acceptance:** Los cinco estados se muestran con componentes del rediseño y una prueba por estado.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "PR #159: EstadoVista en shared-ui y en las vistas de intento, historial, progreso y corrección; CI del PR en verde; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores.", "candidate": "sha256:2e2c8f732d37bf5ec794ba8b6088e6e6dad857c80e890361a730c79fb6540b07"}
- **Blocker:** none

### TASK-008 — Tarjetas de Foxy, retiro en Biblioteca y PDF con hoja FoxMind
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-005, REQ-006
- **Verification:** tests/rediseno-foxy-cascara.test.mjs
- **Scope:** ["apps/web/src/screens/foxy-screen.tsx"]
- **Acceptance:** PDF, Word y «Convertir en actividad» desde las tarjetas; retirar material con permisos vigentes; el PDF de Biblioteca con la hoja FoxMind.
- **Evidence:** {"command": "node --test (pruebas de la tarea); tsc apps/web y apps/api; scripts/suite-completa.sh retiro2 (run-complete-suite --group fast y el resto por archivo); CI de los PR", "result": "PR #163 (PDF, Word y «Convertir en actividad» en tarjetas, 3 pruebas con RED) y #162 (DO-3 foxy-pdf-v3 con etiquetas de accesibilidad, RED con tagged apagado; «Retirar» con «Deshacer»); CI de #162 en verde, incluidos los tests con base; suite combinada en claude/rediseno-term-retiro (bd59af27): fast 2388 pasan y 3 fallan sólo en Windows (rediseno-estudio-retiro, rutas C:\\C:\\), resto 282 archivos 1402/0; tsc web y api sin errores. Límite: PDF no pasado por validador externo.", "candidate": "sha256:212352fc3ab776ab0beff3044a5d27907f77c2929b1276dac620a6e012454823"}
- **Blocker:** none

### TASK-009 — Integración en main
- **State:** DONE
- **Depends on:** TASK-001, TASK-002, TASK-003, TASK-004, TASK-005, TASK-006, TASK-007, TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** scripts/run-complete-suite.mjs
- **Scope:** ["docs/engineering/study/README.md"]
- **Acceptance:** `main` contiene la pila y las ramas de este tablero; fast, owned-db y wrappers en verde; push a `main`; pull requests de la pila cerrados.
- **Evidence:** {"command": "gh workflow run issue2-ci.yml --ref claude/rediseno-integracion-main; git merge --no-ff origin/claude/rediseno-term-retiro; tsc apps/web y apps/api; node scripts/check-documentation.mjs; git merge-base --is-ancestor", "result": "CI completo en verde sobre el ensayo 2cb504c2 (run 48934607575, 8 de 8 jobs: verify, complete-suite fast/critical/owned-services, integration-owned, full-suite owned-db/owned-browser/wrappers; ningún corte ERR_NETWORK_CHANGED). Merge 8110dc2f en main, con el mismo árbol que el ensayo (dcf988bc); push a main. tsc web y api sin errores; documentación con 0 problemas. Las puntas de #153 a #164 (salvo el ensayo #156) y de claude/rediseno-terminacion son ancestros de origin/main. PR #153 a #164 cerrados sin borrar ramas.", "candidate": "pendiente: taskboard.py fingerprint no está disponible en el contenedor de la nube; calcularlo en la copia de Windows"}
- **Blocker:** none
