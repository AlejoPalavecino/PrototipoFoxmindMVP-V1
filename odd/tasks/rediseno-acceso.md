# Feature: Acceso con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 2 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-07. Primera pantalla que usa la capa del rediseño. Un pull request por parte, sin merge ni despliegue.

## Especificacion

- **REQ-001:** El rediseño tiene botón, campo de texto (con mostrar y ocultar contraseña), tarjetas de opción y diálogo centrado en `apps/shared-ui/rediseno`, con teclado completo y pruebas.
- **REQ-002:** Iniciar sesión, crear cuenta, verificar el correo, fijar una contraseña nueva y cancelar el borrado de la cuenta se ven con el marco de acceso de la maqueta: columna de marca a la izquierda y formulario a la derecha; en pantallas angostas, sólo el formulario con el logo arriba.
- **REQ-003:** Esas pantallas se dibujan fuera del contenedor de las hojas anteriores y dentro de un elemento `fmr`. `/profile` y `/settings` no cambian.
- **REQ-004:** Se conserva el comportamiento vigente: sesión ya abierta, continuación segura `?next=`, cuenta regresiva por `Retry-After`, respuesta genérica del registro y de la recuperación, enlace de un uso para verificar, contraseñas de 16 a 128 caracteres, nombre y apellido separados, rol que no se cambia después.
- **REQ-005:** Crear cuenta es una sola pantalla. Recuperar la contraseña es un diálogo de iniciar sesión; `/forgot-password` sigue funcionando y lleva a ese diálogo.
- **REQ-006:** Después de verificar el correo se ve la bienvenida: «Tu cuenta está lista», un texto según el rol y el paso siguiente, sin contrato nuevo.
- **REQ-007:** No quedan restos del diseño de acceso anterior: componentes, hojas, imágenes sin uso y pruebas que lo fijaban.

Se excluye: «Recordarme en este equipo» (AC-3), la casilla de 13 años (AC-5), los enlaces a términos y privacidad (AC-6), el código de 6 dígitos (AC-2) y cualquier cambio en la API o en `docs/api/accounts-sessions.openapi.json`.

## Diseno tecnico

`ApplicationShell` decide por ruta: las migradas se dibujan en `<div class="fmr">` y las demás siguen en `#foxmind-product.fm3d-theme`. La lógica de `identity-screen.tsx` (sesión, prueba de un uso, esperas, envío) no cambia; cambia lo que dibuja para las vistas de entrada. El marco y los formularios nuevos viven en `apps/web/src/features/identity/authentication/` y sus estilos en una hoja `*-rediseno.css` que cumple las reglas de la capa. Se conservan los nombres accesibles de campos y botones para no romper los recorridos de navegador.

## Tasks

### TASK-001 — Botón, campo, tarjetas de opción y diálogo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-controls.test.mjs, tests/helpers/rediseno/verificar.mjs
- **Acceptance:** El botón es `type="button"` salvo pedido y anuncia cuando está ocupado; el campo enlaza etiqueta, ayuda y error; mostrar la contraseña no envía el formulario; las tarjetas son opciones nativas; el diálogo es nativo, queda centrado a 375 y 1440 px, cierra con Escape y devuelve el foco; las hojas cumplen las reglas de la capa.
- **Scope:** ["tests/rediseno-controls.test.mjs", "apps/shared-ui/rediseno/formulario.tsx", "apps/shared-ui/rediseno/capas.tsx", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/rediseno/index.ts", "tests/helpers/rediseno/galeria.tsx", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command": "npm run test:complete -- --group fast; node tests/helpers/rediseno/verificar.mjs; tsc --noEmit sobre apps/shared-ui/rediseno y la galeria", "result": "Fast tests: 3474 passed, 0 failed, 0 skipped; rediseno-controls 5 pass (RED previo: los componentes no existian); navegador: 74 de 74 comprobaciones; tsc sin errores", "candidate": "sha256:7d23ff079bfba2593b97c95c40220654ba293beb0bf7f5e9b9838aa510f3b6f3"}
- **Blocker:** none

### TASK-002 — Pantallas de acceso con el marco nuevo
- **State:** PLANNED
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007
- **Verification:** tests/rediseno-access.test.mjs
- **Acceptance:** Cada vista de entrada se dibuja dentro de `fmr` y fuera de `#foxmind-product`; `/profile` y `/settings` siguen dentro; los formularios envían a las mismas rutas con los mismos campos que antes; el registro pide rol, nombre, apellido, correo y contraseña en una pantalla; `/forgot-password` abre el diálogo de recuperación; la bienvenida nombra a la persona y cambia según el rol; a 375, 1024 y 1440 px no hay desborde y todo se maneja con teclado; no quedan referencias a `xp-auth`, `RegisterSteps` ni `accountScene`.
- **Scope:** ["tests/rediseno-access.test.mjs"]
- **Evidence:** none
- **Blocker:** none
