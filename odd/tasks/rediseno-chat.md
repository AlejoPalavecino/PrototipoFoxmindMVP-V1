# Feature: Chat común con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Este es el corte 8 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md). El usuario lo autorizó el 2026-12-10 («Dale, autorizo el corte 8»). Va un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-chat.md).

El corte construye en `apps/shared-ui/rediseno/` las piezas del chat que comparten Foxy AI y la carpeta de Mi estudio. No cambia ninguna pantalla existente: Foxy las adopta en el corte 9 y Mi estudio, en el 11.

## Especificacion

- **REQ-001:** La cáscara del chat tiene tres zonas:
  - una cabecera con el título, el chip «Contexto» y la barra;
  - el hilo, con su propio desplazamiento;
  - el redactor, al pie.

  La barra tiene Herramientas, Historial y Nueva conversación, y ningún otro botón fijo (FX-7). Las creaciones van al Historial y las fuentes, al redactor. El menú de herramientas y la bienvenida muestran las herramientas en los mismos grupos y en el mismo orden.
- **REQ-002:** El redactor:
  - crece con el texto;
  - envía con Enter y agrega una línea con Shift+Enter;
  - tiene un lugar para las fuentes, con su cantidad;
  - muestra el saldo de IA usado con sus niveles del 80 % y el 100 %.

  Con el saldo agotado, avisa antes de enviar con la fecha en que se renueva y conserva lo escrito. Sin dato de saldo, envía, y el rechazo del servidor sigue siendo la última palabra. No cambia el contrato de cuota.
- **REQ-003:** La espera lista sólo las etapas que la pantalla recibe del servidor (FX-5). No muestra porcentajes ni pasos inventados. Muestra el tiempo pasado desde los 5 s, avisa la demora a los 12 s y ofrece Detener. Con movimiento reducido, los puntos no se animan.
- **REQ-004:** La ventana de herramienta se configura por etapas, con campos tipados, validación y un pie con el contexto. Se detalla al abrir su parte.
- **REQ-005:** La tarjeta de resultado incluye:
  - «Ver en grande»;
  - las fuentes numeradas, que abren su extracto;
  - las acciones al pie.

  El Historial reúne Conversaciones y Creaciones, con sus filtros (FX-7). Se detalla al abrir su parte.

## Diseno tecnico

Los componentes no piden datos ni llaman a la IA: reciben lo que la pantalla ya tiene y avisan con funciones. El texto del redactor lo guarda la pantalla, así queda en su lugar si no se envía.

El saldo reusa `porcentajeUsado` y `nivelSaldo` de `saldo.tsx`. El detalle del saldo sigue en el menú principal: el chip del redactor sólo lo abre.

El menú de herramientas reusa `Menu` con dos agregados que no cambian a quien ya lo usa:
- `clase`, para que el botón muestre su texto;
- `grupo` en cada opción, para el título del tramo.

## Tasks

### TASK-001 — Cáscara del chat y redactor con saldo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** tests/rediseno-chat-cascara.test.mjs
- **Acceptance:** Esta es la parte 8a. Construye `ChatCascara`, `ContextoChat`, `BarraChat`, `BienvenidaChat`, `MensajePropio`, `MensajeFoxy`, `EsperaChat`, `RedactorChat` y `SaldoChat` en `apps/shared-ui/rediseno/chat.tsx`, con su hoja `chat.css` en la cascada. Lo que debe cumplir:
  - la barra no suma creaciones, biblioteca ni fuentes;
  - el menú agrupa como la bienvenida;
  - la espera marca hechas, en curso y pendientes sólo las etapas dadas, sin porcentaje;
  - `decidirEnvio` avisa sin saldo y envía sin dato;
  - Enter envía salvo con Shift o durante la composición;
  - la hoja cuelga de `.fmr` y sólo usa variables `--fmr-`.
- **Scope:** ["apps/shared-ui/rediseno/chat.tsx", "apps/shared-ui/rediseno/chat.css", "apps/shared-ui/rediseno/capas.tsx", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/rediseno/index.ts", "apps/web/src/application/shell/styles/product.css", "tests/rediseno-chat-cascara.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node --test tests/rediseno-chat-cascara.test.mjs tests/rediseno-overlays.test.mjs tests/rediseno-components.test.mjs tests/rediseno-shell.test.mjs; tsc apps/web; check-frontend-architecture; run-complete-suite --check y --group fast", "result": "unitarias 10 de 10 y las de capas, componentes y armazón en verde; tsc y límites sin errores; suite rápida 3610 pasan, 0 fallan; sin navegador: ninguna pantalla usa todavía estos componentes", "candidate": "sha256:4cdcc98927662f3b1713e6522df942b9314eb76bbdbaf8b9ebff0c8931865968"}
- **Blocker:** none

### TASK-002 — Ventana de herramienta
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-chat-herramienta.test.mjs
- **Acceptance:** Esta es la parte 8b. `VentanaHerramienta` es un `Dialogo` ancho con etapas numeradas (hecha, en curso y pendiente) y estos campos:
  - temas: casillas del plan o, sin plan, texto;
  - opción: `TarjetasOpcion`;
  - varias opciones: casillas, y siempre queda una marcada;
  - número con − y +, dentro de su rango;
  - fecha y texto: `Campo`.

  Un campo puede ser opcional o depender de otro (`si`). `faltaEnEtapa` frena el avance con el mensaje en el campo y lo anuncia. La regla propia de la herramienta (`valida`) se consulta al final. El pie lleva el contexto, Cancelar o Atrás, y Siguiente o la acción final, que entrega los valores. No llama a la IA.
- **Scope:** ["apps/shared-ui/rediseno/chat-herramienta.tsx", "apps/shared-ui/rediseno/chat.css", "apps/shared-ui/rediseno/capas.tsx", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/rediseno/index.ts", "tests/rediseno-chat-herramienta.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node --test tests/rediseno-chat-herramienta.test.mjs tests/rediseno-chat-cascara.test.mjs tests/rediseno-overlays.test.mjs; tsc apps/web; check-frontend-architecture; run-complete-suite --check y --group fast", "result": "unitarias 6 de 6 y las de cáscara y capas en verde; tsc y límites sin errores; suite rápida 3616 pasan, 0 fallan; sin navegador: ninguna pantalla usa todavía la ventana", "candidate": "sha256:be6e401ff3ef4cf7eebc86d90eb00fda8a0a137ee4c0aa533d3e0043f5c43981"}
- **Blocker:** none

### TASK-003 — Tarjeta de resultado e Historial
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-chat-resultado.test.mjs
- **Acceptance:** Esta es la parte 8c.
  - **`TarjetaResultado`:** encabezado con tipo, título y datos, cuerpo y pie. «Ver en grande» abre el mismo cuerpo, o uno propio, en un diálogo ancho, sólo a pedido.
  - **`FuentesChat`:** «Se apoyó en», con las fuentes numeradas y sin la extensión. Cada una abre su extracto.
  - **`AccionesMensaje`:** «Copiar», «Otra versión» y las acciones propias de cada pantalla.
  - **`PanelHistorial`:** búsqueda sin tildes y filtros por contexto, tipo y estado; un filtro sin opciones no se muestra. Tiene dos secciones, Conversaciones y Creaciones, con su cantidad, estados vacío, de carga y de error, y la conversación abierta marcada. Cada creación dice dónde está. El filtro por aula también encuentra lo compartido en ella desde otra conversación, como pide la especificación.
- **Scope:** ["apps/shared-ui/rediseno/chat-resultado.tsx", "apps/shared-ui/rediseno/chat.css", "apps/shared-ui/rediseno/index.ts", "tests/rediseno-chat-resultado.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node --test tests/rediseno-chat-resultado.test.mjs tests/rediseno-chat-cascara.test.mjs; tsc apps/web; check-frontend-architecture; run-complete-suite --check y --group fast", "result": "unitarias 7 de 7 y las de cáscara en verde; tsc y límites sin errores; suite rápida 3623 pasan, 0 fallan; sin navegador: ninguna pantalla usa todavía estos componentes", "candidate": "sha256:a8ff62bae7875f7a198f19cb38fb75ffc0c2b7c5c2066ee797ed3e9ca6fb8e19"}
- **Blocker:** none
