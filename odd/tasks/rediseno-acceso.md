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
- **Evidence:** {"command":"npm run test:complete -- --group fast; node tests/helpers/rediseno/verificar.mjs; tsc --noEmit sobre apps/shared-ui/rediseno y la galeria","result":"Fast tests: 3474 passed, 0 failed, 0 skipped; rediseno-controls 5 pass (RED previo: los componentes no existian); navegador: 74 de 74 comprobaciones; tsc sin errores. Revalidado en 2b tras sumar a TarjetasOpcion el nombre corto, la descripción aparte y la ayuda: rediseno-controls 5 de 5 y galería 74 de 74","candidate":"sha256:6cca2e6cb91eb27f4ff32a720f867856a07308fb4b752bd5c6e507c5117e1f7a"}
- **Blocker:** none

### TASK-002 — Pantallas de acceso con el marco nuevo
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003, REQ-004, REQ-005, REQ-007
- **Verification:** tests/rediseno-access.test.mjs
- **Acceptance:** Cada vista de entrada se dibuja dentro de `fmr` y fuera de `#foxmind-product`; `/profile` y `/settings` siguen dentro; los formularios envían a las mismas rutas con los mismos campos que antes; el registro pide rol, nombre, apellido, correo y contraseña en una pantalla, sin rol elegido de antemano; a 375, 1024 y 1440 px no hay desborde y todo se maneja con teclado; no quedan referencias a `xp-auth`, `RegisterSteps` ni `accountScene`. El diálogo de recuperación (resto de REQ-005) y la bienvenida (REQ-006) pasan a TASK-003 para que el pull request no supere el presupuesto de revisión.
- **Scope:** ["tests/rediseno-access.test.mjs", "apps/web/src/application/shell/ApplicationShell.tsx", "apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/screens/identity-screen.tsx", "apps/web/src/features/identity/authentication/access-frame.tsx", "apps/web/src/features/identity/authentication/account-flow-forms.tsx", "apps/web/src/features/identity/authentication/register-form.tsx", "apps/web/src/features/identity/model/account-view.ts", "apps/web/src/features/identity/styles/rediseno/acceso.css", "apps/shared-ui/rediseno/formulario.tsx", "apps/shared-ui/rediseno/assets.ts"]
- **Evidence:** {"command":"node --test tests/rediseno-access.test.mjs; node tests/helpers/rediseno/acceso.mjs; node scripts/run-complete-suite.mjs --group fast","result":"14 de 14 (antes 1 de 14, RED); navegador 44 de 44 a 375, 1024 y 1440 px con teclado y caminos negativos; suite rapida 3483 pasan, 0 fallan. Revalidada tras TASK-003 (comparten archivos): 15 de 15, navegador 51 de 51, suite rapida 3484 pasan, 0 fallan","candidate":"sha256:0d6ea89d4229e378667ec293c3bca9bae0726284cf455734ce0cc79d13aa4d56"}
- **Blocker:** none

### TASK-003 — Recuperación en un diálogo y bienvenida después de verificar
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-005, REQ-006
- **Verification:** tests/rediseno-access.test.mjs
- **Acceptance:** «Olvidé mi contraseña» abre un diálogo en iniciar sesión que envía al mismo `POST /auth/password-recovery/request` y muestra adentro la respuesta genérica y la espera; `/forgot-password` lleva a iniciar sesión con el diálogo abierto y conserva `?next=`; cerrar el diálogo lo quita de la dirección y devuelve el foco. Con el correo verificado y la sesión abierta se ve «Tu cuenta está lista, {nombre}» con un texto según el rol y el mismo destino de antes; sin sesión se conserva la indicación de iniciar sesión.
- **Scope:** ["tests/rediseno-access.test.mjs", "tests/helpers/rediseno/acceso.mjs", "tests/identity-composition.test.mjs", "apps/web/pages/forgot-password.tsx", "apps/web/src/application/server/account-page.ts", "apps/web/src/features/identity/authentication/recovery-dialog.tsx", "apps/web/src/features/identity/authentication/account-flow-forms.tsx", "apps/web/src/screens/identity-screen.tsx", "apps/web/src/features/identity/styles/rediseno/acceso.css"]
- **Evidence:** {"command":"node --test tests/rediseno-access.test.mjs; node tests/helpers/rediseno/acceso.mjs; node scripts/run-complete-suite.mjs --group fast","result":"15 de 15 (antes 9 de 15, RED); navegador 51 de 51: dialogo con respuesta y espera adentro, Escape y Cancelar devuelven el foco, /forgot-password redirige con next, 375 px, bienvenida; suite rapida 3484 pasan, 0 fallan","candidate":"sha256:b40b704b9f8f2b05fb32e769a3c79d337e2dd943516bd68227baefadda25f689"}
- **Blocker:** none
