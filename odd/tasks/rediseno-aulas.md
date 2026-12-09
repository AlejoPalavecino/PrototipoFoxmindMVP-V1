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
- **Scope:** ["tests/rediseno-aulas-rutas.test.mjs", "tests/rediseno-aulas-rutas-browser.test.mjs", "apps/web/src/application/navigation/aula-rutas.ts", "apps/web/src/application/navigation/destinations.ts", "apps/web/src/application/server/account-page.ts", "apps/web/pages/aulas/[id]/[[...seccion]].tsx", "apps/web/pages/mis-aulas.tsx", "apps/web/src/screens/classrooms-screen.tsx", "apps/web/src/screens/home-screen.tsx", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/use-classroom-navigation.ts", "apps/web/src/application/navigation/account-navbar.tsx", "apps/web/src/application/navigation/menu-rediseno-datos.ts", "apps/web/src/application/navigation/pedido-coleccion.ts", "apps/web/src/features/home/inicio/TusAulas.tsx"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-rutas.test.mjs; node scripts/run-complete-suite.mjs --group fast; navegador archivo por archivo; reverificación de la 5b.1 (cambió classrooms-screen): suite rápida en tres tramos y navegador rediseno-aulas-rutas-browser, p9-home, p7-authoring, p5", "result": "unitarias 7 de 7 (antes 0 de 7, RED); suite rapida 2774 pasan y el resto archivo por archivo en verde; navegador rediseno-aulas-rutas-browser 7/7 (con la falla puesta de requireAccount falla), p9-home 13/13, p7-authoring 7/7, p5 13/13, teacher-support 6/6 y 6/6, p6-wall 7/7, p6-plan 1/1, p6-library 5/5, login-inicio 6/6, brujula 1/1 y 1/1, p9-home-recovery 6/6; reverificado en TASK-002 tras sumar una prueba a rediseno-aulas-rutas: 8/8, suite rapida 3500 pasan, rediseno-aulas-rutas-browser 7/7; con la 5b.1: suite rápida 2026+1009+492 pasan, 0 fallan; rutas 7/7, p9-home 13/13, p7-authoring 7/7, p5 13/13; con la 5b.2b se quitó del alcance la tarjeta vieja retirada (su regla pasó a ColeccionAulas en rediseno-aulas-rutas) y se reverificó: suite rápida 3500/0, rutas 7/7, p5 13/13, p9-home 13/13; reverificación con la 5c.1 (el aula entra al menú nuevo; las pestañas se buscan por su nombre accesible): suite rápida 3506/0, navegador rutas 7/7 y p5 13/13; reverificado en 5c.2: ClassroomWorkspace elige el plan del rediseño y Plan comparte use-plan-progress; suite rápida 3522/0 y pruebas viejas del plan en verde; reverificado tras sacar el plan nuevo de la isla en ClassroomWorkspace: fast 3523/0 y navegador de aulas en verde; reverificada tras la 5c.3b (fast 3507/0, navegador 63/63)", "candidate": "sha256:6b08a78fdca03927e19e6d152b52c7db4e24c93054fa03e9ff430d8af046e236"}
- **Blocker:** none

### TASK-002 — Retiro de la página de archivos
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-aulas-rutas.test.mjs
- **Acceptance:** `/files` responde 404; las reglas que hoy protegen `p4-web-client` y `p4-adapters` sobre la página se portan o se justifican antes de borrar; `features/files/api/client.ts`, el proxy y `pages/api` no cambian.
- **Scope:** ["tests/rediseno-aulas-rutas.test.mjs", "tests/platform-glass.test.mjs", "tests/p4-integration.test.mjs", "tests/entry-glass-browser.test.mjs", "tests/helpers/platform-polish/index.tsx", "tests/helpers/platform-polish/harness.mjs", "tests/helpers/platform-polish/api-fixture.ts"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-rutas.test.mjs tests/platform-glass.test.mjs; node scripts/run-complete-suite.mjs --group fast; navegador p4-integration, entry-glass-browser, rediseno-aulas-rutas-browser", "result": "unitarias 22 de 22; suite rapida 3500 pasan, 0 fallan; navegador p4-integration 9/9, entry-glass 7/7, rutas 7/7; tsc y lint en verde; reverificación con la 5b.2b (cambió rediseno-aulas-rutas.test.mjs): unitarias en verde dentro de la suite rápida 3500/0, rutas 7/7; reverificado en 5c.2: ClassroomWorkspace elige el plan del rediseño y Plan comparte use-plan-progress; suite rápida 3522/0 y pruebas viejas del plan en verde; reverificado tras sacar el plan nuevo de la isla en ClassroomWorkspace: fast 3523/0 y navegador de aulas en verde", "candidate": "sha256:3eaaee49508be3f2633ad26d6a4cdcb60f385b0db5594bdb4bc602ca3ccef98b"}
- **Blocker:** none

### TASK-003 — Colección e ingreso
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-coleccion.test.mjs
- **Acceptance:** parte 5b.1. `/mis-aulas` usa el menú del rediseño. La cabecera dice «Mis aulas» con su resumen («N aulas activas · M estudiantes», «Estás en N aulas» o «Entrá con el código que te pasa tu docente») y una sola acción principal: «Crear aula» para el docente, «Ingresar con un código» para el estudiante; ningún estado vacío la repite. El docente tiene las pestañas Activas, Borradores y Archivadas con su cantidad; el estudiante ve Activas y Archivadas sólo si tiene alguna archivada. Se conserva la búsqueda por nombre, materia o grupo (AU-13), con «Limpiar búsqueda» cuando no hay resultados. Cada aula es una tarjeta «Entrar al aula X» con portada, materia y grupo, temas dados, estudiantes o docente y barra de avance. Cada borrador sin publicar es una fila «Borrador · quedaste en el paso N, «paso»» con «Retomar» y «Eliminar borrador X» a la vista; eliminar sigue pidiendo confirmación y devuelve el foco a la pestaña Borradores. El estudiante ve cada invitación pendiente en una tarjeta con su vencimiento, «Ahora no» (la oculta en esta visita, sin rechazarla) y «Sumarme» (la acepta). Un enlace `?invitacion=` abre esa invitación en un diálogo. El ingreso con código mantiene sus dos pasos (ver el aula y después confirmar): «Buscar aula» y «Sumarme a esta aula». El campo agrupa el código como XXXX-XXXX sin rechazar los códigos anteriores de 6 dígitos, y un error conserva lo escrito. El asistente y el aula abierta desde un aviso conservan el tema anterior dentro de la página migrada.
- **Scope:** ["tests/rediseno-aulas-coleccion.test.mjs", "tests/rediseno-aulas-coleccion-browser.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-coleccion.test.mjs (+ rediseno-access, rediseno-foundation); run-complete-suite --group fast en tres tramos; navegador por archivo (rediseno-aulas-coleccion-browser, p5, p9-home, p9-home-recovery, brujula-complete, p6/p7/p8 y apoyo docente); tsc; lint:boundaries; check-frontend-architecture; docs:check", "result": "unitarias 32/32; suite rapida 2026+1009+492 pasan, 0 fallan; navegador todo en verde (coleccion 7/7, p5 13/13, p9-home 13/13, p9-home-recovery 6/6, brujula 1/1, resto en el registro); tsc, lint, arquitectura y docs sin errores; reverificación con la 5b.2c (rediseno-aulas-coleccion suma la guarda de estilos): 10/10, suite rápida 3499/0, navegador coleccion 7/7 y p5 13/13; reverificación con la 5c.1 (el aula deja de conservar el tema anterior): suite rápida 3506/0, navegador coleccion 7/7", "candidate": "sha256:9637921718f132b7bf0e9abf085852eb08a998ebbf2600ce9c945a5862adb835"}
- **Blocker:** none

### TASK-004 — Fijar en el muro
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-fijar-database.test.mjs
- **Acceptance:** parte 5e.1 (AU-7), sólo contrato. Migración aditiva: `wall_posts.pinned_at` y un índice único parcial que admite una sola publicación fijada por aula. `POST /:id/wall` admite `{action: 'pin', id}` y `{action: 'unpin', id}`: sólo el docente de un aula activa, con la revisión vigente, que avanza. Fijar otra desfija la anterior. Una publicación borrada no se fija, y desfijar una que no está fijada es `CONFLICT`. Borrar una publicación fijada la desfija. `GET /:id/wall` devuelve `pinned` (sólo en la primera página, respetando el filtro por tipo), y cada publicación trae `pinnedAt` y `canPin`. Sin cambios de pantalla.
- **Scope:** ["apps/api/src/modules/communication/wall/application/read-ports.ts", "apps/api/src/modules/communication/wall/application/wall-repository.ts", "apps/api/src/modules/communication/wall/application/wall.test.ts", "apps/api/src/modules/communication/wall/application/wall.ts", "apps/api/src/modules/communication/wall/infrastructure/wall-read.ts", "apps/api/src/modules/communication/wall/infrastructure/wall-repository.ts", "apps/api/src/modules/home/notifications/infrastructure/repository.test.ts", "apps/api/src/platform/database/rows.generated.ts", "docs/engineering/teaching/wall.md", "docs/foxmind-v1-functional-spec.md", "prisma/migrations/202612090002_wall_pinned_post/migration.sql", "prisma/schema.prisma", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/domain/communication/wall.ts", "tests/audit-resource-preview.jsx", "tests/classroom-people-wall-exact.test.mjs", "tests/helpers/classroom-interior-reference/redesign-client.ts", "tests/helpers/migration-inventory.mjs", "tests/helpers/platform-polish/classroom-data.ts", "tests/partial-unique-indexes-database.test.mjs", "tests/rediseno-aulas-fijar-database.test.mjs"]
- **Evidence:** {"command": "node --test (build de la API) tests/rediseno-aulas-fijar-database.test.mjs con y sin la mutación del control del docente, junto con sql-prepare, row-types, foreign-key-indexes, partial-unique-indexes, audit-wall y audit-wall-http (base propia); run-complete-suite --group fast", "result": "11/11; la mutación hace fallar la prueba nueva; fast 3537/0", "candidate": "sha256:e6044258e54f1705697c16900281a50c1f55151c8da0c130c562f6f74f05d940"}
- **Blocker:** none

### TASK-005 — Reglas de la colección anterior sobre las piezas nuevas
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-coleccion-reglas.test.mjs
- **Acceptance:** parte 5b.2a. Las reglas vigentes que hoy protegen las pruebas de la colección anterior quedan probadas sobre `ColeccionRediseno`, `ColeccionAulas` e `InvitacionesEnLinea`, sin cambiar producto: aceptar una invitación del enlace o de la colección (sin abrir el aula, vuelve a Activas, limpia la búsqueda, avisa con éxito), un fallo conserva el enlace y la invitación, el enlace no distingue mayúsculas y un doble clic responde una vez, el diálogo de invitación con portada, docente y ciclo y sin «Rechazar», el código en dos pasos con reintento si falla la confirmación, Guardar y salir abre Borradores y publicar vuelve a Activas con recarga, el tipo de los avisos de otra pantalla, lo que pide Inicio (ingreso y borrador), Archivadas como vista explícita con «Archivada» en la tarjeta del estudiante, estudiantes en singular y plural, «Sin temas» y «Plan no disponible», sin selector ni filtros, y búsqueda sin resultados y por nombre de borrador. Cada prueba falla si se rompe la regla.
- **Scope:** ["tests/rediseno-aulas-coleccion-reglas.test.mjs"]
- **Evidence:** {"command":"node --test tests/rediseno-aulas-coleccion-reglas.test.mjs; con dos fallas puestas (sin «Archivada», sin guarda de doble clic); node --test tests/audit-complete-suite.test.mjs tests/rediseno-aulas-coleccion.test.mjs; docs:check","result":"14/14 sobre el código actual; 12/14 con las fallas puestas (cada una rompe su prueba); 35/35 con la auditoría de la suite; docs sin errores","candidate":"sha256:8c1eae058a84adb57614c4b4fb51d9a86e51748f915f070b2cd6b18d6bf33305"}
- **Blocker:** none

### TASK-006 — Retiro de los componentes y la rama de la colección anterior
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-coleccion-reglas.test.mjs
- **Acceptance:** parte 5b.2b. Se retiran `ClassroomCollection`, `ClassroomCollectionCard`, `ClassroomCollectionFilters`, `ClassroomCollectionHero`, `PendingClassroomCard` y `PendingInvitations` (se conserva `InvitationPreview`, que usa la revisión de avisos), la rama de la colección vieja de `ClassroomsApp` y sus diálogos viejos de ingreso y borrado. Sin la página migrada, la colección muestra un aviso con el enlace a Mis aulas. Las pruebas de la colección anterior se retiran o pasan a las piezas nuevas; se conservan `collection-filter.ts`, las operaciones y los ganchos.
- **Scope:** ["tests/rediseno-aulas-coleccion-reglas.test.mjs"]
- **Evidence:** {"command":"node --test (14 archivos de la colección, Inicio, asistente, rutas y regresiones); run-complete-suite --group fast; navegador por archivo con build (coleccion, p5, p9-home, p9-home-recovery, brujula-complete, p7-notifications, p7-authoring, rutas); tsc; lint:boundaries; check-frontend-architecture; docs:check","result":"unitarias 105/105; suite rapida 3500 pasan, 0 fallan; navegador 7/7, 13/13, 13/13, 6/6, 1/1, 5/5, 7/7, 7/7; herramientas sin errores","candidate":"sha256:8c1eae058a84adb57614c4b4fb51d9a86e51748f915f070b2cd6b18d6bf33305"}
- **Blocker:** none

### TASK-007 — Retiro de los estilos de la colección anterior
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-coleccion.test.mjs
- **Acceptance:** parte 5b.2c. Se retiran las hojas y reglas que sólo servían a la colección anterior (`expedition-classrooms.css`, `.parity-catalog`, `.classrooms-welcome`, tarjetas, filtros y barra), conservando las del asistente, el aula y la revisión de avisos.
- **Scope:** ["tests/rediseno-aulas-coleccion.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-coleccion.test.mjs con y sin el cambio; brand-banners, brand-foundation, expedition-classrooms; run-complete-suite --group fast; navegador por archivo con build (coleccion, p5, p6-wall, p6-library, p6-plan, p7-authoring, p7-notifications, p8-progress, entry-glass); capturas con clases retiradas en el DOM", "result": "guarda RED sin el cambio y GREEN con él; 20/20 en las de marca; suite rapida 3499 pasan, 0 fallan; navegador 7/7, 13/13, 7/7, 5/5, 1/1, 7/7, 5/5, 7/7, 7/7; ninguna clase retirada presente en aula ni Mi estudio; reverificación con la 5c.1 (misma prueba, aserción del aula actualizada): suite rápida 3506/0", "candidate": "sha256:601a0aae1abe2ccf3af349a69f552cc88a73f5d88253f9ef90e0fc6981f70350"}
- **Blocker:** none

### TASK-008 — El aula en el menú nuevo, con su cabecera y sus pestañas
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-cabecera.test.mjs
- **Acceptance:** parte 5c.1. `/aulas/<id>/<pestaña>` usa el menú del rediseño. Arriba, «Volver a Mis aulas» vuelve a la colección. La cabecera tiene el color que sale de la portada (AU-2), con texto oscuro o blanco según el contraste (al menos 4,5:1 en todas las portadas, incluidas las claves viejas). Muestra «materia · división · año», el nombre y la marca «Archivada». Las cifras del docente son estudiantes, «X de N temas dados» y «N entregas por corregir»; las del estudiante, docente, temas dados y «N actividades abiertas». La acción es «Invitar estudiantes» (deshabilitada si el aula está archivada) para el docente y «Mi progreso» para el estudiante. Se conservan todas las pestañas de hoy (AU-6), como botones con `aria-current`. El contenido de cada pestaña sigue con el tema anterior hasta su parte.
- **Scope:** ["tests/rediseno-aulas-cabecera.test.mjs", "tests/rediseno-aulas-cabecera-browser.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-cabecera.test.mjs con y sin un color cambiado; run-complete-suite --group fast; tsc, lint:boundaries, check-frontend-architecture, docs:check; navegador por archivo con build (cabecera, rutas, coleccion, p5, p6-wall, p6-library, p6-plan, p6-mobile-navigation, p7-authoring, p7-notifications, p8-progress, p9-home, p9-membership-journey, student-summary-scroll, cinco de brujula); capturas a 1440, 375 y 320 px", "result": "color RED con la mutación y GREEN sin ella; cabecera 7/7; suite rapida 3506 pasan, 0 fallan; comprobaciones en verde; navegador cabecera 6/6, rutas 7/7, coleccion 7/7, p5 13/13, p6-wall 7/7, p6-library 5/5, p6-plan 1/1, p6-mobile 1/1, p7-authoring 7/7, p7-notifications 5/5, p8-progress 7/7, p9-home 13/13, membership 1/1, summary-scroll 1/1, brujula 1/1 x4 y 16/16; sin desborde a 320 px; reverificación sobre 286e39f1 con el guionado de las cifras: cabecera-browser 6/6; capturas de «Invitar alumnos» a 1440 px y «Salir del aula» a 375 px con sus estilos (los diálogos van dentro de la isla); reverificado en 5c.2b: rediseno-aulas-cabecera-browser 7/7 con el caso del modo foco; reverificado en 5c.3a con las reglas portadas: rediseno-aulas-cabecera 11/11 y rediseno-aulas-plan 18/18; reverificada tras la 5c.3b (fast 3507/0, navegador 63/63)", "candidate": "sha256:ed801acb4433b347ce98afa43d3a1b06d5f6ddafb4f7f65a0050d96ac9e9788d"}
- **Blocker:** none

### TASK-009 — El plan como recorrido
- **State:** DONE
- **Depends on:** TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-plan.test.mjs
- **Acceptance:** parte 5c.2. En el aula con el rediseño, el plan se lee como un recorrido. Arriba, «Tu grupo va por» (docente) o «Ahora están viendo» (estudiante) con el tema actual, su unidad, el avance por unidad y «Ir a ese tema»; con todo dado, «Plan completo». El tema actual («Estamos acá», D6) se deriva en el cliente: el que quedó como siguiente (NEXT) o, si no hay, el primero sin dar. Las unidades se pliegan; cada tema se abre en su lugar con sus materiales y actividades, con los mismos filtros del plan anterior (materiales listos, sin borrar ni reemplazar, del tema o de su unidad sin tema; actividades que nombran el tema). El resumen de un tema no dice «Sin recursos» mientras carga, y un error de lectura se muestra con «Reintentar». Sólo el docente de un aula activa marca dado o pendiente, sube un archivo o crea una actividad para el tema; una operación a la vez; deshacer restaura el estado anterior (incluido NEXT) con la revisión nueva; si el avance se guardó y el aula no se pudo volver a leer, «Actualizar Plan» recupera sin reenviar. Elegir, abrir o plegar no escribe. El estudiante conserva «Crear carpeta de estudio». Una unidad sin temas lo dice, sin dividir por cero.
- **Scope:** ["tests/rediseno-aulas-plan.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-plan.test.mjs con y sin mutaciones (filtro de reemplazados, bloqueo hasta actualizar, tema marcado abierto, aviso en su elemento); run-complete-suite --group fast; tsc, lint:boundaries, check-frontend-architecture, docs:check; navegador por archivo con build (p5, p6-plan, p6-library, p6-mobile-navigation, p8-progress, p9-home, p9-teaching-remainder, entry-glass, rediseno-aulas-cabecera, rediseno-aulas-rutas, brujula-material-agenda); capturas 1440/375/320", "result": "17/17; cada mutación hace fallar su prueba; fast 3523/0; comprobaciones en verde; navegador 13/13, 1/1, 5/5, 1/1, 7/7, 13/13, 1/1, 7/7, 6/6, 7/7, 1/1; sin desborde a 375 y 320 px; el plan va fuera de la isla del tema anterior; reverificado en 5c.3a con las reglas portadas: rediseno-aulas-cabecera 11/11 y rediseno-aulas-plan 18/18; reverificada tras la 5c.3b (fast 3507/0, navegador 63/63)", "candidate": "sha256:0e51fcf49369239f36e8acf2a3894f6ccef6914b56af55bc8cbf1376f8b780c5"}
- **Blocker:** none

### TASK-010 — Modo foco de actividades con el menú y la cabecera nuevos
- **State:** DONE
- **Depends on:** TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-cabecera-browser.test.mjs
- **Acceptance:** parte 5c.2b. Al crear, editar, responder o corregir una actividad dentro del aula con el rediseño, la actividad ocupa la pantalla como en el aula anterior: no se ven el menú, «Volver a Mis aulas», la cabecera ni las pestañas. Los avisos del aula quedan. Al cerrar el editor vuelven el menú, la cabecera y las pestañas.
- **Scope:** ["apps/web/src/features/classrooms/styles/rediseno/aula.css", "tests/rediseno-aulas-cabecera-browser.test.mjs"]
- **Evidence:** {"command":"navegador rediseno-aulas-cabecera-browser sin la regla y con ella; p7-authoring-integration; node --test rediseno-foundation y rediseno-aulas-cabecera","result":"sin la regla falla el caso nuevo (.fmr-nav visible); con la regla 7/7; p7-authoring 7/7; capa del redise\u00f1o en verde","candidate":"sha256:71effd35d30f6167ba6c714de5efc1bd37ff26e567cbb5d7b3ea14a7a230fe4e"}
- **Blocker:** none

### TASK-011 — Reglas del aula anterior en las pruebas nuevas
- **State:** DONE
- **Depends on:** TASK-009, TASK-010
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-plan.test.mjs, tests/rediseno-aulas-cabecera.test.mjs
- **Acceptance:** parte 5c.3a, sólo pruebas. Antes de retirar el aula anterior, las pruebas nuevas cubren lo que protegían las viejas y todavía no estaba cubierto. Con la lectura real, el plan pide materiales y actividades sólo con GET, reintenta tras un error y, sin `onOpenMaterial`, abre el archivo protegido con vista previa sólo si se puede. Cada pestaña lleva a su sección en orden y por rol. «Invitar» invita. La portada es su ilustración, decorativa. Los avisos del aula (archivada, éxito, error con «Actualizar aula») y el aula sin datos (carga, error, error sin mensaje) se ven sin inventar pestañas.
- **Scope:** ["tests/rediseno-aulas-plan.test.mjs", "tests/rediseno-aulas-cabecera.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-plan.test.mjs tests/rediseno-aulas-cabecera.test.mjs, con y sin una mutación de la vista previa; run-complete-suite --group fast", "result": "29/29; la mutación (vista previa sin previewable) hace fallar la lectura real; fast en verde; reverificada tras la 5c.3b (fast 3507/0, navegador 63/63)", "candidate": "sha256:cc227a26274f94c9946fb10644ee5e421fe1955561fe944c00c25a55a7fbca89"}
- **Blocker:** none

### TASK-012 — Retiro de la cabecera, las pestañas y el plan anteriores
- **State:** DONE
- **Depends on:** TASK-011
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-cabecera.test.mjs, tests/rediseno-aulas-plan.test.mjs, tests/folder-platform.test.mjs, tests/foxmind-3d-flows.test.mjs, tests/foxmind-3d-flows-targets.test.mjs, tests/classroom-interior-redesign.test.mjs, run-complete-suite --group fast y las pruebas de navegador del aula
- **Acceptance:** parte 5c.3b. El aula sólo existe con el rediseño: `rediseno` es obligatorio en `ClassroomView`, sin la rama de migas, cabecera y pestañas anteriores ni el plan anterior. Se retiran `ClassroomHeader`, el componente `ClassroomNavigation` (queda `classroomSections`), `Plan`, `PlanWorkspace` y su hoja; `ResourcePresentation` pasa a `recorrido.ts`. Las pruebas que sólo protegían lo retirado se borran (sus reglas ya están en las nuevas, TASK-011) y las que montan el aula pasan el rediseño. Los estilos anteriores quedan para la parte siguiente.
- **Scope:** ["apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomPlan.tsx", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/features/classrooms/index.ts", "apps/web/src/features/classrooms/workspace/ClassroomNavigation.tsx", "apps/web/src/features/curriculum/index.ts", "apps/web/src/features/curriculum/plan/recorrido.ts", "apps/web/src/features/curriculum/plan/PlanRecorrido.tsx", "apps/web/src/features/curriculum/plan/TemaRecorrido.tsx", "tests/rediseno-aulas-cabecera.test.mjs", "tests/rediseno-aulas-plan.test.mjs", "tests/folder-platform.test.mjs", "tests/foxmind-3d-flows.test.mjs", "tests/foxmind-3d-flows-targets.test.mjs", "tests/grading-ai-ui.test.mjs", "tests/classroom-interior-redesign.test.mjs", "tests/classroom-plan-library-exact.test.mjs", "tests/expedition-classrooms.test.mjs"]
- **Evidence:** {"command":"run-complete-suite --group fast; tsc; check-frontend-architecture; lint:boundaries; docs:check; run-4c3 con 11 pruebas de navegador del aula","result":"fast 3507/0; tsc, l\u00edmites, lint y docs en verde; navegador 63/63 (cabecera 7, rutas 7, entry-glass 7, p5 13, p6-plan 1, p6-library 5, p6-mobile 1, p8-progress 7, p9-home 13, p9-teaching 1, brujula-material-agenda 1)","candidate":"sha256:7e9fcf59941f67ca01b276a1ee58a81bab0b1e20d791c2eb4f3aa86a825caba8"}
- **Blocker:** none

### TASK-013 — Retiro de los estilos de la cabecera, las pestañas y las migas anteriores
- **State:** DONE
- **Depends on:** TASK-012
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-cabecera.test.mjs
- **Acceptance:** parte 5c.3c, sin cambiar producto. Salen de la cascada las reglas que sólo servían a la cabecera, las pestañas y las migas del aula anterior (`class-mast` y sus partes `-art` y `-text`, `bb-class`, `parity-room-header`, `parity-room-identification`, `parity-room-identity`, `parity-room-miniature`, `parity-room-pending`, `parity-room-primary-action`, `parity-room-quick-links`, `parity-room-breadcrumb`, `parity-room-navigation`, `brujula-breadcrumb`, `classroom-back`, `class-tabs`, `brujula-class-tabs` y `classroom-section-navigation`). En una regla con varios selectores se quitan sólo los que nombran una clase retirada; los `@media` que quedan vacíos se quitan. Se conservan `.p5-section-head`, `.cl-section`, `.classroom-inline-empty` y `fm3-plan-surface`. La guarda nueva falla si alguna de esas clases vuelve a una hoja.
- **Scope:** ["apps/web/src/application/shell/styles/brujula-parity.css", "apps/web/src/application/shell/styles/brujula-workspaces.css", "apps/web/src/application/workflows/activity-session/activity-session.module.css", "apps/web/src/features/classrooms/styles/classroom-experience.module.css", "apps/web/src/features/classrooms/styles/classroom-interior-redesign.css", "apps/web/src/features/classrooms/styles/classroom-workspace.css", "apps/web/src/features/classrooms/styles/expedition-room.css", "apps/web/src/features/classrooms/styles/parity-classroom-fidelity.css", "apps/web/src/features/classrooms/styles/parity-classroom-interior-exact.css", "apps/web/src/features/classrooms/styles/parity-classrooms.css", "tests/rediseno-aulas-cabecera.test.mjs", "tests/expedition-classrooms.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-cabecera.test.mjs con las hojas anteriores y con las nuevas; tests/expedition-classrooms.test.mjs; run-complete-suite --group fast; tsc -p apps/web; check-frontend-architecture; docs:check; navegador por archivo con build (cabecera, rutas, entry-glass, p5, p6-plan, p6-library, p6-mobile, p8-progress, p9-home, p9-teaching, brujula-material-agenda)", "result": "guarda RED con las hojas anteriores y GREEN con las nuevas; fast 3508/0; tsc, límites y docs en verde; navegador 11 de 11 archivos en verde (cabecera 7/7 incluido el estudiante a 375 px sin desborde); p9-home falló dos veces seguidas en una aserción de la API de avisos (WALL_NOTICE del aula B) y pasó en las dos corridas siguientes con el mismo código, y también sobre la 5c.3b: se registra como intermitente", "candidate": "sha256:3eb4de619f5304b0546c068cd4648114e0098d2f8cf4c447271fa84a7c9ec0de"}
- **Blocker:** none

### TASK-014 — Relacionar un material con otros temas (contrato)
- **State:** DONE
- **Depends on:** TASK-013
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-relacionar-database.test.mjs
- **Acceptance:** parte 5d.1 (AU-5), sólo contrato. Migración aditiva `material_topics(material_id, topic_id, unit_id, classroom_id, created_at)` con claves compuestas hacia el material y el tema del mismo aula. `POST /:id/library` admite `{action: 'relate', id, topicIds}`: sólo el docente de un aula activa, con la revisión vigente, que avanza; deja relacionados exactamente esos temas (hasta 50, sin repetidos, sin el de origen, todos del aula); vacío los quita. Material borrado o reemplazado: `CONFLICT`. `GET /:id/library` devuelve `relatedTopicIds` en el orden del plan, para ambos roles. Cambiar el tema de origen a uno relacionado lo saca de los relacionados; una revisión de un apunte los conserva; borrar el material los quita. Sin cambios de pantalla.
- **Scope:** ["prisma/migrations/202612090001_material_topics/migration.sql", "prisma/schema.prisma", "apps/api/src/platform/database/rows.generated.ts", "apps/api/src/modules/materials/library/application/library.ts", "apps/api/src/modules/materials/library/application/library-repository.ts", "apps/api/src/modules/materials/library/infrastructure/library-repository.ts", "apps/api/src/modules/materials/library/application/library-repository.test.mjs", "src/core/contracts/materials.ts", "apps/web/src/features/materials/model/materials-operations.ts", "tests/rediseno-aulas-relacionar-database.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/engineering/teaching/library.md", "docs/foxmind-v1-functional-spec.md", "scripts/complexity-baseline.json", "tests/helpers/migration-inventory.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-relacionar-database.test.mjs con y sin la mutación del tema de origen; run-complete-suite --group fast; run-complete-suite --group owned-db (los 4 archivos que no corrieron por initdb, aparte con envoltorios sin privilegios); tsc -p apps/web; build-api; lint:boundaries; docs:check", "result": "prueba nueva 2/2 y falla con la mutación; fast 3512/0; owned-db 978/1 por initdb como root, y los 4 archivos restantes 11/11 con envoltorios; tsc, build, límites y docs en verde", "candidate": "sha256:094b1f39cc4747bb73ae07860f0884376e2ef9f5629fc0c15d439a0bf0001e5d"}
- **Blocker:** none

### TASK-015 — La biblioteca con el diseño nuevo y relacionar desde el material
- **State:** DONE
- **Depends on:** TASK-014
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-005
- **Verification:** tests/rediseno-aulas-biblioteca.test.mjs, tests/p6-library-integration.test.mjs
- **Acceptance:** parte 5d.2. La biblioteca del aula va fuera de la isla del tema anterior, con búsqueda y filtro por unidad o tema (que también encuentra los materiales relacionados con ese tema). Cada fila muestra el material, su lugar en el plan, en qué se usa y «También en», en el orden del plan y sin temas que ya no están. El lector se abre en un panel lateral: vista previa si se puede, descarga si está listo, dónde más está y en qué actividades se usa. Un material borrado o retenido por la revisión no se abre y la lista dice por qué. Al publicar, el docente ve «Material publicado.»; el material pedido desde Inicio se abre si está listo y uno que no existe se avisa. El docente de un aula activa sube con el diálogo de siempre («Subir material» abre «Subir archivo») y relaciona el material con otros temas (AU-5): no se ofrece el tema de origen, se guarda exactamente lo elegido con la revisión vigente y un conflicto se explica sin darlo por guardado. El estudiante y el aula archivada no suben ni relacionan. El plan muestra en cada tema los materiales relacionados con él.
- **Scope:** ["apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx", "apps/web/src/features/materials/catalog/RelacionarTemas.tsx", "apps/web/src/features/materials/catalog/biblioteca.ts", "apps/web/src/features/materials/reader/LectorMaterial.tsx", "apps/web/src/features/materials/styles/rediseno/biblioteca.css", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/features/curriculum/plan/recorrido.ts", "tests/rediseno-aulas-biblioteca.test.mjs", "tests/p6-library-integration.test.mjs", "tests/brujula-material-agenda-browser.test.mjs", "tests/p9-teaching-remainder-integration.test.mjs", "tests/foxmind-3d-flows-targets.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-biblioteca.test.mjs con y sin la mutación del aviso de publicación; run-complete-suite --group fast; lint:boundaries; docs:check; tsc -p apps/web; navegador con build por archivo (p6-library, p6-plan, rediseno-aulas-cabecera-browser, rediseno-aulas-rutas-browser, p6-mobile-navigation, p9-home, brujula-material-agenda, p9-teaching-remainder)", "result": "12/12 y la mutación hace fallar el caso del aviso; fast 3524/0; comprobaciones en verde; navegador 8 de 8 archivos en verde (brujula-material-agenda y p9-teaching-remainder tras cambiar a «Subir material» y sumar el aviso «Material publicado.»)", "candidate": "sha256:82ceaffde36704410651911f1c808e2437e82d21f30f8f1a6470ec20bc4d9578"}
- **Blocker:** none

### TASK-016 — Relacionar desde un tema del plan (contrato)
- **State:** DONE
- **Depends on:** TASK-014
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-relacionar-tema-database.test.mjs
- **Acceptance:** parte 5d.3 (AU-5), sólo contrato y sin migraciones. `POST /:id/library` admite `{action: 'relateTopic', topicId, materialIds}`: deja relacionados con ese tema exactamente esos materiales, de cualquier unidad (hasta 200, sin repetidos). `POST /:id/activities` admite `{action: 'relateTopic', topicId, activityIds}`: suma el tema al final de los temas de cada actividad pedida (hasta 100 temas) y lo quita de las que no se piden; una actividad sin temas pasa a nacer en él. El tema donde nace un material o una actividad no se relaciona ni se quita así. Sólo el docente de un aula activa, con la revisión vigente, que avanza, en una transacción. Tema de otra aula o elemento desconocido: `FORBIDDEN`; claves de más o de menos: `INVALID_INPUT`.
- **Scope:** ["apps/api/src/modules/activities/authoring/application/activity-authoring.ts", "apps/api/src/modules/activities/authoring/application/authoring-repository.ts", "apps/api/src/modules/activities/authoring/infrastructure/authoring-repository.ts", "apps/api/src/modules/activities/domain/activity-policy.ts", "apps/api/src/modules/activities/domain/topic-selection.ts", "apps/api/src/modules/materials/library/application/library-repository.test.mjs", "apps/api/src/modules/materials/library/application/library-repository.ts", "apps/api/src/modules/materials/library/application/library.ts", "apps/api/src/modules/materials/library/infrastructure/library-repository.ts", "apps/web/src/features/materials/model/materials-operations.ts", "docs/engineering/teaching/library.md", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/complexity-baseline.json", "tests/backend-authoring-repository.test.mjs", "tests/rediseno-aulas-relacionar-tema-database.test.mjs"]
- **Evidence:** {"command": "node --test (build de la API) tests/rediseno-aulas-relacionar-tema-database.test.mjs con y sin la mutación del tema donde nace, junto con rediseno-aulas-relacionar-database, sql-prepare-database, row-types-database y backend-authoring-repository; run-complete-suite --group fast", "result": "27/27; la mutación hace fallar la aserción nueva sobre activity_topics; fast 3527/0", "candidate": "sha256:911f7d2ac82bd524420e36a334e5821fac42b0ee6c16edf74e3c9d8a88600071"}
- **Blocker:** none

### TASK-017 — «Relacionar» desde el tema del plan
- **State:** DONE
- **Depends on:** TASK-015, TASK-016
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-005
- **Verification:** tests/rediseno-aulas-relacionar-plan.test.mjs, tests/p6-plan-integration.test.mjs
- **Acceptance:** parte 5d.4 (AU-5). En cada tema del plan, el docente de un aula activa tiene «Relacionar» junto a «Subir» y «Crear». El panel lista los materiales vigentes de la biblioteca (sin borrados ni reemplazados) o las actividades del aula, de cualquier unidad, con su unidad y su tipo, y se puede buscar por nombre. Lo que nace en el tema se ve fijo como «Ya es de este tema» y no se elige. «Confirmar» deja relacionados exactamente los elegidos con `relateTopic` (TASK-016) y la revisión vigente, y avisa cuántos se sumaron y quitaron; un conflicto de revisión se explica sin darlo por guardado. Sin nada para relacionar, el panel lo dice. El estudiante y un aula archivada no ven «Relacionar». El plan muestra en el tema las actividades relacionadas con él.
- **Scope:** ["apps/web/src/features/curriculum/plan/PlanRecorrido.tsx", "apps/web/src/features/curriculum/plan/RelacionarConTema.tsx", "apps/web/src/features/curriculum/plan/TemaRecorrido.tsx", "apps/web/src/features/curriculum/plan/recorrido.ts", "apps/web/src/features/curriculum/styles/rediseno/plan.css", "docs/engineering/teaching/plan.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/p6-plan-integration.test.mjs", "tests/rediseno-aulas-relacionar-plan.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-relacionar-plan.test.mjs con y sin la mutación de materiales reemplazados; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; navegador con build por archivo (p6-plan, p6-library, rediseno-aulas-cabecera-browser, p9-teaching-remainder, p6-mobile-navigation)", "result": "6/6 y la mutación hace fallar 2; fast 3533/0; comprobaciones en verde; navegador 5 de 5 archivos en verde", "candidate": "sha256:26cfbf5faa5b1364609675312f0a01efd733354fc36e1a424702efdff9002e59"}
- **Blocker:** none

### TASK-018 — Rol del autor y a quién responde en el muro (contrato)
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-respuestas-database.test.mjs
- **Acceptance:** parte 5e.2, sólo contrato. Migración aditiva `202612090003_wall_reply_to`: `wall_replies.reply_to_id`, con clave foránea compuesta `(reply_to_id, post_id)` hacia una respuesta del mismo hilo, y su índice. Responder admite `replyToId` opcional: una respuesta desconocida o de otro hilo es `FORBIDDEN` y una borrada es `CONFLICT`. Cada publicación y respuesta trae `authorRole` (`teacher` o `student`) y, en las respuestas, `replyToId` y `replyToName`. Sin cambios de pantalla.
- **Scope:** ["apps/api/src/modules/communication/wall/application/read-ports.ts", "apps/api/src/modules/communication/wall/application/wall-repository.ts", "apps/api/src/modules/communication/wall/application/wall.test.ts", "apps/api/src/modules/communication/wall/application/wall.ts", "apps/api/src/modules/communication/wall/infrastructure/wall-read.ts", "apps/api/src/modules/communication/wall/infrastructure/wall-repository.ts", "apps/api/src/modules/home/notifications/infrastructure/repository.test.ts", "apps/api/src/platform/database/rows.generated.ts", "docs/engineering/teaching/wall.md", "docs/foxmind-v1-functional-spec.md", "prisma/migrations/202612090003_wall_reply_to/migration.sql", "prisma/schema.prisma", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/domain/communication/wall.ts", "tests/audit-resource-preview.jsx", "tests/classroom-people-wall-exact.test.mjs", "tests/helpers/classroom-interior-reference/redesign-client.ts", "tests/helpers/migration-inventory.mjs", "tests/helpers/platform-polish/classroom-data.ts", "tests/rediseno-aulas-respuestas-database.test.mjs"]
- **Evidence:** {"command": "node --test (build de la API) tests/rediseno-aulas-respuestas-database.test.mjs con y sin la mutación de la respuesta borrada, junto con fijar, sql-prepare, row-types, foreign-key-indexes, partial-unique-indexes, audit-wall y audit-wall-http (base propia); run-complete-suite --group fast", "result": "12/12; la mutación hace fallar la prueba nueva; fast 3539/0 (tras partir parseWallMutation por el tope de complejidad)", "candidate": "sha256:145a2546ba1b1139d10aaf818b03677895fc1261933c31b6ba5f231422a7495f"}
- **Blocker:** none

### TASK-019 — El muro con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-004, TASK-018
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-005
- **Verification:** tests/rediseno-aulas-muro.test.mjs, tests/p6-wall-integration.test.mjs
- **Acceptance:** parte 5e.3 (AU-7 y AU-8). El muro del aula va fuera de la isla del tema anterior. Publicar va en línea, con título y mensaje, para quien puede escribir; un aula archivada sólo se lee. La publicación fijada encabeza el muro, marcada «Fijado», sin repetirse al sumar páginas. Cada publicación conserva título, tipo, editar y borrar (AU-8); muestra «Docente» en lo que escribe el docente y, en una respuesta, a quién responde. Se responde a la publicación o a una respuesta, en línea. Sólo el docente fija o desfija. Sin permisos, en un aula archivada o en lo borrado no hay acciones, y lo borrado dice «Contenido eliminado». Un error del servidor ofrece «Actualizar Muro». El aviso de Inicio («publicar aviso») abre el redactor.
- **Scope:** ["apps/web/src/application/shell/styles/product.css", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/features/communication/index.ts", "apps/web/src/features/communication/muro/ComponerMuro.tsx", "apps/web/src/features/communication/muro/MuroRediseno.tsx", "apps/web/src/features/communication/muro/PublicacionMuro.tsx", "apps/web/src/features/communication/muro/muro.ts", "apps/web/src/features/communication/styles/rediseno/muro.css", "docs/engineering/teaching/wall.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/brujula-complete-browser.test.mjs", "tests/foxmind-3d-flows-targets.test.mjs", "tests/foxmind-3d-flows.test.mjs", "tests/p6-wall-integration.test.mjs", "tests/p9-teaching-remainder-integration.test.mjs", "tests/rediseno-aulas-cabecera-browser.test.mjs", "tests/rediseno-aulas-muro.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-muro.test.mjs con y sin la mutación de canPin; run-complete-suite --group fast; navegador con build por archivo (p6-wall, p9-teaching-remainder, brujula-complete, entry-glass, p9-home, p6-mobile-navigation, rediseno-aulas-rutas-browser, rediseno-aulas-cabecera-browser, p7-notifications)", "result": "7/7 y la mutación hace fallar 1; fast 3546/0; navegador 9 de 9 archivos en verde (cabecera tras pasar a la región «Muro del aula»)", "candidate": "sha256:8f794a016c8d0be4c6a81b11fde87a90cbd202ad747a9ea2133720a2964e5c8b"}
- **Blocker:** none

### TASK-020 — «Pedir lectura» a pedido del docente (contrato)
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/student-ai-integration.test.mjs
- **Acceptance:** parte 5f.1 (AU-10), sólo contrato y sin migraciones.
  - `POST /:id/members/:sid/ai-summary`, sin cuerpo, encola la lectura de Foxy para la evidencia actual. Sólo el docente de un aula activa, para un alumno vigente: estudiante, otro docente, alumno o aula desconocidos dan `FORBIDDEN`, y un aula archivada da `CONFLICT`.
  - Sin saldo mensual no se encola: responde `FAILED` con `AI_MONTHLY_BUDGET_EXCEEDED`.
  - Sin evidencia responde `INSUFFICIENT_EVIDENCE`. Pedir sobre una lectura lista no la vuelve a generar.
  - La generación automática se apaga: el worker sólo atiende pedidos en cola. Si la evidencia cambió, el pedido viejo queda `STALE` y se genera con la actual.
  - `GET` devuelve `AVAILABLE` sin pedido para la evidencia actual y `PENDING` con el pedido en cola.
  - Las lecturas ya generadas se siguen mostrando: `GET` devuelve la última lista como `STALE`, sin su mapa de referencias.
- **Scope:** ["apps/api/src/bootstrap/academic-http-services.ts", "apps/api/src/modules/grading/progress/application/progress.ts", "apps/api/src/modules/grading/progress/infrastructure/progress-repository.ts", "apps/api/src/modules/grading/review/application/http-operations.ts", "apps/api/src/modules/grading/review/application/repository-contracts.test.mjs", "apps/api/src/modules/grading/review/presentation/academic-routes.ts", "apps/api/src/modules/grading/student-analysis/infrastructure/student-ai/worker.ts", "apps/web/src/application/server/classroom-proxy.ts", "apps/web/src/features/grading/api.ts", "apps/web/src/features/grading/model/grading-operations.ts", "apps/web/src/features/grading/progress/StudentAiSummary.tsx", "docs/engineering/ai/student-analysis.md", "docs/foxmind-v1-functional-spec.md", "tests/backend-academic-routes.test.mjs", "tests/backend-academic-runtime.test.mjs", "tests/grading-participation-modules.test.mjs", "tests/helpers/academic-fixture.ts", "tests/student-ai-integration.test.mjs"]
- **Evidence:** {"command": "node --test (build de la API) tests/student-ai-integration.test.mjs con y sin la mutación de la generación automática, junto con classroom-attempt-api, ai-execution-policy, sql-prepare, row-types y teacher-writing-backend-db (base propia); run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check", "result": "36/36; la mutación hace fallar 2; fast 3548/0; comprobaciones en verde", "candidate": "sha256:b0c3d153ba5dd76695b659a2fe3dfcfd9d0358a40b73b75354fbf0e41e05033f"}
- **Blocker:** none

### TASK-021 — «Para reforzar» y «Lo que mejor te sale» del estudiante (contrato)
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-para-reforzar-database.test.mjs
- **Acceptance:** parte 5f.2 (AU-14), sólo contrato y sin migraciones.
  - La proyección propia de `getProgress` suma `topics: { best, reinforce }`. Cada entrada tiene `topicId`, `name`, `average` y `graded`.
  - Sólo cuentan las notas efectivas publicadas; una corrección guardada sin publicar no entra. Cada actividad aporta su nota a todos sus temas relacionados (`activity_topics`, con el tema de origen como respaldo).
  - Por tema se promedia con la regla exacta de rendimiento y se redondea half-up al presentar.
  - `best`: promedio de 8 o más, de mayor a menor. `reinforce`: menos de 6, de menor a mayor. Los empates siguen el orden del plan, y cada lista muestra hasta 3 temas.
  - Los cortes son orientativos, no una aprobación. El docente (`classroom`) y la ficha (`member`) no reciben el campo.
- **Scope:** ["apps/api/src/modules/grading/domain/progress-calculation.ts", "apps/api/src/modules/grading/progress/application/progress.ts", "apps/api/src/modules/grading/progress/infrastructure/progress-repository.ts", "apps/api/src/modules/grading/review/application/repository-contracts.test.mjs", "docs/engineering/grading/progress.md", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/contracts/grading.ts", "tests/classroom-progress-exact.test.mjs", "tests/grading-participation-modules.test.mjs", "tests/rediseno-aulas-para-reforzar-database.test.mjs"]
- **Evidence:** {"command": "node --test (build de la API) tests/rediseno-aulas-para-reforzar-database.test.mjs con y sin la mutación del corte de reforzar (base propia); classroom-progress-exact; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check", "result": "1/1; la mutación la hace fallar; fast 3548/0; comprobaciones en verde", "candidate": "sha256:ade56adea3521d1f4e004ba903fd5eeceb6f268a386799275a2cb60b7394a5f8"}
- **Blocker:** none

### TASK-022 — Estudiantes en una tabla y la ficha como página
- **State:** DONE
- **Depends on:** TASK-020, TASK-021
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-estudiantes.test.mjs
- **Acceptance:** parte 5f.3 (pantalla, AU-10 y AU-16), sin cambios de contrato.
  - Estudiantes del docente es una tabla con el rediseño, fuera de la isla. Muestra estudiante, semáforo de acompañamiento, promedio publicado y entregas a término (sobre las que ya cerraron).
  - Cada fila abre la ficha como página, en `/aulas/<id>/estudiantes/<estudiante>`. Una dirección con un estudiante que no es un id válido no abre nada. «Volver a Estudiantes» deja la tabla.
  - En Inicio la ficha sigue siendo un diálogo. En un aula archivada «Ver ficha» abre los registros de siempre.
  - La lectura de Foxy se pide desde la ficha con «Pedir lectura». El botón aparece sólo con algo para pedir: sin pedido para la evidencia actual, con la evidencia cambiada o con un fallo que no sea de saldo.
  - Código e invitaciones siguen en Estudiantes, con el tema anterior, hasta 5g (TASK-024 los muda a Ajustes). Compañeros del estudiante e Historial no cambian.
- **Scope:** ["apps/web/src/application/navigation/aula-rutas.ts", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/EstudiantesAula.tsx", "apps/web/src/application/workflows/classroom-workspace/use-classroom-navigation.ts", "apps/web/src/features/classrooms/index.ts", "apps/web/src/features/classrooms/members/EstudiantesRediseno.tsx", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "apps/web/src/features/grading/progress/StudentAiSummary.tsx", "apps/web/src/features/teacher-support/TeacherSupportDialog.tsx", "apps/web/src/features/teacher-support/teacher-support.module.css", "apps/web/src/screens/classrooms-screen.tsx", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/audit-resource-preview.jsx", "tests/p5-integration.test.mjs", "tests/p8-progress-integration.test.mjs", "tests/rediseno-aulas-estudiantes.test.mjs", "tests/teacher-support-flow.test.mjs", "tests/teacher-support-sharing-flow.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-estudiantes.test.mjs con y sin la mutación de «Pedir lectura»; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check; navegador sobre el commit (base propia): student-summary-scroll, teacher-support-flow, teacher-support-sharing-flow, p8-progress-integration, rediseno-aulas-cabecera-browser, rediseno-aulas-rutas-browser, p5-integration", "result": "5/5; la mutación la hace fallar; fast 3553/0; comprobaciones en verde; navegador 7/7", "candidate": "sha256:0ad76baaa467c3982132fb932f18418e19621a1c10718ead3515fdbccc2e4888"}
- **Blocker:** none

### TASK-023 — «Mi progreso» con temas y «Salir del aula» en un menú
- **State:** DONE
- **Depends on:** TASK-021, TASK-022
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-mi-progreso.test.mjs
- **Acceptance:** parte 5f.4 (AU-14 y AU-6), sin cambios de contrato.
  - «Mi progreso» del estudiante muestra «Para reforzar» y «Lo que mejor te sale» con los temas de la 5f.2. Sólo nombres, sin promedios por tema.
  - Con temas para reforzar invita a «Practicarlos en Mi estudio». Sin temas dice «Nada urgente por ahora» o «Todavía no se destaca un tema».
  - «Salir del aula» pasa del pie de Compañeros a un menú del estudiante en la cabecera («Más acciones del aula»), con la misma confirmación, también en un aula archivada. El docente no tiene ese menú.
  - La cabecera ya no oculta lo que desborda, para que el menú se vea entero; la textura se recorta sola.
- **Scope:** ["apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/aula-rediseno.tsx", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "apps/web/src/features/classrooms/workspace/CabeceraAula.tsx", "apps/web/src/features/grading/progress/Progress.tsx", "apps/web/src/features/grading/progress/TemasDelEstudiante.tsx", "apps/web/src/features/grading/ui/grading.module.css", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/foxmind-3d-flows.test.mjs", "tests/p8-publication-tp-integration.test.mjs", "tests/rediseno-aulas-mi-progreso.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-mi-progreso.test.mjs con y sin la mutación de las listas; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check; navegador sobre el commit (base propia): p8-publication-tp-integration, rediseno-aulas-cabecera-browser, p8-progress-integration", "result": "2/2; la mutación la hace fallar; fast 3555/0; comprobaciones en verde; navegador 3/3", "candidate": "sha256:3cb4bfd4ef79c29159897a1fca4bfab4eac6242485c329e7572e523541462e3a"}
- **Blocker:** none

### TASK-024 — Ajustes del aula con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-022
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-ajustes.test.mjs
- **Acceptance:** parte 5g, sin cambios de contrato.
  - Ajustes va fuera de la isla del tema anterior, en tarjetas: datos del aula, corrección asistida con interruptor, portada, código de acceso con invitaciones, y estado del aula.
  - Las reglas no cambian:
    - el ciclo lectivo es de sólo lectura y se define al crear;
    - la corrección asistida sólo se apaga cuando el servicio no está disponible;
    - un conflicto conserva el borrador y ofrece «Recargar configuración»;
    - archivar y reactivar piden confirmación;
    - un aula archivada no edita ni invita.
  - El código y las invitaciones se mudan de Estudiantes a Ajustes, con «Invitar por correo». Estudiantes conserva «Invitar estudiantes» en un aula activa.
- **Scope:** ["apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/features/classrooms/members/ClassroomMembers.tsx", "apps/web/src/features/classrooms/settings/ClassroomSettings.tsx", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/folder-platform.test.mjs", "tests/rediseno-aulas-ajustes.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-ajustes.test.mjs; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check; navegador sobre f5d72b1 (base propia): p5-integration, p5-international-invitations, rediseno-aulas-cabecera-browser, rediseno-aulas-rutas-browser, rediseno-aulas-coleccion-browser, p9-home-integration, p3-browser, brujula-responsive-browser, brujula-material-agenda-browser", "result": "ajustes 3/3; fast 3558/0; comprobaciones en verde; navegador 9 de 9 archivos en verde; p9-home-integration falló una vez en una notificación del muro (fuera del alcance de 5g) y pasó al repetirlo solo", "candidate": "sha256:d1deef3f2729e1ee1742ba54d4f5c7d00e19000e5bba8bda81597fc63847257a"}
- **Blocker:** none

### TASK-025 — El asistente de aula con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-024
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-aulas-asistente.test.mjs
- **Acceptance:** parte 5h (AU-3), sin cambios de contrato.
  - El asistente para crear un aula va en el menú nuevo, con el diseño nuevo: riel con los pasos, la vista previa del aula y el aviso de privacidad, cuerpo con el paso, y pie con «Guardar y salir», «Atrás» y la acción del paso.
  - Las reglas se conservan (AU-3): archivo aprobado, división y año obligatorios, zona fija al crear, autoguardado del borrador (AU-4), análisis aceptado sólo al aplicarlo.
  - El riel deja ir a cualquier paso ya alcanzado. Saltar hacia adelante exige que los pasos intermedios sigan siendo válidos, así que no esquiva ninguna regla.
  - Al crear el aula, se abre en Ajustes, donde está su código para invitar. Sin una página que abra el aula, vuelve a Activas con el aviso de siempre.
  - Las piezas internas suman clases `fmr-asist-*` junto a las anteriores. El asistente de carpetas de Mi estudio conserva su tema hasta su corte.
- **Scope:** ["apps/web/src/application/shell/styles/product.css", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx", "apps/web/src/features/classrooms/creation/ClassroomProcessing.tsx", "apps/web/src/features/classrooms/creation/ClassroomWizardCover.tsx", "apps/web/src/features/classrooms/creation/RielAsistente.tsx", "apps/web/src/features/classrooms/creation/WizardGeneral.tsx", "apps/web/src/features/classrooms/creation/WizardReview.tsx", "apps/web/src/features/classrooms/index.ts", "apps/web/src/features/classrooms/styles/rediseno/asistente.css", "apps/web/src/features/curriculum/extraction/ExtractionEditor.tsx", "apps/web/src/features/curriculum/extraction/WizardSuggestions.tsx", "apps/web/src/features/curriculum/plan/WizardPlan.tsx", "apps/web/src/screens/classrooms-screen.tsx", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/helpers/wizard-reference/component-harness.mjs", "tests/rediseno-aulas-asistente.test.mjs", "tests/rediseno-aulas-coleccion-reglas.test.mjs", "tests/rediseno-aulas-coleccion.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-asistente.test.mjs con y sin la mutación de puedeIr; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check; navegador sobre 1bb0a3d y 26a7895 (base propia): p5-integration, brujula-complete-browser, rediseno-aulas-coleccion-browser, p9-home-integration, p9-home-recovery-integration, p7-questionnaire-integration, p7-questionnaire-recovery-integration, rediseno-aulas-rutas-browser; capturas a 1440, 375 y 320 px sobre 9404861", "result": "4/4 y la mutación la hace fallar; fast 3563/0; comprobaciones en verde; navegador 8 de 8 archivos en verde (coleccion-browser y p9-home sobre 26a7895, con su prueba actualizada y la espera de la bandeja corregida); sin desborde a 375 ni a 320 px; la captura mostró el asistente limitado a 560 px por .p5-dialog y 9404861 lo corrige", "candidate": "sha256:cb7e3ef5e5aafe05c7a71037ca7a85b2660f306b78563844d970fdc83e3477e2"}
- **Blocker:** none

### TASK-026 — Retiro del menú y la colección anteriores de `ClassroomsApp`
- **State:** DONE
- **Depends on:** TASK-025
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-coleccion.test.mjs, tests/foxmind-3d-regressions.test.mjs
- **Acceptance:** parte 5i, sin cambios de contrato ni de pantalla.
  - `ClassroomsScreen` sólo se monta en `/mis-aulas` y `/aulas/<id>`, que ya usan el rediseño, así que `ClassroomsApp` recibe siempre la sesión del rediseño (`rediseno` deja de ser opcional).
  - Sale la rama anterior: el menú `AppNavbar` con sus enlaces duplicados, el panel de notificaciones, el buscador, el indicador de cupo, las acciones de cuenta y el aviso «Tus aulas están en Mis aulas».
  - Salen también las props que sólo usaba esa rama (`displayName`, `accountEmail`, `avatarKey`, `subjectId`, `accountActions`, `onSelectNotification` y `onOpenHomeTarget`). Esas funciones las da el menú nuevo.
  - El aula conserva su isla del tema anterior para Compañeros, Historial, Progreso docente y Actividades; `ClassroomWorkspace` sigue hasta que esas pestañas tengan su diseño.
- **Scope:** ["apps/web/src/application/navigation/foxy-navigation.test.mjs", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/screens/classrooms-screen.tsx", "scripts/frontend-size-baseline.json", "tests/foxmind-3d-regressions.test.mjs", "tests/rediseno-aulas-asistente.test.mjs", "tests/rediseno-aulas-cabecera.test.mjs", "tests/rediseno-aulas-coleccion.test.mjs"]
- **Evidence:** {"command": "run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check; navegador sobre 97c3cc1 (base propia): rediseno-aulas-coleccion-browser, p5-integration, brujula-complete-browser, rediseno-aulas-rutas-browser, p9-home-integration, rediseno-aulas-cabecera-browser", "result": "fast 3563/0; comprobaciones en verde; navegador 6 de 6 archivos en verde", "candidate": "sha256:4da9c16ceccf7e8476ec19515c84d2e3ee022a7375032b40e9a46ec155dce502"}
- **Blocker:** none

### TASK-027 — Compañeros e Historial con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-026
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-grupo.test.mjs
- **Acceptance:** parte 5j (AU-6), sin cambios de contrato.
  - Compañeros (estudiante) e Historial (docente) salen de la isla del tema anterior y usan la capa `.fmr`. La maqueta no los dibuja; se conservan con la misma información.
  - Compañeros dice «N estudiantes en «aula»» y marca con «Vos» sólo la fila propia. No muestra correos ni acciones.
  - Historial explica que los registros se conservan y lista cada período: ingreso, salida y si fue voluntaria o por el docente, o «Actualmente inscripto». «Ver registros de «nombre»» abre la ficha conservada con la misma lectura de antes.
  - Carga, error con «Reintentar» y vacío usan los estados del rediseño.
  - Se retiran `ClassroomRoster`, su hoja `classroom-secondary.module.css` y `ResourceNotice`.
- **Scope:** ["apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/use-classroom-navigation.ts", "apps/web/src/features/classrooms/index.ts", "apps/web/src/features/classrooms/members/GrupoRediseno.tsx", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "apps/web/src/features/classrooms/workspace/ResourceNotice.tsx", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/classroom-people-wall-exact.test.mjs", "tests/classroom-sections-redesign.test.mjs", "tests/p5-integration.test.mjs", "tests/p8-progress-client.test.mjs", "tests/p8-progress-integration.test.mjs", "tests/rediseno-aulas-grupo.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-grupo.test.mjs; run-complete-suite --group fast; lint:boundaries; tsc -p apps/web; docs:check; navegador sobre 6254591 (base propia): p5-integration, p8-progress-integration, brujula-responsive-browser, p9-home-integration, student-summary-scroll, rediseno-aulas-cabecera-browser", "result": "3/3; fast 3566/0; comprobaciones en verde; navegador 6 de 6 archivos en verde; Historial sin desborde a 320, 375 y 1280 px", "candidate": "sha256:70cab065e1e42e55c01fe57d3b81a8bad663b8c6b6f01e236c4d0b0924b9cdb2"}
- **Blocker:** none

### TASK-028 — Progreso con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-027
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-aulas-progreso.test.mjs
- **Acceptance:** parte 5k (AU-6 y AU-14), sin cambios de contrato.
  - Progreso del docente y «Mi progreso» del estudiante salen de la isla del tema anterior y usan la capa `.fmr` (`progreso.css`). El progreso de la ficha usa la misma hoja.
  - Se conservan la información, los textos y las acciones de cada vista:
    - el docente ve los indicadores, las entregas por actividad, las notas publicadas, el próximo acompañamiento y el recorrido de cada estudiante;
    - el estudiante ve su avance de entregas, su promedio, sus devoluciones, el camino de la clase, y «Para reforzar» y «Lo que mejor te sale».
  - El error con «Reintentar progreso» y el aviso «Historial académico conservado.» usan los avisos del rediseño.
  - La pestaña queda montada y oculta mientras hay un registro abierto, como antes: al volver no se pide de nuevo.
  - Actividades sigue en la isla hasta el corte 7.
- **Scope:** ["apps/web/src/application/shell/styles/product.css", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/features/grading/progress/Progress.tsx", "apps/web/src/features/grading/progress/SharedStudyGroupPanel.tsx", "apps/web/src/features/grading/progress/TemasDelEstudiante.tsx", "apps/web/src/features/grading/styles/rediseno/progreso.css", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "tests/classroom-progress-exact.test.mjs", "tests/rediseno-aulas-progreso.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-aulas-progreso.test.mjs; run-complete-suite --group fast (c11e2a9); lint:boundaries; tsc -p apps/web; docs:check; navegador sobre c11e2a9 (base propia): p8-progress-integration, brujula-responsive-browser, p9-membership-journey-integration, p9-teaching-remainder-integration, student-summary-scroll, rediseno-aulas-cabecera-browser, p5-integration; p8-progress-integration otra vez sobre ee6c71f", "result": "3/3; fast 3569/0; comprobaciones en verde; navegador 7 de 7 archivos en verde; las capturas mostraron denominadores partidos y el encabezado de devoluciones apretado a 375 px, ee6c71f los corrige y p8-progress-integration sigue en verde", "candidate": "sha256:cd641902d7c0d1b9e3a407d993ffc8861f9bad12b4a44a897f8e71a52afda5df"}
- **Blocker:** none

