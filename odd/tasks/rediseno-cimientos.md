# Feature: Cimientos del rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 1 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-07: capa de variables del rediseño acotada a las pantallas nuevas, componentes compartidos en `apps/shared-ui/` con sus pruebas e imágenes de Foxy que faltan. No cambia ninguna pantalla existente. Un pull request por parte, sin merge ni despliegue.

## Especificacion

- **REQ-001:** La capa del rediseño sólo alcanza a lo que está dentro de un elemento con la clase `fmr`. Ninguna pantalla que no la adopte cambia de aspecto.
- **REQ-002:** Las variables de la capa llevan el prefijo `--fmr-`, toman los valores de la maqueta aprobada y los colores de marca coinciden con `brand-tokens.css`.
- **REQ-003:** Los textos y los colores de estado tienen contraste de 4,5:1 o más sobre blanco y sobre crema. El foco de teclado tiene 3:1 o más sobre superficies claras y sobre el lago, y sigue visible con colores forzados.
- **REQ-004:** Los títulos de la capa usan Bricolage Grotesque servida por la propia aplicación, con su licencia; el texto sigue en Nunito.
- **REQ-005:** Las siete escenas de Foxy que usa la maqueta existen en la aplicación, sin cambios respecto de la maqueta y con su tamaño declarado.
- **REQ-006:** Los componentes compartidos del rediseño (aviso con «Deshacer», panel lateral, menú, desplegable propio, zona para subir archivos, casilla y opción dibujadas, pestañas y estados vacío, de carga y de error) viven en `apps/shared-ui/`, usan sólo variables `--fmr-`, se manejan con teclado y tienen pruebas.

Se excluye: cambiar cualquier pantalla, componente o valor existente de Expedición; mover una pantalla fuera de `#foxmind-product.fm3d-theme` (lo hace el primer corte de pantalla); `design/foxmind-rediseno/`.

## Diseno tecnico

Una hoja nueva, `apps/shared-ui/rediseno/tokens.css`, importada desde `product.css` justo antes de `brand-banners.css`, que debe seguir última. La base usa `:where(.fmr)` para pesar lo mismo que una regla de elemento de `globals.css` y ganarle por orden, sin impedir que cada componente la pise. El foco es un aro con `box-shadow` más un contorno transparente, que los colores forzados vuelven visible. Las imágenes se catalogan en `apps/shared-ui/rediseno/assets.ts`. Los componentes (partes 1b y 1c) viven en `apps/shared-ui/rediseno/` con entrada propia, fuera de `apps/shared-ui/index.ts`, para no sumar su CSS a las páginas actuales. Se dibujan en su lugar y no en `body`, porque fuera de `.fmr` no hay variables ni aro de foco. El panel usa `<dialog>` nativo con `openDialog`; no se cambia la interfaz pública de `Dialog` ni de `Notice`. El comportamiento de teclado y la cola de avisos son funciones puras con pruebas; la evidencia en navegador sale de una galería del arnés sintético, que no es una ruta de producción.

## Tasks

### TASK-001 — Capa de variables, fuente de títulos e imágenes de Foxy
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005
- **Verification:** tests/rediseno-foundation.test.mjs
- **Acceptance:** La hoja está en la cascada real sin quitarle el último lugar a los banners; todo selector empieza por `.fmr`; toda variable lleva `--fmr-` y nadie más la usa; la paleta, los contrastes, el foco, la fuente con su licencia y las siete imágenes pasan la prueba; las pruebas de marca y de Expedición siguen en verde sin haberlas tocado.
- **Scope:** ["apps/shared-ui/rediseno/tokens.css", "apps/shared-ui/rediseno/assets.ts", "tests/rediseno-foundation.test.mjs", "apps/web/src/application/shell/styles/product.css", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/design/README.md", "apps/web/public/brand/README.md", "apps/web/public/fonts/OFL-Bricolage-Grotesque.txt"]
- **Evidence:** {"command": "npm run test:complete -- --group fast; node --test tests/rediseno-foundation.test.mjs; npx tsc --noEmit -p apps/web/tsconfig.json; npm run web:build", "result": "Fast tests: 3455 passed, 0 failed, 0 skipped; rediseno-foundation 8 pass (RED previo: la hoja no estaba en la cascada); tsc sin errores; web:build compila y el CSS conserva :where(.fmr); repetido tras corregir el radio del foco: mismo resultado; repetido con la parte 1b, que amplía la prueba a todas las hojas de la capa: Fast tests 3463 passed, 0 failed; repetido con la parte 1c: Fast tests 3469 passed, 0 failed", "candidate": "sha256:29579c442183f63a3c50a250c090a04c51ad091d06fa81c5acfac767362ca027"}
- **Blocker:** none

### TASK-002 — Casilla y opción, pestañas, estados y aviso con «Deshacer»
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-components.test.mjs, tests/helpers/rediseno/verificar.mjs
- **Acceptance:** Cada componente expone su rol y sus atributos ARIA en el HTML que genera; el movimiento con flechas, Inicio y Fin de las pestañas y la cola de avisos (tres como máximo, pausa con el puntero y con el foco, «Deshacer» ejecuta y cierra) pasan como funciones puras; las hojas de los componentes sólo tienen selectores bajo `.fmr` y variables `--fmr-`; en la galería del arnés sintético, a 375, 1024 y 1440 px, no hay desborde horizontal y Tab, flechas, Espacio y Escape hacen lo que dice cada patrón; ninguna pantalla existente los importa.
- **Scope:** ["tests/rediseno-components.test.mjs", "apps/shared-ui/rediseno/Avisos.tsx", "apps/shared-ui/rediseno/controles.tsx", "apps/shared-ui/rediseno/teclado.ts", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/componentes.css", "tests/helpers/rediseno/galeria.tsx", "tests/helpers/rediseno/harness.mjs", "tests/helpers/rediseno/verificar.mjs"]
- **Evidence:** {"command": "npm run test:complete -- --group fast; node tests/helpers/rediseno/verificar.mjs; tsc --noEmit sobre apps/shared-ui/rediseno y la galeria", "result": "Fast tests: 3463 passed, 0 failed, 0 skipped; rediseno-components 8 pass (RED previo: no existia index.ts); navegador: 32 de 32 comprobaciones a 375, 1024 y 1440 px y con teclado, medidas con las fuentes cargadas tras corregir el desborde de las pestañas; tsc sin errores; repetido con la parte 1c: Fast tests 3469 passed, 0 failed", "candidate": "sha256:99302f6848e147cbd0c723df473819732fb4c41ba7cb11c7ae60c6da1f12a316"}
- **Blocker:** none

### TASK-003 — Panel lateral, menú, desplegable y zona para subir archivos
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-overlays.test.mjs, tests/helpers/rediseno/verificar.mjs
- **Acceptance:** El panel usa el diálogo nativo, se cierra con Escape y devuelve el foco a quien lo abrió; el menú y el desplegable se recorren con flechas, Inicio, Fin y la primera letra, y se cierran con Escape devolviendo el foco; ninguno se dibuja fuera del elemento `.fmr`; la zona para subir acepta clic y arrastre, y recibe por parámetro el tamaño máximo, los tipos aceptados y el texto de ayuda, sin valores por defecto; mismas comprobaciones de hojas y de galería que TASK-002.
- **Scope:** ["tests/rediseno-overlays.test.mjs", "apps/shared-ui/rediseno/capas.tsx", "apps/shared-ui/rediseno/Subida.tsx"]
- **Evidence:** {"command": "npm run test:complete -- --group fast; node tests/helpers/rediseno/verificar.mjs; tsc --noEmit sobre apps/shared-ui/rediseno y la galeria; npm run web:build", "result": "Fast tests: 3469 passed, 0 failed, 0 skipped; rediseno-overlays 6 pass (RED previo: los componentes no existian); navegador: 61 de 61 (tras corregir avisos dentro del panel y Espacio en el desplegable; suite fast repetida con el mismo resultado) comprobaciones con teclado y a 375, 1024 y 1440 px; tsc sin errores; web:build compila", "candidate": "sha256:041bce5686ac7b49730f2139517bc2f2c2fea36be09a4310880def0b45abb495"}
- **Blocker:** none
