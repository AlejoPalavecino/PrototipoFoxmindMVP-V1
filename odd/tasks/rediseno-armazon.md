# Feature: Armazón con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 3 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-07 («Sí, corte 3»). Un pull request por parte, sin merge ni despliegue.

## Especificacion

- **REQ-001:** La búsqueda es una paleta: se abre con el botón «Buscar» o con Ctrl K (⌘ K), con el foco en el campo; las flechas recorren los resultados, Enter abre el elegido y Escape cierra devolviendo el foco. Usa la consulta vigente (`GET /classrooms/search`, aulas, temas, actividades y materiales, de a 12 con «Ver más resultados») y los destinos de navegación vigentes. Muestra carga, error con reintento y un vacío que explica qué se busca.
- **REQ-002:** El saldo de IA se muestra como porcentaje usado (consumido más reservado sobre el límite), con barra, frase según lo que queda, fecha de renovación y uso por herramienta en porcentaje, sin dólares. Avisa una vez por mes al pasar el 80 % y muestra una ventana al llegar al 100 %. El aviso del 80 % se recuerda en el navegador (AR-6). No cambia el tope ni el contrato.
- **REQ-003:** El menú es uno solo: marca, plegar, Buscar, ítems por rol (docente: Inicio, Mis aulas, Agenda, Foxy AI, Notificaciones; estudiante: Inicio, Mis aulas, Mi estudio, Agenda, Notificaciones), «Tus aulas» con todas las aulas activas y desplazamiento (AR-2), saldo y cuenta al pie. Sin Ayuda (AR-1). Notificaciones es un ítem con el contador de no leídas (AR-4).
- **REQ-004:** Se conservan las reglas vigentes: barra lateral plegable por encima de 1000 px y menú compacto por debajo; el plegado se guarda en el navegador; los accesos a aulas sólo se ven con el menú expandido; acceso directo a Mi perfil; cerrar sesión.
- **REQ-005:** El menú nuevo se estrena en Notificaciones. Las demás pantallas conservan el menú anterior hasta su corte.

Se excluye: sumar estudiantes y carpetas a la búsqueda o quitar destinos de navegación (AR-5, cambia el contrato), el tope diario de IA (AR-7, corte 15) y el contenido de la pantalla de Notificaciones (corte 13).

## Diseno tecnico

Las piezas viven en `apps/shared-ui/rediseno/` y no conocen Next: la paleta recibe el cliente de búsqueda y una función para navegar; el saldo recibe el estado de la suscripción vigente (`subscribeAiQuota`). El menú se arma en `apps/web/src/application/navigation/` con las mismas fuentes que `AccountNavbar` (sesión, aulas, contador). `ApplicationShell` dibuja Notificaciones dentro de `.fmr` con el menú nuevo y su contenido dentro de `#foxmind-product.fm3d-theme` hasta su corte.

## Tasks

### TASK-001 — Paleta de búsqueda
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-shell.test.mjs
- **Acceptance:** La paleta se abre con el botón y con Ctrl K y enfoca el campo; es un combobox con lista de opciones agrupadas por tipo; las flechas mueven la opción activa y Enter navega a `brujulaSearchHref` del resultado; Escape y la cruz cierran y devuelven el foco; espera 180 ms antes de consultar y cancela la consulta anterior; «Ver más resultados» trae la página siguiente sin repetir; muestra carga, error con reintento y vacío. No se monta en ninguna pantalla todavía.
- **Scope:** ["tests/rediseno-shell.test.mjs", "apps/shared-ui/rediseno/busqueda.tsx", "apps/shared-ui/rediseno/armazon.css", "apps/shared-ui/rediseno/index.ts", "tests/helpers/rediseno/galeria.tsx", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command":"node --test tests/rediseno-shell.test.mjs; node tests/helpers/rediseno/verificar.mjs; npx eslint apps/shared-ui/rediseno; node scripts/run-complete-suite.mjs --group fast","result":"revalidada en la parte 3b: 15 de 15 con las 8 de la paleta; galeria 103 de 103 con las 14 de la paleta; eslint limpio; suite rapida 3499 pasan, 0 fallan","candidate":"sha256:feb1424e2f36e3380332466e7ab58d2e671493ad72ce75d438744f181721bc73"}
- **Blocker:** none

### TASK-002 — Saldo de IA en porcentaje
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-shell.test.mjs
- **Acceptance:** El botón dice «Saldo de IA · N % usado» con barra y estados al 80 % y al 100 %; el panel muestra el porcentaje, la frase, la renovación y el uso por herramienta en porcentaje, sin montos; el aviso del 80 % aparece una vez por mes y por cuenta; al 100 % aparece una ventana. Saldo no disponible y actualizando se dicen con texto.
- **Scope:** ["tests/rediseno-shell.test.mjs", "apps/shared-ui/rediseno/saldo.tsx", "apps/shared-ui/rediseno/armazon.css", "apps/shared-ui/rediseno/index.ts", "tests/helpers/rediseno/galeria.tsx", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command":"node --test tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs; node tests/helpers/rediseno/verificar.mjs; npx eslint apps/shared-ui/rediseno; node scripts/run-complete-suite.mjs --group fast","result":"23 de 23 (antes 7 del saldo fallaban, RED); galeria 103 de 103 con 15 del saldo; eslint limpio tras sacar el cambio de estado del efecto; suite rapida 3499 pasan, 0 fallan","candidate":"sha256:105e6c94f9559694225cd665f135171bcd876bfe3ac4a538ae8820c3747f36c6"}
- **Blocker:** none

### TASK-003 — Menú único estrenado en Notificaciones
- **State:** PLANNED
- **Depends on:** TASK-001, TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003, REQ-004, REQ-005
- **Verification:** tests/rediseno-shell.test.mjs
- **Acceptance:** `/notificaciones` usa el menú nuevo con los ítems por rol, todas las aulas con desplazamiento, el contador en Notificaciones, la búsqueda, el saldo y la cuenta; plegar se guarda y oculta las aulas; por debajo de 1000 px el menú se abre como panel y devuelve el foco; a 375, 1024 y 1440 px no hay desborde; el resto de las pantallas conserva el menú anterior.
- **Scope:** ["tests/rediseno-shell.test.mjs"]
- **Evidence:** none
- **Blocker:** none
