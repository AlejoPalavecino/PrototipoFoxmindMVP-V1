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
- **Evidence:** {"command":"node --test tests/rediseno-menu.test.mjs tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs; node tests/helpers/rediseno/verificar.mjs; npx eslint apps/shared-ui/rediseno apps/web/src/application/navigation; node scripts/run-complete-suite.mjs --group fast","result":"revalidada en la parte 3c: 30 de 30 con las 8 de la paleta; galeria 123 de 123 con las 14 de la paleta; eslint limpio; suite rapida 3506 pasan, 0 fallan","candidate":"sha256:74aacb2786ac37626831347e8bb8eec93e762fd1a87d2944918eaea1a370c54c"}
- **Blocker:** none

### TASK-002 — Saldo de IA en porcentaje
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-shell.test.mjs
- **Acceptance:** El botón dice «Saldo de IA · N % usado» con barra y estados al 80 % y al 100 %; el panel muestra el porcentaje, la frase, la renovación y el uso por herramienta en porcentaje, sin montos; el aviso del 80 % aparece una vez por mes y por cuenta; al 100 % aparece una ventana. Saldo no disponible y actualizando se dicen con texto.
- **Scope:** ["tests/rediseno-shell.test.mjs", "apps/shared-ui/rediseno/saldo.tsx", "apps/shared-ui/rediseno/armazon.css", "apps/shared-ui/rediseno/index.ts", "tests/helpers/rediseno/galeria.tsx", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command":"node --test tests/rediseno-menu.test.mjs tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs; node tests/helpers/rediseno/verificar.mjs; npx eslint apps/shared-ui/rediseno apps/web/src/application/navigation; node scripts/run-complete-suite.mjs --group fast","result":"revalidada en la parte 3c (saldo sin boton para la barra del celular): 30 de 30 con las 7 del saldo; galeria 123 de 123 con las 15 del saldo; eslint limpio; suite rapida 3506 pasan, 0 fallan","candidate":"sha256:13bd583ca9fc50da9b88b4cb4dc21e56387268b5ba11624107bccbc35e710cf9"}
- **Blocker:** none

### TASK-003 — Menú único estrenado en Notificaciones
- **State:** DONE
- **Depends on:** TASK-001, TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003, REQ-004, REQ-005
- **Verification:** tests/rediseno-menu.test.mjs
- **Acceptance:** `/notificaciones` usa el menú nuevo con los ítems por rol, todas las aulas con desplazamiento, el contador en Notificaciones, la búsqueda, el saldo y la cuenta; plegar se guarda y oculta las aulas; por debajo de 1000 px el menú se abre como panel y devuelve el foco; a 375, 1024 y 1440 px no hay desborde; el resto de las pantallas conserva el menú anterior.
- **Scope:** ["tests/rediseno-menu.test.mjs", "apps/shared-ui/rediseno/menu.tsx", "apps/shared-ui/rediseno/armazon.css", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/saldo.tsx", "apps/web/src/application/navigation/armazon-rediseno.tsx", "apps/web/src/application/navigation/menu-rediseno-datos.ts", "apps/web/src/application/navigation/ai-quota-labels.ts", "apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/screens/notifications-screen.tsx", "tests/helpers/rediseno/armazon-galeria.tsx", "tests/helpers/rediseno/harness.mjs", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command":"node --test tests/rediseno-menu.test.mjs tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs; node tests/helpers/rediseno/verificar.mjs; npx eslint apps/shared-ui/rediseno apps/web/src/application/navigation apps/web/src/screens/notifications-screen.tsx; node scripts/run-complete-suite.mjs --group fast","result":"30 de 30 (antes 0 de 7 del menu, RED); galeria 123 de 123 con 20 del armazon (items por rol, contador, 10 aulas con desplazamiento, saltar al contenido, una sola paleta, plegado guardado, 1440/1024/375 sin desborde, menu del celular con foco, Escape, cierre al navegar y avisos adentro); eslint limpio; suite rapida 3506 pasan, 0 fallan. Sin recorrido de /notificaciones con sesion real (Docker apagado)","candidate":"sha256:23ad857cdb5762c7e7feba42e1eed62931cc356bbaf16d62f7ad2e4ce3b33d0e"}
- **Blocker:** none
