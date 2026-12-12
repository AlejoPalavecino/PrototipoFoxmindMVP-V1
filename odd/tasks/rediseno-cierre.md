# Feature: Cierre del rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 16 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Sí, autorizo el corte 16»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-cierre.md).

## Especificacion

- **REQ-001:** Una sola rama con todo el rediseño (16.0):
  - une la cadena de los cortes 8 a 11 (`claude/rediseno-estudio-retiro`) con la de los cortes 12 a 15 (`claude/rediseno-tope-ia`), que salieron del 7e;
  - no agrega comportamiento: sólo resuelve los conflictos de la unión.
- **REQ-002:** Un solo armazón: toda página usa el rediseño y deja de existir la lista de rutas migradas (16a):
  - `ApplicationShell` envuelve toda página en `.fmr`, también las de error, y se retira `rediseno-routes.ts`;
  - las islas del tema anterior que montan las propias pantallas (el espacio de Foxy, la carpeta de Mi estudio, avisos y diálogos de Inicio) no cambian.
- **REQ-003:** Se retira lo que ninguna pantalla usa: componentes del menú anterior, hojas y reglas de las capas Brújula, Paridad, Expedición y 3D, sus variables, la tipografía Fredoka y las imágenes `*-reference`, con las pruebas que leían esas piezas (16b en adelante):
  - cada retiro se apoya en una búsqueda que no encuentra consumidores;
  - se conserva `public/brujula/` (sprite, mascota y avatares) y no se tocan datos persistidos.
- **REQ-004:** La galería de capturas de `docs/design/current/` muestra las pantallas nuevas (última parte).

Se excluye: cambiar comportamiento, contratos o datos, y retirar piezas que todavía tengan consumidores.

## Diseno tecnico

La unión es un merge sin reescritura de historia. Los conflictos fueron de ensamblado: exportaciones de `apps/shared-ui/rediseno/`, la lista de rutas migradas, los destinos del menú (Mi perfil y las conversaciones de Foxy), las hojas del rediseño en `product.css`, el contexto del saldo del armazón y los componentes que expande la ayuda de pruebas. El saldo del armazón queda en un solo contexto: `useSaldoArmazon` lee el mismo `ContextoSaldo` que usan Foxy y Mi estudio.

## Tasks

### TASK-001 — Una sola rama con todo el rediseño
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-foxy-agenda.test.mjs
- **Acceptance:** parte 16.0. Las suites pasan sobre la unión.
- **Scope:** ["AGENTS.md", "apps/shared-ui/rediseno/", "apps/web/src/application/navigation/", "apps/web/src/application/shell/", "tests/agenda-ui-helpers.test.mjs", "tests/rediseno-foxy-agenda.test.mjs"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport","result":"fast 3782/0, pure 1183/0, transport 153/0; owned-db y navegador en la CI","candidate":"sha256:6cdcefdda454b8ba94cfa484a68bfb9eff6b1608e637f333738715c41717ec58"}
- **Blocker:** none

### TASK-002 — Un solo armazón
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-cierre.test.mjs
- **Acceptance:** parte 16a. Ninguna ruta cae en el tema anterior por el armazón, y las pruebas dejan de leer la lista de rutas.
- **Scope:** ["apps/web/src/application/shell/", "tests/rediseno-cierre.test.mjs", "tests/rediseno-access.test.mjs", "tests/identity-composition.test.mjs", "tests/rediseno-", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/design/README.md"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport","result":"fast 3784/0, pure 1183/0, transport 153/0","candidate":"sha256:ec6854522f657c349ce134803b3bf36d93ac6fed2b518028011b9a40c7b55fe6"}
- **Blocker:** none

### TASK-003 — Retirar el menú anterior
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-perfil.test.mjs; tests/identity-composition.test.mjs
- **Acceptance:** parte 16b. Se borran `AppNavbar`, `account-navbar` y sus piezas, que ninguna página monta, y las pruebas que sólo las probaban; el resto sigue en verde.
- **Scope:** ["apps/shared-ui/", "apps/web/src/application/navigation/", "tests/", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/frontend-size-baseline.json", "eslint-suppressions.json", "docs/engineering/", "docs/design/README.md"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport","result":"fast 3760/0, pure 1181/0, transport 153/0","candidate":"sha256:86a4bd78364158f10ae5f022c0602894c7748a938e3a93f2ce45170537ad01dd"}
- **Blocker:** none

### TASK-004 — Retirar las hojas sin reglas vivas
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/expedition-navigation.test.mjs; tests/expedition-classrooms.test.mjs; tests/brand-banners.test.mjs
- **Acceptance:** parte 16c. Salen de la cascada las 22 hojas cuyas reglas necesitan, todas, alguna clase que el código no usa, y `workspace-learning` queda con su única regla viva. Las islas conservan las hojas que todavía las pintan (decisión del usuario del 2026-12-11: retirar sólo lo huérfano).
- **Scope:** ["apps/web/src/application/shell/styles/", "apps/web/src/application/navigation/styles/", "apps/web/src/features/", "tests/expedition-navigation.test.mjs", "tests/expedition-classrooms.test.mjs", "tests/brand-banners.test.mjs", "tests/rediseno-agenda-evento.test.mjs"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport","result":"fast 3760/0, pure 1181/0, transport 153/0","candidate":"sha256:6044e44db5bf549ead2d80ebd2bf1384669397a5f26443675e3ff667627d6571"}
- **Blocker:** none

### TASK-005 — Retirar las reglas muertas de las hojas que siguen
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/brand-foundation.test.mjs; tests/expedition-desk.test.mjs; tests/platform-glass.test.mjs
- **Acceptance:** parte 16d. Cada hoja del tema anterior conserva exactamente sus reglas vivas (comprobado antes y después) y pierde las que dependen de clases sin uso. Las islas se ven igual.
- **Scope:** ["apps/web/styles/globals.css", "apps/web/src/application/shell/styles/", "apps/web/src/application/navigation/styles/", "apps/web/src/features/", "tests/brand-foundation.test.mjs", "tests/expedition-desk.test.mjs", "tests/platform-glass.test.mjs"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport","result":"fast 3760/0, pure 1181/0, transport 153/0","candidate":"sha256:45858b245d4364b043e22cf30fb237161c61a13ddb6b69d38308951c7e01f647"}
- **Blocker:** none

### TASK-006 — Retirar variables e imágenes sin consumidores
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/brand-foundation.test.mjs; tests/expedition-access.test.mjs
- **Acceptance:** parte 16e. Salen las propiedades `--x` del tema anterior que nada lee y las imágenes de `public/` que no nombran ni el código, ni `design/`, ni `scripts/`, ni `docs/`. Fredoka queda porque la usan los títulos de las islas.
- **Scope:** ["apps/web/styles/globals.css", "apps/web/src/application/shell/styles/", "apps/web/public/", "tests/brand-foundation.test.mjs", "tests/expedition-access.test.mjs"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport","result":"fast 3760/0, pure 1181/0, transport 153/0","candidate":"sha256:ff7954cfd166fbcce7d6ecd5668b0f73ee4dbb1a8fbc1f3b9cef37e3125ebc00"}
- **Blocker:** none

### TASK-007 — Galería nueva
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** npm run -s docs:check; sha256 de cada captura contra docs/design/current/catalog.json
- **Acceptance:** parte 16z. `docs/design/current/` muestra 41 capturas del diseño nuevo, de ambos roles, en escritorio y móvil, tomadas sobre la build de 16e con datos sintéticos. Ninguna tiene alertas, errores de página ni desborde horizontal. El catálogo anterior queda fijado en Git.
- **Scope:** ["docs/design/current/", "docs/design/README.md", "docs/design/foxy-ai-proposal.md", "docs/engineering/ai/foxy.md", "docs/engineering/classrooms/README.md", "docs/engineering/study/README.md", "docs/verification/flows.md"]
- **Evidence:** {"command":"npm run -s docs:check","result":"272 archivos y 1426 enlaces, 0 errores; 41 capturas sin alertas, errores ni desborde","candidate":"sha256:0b5e82b07315fd3ff27e79f40fec6cd8796670948b8f0d89f58bde79b578c82a"}
- **Blocker:** none
