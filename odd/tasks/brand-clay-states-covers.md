# Feature: Estados y portadas clay

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Decisión del usuario del 2026-12-05: llevar a clay los estados vacíos y las portadas de aula. Elección: regenerar «vacío» y «no disponible» (la utilería lila sale de la paleta), usar `foxy-exito` de la guía para «éxito», y regenerar las 7 portadas como objetos clay sin Foxy y con la paleta de marca. Rama y PR nuevos desde main. No autoriza commits, push ni despliegue sin pedido explícito.

## Especificacion

- **REQ-001:** Los estados `states/empty`, `states/success` y `states/unavailable` muestran al Foxy clay oficial con utilería en colores de marca (sin lila), con fondo transparente, a 160, 320 y 640 px.
- **REQ-002:** Las portadas `covers/literature`, `math`, `biology`, `society`, `science`, `creative` y `general` son escenas clay sin Foxy, con el objeto de cada materia y la paleta de marca (crema, naranja, lago, pino, sol), a 320×213, 640×427 y 1200×800.
- **REQ-003:** Las rutas, tamaños y claves del catálogo no cambian, así que ningún consumidor se toca.
- **REQ-004:** La guía de marca documenta los prompts y deja de listar estados y portadas como ilustración plana en retiro.

Se excluyen: íconos y SVG; portadas que suba el docente; otras ilustraciones del catálogo (`hero/*`, `scenes/*`).

## Diseno tecnico

- Generación en AI Studio con Nano Banana 2.1 a 4K, en un mismo chat con las referencias clay. Estados sobre fondo verde liso y recorte por croma con supresión del verde en los bordes; portadas en 3:2.
- Exportación con Pillow a WebP en las mismas rutas y tamaños actuales de `apps/web/public/foxmind-3d/`.
- `tests/brand-clay-states-covers.test.mjs` fija tamaños, transparencia de los estados y la ausencia del lila dominante de las versiones anteriores.

## Tasks

### TASK-001 — Generar y exportar estados y portadas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** tests/brand-clay-states-covers.test.mjs
- **Acceptance:** Las 10 imágenes nuevas existen en sus rutas y tamaños; los estados son transparentes; ninguna tiene el lila dominante anterior.
- **Scope:** ["tests/brand-clay-states-covers.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node runrest.mjs (executeFastFile sobre las 566 de fast + tests/brand-clay-states-covers.test.mjs)", "result": "567 archivos, 3447 pass, 0 fail; brand-clay-states-covers 3 pass (RED previo: empty-320 13.8 % de lila); app local 1440 y 390 px: portadas en tarjeta y selector, vacío transparente en Notificaciones", "candidate": "sha256:cf86550f60376d4f49028b8d3375d86c65bca9c5ebddd0fb882352e3cf4508ff"}
- **Blocker:** none

### TASK-002 — Documentar estados y portadas clay
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** lectura de docs/design/README.md y de la guía de marca (fuera del repositorio)
- **Acceptance:** La guía de diseño describe estados y portadas clay y su prueba; la guía de marca ya no los lista como ilustración plana en retiro y guarda los prompts.
- **Scope:** ["docs/design/README.md", "docs/work-log/2026-12-05-root-brand-clay-states-covers.md"]
- **Evidence:** {"command": "lectura de docs/design/README.md (fila Ilustración), brand/README.md (sección 4) y brand/redes/prompts-foxy.md", "result": "guía de diseño describe estados y portadas clay y su prueba; guía de marca: fila en retiro acotada a hero/scenes, párrafo nuevo y sección de prompts «Estados y portadas de la app»", "candidate": "sha256:f0efb5eca50ddddf44b24f79e38a3ee551e00eafc85f7b345e4b97dd17417df0"}
- **Blocker:** none
