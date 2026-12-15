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
- **Scope:** ["AGENTS.md", "odd/tasks/audit-frontend-remediation.md", "docs/work-log/2026-12-14-root-frontend-audit-remediation.md", "docs/documentation-map.json"]
- **Evidence:** {"command": "taskboard.py check; docs:check", "result": "issue #169, PR #170 a #193 integrados en main en orden; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-002 — H1: escaneo de secretos en push a main
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/ci-local.test.mjs
- **Acceptance:** `secret-scan.yml` corre en pull requests y en push a `main`; la prueba falla sin el disparador.
- **Scope:** [".github/workflows/secret-scan.yml", "tests/ci-local.test.mjs", "docs/engineering/testing/README.md"]
- **Evidence:** {"command": "node --test tests/ci-local.test.mjs", "result": "RED sin el disparador; GREEN 6/6; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-003 — H2: restos sin uso
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/p4-integration-controls.test.mjs; tests/classroom-visual-fixture.test.mjs; tests/brujula-wizard-parity.test.mjs; tsc; docs:check
- **Acceptance:** sin `public/entry-glass`, sin la nota pública de marca, sin las tres dependencias y sin los arneses rotos; las pruebas que usan los ayudantes conservados pasan.
- **Scope:** ["apps/web/public", "docs/design", "package.json", "package-lock.json", "tests/helpers"]
- **Evidence:** {"command": "node --test p4-integration-controls dependency-security classroom-visual-fixture brujula-wizard-parity; tsc; docs:check; lint:boundaries", "result": "22/22 y 9/9; tsc, docs y límites en verde; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-004 — H3: sin HTTP en la presentación de ninguna feature
- **State:** DONE
- **Depends on:** none
- **Owner:** chuli_worker
- **Requirements:** REQ-003
- **Verification:** tests/frontend-boundaries.test.mjs y las pruebas de las features tocadas
- **Acceptance:** la regla marca un `fetch` en cualquier feature; las 18 llamadas pasan a la API de cada feature sin cambiar rutas, cuerpos ni señales.
- **Scope:** ["scripts/check-frontend-architecture.mjs", "apps/web/src/features"]
- **Evidence:** {"command": "node --test frontend-boundaries y 81 archivos de las features tocadas; tsc; lint:boundaries; docs:check", "result": "RED 10/11 con la regla vieja; GREEN 11/11; 492/492; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-005 — H13: agenda y avisos en carpetas de caso
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-013
- **Verification:** pruebas de agenda y avisos; tsc; lint:boundaries
- **Acceptance:** no quedan componentes en `features/agenda/rediseno` ni en `features/notifications/rediseno`.
- **Scope:** ["apps/web/src/features/agenda", "apps/web/src/features/notifications", "tests"]
- **Evidence:** {"command": "node --test rediseno-agenda-*, rediseno-notificaciones y las que nombran agenda o avisos", "result": "175/176; la de navegador de Agenda falla igual sin el cambio (no levanta el servidor web del worktree); integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-006 — H6: utilidades copiadas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** pruebas de inicio, aulas, apoyo docente, saldo y espera
- **Acceptance:** una sola `plural`, una sola fecha de renovación y un solo contador de espera, con el mismo texto.
- **Scope:** ["apps/shared-ui", "apps/web/src/features"]
- **Evidence:** {"command": "node --test rediseno-utilidades y las que nombran los archivos tocados; audit-complete-suite; tsc; lint; docs:check", "result": "PR #175; 275/278 y las 3 restantes en verde tras build-api y web:build (12/12, 1/1); audit-complete-suite 12/12; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-007 — H7: aviso en línea `Nota`
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** prueba de `Nota` y las de cada feature migrada
- **Acceptance:** `Nota` en `shared-ui/rediseno` con tonos y roles; las cajas `fmr-*-aviso` y los dos `Notice` migran por feature, en PRs encadenadas.
- **Scope:** ["apps/shared-ui/rediseno", "apps/web/src/features"]
- **Evidence:** {"command": "cadena 06d con web:build: rediseno-nota, pruebas cambiadas, audit-complete-suite y navegador de aulas, agenda, actividades, corrección y estudio", "result": "PR #180 a #183 encadenadas; RED ENOENT sin Nota.tsx; 128/128; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-008 — H8 y H12: piezas compartidas y acoplamiento por CSS
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-008, REQ-012
- **Verification:** pruebas de las pantallas tocadas
- **Acceptance:** ninguna feature usa clases de otra; avatar, selector segmentado, campo de plazo, selector de contexto y mensajes del hilo compartidos.
- **Scope:** ["apps/shared-ui", "apps/web/src"]
- **Evidence:** {"command": "rediseno-estilos-compartidos, rediseno-avatar, rediseno-segmentado, rediseno-tarjeta-plazo y navegador de las pantallas tocadas", "result": "PR #190 (H12), #191 a #193 (H8), encadenadas sobre #189; RED en la rama anterior en cada guard; verificación externa de la punta 12d con build-api y web:build: tsc, lint:boundaries, check-frontend-architecture, docs:check y 122/122; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-009 — H9 y H10: diálogos y botones
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-009, REQ-010
- **Verification:** pruebas de las pantallas tocadas
- **Acceptance:** sin `Dialog` viejo, sin `window.confirm` y sin `fmr-btn` armado a mano.
- **Scope:** ["apps/shared-ui", "apps/web/src"]
- **Evidence:** {"command": "rediseno-confirmaciones, rediseno-botones y navegador de agenda, estudio, historial e Inicio", "result": "PR #187 y #188 (H9) y #189 (H10), encadenadas sobre #183; RED en la rama anterior en cada guard; verificación externa de la punta 12d con build-api y web:build: tsc, lint:boundaries, check-frontend-architecture, docs:check y 122/122; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-010 — H14 y H15: catálogos y convención de nombres
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-014, REQ-015
- **Verification:** tsc; docs:check; pruebas que leen los catálogos
- **Acceptance:** catálogos sin nombres de temas retirados; la guía documenta la convención.
- **Scope:** ["apps/shared-ui", "docs/engineering/frontend/README.md"]
- **Evidence:** {"command": "tsc; lint:boundaries; docs:check; pruebas que nombran los archivos tocados", "result": "PR #179; 430/431, la que falla (backend.test) exige base propia; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-011 — H5: partir FoxyResourceWorkspace
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** pruebas de Foxy
- **Acceptance:** el componente queda por debajo de 500 líneas sin cambiar comportamiento.
- **Scope:** ["apps/web/src/application/workflows/foxy-workspace"]
- **Evidence:** {"command": "pruebas de Foxy con web:build; tsc; lint; lint:boundaries; check-frontend-architecture", "result": "PR #177; 831 a 490 líneas; 107/107 y 1187/1188, la que falla (p33) exige runner propio; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** none

### TASK-012 — H4 y H11: transporte común y errores de IA
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-011
- **Verification:** pruebas de clientes de Foxy y Mi estudio y de mensajes de IA
- **Acceptance:** `src/core/http` con su regla de límites; Foxy y Mi estudio usan ese transporte con los mismos plazos; un texto por código de IA.
- **Scope:** ["src/core/http", "apps/web/src/features/foxy", "apps/web/src/features/study"]
- **Evidence:** {"command": "ai-budget-copy, core-http-request, audit-boundaries-guard y navegador de Foxy y Mi estudio con web:build", "result": "H11 en PR #178 (sobre #175): RED sin migrar, GREEN; 459/460 y navegador 11/11. H4 en PR #184 y #185: RED sin la regla de límites; 116/116; integración en main: CI completo (run 49453315132 sobre 4775664d) en verde, con critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned"}
- **Blocker:** ninguno
