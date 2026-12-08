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
- **Evidence:** {"command":"node --test tests/rediseno-inicio.test.mjs tests/rediseno-foundation.test.mjs; node tests/helpers/rediseno/verificar.mjs; node scripts/run-complete-suite.mjs --group fast; owned-browser archivo por archivo","result":"8 de 8 (antes 0 de 8, RED); rediseno y marca 81 de 81; galeria 123 de 123; suite rapida 3514 pasan, 0 fallan; owned-browser 45 de 46 con entry-glass-browser 7 de 7 tras corregir el borde; p9-service-recovery-integration falla igual sobre main e93df133","candidate":"sha256:720c77440235800d8201f17bbd5982abda486d0f3e4da9a1a4d8551a87d4bebd"}
- **Blocker:** none

### TASK-002 — Módulo de estudio en Inicio
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/home-study-module.test.mjs, tests/home-study-module-database.test.mjs
- **Acceptance:** Cada campo del módulo sale de Mi estudio sin IA: nombre, materia, portada, fecha y cantidad de preguntas de la última práctica terminada y el tema que sugiere Foxy con la regla de la carpeta; nunca aciertos, puntajes, respuestas ni consignas. El docente recibe `not-applicable` aunque tenga carpetas; un estudiante sin carpetas recibe una página vacía; nunca aparece la carpeta de otra cuenta, una borrada, una archivada ni un borrador; una falla del módulo deja el resto de Inicio; una respuesta sin el módulo sigue siendo válida; el destino `study-folder` abre `/carpetas-de-estudio/{id}`.
- **Scope:** ["tests/home-study-module.test.mjs", "tests/home-study-module-database.test.mjs", "tests/foxmind-3d-client.test.mjs", "tests/foxmind-3d-service.test.mjs", "tests/foxmind-3d-contracts.test.mjs", "src/core/domain/home/home.ts", "src/core/domain/home/validation.ts", "src/core/domain/home/rows-validation.ts", "src/core/domain/home/target.ts", "apps/api/src/modules/study/domain/resume.ts", "apps/api/src/modules/study/application/home-resume.ts", "apps/api/src/modules/study/public.ts", "apps/api/src/modules/home/dashboard/infrastructure/read-port.ts", "apps/api/src/modules/home/dashboard/infrastructure/sql-page.ts", "apps/api/src/modules/home/dashboard/presentation/http.ts", "apps/web/src/application/server/home-proxy.ts", "apps/web/src/application/navigation/destinations.ts", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/screens/home-screen.tsx", "apps/web/src/features/home/model/home-labels.ts", "apps/web/src/features/home/queue/HomeModule.tsx", "apps/web/src/features/home/queue/HomeModulePanel.tsx", "apps/web/src/features/home/queue/HomeWorkList.tsx", "docs/engineering/home/README.md"]
- **Evidence:** {"command":"node --test tests/home-study-module.test.mjs (runner con build estricto); subconjunto owned-db de Inicio con sql-prepare-database; node scripts/run-complete-suite.mjs --group fast; npm run lint:boundaries; tsc web; npm run docs:check","result":"home-study-module 9 de 9 (antes falla: studyResumeItem no existia, RED); base 17 de 17 incluido PREPARE de las consultas nuevas; suite rapida 3523 pasan, 0 fallan; limites, ESLint, tipos y docs sin observaciones. La prueba con base se escribio despues de implementar","candidate":"sha256:91690f2ed065f007aa55bdbe4ca779d680518e4934861a4ad90a12c7f8f4ca29"}
- **Blocker:** none

### TASK-003 — Inicio docente con el diseño nuevo
- **State:** PLANNED
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-inicio.test.mjs
- **Acceptance:** Banda con fecha, saludo y texto según los datos; semáforo de tres niveles con filtro de aula; «Por acompañar» con pestañas, orden y reintento por módulo; mini agenda del día; muestra de aulas con enlace al catálogo; crear actividad abre el selector que confirma el aula; carga y error con reintento; 375, 1024 y 1440 px sin desborde.
- **Scope:** ["tests/rediseno-inicio.test.mjs", "apps/web/src/features/home/dashboard/Home.tsx"]
- **Evidence:** pending
- **Blocker:** none

### TASK-004 — Inicio estudiante con el diseño nuevo
- **State:** PLANNED
- **Depends on:** TASK-001, TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-inicio.test.mjs
- **Acceptance:** Banda con la actividad que cierra primero o «Estás al día»; «Lo que tenés abierto» ordenado por cierre con progreso de cuestionarios y sin cantidad de archivos; «Devoluciones nuevas» con nota y devolución escrita; «Seguí donde dejaste» con el módulo de estudio y su vacío; primera vez con unirse con código; 375, 1024 y 1440 px sin desborde.
- **Scope:** ["tests/rediseno-inicio.test.mjs", "apps/web/src/features/home/dashboard/Home.tsx"]
- **Evidence:** pending
- **Blocker:** none
