# Feature: Hallazgos de la auditoría del frontend (#169)

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-12-14 el usuario pidió resolver los hallazgos de la auditoría del frontend del 13 de diciembre: una issue (#169) y PRs asociadas de unas 400 líneas, encadenadas si pasan ese tope. Autorizó al agente a aplicar sus recomendaciones en las decisiones ambiguas. No concede merge, push a `main` ni despliegue.

## Especificacion

- **REQ-001:** H1. El escaneo de secretos corre también en push a `main`.
- **REQ-002:** H2. Sin recursos, dependencias ni arneses sin uso.
- **REQ-003:** H3. Ninguna feature hace HTTP desde su presentación.
- **REQ-004:** H4. Transporte HTTP común en `src/core` para Foxy y Mi estudio.
- **REQ-005:** H5. `FoxyResourceWorkspace` queda por debajo de 500 líneas.
- **REQ-006:** H6. `plural`, la fecha de renovación y el contador de espera en un solo lugar.
- **REQ-007:** H7. Aviso en línea compartido `Nota`.
- **REQ-008:** H8. Ninguna feature usa clases CSS de otra.
- **REQ-009:** H9. Sin `Dialog` viejo ni `window.confirm`.
- **REQ-010:** H10. Sin `fmr-btn` armado a mano.
- **REQ-011:** H11. Un solo texto por código de error de IA.
- **REQ-012:** H12. Piezas repetidas compartidas (mensajes, selector de contexto, segmentado, avatar, plazo, subida, tarjeta).
- **REQ-013:** H13. Agenda y avisos sin carpeta `rediseno` de componentes.
- **REQ-014:** H14. Catálogos de `shared-ui` sin nombres de temas retirados.
- **REQ-015:** H15. La guía documenta la convención de nombres.

El detalle de cada hallazgo está en la issue #169. Cada uno se resuelve sin cambiar el comportamiento, salvo los cambios visibles que la issue nombra (H7, H9 y H11), cada uno en su propia PR.

## Diseno

- Trabajo en un worktree propio, con ramas desde `origin/main`. Otra sesión trabaja en el backend (#166); H4 y H11 van al final y se revisan contra su avance.
- Las PRs sin dependencia salen de `main`; se encadenan sólo cuando una necesita a la otra o tocan las mismas líneas.
- Las listas de excepciones sólo se achican.

## Seguimiento Git

Issue #169. Las ramas son `claude/front-audit-NN-<tema>`. Cada tarea anota su PR y su base. TASK-005 va encima de TASK-004 porque los dos tocan las mismas líneas de `Notifications.tsx`. H11 (#178) va encima de H6 (#175) porque reusa su día de renovación. La cadena de `Nota` es #180 → #181 → #182 → #183. H9, H10, H8 y H12 van encima de #183 porque tocan los mismos archivos.

## Tasks

### TASK-001 — Registro, tablero y autorización
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** npm run docs:check
- **Acceptance:** AGENTS.md, tablero, registro y mapa documental al día.
- **Scope:** ["AGENTS.md", "docs/work-log/2026-12-14-root-frontend-audit-remediation.md", "docs/documentation-map.json"]
- **Evidence:** {"command": "taskboard.py check; docs:check", "result": "issue #169, PR #170 a #193 integrados en main en orden; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:df2606076d0234eeef3e93d6eab03e377f78e40623e739de62bca2723febd9a9"}
- **Blocker:** none

### TASK-002 — H1: escaneo de secretos en push a main
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/ci-local.test.mjs
- **Acceptance:** `secret-scan.yml` corre en pull requests y en push a `main`; la prueba falla sin el disparador.
- **Scope:** [".github/workflows/secret-scan.yml", "docs/engineering/testing/README.md", "tests/ci-local.test.mjs"]
- **Evidence:** {"command": "node --test tests/ci-local.test.mjs", "result": "RED sin el disparador; GREEN 6/6; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:bfcd3a4672a05e5af5a6fc2c946d4ea667c94c2671dc3033aa6e39549c1b1c43"}
- **Blocker:** none

### TASK-003 — H2: restos sin uso
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/p4-integration-controls.test.mjs; tests/classroom-visual-fixture.test.mjs; tests/brujula-wizard-parity.test.mjs; tsc; docs:check
- **Acceptance:** sin `public/entry-glass`, sin la nota pública de marca, sin las tres dependencias y sin los arneses rotos; las pruebas que usan los ayudantes conservados pasan.
- **Scope:** ["apps/shared-ui/foxmind-assets.ts", "docs/design/README.md", "docs/design/brand-assets.md", "package-lock.json", "package.json", "tests/p4-integration-controls.test.mjs"]
- **Evidence:** {"command": "node --test p4-integration-controls dependency-security classroom-visual-fixture brujula-wizard-parity; tsc; docs:check; lint:boundaries", "result": "22/22 y 9/9; tsc, docs y límites en verde; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:4c4dbffb3fc15e576954ddf232a2b22a5a939882a50675ee85d848ee27db8d0c"}
- **Blocker:** none

### TASK-004 — H3: sin HTTP en la presentación de ninguna feature
- **State:** DONE
- **Depends on:** none
- **Owner:** chuli_worker
- **Requirements:** REQ-003
- **Verification:** tests/frontend-boundaries.test.mjs y las pruebas de las features tocadas
- **Acceptance:** la regla marca un `fetch` en cualquier feature; las 18 llamadas pasan a la API de cada feature sin cambiar rutas, cuerpos ni señales.
- **Scope:** ["apps/web/src/features/classrooms/enrollment/InvitationBatchDialog.tsx", "apps/web/src/features/classrooms/enrollment/enrollment-api.ts", "apps/web/src/features/classrooms/members/ClassroomMembers.tsx", "apps/web/src/features/classrooms/members/members-api.ts", "apps/web/src/features/classrooms/settings/ClassroomSettings.tsx", "apps/web/src/features/classrooms/settings/settings-api.ts", "apps/web/src/features/communication/muro/MuroRediseno.tsx", "apps/web/src/features/communication/muro/muro-api.ts", "apps/web/src/features/curriculum/plan/RelacionarConTema.tsx", "apps/web/src/features/curriculum/plan/relate-api.ts", "apps/web/src/features/notifications/inbox/Notifications.tsx", "apps/web/src/features/notifications/inbox/notifications-api.ts", "apps/web/src/features/study/api/study-chat-preview.ts", "apps/web/src/features/study/ui/study-workspace.tsx", "docs/engineering/frontend/README.md", "scripts/check-frontend-architecture.mjs", "scripts/frontend-size-baseline.json", "tests/frontend-boundaries.test.mjs"]
- **Evidence:** {"command": "node --test frontend-boundaries y 81 archivos de las features tocadas; tsc; lint:boundaries; docs:check", "result": "RED 10/11 con la regla vieja; GREEN 11/11; 492/492; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:2f15570194fd4dd32d676d7ef99f59c919cf7b8132513cb49e6ad761c894817f"}
- **Blocker:** none

### TASK-005 — H13: agenda y avisos en carpetas de caso
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-013
- **Verification:** pruebas de agenda y avisos; tsc; lint:boundaries
- **Acceptance:** no quedan componentes en `features/agenda/rediseno` ni en `features/notifications/rediseno`.
- **Scope:** ["apps/web/src/features/agenda/calendar/AgendaRediseno.tsx", "apps/web/src/features/agenda/calendar/Calendario.tsx", "apps/web/src/features/agenda/calendar/ColoresAgenda.tsx", "apps/web/src/features/agenda/calendar/DetalleEvento.tsx", "apps/web/src/features/agenda/calendar/DiaCompleto.tsx", "apps/web/src/features/agenda/calendar/Laterales.tsx", "apps/web/src/features/agenda/event-editor/CamposEvento.tsx", "apps/web/src/features/agenda/event-editor/EditorEvento.tsx", "apps/web/src/features/agenda/index.ts", "apps/web/src/features/agenda/model/evento.ts", "apps/web/src/features/agenda/model/modelo.ts", "apps/web/src/features/notifications/inbox/CentroAvisos.tsx", "apps/web/src/features/notifications/inbox/Notifications.tsx", "docs/engineering/agenda/README.md", "docs/engineering/frontend/README.md", "tests/rediseno-agenda-colores.test.mjs", "tests/rediseno-agenda-evento.test.mjs", "tests/rediseno-agenda-presentacion.test.mjs", "tests/rediseno-agenda-repeticiones.test.mjs", "tests/rediseno-notificaciones.test.mjs"]
- **Evidence:** {"command": "node --test rediseno-agenda-*, rediseno-notificaciones y las que nombran agenda o avisos", "result": "175/176; la de navegador de Agenda falla igual sin el cambio (no levanta el servidor web del worktree); integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:0d8f6190b10724c601fc1187899558af0f8038171932815e077176fe37e0a9e2"}
- **Blocker:** none

### TASK-006 — H6: utilidades copiadas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** pruebas de inicio, aulas, apoyo docente, saldo y espera
- **Acceptance:** una sola `plural`, una sola fecha de renovación y un solo contador de espera, con el mismo texto.
- **Scope:** ["apps/shared-ui/rediseno/chat.tsx", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/saldo.tsx", "apps/shared-ui/rediseno/texto.ts", "apps/web/src/features/classrooms/collection/coleccion-rediseno.ts", "apps/web/src/features/classrooms/workspace/cabecera-aula.ts", "apps/web/src/features/foxy/conversations/foxy-wait.tsx", "apps/web/src/features/home/inicio/LoQueTenesAbierto.tsx", "apps/web/src/features/home/inicio/banda-docente.ts", "apps/web/src/features/home/inicio/banda-estudiante.ts", "apps/web/src/features/study/api/study-error.ts", "apps/web/src/features/teacher-support/SemaforoDocente.tsx", "docs/engineering/frontend/README.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/domain/shared/renewal-day.ts", "tests/foxy-workbench.test.mjs", "tests/rediseno-utilidades.test.mjs"]
- **Evidence:** {"command": "node --test rediseno-utilidades y las que nombran los archivos tocados; audit-complete-suite; tsc; lint; docs:check", "result": "PR #175; 275/278 y las 3 restantes en verde tras build-api y web:build (12/12, 1/1); audit-complete-suite 12/12; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:19fe5d628e0248ca4dd1b21fcf2bb91d61abbeff28ea6b3446823ce1e456604d"}
- **Blocker:** none

### TASK-007 — H7: aviso en línea `Nota`
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** prueba de `Nota` y las de cada feature migrada
- **Acceptance:** `Nota` en `shared-ui/rediseno` con tonos y roles; las cajas `fmr-*-aviso` y los dos `Notice` migran por feature, en PRs encadenadas.
- **Scope:** ["apps/shared-ui/feedback.tsx", "apps/shared-ui/rediseno/Nota.tsx", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/rediseno/index.ts", "apps/web/src/application/workflows/activity-session/Activities.tsx", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "apps/web/src/application/workflows/activity-session/AttemptSession.tsx", "apps/web/src/application/workflows/classroom-collection/ColeccionRediseno.tsx", "apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx", "apps/web/src/application/workflows/classroom-workspace/Aula.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomDialogs.tsx", "apps/web/src/application/workflows/classroom-workspace/EstudiantesAula.tsx", "apps/web/src/application/workflows/classroom-workspace/aula-rediseno.tsx", "apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGenerationProposal.tsx", "apps/web/src/features/activity-authoring/generation/GenerationSetup.tsx", "apps/web/src/features/activity-authoring/styles/rediseno/actividades.css", "apps/web/src/features/activity-authoring/styles/rediseno/crear.css", "apps/web/src/features/agenda/calendar/AgendaRediseno.tsx", "apps/web/src/features/agenda/calendar/ColoresAgenda.tsx", "apps/web/src/features/agenda/calendar/DetalleEvento.tsx", "apps/web/src/features/agenda/event-editor/EditorEvento.tsx", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/web/src/features/classrooms/enrollment/InvitationBatchDialog.tsx", "apps/web/src/features/classrooms/members/ClassroomMembers.tsx", "apps/web/src/features/classrooms/members/EstudiantesRediseno.tsx", "apps/web/src/features/classrooms/settings/ClassroomSettings.tsx", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "apps/web/src/features/curriculum/plan/PlanRecorrido.tsx", "apps/web/src/features/curriculum/plan/RelacionarConTema.tsx", "apps/web/src/features/curriculum/plan/TemaRecorrido.tsx", "apps/web/src/features/curriculum/styles/rediseno/plan.css", "apps/web/src/features/foxy/collections/foxy-historial.tsx", "apps/web/src/features/foxy/context/foxy-fuentes.tsx", "apps/web/src/features/foxy/conversations/foxy-agenda.tsx", "apps/web/src/features/foxy/conversations/foxy-transcript.tsx", "apps/web/src/features/foxy/styles/rediseno/foxy.css", "apps/web/src/features/foxy/visuals/foxy-visual-reader-dialog.tsx", "apps/web/src/features/foxy/workspace/foxy-workspace.tsx", "apps/web/src/features/grading/ai-review/CorregirConFoxy.tsx", "apps/web/src/features/grading/editing/GradingEditor.tsx", "apps/web/src/features/grading/progress/Progress.tsx", "apps/web/src/features/grading/results/PublishedResult.tsx", "apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx", "apps/web/src/features/materials/catalog/RelacionarTemas.tsx", "apps/web/src/features/materials/publishing/MaterialForm.tsx", "apps/web/src/features/materials/publishing/MaterialPublishing.tsx", "apps/web/src/features/materials/reader/LectorMaterial.tsx", "apps/web/src/features/materials/reader/MaterialReaderWorkspace.tsx", "apps/web/src/features/materials/styles/rediseno/biblioteca.css", "apps/web/src/features/participation/practical/PracticalAttempt.tsx", "apps/web/src/features/participation/questionnaire/QuestionnaireAttempt.tsx", "apps/web/src/features/study/folders/wizard/study-folder-shell.tsx", "apps/web/src/features/study/model/study-sequence.test.mjs", "apps/web/src/features/study/styles/rediseno/carpeta.css", "apps/web/src/features/study/ui/estudio-nota.tsx", "apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/screens/agenda-screen.tsx", "docs/engineering/frontend/README.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/agenda-event-form-view.test.mjs", "tests/education-experience.test.mjs", "tests/rediseno-actividades-corregir.test.mjs", "tests/rediseno-agenda-colores.test.mjs", "tests/rediseno-agenda-evento.test.mjs", "tests/rediseno-aulas-cabecera.test.mjs", "tests/rediseno-aulas-plan.test.mjs", "tests/rediseno-aulas-progreso.test.mjs", "tests/rediseno-estudio-asistente.test.mjs", "tests/rediseno-nota.test.mjs"]
- **Evidence:** {"command": "cadena 06d con web:build: rediseno-nota, pruebas cambiadas, audit-complete-suite y navegador de aulas, agenda, actividades, corrección y estudio", "result": "PR #180 a #183 encadenadas; RED ENOENT sin Nota.tsx; 128/128; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:a66017fc722f3e854e9b7208bec5a17ec2b5ac6650eae5587651f08e1a42954f"}
- **Blocker:** none

### TASK-008 — H8 y H12: piezas compartidas y acoplamiento por CSS
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-008, REQ-012
- **Verification:** pruebas de las pantallas tocadas
- **Acceptance:** ninguna feature usa clases de otra; avatar, selector segmentado, campo de plazo, selector de contexto y mensajes del hilo compartidos.
- **Scope:** ["apps/shared-ui/academic-cover.tsx", "apps/shared-ui/rediseno/asistente.css", "apps/shared-ui/rediseno/avatar.tsx", "apps/shared-ui/rediseno/campo-plazo.tsx", "apps/shared-ui/rediseno/chat.css", "apps/shared-ui/rediseno/coleccion.css", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/rediseno/heredado-aula-actividades.css", "apps/shared-ui/rediseno/heredado-progreso.css", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/inicio.css", "apps/shared-ui/rediseno/menu.tsx", "apps/shared-ui/rediseno/resolver.css", "apps/shared-ui/rediseno/segmentado.tsx", "apps/web/src/application/shell/styles/product.css", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "apps/web/src/application/workflows/activity-session/AttemptSession.tsx", "apps/web/src/application/workflows/activity-session/ListaActividades.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyQuizReview.tsx", "apps/web/src/features/activity-authoring/drafting/PasoEntrega.tsx", "apps/web/src/features/activity-authoring/drafting/activity-Assignment.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGenerationForm.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGenerationProposal.tsx", "apps/web/src/features/activity-authoring/styles/rediseno/actividades.css", "apps/web/src/features/activity-authoring/styles/rediseno/crear.css", "apps/web/src/features/agenda/calendar/AgendaRediseno.tsx", "apps/web/src/features/agenda/calendar/Laterales.tsx", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/web/src/features/classrooms/members/ClassroomMembers.tsx", "apps/web/src/features/classrooms/members/EstudiantesRediseno.tsx", "apps/web/src/features/classrooms/members/GrupoRediseno.tsx", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "apps/web/src/features/curriculum/styles/rediseno/plan.css", "apps/web/src/features/foxy/context/foxy-context-picker.tsx", "apps/web/src/features/foxy/context/foxy-fuentes.tsx", "apps/web/src/features/foxy/styles/rediseno/foxy.css", "apps/web/src/features/grading/editing/GradingEditor.tsx", "apps/web/src/features/grading/progress/Progress.tsx", "apps/web/src/features/grading/progress/StudentRecord.tsx", "apps/web/src/features/home/inicio/DevolucionesNuevas.tsx", "apps/web/src/features/home/inicio/InicioBanda.tsx", "apps/web/src/features/home/inicio/InicioHoy.tsx", "apps/web/src/features/home/inicio/LoQueTenesAbierto.tsx", "apps/web/src/features/home/inicio/PorAcompanar.tsx", "apps/web/src/features/home/inicio/SeguiDondeDejaste.tsx", "apps/web/src/features/home/inicio/TusAulas.tsx", "apps/web/src/features/identity/profile/account-profile.tsx", "apps/web/src/features/notifications/inbox/CentroAvisos.tsx", "apps/web/src/features/study/styles/rediseno/asistente-estudio.css", "apps/web/src/features/study/styles/rediseno/coleccion-estudio.css", "apps/web/src/features/study/ui/study-context.tsx", "apps/web/src/features/study/ui/study-library.tsx", "apps/web/src/features/teacher-support/SemaforoDocente.tsx", "apps/web/src/features/teacher-support/TeacherSupportDialog.tsx", "apps/web/src/screens/foxy-screen.tsx", "apps/web/src/screens/study-screen.tsx", "docs/engineering/frontend/README.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/agenda-ui-helpers.test.mjs", "tests/rediseno-actividades-resolver.test.mjs", "tests/rediseno-aulas-asistente.test.mjs", "tests/rediseno-aulas-coleccion.test.mjs", "tests/rediseno-avatar.test.mjs", "tests/rediseno-estilos-compartidos.test.mjs", "tests/rediseno-inicio-docente.test.mjs", "tests/rediseno-segmentado.test.mjs", "tests/rediseno-tarjeta-plazo.test.mjs"]
- **Evidence:** {"command": "rediseno-estilos-compartidos, rediseno-avatar, rediseno-segmentado, rediseno-tarjeta-plazo y navegador de las pantallas tocadas", "result": "PR #190 (H12), #191 a #193 (H8), encadenadas sobre #189; RED en la rama anterior en cada guard; verificación externa de la punta 12d con build-api y web:build: tsc, lint:boundaries, check-frontend-architecture, docs:check y 122/122; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:ffecf31deb4384c9374d1315e7cee6de7b32a68bf63254239feb7ec6fe688196"}
- **Blocker:** none

### TASK-009 — H9 y H10: diálogos y botones
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-009, REQ-010
- **Verification:** pruebas de las pantallas tocadas
- **Acceptance:** sin `Dialog` viejo, sin `window.confirm` y sin `fmr-btn` armado a mano.
- **Scope:** ["apps/shared-ui/document-reader.tsx", "apps/shared-ui/feedback.tsx", "apps/shared-ui/interactive-diagram.module.css", "apps/shared-ui/interactive-diagram.tsx", "apps/shared-ui/rediseno/capas.tsx", "apps/shared-ui/rediseno/confirmar.tsx", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/typed-diagram.tsx", "apps/web/src/application/workflows/activity-session/Activities.tsx", "apps/web/src/application/workflows/activity-session/ActivityPreview.tsx", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyActivityHandoffPanel.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyQuizReview.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx", "apps/web/src/application/workflows/foxy-workspace/foxy-quiz-preview.tsx", "apps/web/src/application/workflows/foxy-workspace/foxy-resource-multi-share.tsx", "apps/web/src/features/activity-authoring/drafting/PasoActividad.tsx", "apps/web/src/features/activity-authoring/drafting/PasoEntrega.tsx", "apps/web/src/features/agenda/event-editor/EditorEvento.tsx", "apps/web/src/features/agenda/event-editor/event-draft-types.ts", "apps/web/src/features/agenda/event-editor/event-editor-actions.ts", "apps/web/src/features/agenda/event-editor/useEventEditor.ts", "apps/web/src/features/classrooms/creation/ClassroomProcessing.tsx", "apps/web/src/features/foxy/context/foxy-context-picker.tsx", "apps/web/src/features/foxy/conversations/foxy-rename-dialog.tsx", "apps/web/src/features/foxy/conversations/foxy-wait.tsx", "apps/web/src/features/foxy/publication/foxy-multi-share-panel.tsx", "apps/web/src/features/foxy/publication/foxy-publication-management-panel.tsx", "apps/web/src/features/foxy/resources/foxy-activity-multi-room.tsx", "apps/web/src/features/foxy/visuals/foxy-visual-publication-panel.tsx", "apps/web/src/features/foxy/visuals/foxy-visual-reader-dialog.tsx", "apps/web/src/features/foxy/visuals/foxy-visual-reader.tsx", "apps/web/src/features/foxy/visuals/foxy-visual-workspace.tsx", "apps/web/src/features/grading/progress/Progress.tsx", "apps/web/src/features/home/inicio/LoQueTenesAbierto.tsx", "apps/web/src/features/home/inicio/SeguiDondeDejaste.tsx", "apps/web/src/features/materials/reader/MaterialReader.tsx", "apps/web/src/features/study/folders/wizard/study-folder-shell.tsx", "apps/web/src/features/study/practice/presentation/study-practice-footer.tsx", "apps/web/src/features/study/practice/presentation/study-practice-report-view.tsx", "apps/web/src/features/study/practice/study-practice-next-steps.ts", "apps/web/src/features/study/ui/study-library.tsx", "apps/web/src/features/study/ui/study-material-editor.tsx", "apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/features/study/workspace/StudyProgressSharingDialog.tsx", "apps/web/src/features/study/workspace/StudySharedStrategyDialog.tsx", "apps/web/src/features/teacher-support/SemaforoDocente.tsx", "docs/engineering/frontend/README.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/agenda-event-form-editor.test.mjs", "tests/agenda-event-form-helpers.test.mjs", "tests/agenda-event-form-view.test.mjs", "tests/classroom-plan-library-exact.test.mjs", "tests/platform-glass.test.mjs", "tests/rediseno-agenda-browser.test.mjs", "tests/rediseno-aulas-asistente.test.mjs", "tests/rediseno-botones.test.mjs", "tests/rediseno-confirmaciones.test.mjs", "tests/rediseno-estudio-asistente.test.mjs", "tests/rediseno-estudio-carpeta.test.mjs"]
- **Evidence:** {"command": "rediseno-confirmaciones, rediseno-botones y navegador de agenda, estudio, historial e Inicio", "result": "PR #187 y #188 (H9) y #189 (H10), encadenadas sobre #183; RED en la rama anterior en cada guard; verificación externa de la punta 12d con build-api y web:build: tsc, lint:boundaries, check-frontend-architecture, docs:check y 122/122; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:7754bece1239cf9eb559aa25dca6d4a3cb9ba2ac3a5951aaa478dcff7141834f"}
- **Blocker:** none

### TASK-010 — H14 y H15: catálogos y convención de nombres
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-014, REQ-015
- **Verification:** tsc; docs:check; pruebas que leen los catálogos
- **Acceptance:** catálogos sin nombres de temas retirados; la guía documenta la convención.
- **Scope:** ["apps/shared-ui/FoxmindIllustration.tsx", "apps/shared-ui/academic-cover.tsx", "apps/shared-ui/covers.ts", "apps/shared-ui/rediseno/riel-asistente.tsx", "apps/shared-ui/subject-color.ts", "apps/web/src/features/classrooms/collection/ColeccionAulas.tsx", "apps/web/src/features/classrooms/creation/ClassroomWizardCover.tsx", "apps/web/src/features/classrooms/creation/WizardReview.tsx", "apps/web/src/features/classrooms/enrollment/InvitacionesEnLinea.tsx", "apps/web/src/features/classrooms/workspace/CabeceraAula.tsx", "apps/web/src/features/classrooms/workspace/cabecera-aula.ts", "apps/web/src/features/foxy/context/foxy-context-picker.tsx", "apps/web/src/features/home/dashboard/HomeRoomPicker.tsx", "apps/web/src/features/home/inicio/SeguiDondeDejaste.tsx", "apps/web/src/features/home/inicio/TusAulas.tsx", "apps/web/src/features/study/folders/study-folder-collection.tsx", "apps/web/src/features/study/folders/vista-plan-aula.tsx", "apps/web/src/features/study/folders/wizard/study-cover-picker.tsx", "apps/web/src/features/study/folders/wizard/study-folder-program.tsx", "apps/web/src/features/study/folders/wizard/study-folder-review.tsx", "apps/web/src/features/study/ui/study-context.tsx", "apps/web/src/features/study/workspace/study-rail.tsx", "docs/engineering/frontend/README.md", "tests/expedition-classrooms.test.mjs", "tests/rediseno-aulas-cabecera.test.mjs"]
- **Evidence:** {"command": "tsc; lint:boundaries; docs:check; pruebas que nombran los archivos tocados", "result": "PR #179; 430/431, la que falla (backend.test) exige base propia; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:98d90939fbc23f5dad90461aacb21286e1932f7ac9bfc795180e9a0a87734f92"}
- **Blocker:** none

### TASK-011 — H5: partir FoxyResourceWorkspace
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** pruebas de Foxy
- **Acceptance:** el componente queda por debajo de 500 líneas sin cambiar comportamiento.
- **Scope:** ["apps/web/src/application/workflows/foxy-workspace/FoxyLibraryPreparation.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyResourceFooter.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx", "scripts/frontend-size-baseline.json", "tests/agenda-ui-helpers.test.mjs", "tests/rediseno-documentos-plan-rubrica.test.mjs"]
- **Evidence:** {"command": "pruebas de Foxy con web:build; tsc; lint; lint:boundaries; check-frontend-architecture", "result": "PR #177; 831 a 490 líneas; 107/107 y 1187/1188, la que falla (p33) exige runner propio; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:bcd06951503e9e9856106dfbf5946b13ab6f478ac3742ec228ac97da57bdf708"}
- **Blocker:** none

### TASK-012 — H4 y H11: transporte común y errores de IA
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-011
- **Verification:** pruebas de clientes de Foxy y Mi estudio y de mensajes de IA
- **Acceptance:** `src/core/http` con su regla de límites; Foxy y Mi estudio usan ese transporte con los mismos plazos; un texto por código de IA.
- **Scope:** ["apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx", "apps/web/src/features/activity-authoring/generation/generation-feedback.ts", "apps/web/src/features/activity-authoring/generation/use-activity-generation.ts", "apps/web/src/features/curriculum/extraction/extraction-messages.ts", "apps/web/src/features/foxy/api/foxy-client.ts", "apps/web/src/features/foxy/conversations/foxy-chat-controller.ts", "apps/web/src/features/foxy/conversations/foxy-transcript.tsx", "apps/web/src/features/foxy/visuals/foxy-visual-workspace.tsx", "apps/web/src/features/grading/ai-review/CorregirConFoxy.tsx", "apps/web/src/features/grading/progress/StudentAiSummary.tsx", "apps/web/src/features/study/api/study-client.test.mjs", "apps/web/src/features/study/api/study-error.ts", "apps/web/src/features/study/api/study-http.ts", "apps/web/src/features/study/api/study-upload-client.ts", "apps/web/src/features/teacher-support/TeacherWritingPanel.tsx", "docs/engineering/ai/README.md", "docs/engineering/architecture.md", "docs/engineering/frontend/README.md", "eslint.config.mjs", "package.json", "scripts/check-boundaries.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/contracts/ai-budget-copy.ts", "src/core/http/request.ts", "tests/ai-budget-copy.test.mjs", "tests/audit-boundaries-guard.test.mjs", "tests/core-http-request.test.mjs", "tests/monthly-ai-quota-errors.test.mjs"]
- **Evidence:** {"command": "ai-budget-copy, core-http-request, audit-boundaries-guard y navegador de Foxy y Mi estudio con web:build", "result": "H11 en PR #178 (sobre #175): RED sin migrar, GREEN; 459/460 y navegador 11/11. H4 en PR #184 y #185: RED sin la regla de límites; 116/116; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned", "candidate": "sha256:417eaf2332812ddd28ece7ace75ce93dd9debdce0490c911129b37a6ddfcdfcd"}
- **Blocker:** ninguno
