# Feature: Inicio con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 4 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-07 («Sí, corte 4»). Un pull request por parte, sin merge ni despliegue.

## Especificacion

- **REQ-001:** Inicio es una pantalla propia en `/inicio`, con el menú del rediseño, y deja de vivir dentro de la colección de aulas. Crear un aula, unirse con código y abrir las actividades de un aula llevan a Mis aulas y abren ahí lo pedido una sola vez: recargar o volver atrás no lo repite, y otra cuenta no lo ve. Los destinos de Inicio (actividad, entregas, muro, material, agenda) se conservan.
- **REQ-002:** `GET /home` suma un módulo `study`, sólo para cuentas de estudiante, leído de Mi estudio y sin IA, con lo necesario para «Seguí donde dejaste». Es aditivo: una respuesta sin el módulo sigue siendo válida, el docente recibe `not-applicable` y una falla del módulo no tira abajo Inicio.
- **REQ-003:** Inicio docente con el diseño nuevo: banda de bienvenida con datos, semáforo de tres niveles, «Por acompañar» con pestañas y orden, mini agenda del día y muestra de aulas con enlace al catálogo. Crear actividad confirma el aula.
- **REQ-004:** Inicio estudiante con el diseño nuevo: banda, «Lo que tenés abierto» con progreso de cuestionarios, «Devoluciones nuevas» (IN-2), «Seguí donde dejaste» (IN-3), mini agenda y muestra de aulas. Sin cantidad de archivos del borrador.

Se conservan por las reglas del mapa: semáforo de tres niveles (IN-1), selector que confirma el aula (IN-4), orden de Entregas y Consultas, muestra de aulas con enlace al catálogo y mini agenda compartida.

## Diseno tecnico

`apps/web/src/screens/home-screen.tsx` arma la sesión, los clientes y `ArmazonRediseno`. Lo que Inicio pide a Mis aulas viaja en memoria (`application/navigation/pedido-coleccion.ts`), atado a la cuenta y al destino, y Mis aulas lo usa sólo para su primer dibujo: así crear un aula no se repite al recargar. El contenido conserva el tema anterior (`#foxmind-product.fm3d-theme`) hasta las partes de cada rol. La rama `home` de `ClassroomsApp` queda sin ruta y se retira en la última parte, con sus pruebas reescritas.

## Tasks

### TASK-001 — Inicio como pantalla propia con el menú nuevo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-inicio.test.mjs
- **Acceptance:** `/inicio` es ruta del rediseño y su página usa `InicioScreen`; sin sesión manda a iniciar sesión con regreso a Inicio; ambos roles ven el menú nuevo y el Inicio vigente; crear aula hace un solo `POST /drafts` y Mis aulas abre ese borrador sin crear otro; unirse abre el ingreso con código; ver actividades abre la pestaña de actividades del aula; responder una actividad concede la respuesta antes de navegar; un evento privado lleva a Agenda.
- **Scope:** ["tests/rediseno-inicio.test.mjs", "apps/web/src/screens/home-screen.tsx", "apps/web/src/application/navigation/pedido-coleccion.ts", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/features/classrooms/enrollment/use-classroom-enrollment.ts", "apps/web/src/screens/classrooms-screen.tsx", "apps/web/pages/inicio.tsx", "apps/web/src/application/shell/rediseno-routes.ts", "apps/shared-ui/rediseno/tokens.css", "tests/rediseno-foundation.test.mjs", "tests/rediseno-access.test.mjs", "tests/entry-glass-browser-helpers.mjs", "tests/entry-glass-browser.test.mjs", "tests/p9-home-integration.test.mjs", "tests/p9-home-recovery-integration.test.mjs", "tests/brujula-browser.test.mjs", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio.test.mjs tests/rediseno-foundation.test.mjs; node tests/helpers/rediseno/verificar.mjs; node scripts/run-complete-suite.mjs --group fast; owned-browser archivo por archivo", "result": "8 de 8 (antes 0 de 8, RED); rediseno y marca 81 de 81; galeria 123 de 123; suite rapida 3514 pasan, 0 fallan; owned-browser 45 de 46 con entry-glass-browser 7 de 7 tras corregir el borde; p9-service-recovery-integration falla igual sobre main e93df133; reverificada en la 4c.1 tras sumar /inicio al arnes y al verificador de la galeria: rediseno-inicio y marca 16 de 16, galeria 154 de 154, suite rapida 3532 pasan; reverificado tras 4c.2 (comparte galeria y arnes): 16 de 16, galeria 168 de 168, suite rapida 3537 pasan; reverificado tras 4c.3 (comparte la pantalla): rediseno-inicio 9 de 9, galeria 168 de 168, p9-home-integration 13 de 13, suite rapida 3540 pasan; reverificado en la 4d.1 tras cambiar index.ts, inicio.css, banda-docente.ts e InicioBanda.tsx: unitarias de Inicio 33 de 33, galeria 198 de 198, p9-home-integration 13/13, login-inicio-integration 6/6, suite rapida 3548 pasan; reverificado en la 4d.2 tras cambiar home-screen.tsx, index.ts y pruebas de Inicio: unitarias de Inicio 36 de 36, suite rapida 3551 pasan, navegador p9-home-integration 13/13, p9-home-recovery 6/6, brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6; reverificado en la 4d.3a tras sumar pruebas a rediseno-inicio, -docente y -estudiante: 10/10, 17/17 y 14/14, suite rapida 3556 pasan", "candidate": "sha256:322a6640fcc555a43a298b48a4191196d6372aec6f5d3b5495362ae776e6d9e5"}
- **Blocker:** none

### TASK-002 — Módulo de estudio en Inicio
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/home-study-module.test.mjs, tests/home-study-module-database.test.mjs
- **Acceptance:** Cada campo del módulo sale de Mi estudio sin IA: nombre, materia, portada, fecha y cantidad de preguntas de la última práctica terminada y el tema que sugiere Foxy con la regla de la carpeta; nunca aciertos, puntajes, respuestas ni consignas. El docente recibe `not-applicable` aunque tenga carpetas; un estudiante sin carpetas recibe una página vacía; nunca aparece la carpeta de otra cuenta, una borrada, una archivada ni un borrador; una falla del módulo deja el resto de Inicio; una respuesta sin el módulo sigue siendo válida; el destino `study-folder` abre `/carpetas-de-estudio/{id}`.
- **Scope:** ["tests/home-study-module.test.mjs", "tests/home-study-module-database.test.mjs", "tests/foxmind-3d-client.test.mjs", "tests/foxmind-3d-service.test.mjs", "tests/foxmind-3d-contracts.test.mjs", "src/core/domain/home/home.ts", "src/core/domain/home/validation.ts", "src/core/domain/home/rows-validation.ts", "src/core/domain/home/target.ts", "apps/api/src/modules/study/domain/resume.ts", "apps/api/src/modules/study/application/home-resume.ts", "apps/api/src/modules/study/public.ts", "apps/api/src/modules/home/dashboard/infrastructure/read-port.ts", "apps/api/src/modules/home/dashboard/infrastructure/sql-page.ts", "apps/api/src/modules/home/dashboard/presentation/http.ts", "apps/web/src/application/server/home-proxy.ts", "apps/web/src/application/navigation/destinations.ts", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/screens/home-screen.tsx", "apps/web/src/features/home/model/home-labels.ts", "apps/web/src/features/home/queue/HomeModule.tsx", "apps/web/src/features/home/queue/HomeModulePanel.tsx", "apps/web/src/features/home/queue/HomeWorkList.tsx", "docs/engineering/home/README.md"]
- **Evidence:** {"command": "node --test tests/home-study-module.test.mjs (runner con build estricto); subconjunto owned-db de Inicio con sql-prepare-database; node scripts/run-complete-suite.mjs --group fast; npm run lint:boundaries; tsc web; npm run docs:check", "result": "home-study-module 9 de 9 (antes falla: studyResumeItem no existia, RED); base 17 de 17 incluido PREPARE de las consultas nuevas; suite rapida 3523 pasan, 0 fallan; limites, ESLint, tipos y docs sin observaciones. La prueba con base se escribio despues de implementar; reverificado tras 4c.3 (sólo cambió la pantalla): home-study-module dentro de la suite rapida, 3540 pasan; reverificado en la 4d.2 tras cambiar home-screen.tsx, index.ts y pruebas de Inicio: unitarias de Inicio 36 de 36, suite rapida 3551 pasan, navegador p9-home-integration 13/13, p9-home-recovery 6/6, brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6", "candidate": "sha256:8162f012d25e8c5b10f129dad384b7d0afd8e8ddd8c46f9ec9542ab988d05c77"}
- **Blocker:** none

### TASK-003 — Inicio docente 4c.1: banda, «Por acompañar» y «Tus aulas»
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-inicio-docente.test.mjs
- **Acceptance:** Piezas del rediseño, todavía sin montar en `/inicio`. Banda con la fecha local, «Hola, {nombre}» y un texto armado sólo con datos: cuántas entregas esperan devolución (de qué grupo sólo si todas son del mismo), la más antigua y la clase de hoy; «Estás al día» sólo si Entregas está listo y vacío; con Entregas en error o sin total, texto neutro. Acciones: «Corregir entregas» abre la primera entrega; «Crear actividad» pide el aula cuando hay aulas propias y, si no, crea un aula; «Preparar con Foxy». Primera vez y sólo archivadas con su propia banda. «Por acompañar» con pestañas Entregas y Consultas, contador o «—» si no está listo, filas que abren el intento o la consulta, vacío y «Reintentar» por módulo, sin control de orden. «Tus aulas» con hasta tres aulas activas, avance del plan y «Ver todas» al catálogo. Galería en navegador a 375, 1024 y 1440 px sin desborde.
- **Scope:** ["tests/rediseno-inicio-docente.test.mjs", "apps/web/src/features/home/inicio/banda-docente.ts", "apps/web/src/features/home/inicio/InicioBanda.tsx", "apps/web/src/features/home/inicio/PorAcompanar.tsx", "apps/web/src/features/home/inicio/TusAulas.tsx", "apps/web/src/features/home/inicio/index.ts", "apps/web/src/features/home/styles/rediseno/inicio.css", "apps/web/src/application/shell/styles/product.css", "apps/web/public/rediseno/inicio-docente-1200.webp", "apps/shared-ui/rediseno/assets.ts", "apps/shared-ui/rediseno/index.ts", "tests/helpers/rediseno/inicio-galeria.tsx", "tests/helpers/rediseno/harness.mjs", "tests/helpers/rediseno/verificar.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio-docente.test.mjs tests/rediseno-foundation.test.mjs tests/rediseno-access.test.mjs; node tests/helpers/rediseno/verificar.mjs; node scripts/run-complete-suite.mjs --group fast; lint:boundaries; tsc web; complexity-guard; docs:check", "result": "9 de 9 (antes 0 de 9, RED); capa 23 de 23; galeria 154 de 154 a 375/1024/1440; suite rapida 3532 pasan, 0 fallan; limites, tipos, complejidad y docs sin observaciones; reverificado tras 4c.2 (comparte prueba, indice, hoja y galeria): 14 de 14, galeria 168 de 168, suite rapida 3537 pasan; reverificado tras 4c.3 (comparte prueba, indice y hoja): 16 de 16, galeria 168 de 168, suite rapida 3540 pasan; reverificado en la 4d.1 tras cambiar index.ts, inicio.css, banda-docente.ts e InicioBanda.tsx: unitarias de Inicio 33 de 33, galeria 198 de 198, p9-home-integration 13/13, login-inicio-integration 6/6, suite rapida 3548 pasan; reverificado en la 4d.2 tras cambiar home-screen.tsx, index.ts y pruebas de Inicio: unitarias de Inicio 36 de 36, suite rapida 3551 pasan, navegador p9-home-integration 13/13, p9-home-recovery 6/6, brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6; reverificado en la 4d.3a tras sumar pruebas a rediseno-inicio, -docente y -estudiante: 10/10, 17/17 y 14/14, suite rapida 3556 pasan", "candidate": "sha256:c67ea7e78045b8c419ba671394f091774c937f73c52356280b85e89dfeba56d8"}
- **Blocker:** none

### TASK-005 — Inicio docente 4c.2: semáforo y «Hoy»
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-inicio-docente.test.mjs
- **Acceptance:** Semáforo en una barra con tres niveles (alta, media y baja; sin «Sin evidencia», que se consulta en Estudiantes), filtro de aula que cambia totales y lista, «Ver ficha» que abre la ficha, estados de carga, error con reintento y acceso retirado. «Hoy» compartido por los dos roles: tira de cinco días, eventos del día con horario, duración y color, «Ver agenda» y «Crear evento», con error y reintento.
- **Scope:** ["tests/rediseno-inicio-docente.test.mjs", "apps/web/src/features/teacher-support/SemaforoDocente.tsx", "apps/web/src/features/teacher-support/index.ts", "apps/web/src/features/home/inicio/InicioHoy.tsx", "apps/web/src/features/home/inicio/index.ts", "apps/web/src/features/home/styles/rediseno/inicio.css", "tests/helpers/rediseno/inicio-galeria.tsx", "tests/helpers/rediseno/harness.mjs", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio-docente.test.mjs tests/rediseno-foundation.test.mjs tests/rediseno-access.test.mjs; node tests/helpers/rediseno/verificar.mjs; node scripts/run-complete-suite.mjs --group fast; lint:boundaries; tsc web; complexity-guard; docs:check", "result": "14 de 14 (los 5 nuevos en RED antes de implementar); capa 23 de 23; galeria 168 de 168 a 375/1024/1440; suite rapida 3537 pasan, 0 fallan; lint, tipos, complejidad y docs sin observaciones; reverificado tras 4c.3 (comparte prueba, indice y hoja): 16 de 16, galeria 168 de 168, teacher-support-flow 6 de 6, suite rapida 3540 pasan; reverificado en la 4d.1 tras cambiar index.ts, inicio.css, banda-docente.ts e InicioBanda.tsx: unitarias de Inicio 33 de 33, galeria 198 de 198, p9-home-integration 13/13, login-inicio-integration 6/6, suite rapida 3548 pasan; reverificado en la 4d.2 tras cambiar home-screen.tsx, index.ts y pruebas de Inicio: unitarias de Inicio 36 de 36, suite rapida 3551 pasan, navegador p9-home-integration 13/13, p9-home-recovery 6/6, brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6; reverificado en la 4d.3a tras sumar pruebas a rediseno-inicio, -docente y -estudiante: 10/10, 17/17 y 14/14, suite rapida 3556 pasan", "candidate": "sha256:8f9afeecd9f713e98dda6f5641e2e0b88f8ce2b7529c07fac48fb7d4473c6e8c"}
- **Blocker:** none

### TASK-006 — Inicio docente 4c.3: montaje en `/inicio`
- **State:** DONE
- **Depends on:** TASK-003, TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-inicio.test.mjs, tests/rediseno-inicio-docente.test.mjs y las pruebas de navegador del alcance
- **Acceptance:** `/inicio` del docente usa las piezas nuevas sin el tema anterior; carga y error global con reintento; crear actividad abre el selector que confirma el aula; las pruebas de navegador de Inicio docente se adaptan sin quitar comprobaciones; 375, 1024 y 1440 px sin desborde con sesión real y proveedores sintéticos.
- **Scope:** ["tests/rediseno-inicio.test.mjs", "tests/rediseno-inicio-docente.test.mjs", "apps/web/src/features/home/inicio/InicioDocente.tsx", "apps/web/src/features/home/inicio/index.ts", "apps/web/src/features/home/index.ts", "apps/web/src/features/home/styles/rediseno/inicio.css", "apps/web/src/screens/home-screen.tsx", "tests/p9-home-integration.test.mjs", "tests/p9-home-recovery-integration.test.mjs", "tests/login-inicio-integration.test.mjs", "tests/brujula-complete-browser.test.mjs", "tests/entry-glass-browser.test.mjs", "tests/teacher-support-flow.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio.test.mjs tests/rediseno-inicio-docente.test.mjs tests/rediseno-foundation.test.mjs tests/rediseno-access.test.mjs; owned-browser uno por uno (p9-home-integration, p9-home-recovery-integration, login-inicio-integration, brujula-browser, brujula-complete-browser, entry-glass-browser, teacher-support-flow, teacher-support-sharing-flow); node tests/helpers/rediseno/verificar.mjs; node scripts/run-complete-suite.mjs --group fast; lint:boundaries; tsc web; complexity-guard; docs:check", "result": "unitarias 48 de 48 (3 nuevas en RED antes de implementar); navegador con sesion real y proveedores sinteticos: 13/13, 6/6, 6/6, 1/1, 1/1, 7/7, 6/6, 6/6 (teacher-support-flow fallo primero por Ver todos < 44 px, corregido y repetido); galeria 168 de 168; suite rapida 3540 pasan, 0 fallan; lint, tipos, complejidad y docs sin observaciones; reverificado en la 4d.1 tras cambiar index.ts, inicio.css, banda-docente.ts e InicioBanda.tsx: unitarias de Inicio 33 de 33, galeria 198 de 198, p9-home-integration 13/13, login-inicio-integration 6/6, suite rapida 3548 pasan; reverificado en la 4d.2 tras cambiar home-screen.tsx, index.ts y pruebas de Inicio: unitarias de Inicio 36 de 36, suite rapida 3551 pasan, navegador p9-home-integration 13/13, p9-home-recovery 6/6, brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6; reverificado en la 4d.3a tras sumar pruebas a rediseno-inicio, -docente y -estudiante: 10/10, 17/17 y 14/14, suite rapida 3556 pasan", "candidate": "sha256:1a1de3d41cf3479c4757aeeab3cc4a4938f76554ce95acff682233f3faca94f8"}
- **Blocker:** none

### TASK-004 — Inicio estudiante 4d.1: banda, «Lo que tenés abierto», «Devoluciones nuevas» y «Seguí donde dejaste»
- **State:** DONE
- **Depends on:** TASK-001, TASK-002, TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-inicio-estudiante.test.mjs y la galería /inicio-estudiante en 375, 1024 y 1440 px
- **Acceptance:** Banda con la actividad que cierra primero y «Seguir», o «Estás al día» sólo con pendientes listos y vacíos; primera vez con «Ingresar con un código» y «Crear una carpeta de estudio»; «Lo que tenés abierto» en el orden de la API con fecha, estado, progreso de cuestionarios y Empezar/Continuar/Consultar, sin cantidad de archivos del borrador; «Devoluciones nuevas» con nota y devolución escrita, oculta si está vacía; «Seguí donde dejaste» con preguntas practicadas (nunca aciertos, D2) y el tema que sugiere Foxy; cada tarjeta caída ofrece reintentar; 375, 1024 y 1440 px sin desborde y con botones de 44 px.
- **Scope:** ["tests/rediseno-inicio-estudiante.test.mjs", "apps/web/src/features/home/inicio/banda-estudiante.ts", "apps/web/src/features/home/inicio/LoQueTenesAbierto.tsx", "apps/web/src/features/home/inicio/DevolucionesNuevas.tsx", "apps/web/src/features/home/inicio/SeguiDondeDejaste.tsx", "apps/web/src/features/home/inicio/banda-docente.ts", "apps/web/src/features/home/inicio/InicioBanda.tsx", "apps/web/src/features/home/inicio/index.ts", "apps/web/src/features/home/styles/rediseno/inicio.css", "apps/shared-ui/rediseno/assets.ts", "apps/web/public/rediseno/inicio-estudiante-1200.webp", "tests/helpers/rediseno/inicio-estudiante-galeria.tsx", "tests/helpers/rediseno/harness.mjs", "tests/helpers/rediseno/verificar.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio-estudiante.test.mjs tests/rediseno-inicio-docente.test.mjs tests/rediseno-inicio.test.mjs; node tests/helpers/rediseno/verificar.mjs; owned-browser p9-home-integration y login-inicio-integration; node scripts/run-complete-suite.mjs --group fast; lint:boundaries; tsc web; complexity-guard; docs:check", "result": "estudiante 0 de 8 en RED antes de implementar, 8 de 8 despues; docente 16/16 y 9/9; galeria 198 de 198 (375, 1024 y 1440 px, teclado, al dia, error y primera vez); navegador docente 13/13 y 6/6; suite rapida 3548 pasan, 0 fallan; lint (dos lineas de mas de 200 corregidas), tipos, complejidad y docs sin observaciones; reverificado en la 4d.2 tras cambiar home-screen.tsx, index.ts y pruebas de Inicio: unitarias de Inicio 36 de 36, suite rapida 3551 pasan, navegador p9-home-integration 13/13, p9-home-recovery 6/6, brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6; reverificado en la 4d.3a tras sumar pruebas a rediseno-inicio, -docente y -estudiante: 10/10, 17/17 y 14/14, suite rapida 3556 pasan", "candidate": "sha256:fc541737be35f2f62a8fb2c25fb6a283289ca53e7ac6e8756eac50c82ffccbaf"}
- **Blocker:** none

### TASK-007 — Inicio estudiante 4d.2: montaje en `/inicio`
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-inicio-estudiante.test.mjs, tests/rediseno-inicio.test.mjs y las pruebas de navegador que entran a `/inicio`
- **Acceptance:** `/inicio` del estudiante usa las piezas de la 4d.1 con la mini agenda («Hoy») y «Tus aulas» compartidas, sin el tema anterior; carga y error global con reintento; «Ingresar con un código», «Ver invitaciones» y «Ver actividades del aula» llevan a Mis aulas como hoy; la especificación pasa a describir «Devoluciones nuevas» y «Seguí donde dejaste» en Inicio (IN-2, IN-3); las pruebas de navegador del estudiante se adaptan sin quitar comprobaciones; 375, 1024 y 1440 px con sesión real y proveedores sintéticos.
- **Scope:** ["apps/web/src/features/home/index.ts", "apps/web/src/features/home/inicio/InicioEstudiante.tsx", "apps/web/src/features/home/inicio/index.ts", "apps/web/src/screens/home-screen.tsx", "docs/foxmind-v1-functional-spec.md", "tests/brujula-browser.test.mjs", "tests/brujula-complete-browser.test.mjs", "tests/entry-glass-browser.test.mjs", "tests/home-study-module.test.mjs", "tests/p9-home-integration.test.mjs", "tests/p9-home-recovery-integration.test.mjs", "tests/rediseno-inicio-estudiante.test.mjs", "tests/rediseno-inicio.test.mjs", "tests/teacher-support-flow.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio-estudiante.test.mjs tests/rediseno-inicio.test.mjs tests/rediseno-inicio-docente.test.mjs tests/home-study-module.test.mjs; owned-browser uno por uno (p9-home-integration, p9-home-recovery-integration, brujula-browser, brujula-complete-browser, entry-glass-browser, teacher-support-flow, teacher-support-sharing-flow, login-inicio-integration); node scripts/run-complete-suite.mjs --group fast; lint:boundaries; tsc web; complexity-guard; docs:check", "result": "montaje 3 casos en RED antes de implementar, 11 de 11 despues; rediseno-inicio 9/9, docente 16/16, home-study-module 9/9; navegador con sesion real y proveedores sinteticos: p9-home-integration 13/13 (fallo primero por un titulo buscado en la tarjeta nueva, corregido), p9-home-recovery 6/6 (fallo primero en /profile por el ayudante del menu anterior, repetida sin cambios), brujula 1/1 y 1/1, entry-glass 7/7, teacher-support 6/6 y 6/6, login-inicio 6/6; suite rapida 3551 pasan, 0 fallan; lint, tipos, complejidad y docs sin observaciones; reverificado en la 4d.3a tras sumar pruebas a rediseno-inicio, -docente y -estudiante: 10/10, 17/17 y 14/14, suite rapida 3556 pasan", "candidate": "sha256:b63f3b92489293793373556cf18bad24ea10302642ba39c182aeedc474f16311"}
- **Blocker:** none

### TASK-008 — Retiro 4d.3a: reglas del Inicio anterior cubiertas en las piezas nuevas
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-003, REQ-004
- **Verification:** tests/rediseno-inicio.test.mjs, tests/rediseno-inicio-docente.test.mjs, tests/rediseno-inicio-estudiante.test.mjs y una rotura a propósito por regla
- **Acceptance:** Antes de borrar el Inicio anterior, cada regla suya que no tenía prueba en las piezas nuevas la tiene: «Tus aulas» deja al navegador el clic con modificador y no inventa avance sin temas; la banda del estudiante nunca ofrece acciones de docente; «Ver actividades del aula» no abre un aula archivada ni de docente; un FORBIDDEN al reintentar borra todo y deja el error global; la lista de aulas del docente se pide una vez con GET y se cancela al salir. Cada prueba falla si se rompe su regla.
- **Scope:** ["tests/rediseno-inicio.test.mjs", "tests/rediseno-inicio-docente.test.mjs", "tests/rediseno-inicio-estudiante.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-inicio.test.mjs tests/rediseno-inicio-docente.test.mjs tests/rediseno-inicio-estudiante.test.mjs; una rotura a proposito por regla (TusAulas clicSimple y avance, filtro de archivadas, FORBIDDEN en use-home, accion foxy en la banda, cancelacion en home-screen) con restauracion; node scripts/run-complete-suite.mjs --group fast; lint:boundaries; tsc web; complexity-guard; docs:check", "result": "10/10, 17/17 y 14/14; las seis roturas hicieron fallar su prueba y el codigo quedo restaurado; Fast tests: 3556 passed, 0 failed; lint, tipos, complejidad y docs sin observaciones", "candidate": "sha256:1db123b5c3641bc33cc82cab49bc4714ee077302de70cd7f6959af8d0b8ed0b6"}
- **Blocker:** none

### TASK-009 — Retiro 4d.3b: componentes del Inicio anterior
- **State:** PLANNED
- **Depends on:** TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** suite fast, pruebas de componente afectadas y las de navegador de Mis aulas
- **Acceptance:** Se borran `Home.tsx` y sus piezas sin uso (dashboard, queue, home-expedition, exportaciones muertas de model), `TeacherSupportWidget` si queda sin uso y la rama `home` de `ClassroomsApp` y `ClassroomsScreen`. Se conservan `use-home.ts`, `HomeRoomPicker`, `home-daily-agenda.ts` y `home-queue.ts`. Cada prueba del Inicio anterior se adapta, se recorta a lo que sigue vivo o se retira si sólo medía el diseño viejo, con su motivo en el registro.
- **Scope:** ["apps/web/src/features/home/dashboard/Home.tsx"]
- **Evidence:** pending
- **Blocker:** none

### TASK-010 — Retiro 4d.3c: estilos del Inicio anterior
- **State:** PLANNED
- **Depends on:** TASK-009
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** capturas de Mis aulas, Agenda, Notificaciones y Perfil antes y después, y la galería del rediseño
- **Acceptance:** Se borran las hojas del Inicio anterior que sólo lo estilaban y las reglas `.fm-home`/`.parity-home` sueltas en otras hojas. Lo que sigue vivo (selector de aula, navegación `.fm-home-navigation`, `.entry-home` del envoltorio anterior) se conserva o se muda. Las capturas antes y después de las pantallas vivas no cambian.
- **Scope:** ["apps/web/src/features/home/dashboard/styles/parity-home.css"]
- **Evidence:** pending
- **Blocker:** none
