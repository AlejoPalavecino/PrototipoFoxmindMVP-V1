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

Una hoja nueva, `apps/shared-ui/rediseno/tokens.css`, importada desde `product.css` justo antes de `brand-banners.css`, que debe seguir última. La base usa `:where(.fmr)` para pesar lo mismo que una regla de elemento de `globals.css` y ganarle por orden, sin impedir que cada componente la pise. El foco es un aro con `box-shadow` más un contorno transparente, que los colores forzados vuelven visible. Las imágenes se catalogan en `apps/shared-ui/rediseno/assets.ts`. Los componentes de la parte 1b se apoyan en la maquinaria de diálogo y foco que ya existe, sin cambiar la interfaz pública de `Dialog` ni de `Notice`.

## Tasks

### TASK-001 — Capa de variables, fuente de títulos e imágenes de Foxy
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005
- **Verification:** tests/rediseno-foundation.test.mjs
- **Acceptance:** La hoja está en la cascada real sin quitarle el último lugar a los banners; todo selector empieza por `.fmr`; toda variable lleva `--fmr-` y nadie más la usa; la paleta, los contrastes, el foco, la fuente con su licencia y las siete imágenes pasan la prueba; las pruebas de marca y de Expedición siguen en verde sin haberlas tocado.
- **Scope:** ["apps/shared-ui/rediseno/tokens.css", "apps/shared-ui/rediseno/assets.ts", "tests/rediseno-foundation.test.mjs", "apps/web/src/application/shell/styles/product.css", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/design/README.md", "apps/web/public/brand/README.md", "apps/web/public/fonts/OFL-Bricolage-Grotesque.txt"]
- **Evidence:** {"command": "npm run test:complete -- --group fast; node --test tests/rediseno-foundation.test.mjs; npx tsc --noEmit -p apps/web/tsconfig.json; npm run web:build", "result": "Fast tests: 3455 passed, 0 failed, 0 skipped; rediseno-foundation 8 pass (RED previo: la hoja no estaba en la cascada); tsc sin errores; web:build compila y el CSS conserva :where(.fmr)", "candidate": "sha256:9e331f9ab1d9a1e642c3205e5b4d85deee2d4f7239911da6f27443ea38e5eb74"}
- **Blocker:** none

### TASK-002 — Componentes compartidos del rediseño
- **State:** PLANNED
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-components.test.mjs
- **Acceptance:** Cada componente se monta dentro de la cascada real, se maneja con teclado, devuelve el foco al cerrar cuando corresponde y se ve bien a 375, 1024 y 1440 px en el arnés sintético; ninguna pantalla existente los usa todavía.
- **Scope:** ["tests/rediseno-components.test.mjs"]
- **Evidence:** none
- **Blocker:** none
