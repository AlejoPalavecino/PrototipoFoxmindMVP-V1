# Feature: Campos, herramientas, temas y estilo de los esquemas

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Pedido del usuario del 2026-12-22, en cinco puntos. Sin cambios de contratos ni datos. Commit y push a main autorizados el mismo día, si pasa la suite completa.

## Especificacion

- **REQ-001:** Un desplegable con un texto largo queda dentro de su campo y termina en «…», sin tapar el de al lado. Una unidad cuyo nombre ya dice «Unidad 3» no repite el número.
- **REQ-002:** Los campos de texto de varias líneas crecen con lo escrito, sin manija. Vacíos conservan su alto. El redactor del chat conserva su tope de 180 px.
- **REQ-003:** Cada herramienta muestra su ícono y su color en el menú Herramientas y en la bienvenida, en ambos roles.
- **REQ-004:** Al elegir temas en una herramienta, se ven agrupados por unidad, en columnas iguales, con «Elegir todos» por unidad.
- **REQ-005:** Los esquemas tienen un dibujo propio de FoxMind en Explorar, «Ponete a prueba», Presentar, imagen descargada y PDF: el sendero une las partes y el color dice qué es cada una. Con sólo esquemas habilitados, la herramienta docente se llama «Crear un esquema».

Se excluye: habilitar las visuales docentes en `.env`, cambiar las instrucciones de generación y el PNG que guarda el servidor.

## Diseno tecnico

Todo vive en `apps/shared-ui`. La superposición era la columna implícita de `.fmr-campo`, que se estiraba al texto (727 px en un campo de 312). Los campos usan `field-sizing: content` con un alto mínimo según `rows`. Los temas llevan un `grupo` opcional y los dibuja `ListaTemas`.

## Tasks

### TASK-001 — Campos, herramientas y temas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004
- **Verification:** tests/herramientas-campos-temas.test.mjs
- **Acceptance:** REQ-001 a REQ-004 en docente y estudiante.
- **Scope:** ["apps/shared-ui/rediseno/asistente.css", "apps/shared-ui/rediseno/capas.tsx", "apps/shared-ui/rediseno/chat-herramienta.tsx", "apps/shared-ui/rediseno/chat.css", "apps/shared-ui/rediseno/chat.tsx", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/rediseno/ficha-icono.tsx", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/lista-temas.tsx", "apps/shared-ui/rediseno/resolver.css", "apps/shared-ui/rediseno/texto.ts", "apps/web/src/application/workflows/activity-session/ActivityCurriculum.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx", "apps/web/src/features/activity-authoring/styles/rediseno/crear.css", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/web/src/features/communication/styles/rediseno/muro.css", "apps/web/src/features/curriculum/plan/PlanRecorrido.tsx", "apps/web/src/features/foxy/context/foxy-fuentes.tsx", "apps/web/src/features/foxy/index.ts", "apps/web/src/features/foxy/styles/rediseno/foxy.css", "apps/web/src/features/foxy/tools/foxy-ventana.tsx", "apps/web/src/features/foxy/tools/temas-plan.ts", "apps/web/src/features/foxy/tools/use-temas-borrador.ts", "apps/web/src/features/foxy/workspace/foxy-collections.test.mjs", "apps/web/src/features/foxy/workspace/foxy-workspace-start.test.mjs", "apps/web/src/features/foxy/workspace/foxy-workspace.tsx", "apps/web/src/features/grading/styles/rediseno/corregir.css", "apps/web/src/features/materials/catalog/biblioteca.ts", "apps/web/src/features/materials/publishing/MaterialForm.tsx", "apps/web/src/features/study/practice/exam-planning/StudyExamPlanner.tsx", "apps/web/src/features/study/practice/exam-planning/study-exam-setup.tsx", "apps/web/src/features/study/styles/rediseno/carpeta.css", "apps/web/src/features/study/styles/rediseno/practica.css", "apps/web/src/features/study/tools/study-tool-window.tsx", "apps/web/src/features/study/tools/temas-carpeta.ts", "apps/web/src/features/study/ui/study-material-editor.tsx", "apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/features/study/workspace/study-carpeta.tsx", "scripts/frontend-size-baseline.json", "tests/foxy-exact-visual-topics.test.mjs", "tests/herramientas-campos-temas.test.mjs", "tests/study-exact-repaso.test.mjs", "tests/study-workbench-ui.test.mjs"]
- **Evidence:** {"command":"node --test tests/herramientas-campos-temas.test.mjs; node tests/helpers/rediseno/verificar.mjs","result":"prueba en verde (11 entre las dos tareas); galer\u00eda 273 de 273; 194 archivos relacionados con 1435 pruebas y 0 fallas","candidate":"sha256:98274640c8d2972bc22d402f5d816d363725ae2dfe4ec1ee3ebb5fb4038ac5e7"}
- **Blocker:** none

### TASK-002 — Estilo de los esquemas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/esquemas-estilo.test.mjs
- **Acceptance:** los siete tipos con el dibujo nuevo a 390 y 1366 px, sin desborde ni cajas encimadas.
- **Scope:** ["apps/shared-ui/diagram-export.ts", "apps/shared-ui/diagram-figure.ts", "apps/shared-ui/diagram-paper-svg.ts", "apps/shared-ui/foxmind-assets.ts", "apps/shared-ui/rediseno/esquema-figuras.tsx", "apps/shared-ui/rediseno/esquemas.css", "apps/web/src/features/foxy/tools/foxy-tool-groups.ts", "apps/web/src/features/foxy/visuals/foxy-visual-workspace.tsx", "tests/esquemas-estilo.test.mjs"]
- **Evidence:** {"command":"node --test tests/esquemas-estilo.test.mjs; node tests/helpers/rediseno/verificar.mjs","result":"prueba en verde (11 entre las dos tareas); galer\u00eda 273 de 273; 194 archivos relacionados con 1435 pruebas y 0 fallas","candidate":"sha256:4049ce70e1b6c73a4f2ae403746a1557220735ec9c6d1d609bc36fd620071f1d"}
- **Blocker:** none
