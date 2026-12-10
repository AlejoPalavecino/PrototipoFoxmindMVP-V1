# Feature: Agenda con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 12 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Todo, presentación primero»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-agenda.md). Corre en paralelo con el corte 8 (Chat común), que no comparte archivos con este.

## Especificacion

- **REQ-001:** Agenda adopta el armazón nuevo y la presentación de la maqueta con el contrato actual (12a.1):
  - cabecera «Agenda» con un subtítulo por rol y «Crear evento»;
  - barra con el período, las pestañas Mes, Semana y Día, «Hoy» y anterior y siguiente;
  - Mes muestra hasta dos eventos por día y «y N más»; Semana, siete columnas; Día, «Todo el día» y una fila por hora de 7 a 21, que se amplía si hay eventos fuera de ese tramo;
  - elegir un día abre el diálogo del día completo, que reemplaza al panel lateral;
  - al costado, «Hoy» y «Lo que viene» (los próximos cuatro de los 30 días siguientes);
  - una leyenda por tipo.

  Se conservan las direcciones `?event&date`, `?date&view=day` y `?create=1`, el aviso de enlace inválido, la apertura autorizada de los plazos de actividad, el detalle con alcance «Solo este evento / Toda la serie» y el editor.
- **REQ-002:** El detalle del evento y el editor con el diseño nuevo, y el retiro de las piezas y hojas de la agenda anterior que queden sin uso (12a.2). Se detalla al abrir la parte.
- **REQ-003:** Siete tipos de evento (AG-1) con migración aditiva y la conversión decidida; repasos de Mi estudio como Estudio (12b). Se detalla al abrir la parte.
- **REQ-004:** El rojo en la paleta (AG-2) con migración aditiva y «Cambiar colores» por tipo guardado en el navegador (AG-5) (12c). Se detalla al abrir la parte.
- **REQ-005:** Las repeticiones «de lunes a viernes», «el n-ésimo día de la semana de cada mes» y «días a elección» (AG-3), con final obligatorio y máximo 53 ocurrencias (12d). Se detalla al abrir la parte.

## Diseno tecnico

La parte 12a.1 suma `/agenda` a las rutas migradas (`rediseno-routes.ts`) y monta la pantalla en `ArmazonRediseno`, como Notificaciones. El calendario nuevo vive en `features/agenda/rediseno/` y lee la misma consulta paginada `GET /agenda` que el anterior. Los laterales hacen una segunda lectura de 31 días desde hoy, sin usar `GET /agenda/upcoming`, que sólo trae plazos (D-A12 del anexo G). Las categorías y los colores actuales se pintan con la paleta de la maqueta; el color automático sigue la categoría (Clase azul, Actividad verde, Evaluación rojo), los repasos van en rosa y los cierres de actividad en naranja. El rojo es sólo de presentación hasta la 12c. El detalle y el editor actuales se abren dentro de una isla del tema anterior hasta la 12a.2, como hizo Aulas; Notificaciones sigue usándolos sin cambios.

## Tasks

### TASK-001 — La agenda con el armazón y el calendario nuevos
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-agenda-presentacion.test.mjs, tests/rediseno-agenda-browser.test.mjs
- **Acceptance:** parte 12a.1. Lo que pide REQ-001, sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/screens/agenda-screen.tsx", "apps/web/src/features/agenda/rediseno/", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/web/src/features/agenda/index.ts", "apps/web/src/application/shell/styles/product.css", "tests/rediseno-agenda-presentacion.test.mjs", "tests/rediseno-agenda-browser.test.mjs", "tests/rediseno-menu.test.mjs", "tests/entry-glass-browser.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/agenda/README.md"]
- **Evidence:** {"command": "node --test tests/rediseno-agenda-presentacion.test.mjs; tsc apps/web; eslint agenda; run-complete-suite --group fast (Node 24); node --test agenda-academic, agenda-database, agenda-event-color-database, agenda-identity, agenda-notification-parity-database, agenda-recurrence, agenda-regressions, p7-notifications; navegador rediseno-agenda-browser, brujula-material-agenda-browser, entry-glass-browser, brujula-browser", "result": "unitarias 12 de 12; tsc y ESLint sin errores; suite rápida 3612 pasan, 0 fallan; base de agenda y notificaciones 30 de 30; navegador 4 de 4 archivos en verde, con Mes, Semana y Día sin desborde a 390, 768 y 1280 px para ambos roles. Límites: el escáner corrió sin el control de antigüedad de firmas sólo durante la corrida; owned-db completo cortado en 23 de 182 archivos sin fallos; wrappers no corrido", "candidate": "sha256:46831b4e3b545bad771dd885d2194ad84925541226f1c3840b389d7b7ff7cbcb"}
- **Blocker:** none

### TASK-002 — Detalle y editor con el diseño nuevo; retiro de la agenda anterior
- **State:** TODO
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** pending
- **Acceptance:** parte 12a.2. Se detalla al abrir la parte.
- **Scope:** []
- **Evidence:** pending
- **Blocker:** none

### TASK-003 — Siete tipos de evento
- **State:** TODO
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** pending
- **Acceptance:** parte 12b. Se detalla al abrir la parte.
- **Scope:** []
- **Evidence:** pending
- **Blocker:** none

### TASK-004 — El rojo y el color por tipo
- **State:** TODO
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** pending
- **Acceptance:** parte 12c. Se detalla al abrir la parte.
- **Scope:** []
- **Evidence:** pending
- **Blocker:** none

### TASK-005 — Repeticiones nuevas
- **State:** TODO
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** pending
- **Acceptance:** parte 12d. Se detalla al abrir la parte.
- **Scope:** []
- **Evidence:** pending
- **Blocker:** none
