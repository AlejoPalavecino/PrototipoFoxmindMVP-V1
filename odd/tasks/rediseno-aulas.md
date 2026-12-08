# Feature: Aulas con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 5 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-08 («Sí, corte 5»). Un pull request por parte, sin merge ni despliegue.

## Especificacion

- **REQ-001:** Cada aula tiene una dirección por pestaña: `/aulas/<id>/<pestaña>`, con `plan`, `muro`, `biblioteca`, `actividades`, `progreso`, `estudiantes`, `historial` y `ajustes` (AU-16). Cambiar de pestaña cambia la dirección sin recargar el aula ni perder lo escrito. Atrás, adelante y recargar respetan la pestaña. Una pestaña que el rol no tiene, o una que no existe, cae en el plan. Sin sesión, iniciar sesión vuelve a la misma pestaña.
- **REQ-002:** Las direcciones viejas `/mis-aulas?aula=<id>` (con `destino`, `actividad` o `section`) redirigen del lado del servidor a la dirección nueva y conservan el destino. Los enlaces de correos ya enviados siguen andando. Una dirección vieja inválida no redirige: queda en la colección, como hoy.
- **REQ-003:** Se retira la página `/files` y su pantalla (AU-15). El endpoint de archivos, el proxy y los datos se conservan.
- **REQ-004:** Colección e ingreso, cabecera y plan, biblioteca, muro, estudiantes y ficha, ajustes y asistente con el diseño nuevo, con las reglas vigentes (AU-3) y las recomendaciones aceptadas (AU-2, AU-4, AU-6, AU-8, AU-9, AU-12 y AU-13). Se detalla al abrir cada parte.
- **REQ-005:** Producto nuevo, cada uno en su parte con su migración aditiva: fijar en el muro (AU-7), relacionar materiales y actividades con otros temas (AU-5), «Pedir lectura» a pedido (AU-10) y «Para reforzar» de correcciones publicadas (AU-14). Se detalla al abrir cada parte.

## Diseno tecnico

La parte 5a mueve la dirección, no las pantallas. `apps/web/src/application/navigation/aula-rutas.ts` traduce entre la pestaña interna (`wall`, `library`…) y la de la dirección (`muro`, `biblioteca`…), arma `aulaHref` y convierte la dirección vieja en la nueva conservando el resto de la consulta. La página `pages/aulas/[id]/[[...seccion]].tsx` monta la misma `ClassroomsScreen`, que reconstruye la dirección vieja para los validadores que ya existen (`classroomHomeDestination`, `useAgendaTarget`) y le pasa la pestaña a `ClassroomView`. El cambio de pestaña navega en modo superficial: la clave de `ClassroomsApp` es la cuenta, el aula y la consulta, no la pestaña. `/mis-aulas` redirige con `getServerSideProps`, como `forgotPasswordRedirect`. Los destinos con carga (`destino`, `actividad`) siguen armándose con la forma vieja y pasan por la redirección hasta la parte de cada pantalla. `?invitacion=` y `?notificacion=` no llevan aula y no cambian.

## Tasks

### TASK-001 — Una dirección por pestaña del aula, con redirección
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002
- **Verification:** tests/rediseno-aulas-rutas.test.mjs
- **Acceptance:** `aulaHref` y la conversión de la dirección vieja cubren cada pestaña, ids inválidos, pestañas desconocidas y consultas con destino; `/mis-aulas?aula=` redirige del lado del servidor sin caché; `safeDestination` admite la dirección nueva sólo si su forma vieja es válida; en el navegador, cambiar de pestaña cambia la dirección sin perder lo escrito en el muro, atrás y recargar respetan la pestaña, un estudiante en `ajustes` ve el plan, y los enlaces del menú y de las tarjetas llevan a la dirección nueva.
- **Scope:** ["tests/rediseno-aulas-rutas.test.mjs", "tests/rediseno-aulas-rutas-browser.test.mjs", "apps/web/src/application/navigation/aula-rutas.ts", "apps/web/src/application/navigation/destinations.ts", "apps/web/src/application/server/account-page.ts", "apps/web/pages/aulas/[id]/[[...seccion]].tsx", "apps/web/pages/mis-aulas.tsx", "apps/web/src/screens/classrooms-screen.tsx", "apps/web/src/screens/home-screen.tsx", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/use-classroom-navigation.ts", "apps/web/src/application/navigation/account-navbar.tsx", "apps/web/src/application/navigation/menu-rediseno-datos.ts", "apps/web/src/application/navigation/pedido-coleccion.ts", "apps/web/src/features/classrooms/collection/ClassroomCollectionCard.tsx", "apps/web/src/features/home/inicio/TusAulas.tsx"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-rutas.test.mjs; node scripts/run-complete-suite.mjs --group fast; navegador archivo por archivo", "result": "unitarias 7 de 7 (antes 0 de 7, RED); suite rapida 2774 pasan y el resto archivo por archivo en verde; navegador rediseno-aulas-rutas-browser 7/7 (con la falla puesta de requireAccount falla), p9-home 13/13, p7-authoring 7/7, p5 13/13, teacher-support 6/6 y 6/6, p6-wall 7/7, p6-plan 1/1, p6-library 5/5, login-inicio 6/6, brujula 1/1 y 1/1, p9-home-recovery 6/6; reverificado en TASK-002 tras sumar una prueba a rediseno-aulas-rutas: 8/8, suite rapida 3500 pasan, rediseno-aulas-rutas-browser 7/7", "candidate": "sha256:b7b0e474e0ae179b4be59052f0118b5700244abcfdadf1c679241bd815a25795"}
- **Blocker:** none

### TASK-002 — Retiro de la página de archivos
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-aulas-rutas.test.mjs
- **Acceptance:** `/files` responde 404; las reglas que hoy protegen `p4-web-client` y `p4-adapters` sobre la página se portan o se justifican antes de borrar; `features/files/api/client.ts`, el proxy y `pages/api` no cambian.
- **Scope:** ["tests/rediseno-aulas-rutas.test.mjs", "tests/platform-glass.test.mjs", "tests/p4-integration.test.mjs", "tests/entry-glass-browser.test.mjs", "tests/helpers/platform-polish/index.tsx", "tests/helpers/platform-polish/harness.mjs", "tests/helpers/platform-polish/api-fixture.ts"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-rutas.test.mjs tests/platform-glass.test.mjs; node scripts/run-complete-suite.mjs --group fast; navegador p4-integration, entry-glass-browser, rediseno-aulas-rutas-browser", "result": "unitarias 22 de 22; suite rapida 3500 pasan, 0 fallan; navegador p4-integration 9/9, entry-glass 7/7, rutas 7/7; tsc y lint en verde", "candidate": "sha256:7c366de07f6a041536988b348357f91a045e72c026cf3c62707ba3a870b06617"}
- **Blocker:** none

### TASK-003 — Colección e ingreso
- **State:** PLANNED
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-coleccion.test.mjs
- **Acceptance:** se detalla al abrir la parte 5b; incluye que la colección sin aulas muestre una sola acción de unirse (hoy la cabecera y el estado vacío repiten «Unirme con código»).
- **Scope:** ["tests/rediseno-aulas-coleccion.test.mjs"]
- **Evidence:** pending
- **Blocker:** none

### TASK-004 — Fijar en el muro
- **State:** PLANNED
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-fijar.test.mjs
- **Acceptance:** se detalla al abrir su parte: sólo el docente fija, una publicación por aula, fijar otra desfija la anterior, con migración aditiva y respetando la revisión del aula.
- **Scope:** ["tests/rediseno-aulas-fijar.test.mjs"]
- **Evidence:** pending
- **Blocker:** none
