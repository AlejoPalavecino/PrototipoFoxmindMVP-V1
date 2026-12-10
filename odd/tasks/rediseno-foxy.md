# Feature: Foxy docente con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 9 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Seguí con el 9»). Va un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-foxy.md). Foxy adopta las piezas del chat común del corte 8.

## Especificacion

- **REQ-001:** Cada conversación tiene su dirección: `/foxy-ai/<id>` (FX-11).
  - `/foxy-ai?chat=<id>` redirige del lado del servidor, sin caché.
  - Una conversación inválida o una consulta de más llevan a `/foxy-ai`.
  - La dirección sigue a la conversación abierta.
  - Iniciar sesión vuelve a la misma conversación.
- **REQ-002:** Foxy usa la cáscara del chat común:
  - la barra tiene Herramientas, Historial y Nueva conversación (FX-7);
  - las fuentes (materiales del aula y adjuntos) se eligen desde el redactor; en contexto general, sólo adjuntos (FX-4);
  - el redactor muestra el saldo usado y, sin saldo, avisa antes de enviar;
  - la espera muestra sólo las etapas reales (FX-5).
- **REQ-003:** El Historial reúne Conversaciones y Creaciones con la búsqueda y los filtros vigentes. Desde ahí se renombra y se borra una conversación (FX-10). Las fuentes se eligen en el panel «Fuentes de Foxy» de la maqueta, con los materiales del aula y los adjuntos.
- **REQ-004:** Cada herramienta se configura en la ventana del chat común:
  - el plan pide duración, modo de trabajo y qué incluir; la rúbrica pide niveles y criterios. Esos datos viajan en una línea legible por código dentro del pedido, sin cambiar el contrato (FX-1);
  - «Crear una actividad» pide el aula y abre «Crear con Foxy» en sus Actividades (FX-2);
  - el quiz mixto combina cuatro formatos y el texto libre es opcional (FX-3).
- **REQ-005:** El resultado se ve en una tarjeta ancha dentro del hilo, con «Ver en grande», sus fuentes numeradas y su extracto, «Copiar» y «Otra versión» (FX-9).
  - El recurso editable se crea en la primera acción sobre la tarjeta (FX-12).
  - El plan se puede sumar a la agenda con una fecha (FX-8).
  - Guardar en el aula conserva destino, preparación, revisión y confirmación (FX-6).
- **REQ-006:** Al terminar se retiran el modo `inline` de la ventana anterior, la tarjeta compacta, la bandeja «Creaciones» de Foxy y los estilos que queden sin uso.

## Diseno tecnico

La parte 9.0 sólo mueve la dirección:
- `foxy-rutas.ts` arma y lee `/foxy-ai/<id>`;
- `foxyPageProps` redirige la forma vieja;
- la página pasa a `pages/foxy-ai/[[...conversacion]].tsx`;
- `isFoxyDocument` acepta entrar por una conversación;
- la sesión abre la conversación de la dirección y la reemplaza con `history.replaceState` al cambiar.

Las demás partes se detallan al abrirlas.

## Tasks

### TASK-001 — Una dirección por conversación
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-foxy-rutas.test.mjs
- **Acceptance:** Parte 9.0, con estos criterios:
  - `foxyHref`, `rutaFoxy`, `foxyThreadId` y `foxyDestino` arman y leen la dirección, y rechazan ids inválidos, consultas y segmentos de más;
  - `foxyPageProps` redirige `?chat=` y las direcciones inválidas, sin caché;
  - `safeDestination` admite `/foxy-ai/<id>` exacto;
  - entrar por una conversación es entrar a Foxy;
  - la sesión abre y sigue la conversación de la dirección;
  - volver desde la caché del navegador restaura la misma dirección.
- **Scope:** ["apps/web/src/application/navigation/foxy-rutas.ts", "apps/web/src/application/navigation/foxy-navigation-bridge.ts", "apps/web/src/application/navigation/foxy-document-boundary.ts", "apps/web/src/application/navigation/destinations.ts", "apps/web/src/application/server/account-page.ts", "apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx", "apps/web/src/screens/foxy-screen.tsx", "apps/web/pages/foxy-ai/[[...conversacion]].tsx", "apps/web/src/application/navigation/foxy-navigation.test.mjs", "apps/web/src/application/navigation/foxy-navigation-bridge.test.mjs", "tests/rediseno-foxy-rutas.test.mjs", "tests/identity-composition.test.mjs", "tests/brujula-responsive-browser.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node --test (rutas, navegación, puente, flujos, espacio Foxy) · tsc · check-frontend-architecture · run-complete-suite --check y --group fast · navegador brujula-responsive, brujula y p9-home", "result": "73/73; tsc limpio; arquitectura verde; fast 3628 sin fallas; navegador 3/3 verde", "candidate": "sha256:2d47c37b9eb9691b3032ef4618262cfe70ea2897ce21e011f633cd0b4ff6d221"}
- **Blocker:** none

### TASK-002 — La cáscara, el redactor con saldo y las fuentes
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-foxy-cascara.test.mjs
- **Acceptance:** Parte 9a, con estos criterios:
  - `/foxy-ai` entra al armazón del rediseño (`ArmazonRediseno`) y deja de usar el menú anterior;
  - lo que todavía no migró queda en la isla `#foxmind-product.fm3d-theme`, con la letra y el fondo del rediseño;
  - el chat usa `ChatCascara`, con título, contexto (`ContextoChat`) y la barra con Herramientas, Historial y Nueva conversación;
  - la bienvenida es `BienvenidaChat` («¿Qué preparamos hoy?»), con las mismas herramientas que el menú y «Retomá» con las tres últimas creaciones;
  - el redactor es `RedactorChat`:
    - muestra el saldo que ya escucha el menú, sin abrir otra conexión, y abre su detalle;
    - «Fuentes» abre la biblioteca vigente, con los materiales del aula y los adjuntos; en contexto general, sólo adjuntos (FX-4);
  - el hilo usa `MensajePropio`, `MensajeFoxy` y `EsperaChat`, con sólo las etapas reales (FX-5), y ofrece «Retomar mensaje» tras una falla o al detener;
  - el Historial es un `Panel` que reúne por ahora los paneles vigentes de conversaciones y creaciones;
  - la creación abierta se ve al costado del chat y, por debajo de 1100 px, encima;
  - se retiran `foxy-composer.tsx` y `foxy-welcome.tsx`, que quedan sin uso.
  El diseño nuevo de Fuentes y del Historial va en TASK-003; la ventana de herramienta, en TASK-004; la tarjeta de resultado, en TASK-007.
- **Scope:** ["apps/web/src/screens/foxy-screen.tsx", "apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/application/shell/styles/product.css", "apps/web/src/application/navigation/armazon-rediseno.tsx", "apps/web/src/application/navigation/saldo-compartido.ts", "apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx", "apps/web/src/features/foxy/workspace/foxy-workspace.tsx", "apps/web/src/features/foxy/workspace/foxy-retoma.tsx", "apps/web/src/features/foxy/workspace/foxy-creation-panel.tsx", "apps/web/src/features/foxy/conversations/foxy-transcript.tsx", "apps/web/src/features/foxy/styles/rediseno/foxy.css", "apps/shared-ui/rediseno/chat.tsx", "apps/shared-ui/rediseno/chat.css", "apps/shared-ui/rediseno/saldo.tsx", "apps/shared-ui/rediseno/index.ts", "tests/rediseno-foxy-cascara.test.mjs", "tests/agenda-ui-helpers.test.mjs", "scripts/frontend-size-baseline.json", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && node scripts/run-complete-suite.mjs --group fast; browser: brujula-responsive-browser, brujula-browser, p9-home-integration", "result": "check en verde; fast 3633 pasan, 0 fallan; navegador 3 de 3 en verde", "candidate": "sha256:68ecb1eaba4556c42c2a93f0852b5aa1980a7d58123d87dc212611be203fe96c"}
- **Blocker:** none

### TASK-003 — Fuentes e Historial con el diseño nuevo, renombrar y borrar
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-foxy-historial.test.mjs
- **Acceptance:** Parte 9b, en dos entregas:
  - 9b.1, el Historial:
    - es `PanelHistorial` del chat común, con Conversaciones y Creaciones, y la búsqueda y los filtros (contexto, tipo y estado) que resuelve el servidor;
    - cada conversación ofrece «Más acciones» con Renombrar y Borrar (FX-10);
    - borrar pide confirmación, usa la revisión, avisa que lo ya llevado a un aula sigue ahí y que lo que estaba en preparación no se termina; si era la conversación abierta, el chat queda vacío;
    - cada creación se abre al costado del chat y ofrece «Volver a preparar»;
    - se retiran `FoxyConversationPanel`, `FoxyCollectionPanel` y sus estilos;
  - 9b.2, el panel «Fuentes de Foxy», que abre «Fuentes» del redactor:
    - en un aula, «Aula completa» o «Elegir temas y fuentes», con los topes vigentes (20 fuentes y 6 documentos, adjuntos incluidos) y los materiales que se abren en el aula;
    - «Sólo para esta conversación»: los adjuntos privados, con subida por la zona común y quitar con confirmación;
    - en contexto general, sólo adjuntos (FX-4);
    - se retiran `FoxyLibraryPanel`, `FoxyScopeDialog` y sus estilos.
- **Scope:** ["apps/shared-ui/rediseno/chat-resultado.tsx", "apps/shared-ui/rediseno/chat.css", "apps/web/src/features/foxy/collections/foxy-historial.tsx", "apps/web/src/features/foxy/collections/foxy-collection-panel.tsx", "apps/web/src/features/foxy/conversations/foxy-chat-controller.ts", "apps/web/src/features/foxy/workspace/foxy-workspace.tsx", "apps/web/src/features/foxy/workspace/foxy-workspace-actions.ts", "apps/web/src/features/foxy/workspace/foxy-workspace.module.css", "tests/rediseno-foxy-historial.test.mjs", "apps/web/src/features/foxy/context/foxy-fuentes.tsx", "apps/web/src/features/foxy/styles/rediseno/foxy.css", "apps/web/src/application/shell/styles/parity-ai-fidelity.css"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && node scripts/run-complete-suite.mjs --group fast; browser: brujula-responsive-browser, brujula-browser, p9-home-integration", "result": "check en verde; fast 3640 pasan, 0 fallan; navegador 3 de 3 en verde", "candidate": "sha256:66ad360c4a37c828fc01e466390afa85cd467a56238e7687d9bef972a6b36ee1"}
- **Blocker:** none

### TASK-004 — Herramientas en la ventana, plan y rúbrica con campos, actividad hacia Actividades
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-foxy-herramientas.test.mjs
- **Acceptance:** Parte 9c, en dos entregas:
  - 9c.1, «Crear una actividad» lleva a Actividades (FX-2):
    - la herramienta pide el aula entre las no archivadas, propone la de la conversación y no sigue sin una elegida;
    - «Ir a Actividades» abre «Crear con Foxy» en Actividades de esa aula, con el destino `create-activity` y el modo `foxy`; sin el modo, se abre «Nueva actividad» como hasta ahora;
    - el aula archivada o sin permiso no abre la creación;
    - «Volver a preparar» un trabajo práctico anterior pide el aula de la misma forma; el quiz sigue en Foxy;
  - 9c.2, las herramientas en la ventana del chat común, con plan y rúbrica con campos propios (FX-1):
    - apunte, plan, rúbrica y quiz se abren en `VentanaHerramienta`, con los temas del plan (o el tema escrito sin plan) y un texto opcional de hasta 1500 caracteres;
    - el plan pide duración (40, 60 u 80 minutos), cómo trabaja el grupo y qué incluir; la rúbrica, qué se evalúa, 3 o 4 niveles y de 3 a 5 criterios;
    - esos campos viajan en una línea legible por código al principio del pedido (`foxy-tool-lines.ts`), sin tocar el contrato del turno ni los perfiles; el mensaje los muestra como etiqueta;
    - «Volver a preparar» abre la misma ventana con lo elegido; un pedido anterior sin línea abre con los valores de siempre;
    - si el envío falla, la ventana sigue abierta con lo elegido; mientras envía, no se repite ni se cierra;
    - se retiran `FoxyToolDialog`, la tarjeta acoplada al redactor y sus estilos.
- **Scope:** ["src/core/domain/home/home.ts", "src/core/domain/home/target.ts", "apps/web/src/application/workflows/classroom-workspace/Aula.tsx", "apps/web/src/application/workflows/activity-session/Activities.tsx", "apps/web/src/features/foxy/tools/foxy-elegir-aula.tsx", "apps/web/src/features/foxy/workspace/foxy-workspace.tsx", "apps/web/src/features/foxy/collections/foxy-collection-panel.tsx", "tests/rediseno-foxy-herramientas.test.mjs", "src/core/domain/foxy/foxy-tool-lines.ts", "apps/web/src/features/foxy/tools/foxy-ventanas.ts", "apps/web/src/features/foxy/tools/foxy-ventana.tsx", "apps/shared-ui/rediseno/chat-herramienta.tsx", "apps/web/src/features/foxy/conversations/foxy-request-display.ts"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && node scripts/run-complete-suite.mjs --group fast; browser: brujula-responsive-browser, brujula-browser, p9-home-integration", "result": "check en verde; fast 3649 pasan, 0 fallan; navegador 3 de 3 en verde", "candidate": "sha256:8751540b8859c5e38c83cb928967dde2f29576d4e364d179d87f465acfcc887a"}
- **Blocker:** none

### TASK-005 — Quiz mixto con cuatro formatos
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-foxy-quiz-mixto.test.mjs
- **Acceptance:** Parte 9d, FX-3:
  - «Mixto» combina opción única, selección múltiple, verdadero o falso y desarrollo en un mismo quiz, y es el formato que propone la ventana;
  - el pedido lleva su propia línea (`ALL_FORMATS`); el esquema admite las tres formas de pregunta y la instrucción nombra los cuatro formatos;
  - el mixto anterior (opción única y verdadero o falso) sigue leyéndose con su instrucción y su esquema, ya no se ofrece, y «Volver a preparar» lo abre como «Mixto»;
  - la cantidad pedida sigue rigiendo, y cada pregunta se lleva al aula con su tipo;
  - el texto libre del quiz es opcional (ya lo es desde 9c.2).
- **Scope:** ["src/core/domain/foxy/foxy-quiz.ts", "apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-prompt.ts", "apps/web/src/features/foxy/tools/foxy-ventanas.ts", "apps/web/src/features/foxy/conversations/foxy-request-display.ts", "tests/rediseno-foxy-quiz-mixto.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && node scripts/run-complete-suite.mjs --group fast; browser: brujula-responsive-browser, brujula-browser, p9-home-integration", "result": "check en verde; fast 3653 pasan, 0 fallan; navegador 3 de 3 en verde", "candidate": "sha256:793c9141bf5117d28079ff89ddc582fcb1a11dfbbab3b5198cdc681d7e1ae5d5"}
- **Blocker:** none

### TASK-006 — Extracto en las fuentes citadas
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-foxy-extracto.test.mjs
- **Acceptance:** Parte 9e, un cambio de contrato: `FoxyCitation.excerpt`.
  - el perfil vigente pasa a `foxy-chat-v9`: repite las instrucciones de V8 y pide en cada referencia `quote`, el pasaje exacto de hasta 300 caracteres; V8 queda como versión histórica con su esquema;
  - el pasaje de una fuente de texto se conserva sólo si aparece en lo que Foxy leyó; el de una página de PDF, como llegó; uno vacío, largo o con caracteres de control se descarta sin rechazar la respuesta;
  - se guarda en `source_report`, sin migración, y `GET …/citations` lo devuelve como `excerpt`, en `null` si la cita no es válida o la fuente ya no está disponible;
  - el panel «Fuentes de esta respuesta» lo muestra entre comillas, con la advertencia de la maqueta.
- **Scope:** ["apps/api/src/platform/ai/execution-snapshot.ts", "apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-prompt.ts", "apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-adapter.ts", "apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-response.ts", "apps/api/src/modules/foxy/turns/infrastructure/worker-output.ts", "apps/api/src/modules/foxy/citations/infrastructure/citation-mapping.ts", "apps/api/src/modules/foxy/citations/application/citation-service.ts", "apps/web/src/features/foxy/api/foxy-client.ts", "apps/web/src/features/foxy/context/foxy-source-report.tsx", "apps/shared-ui/rediseno/chat.css", "tests/rediseno-foxy-extracto.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && --group fast; browser brujula-responsive-browser brujula-browser p9-home-integration", "result": "CHECK=0; fast 3658 passed 0 failed; browser 3/3 exit=0", "candidate": "sha256:47ac540ad23768dad915118770f20169bb84fcc162c6bc3eb8e78d269f2fb23f"}
- **Blocker:** none

### TASK-007 — Resultado en el hilo, Copiar y Otra versión, recurso en la primera acción, agenda
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-foxy-resultado.test.mjs, tests/rediseno-foxy-agenda.test.mjs
- **Acceptance:** Parte 9f, en dos subpartes.
  - **9f.1 (FX-9, FX-12):**
    - el resultado de una herramienta se ve en una tarjeta ancha dentro del hilo, con su tipo, título, aulas donde ya está, «Ver en grande», «Copiar» y «Otra versión»; el quiz muestra sus preguntas con la respuesta correcta marcada y los criterios de desarrollo;
    - «Copiar» lleva el título y el contenido al portapapeles y avisa en voz alta;
    - «Otra versión» repite el pedido con los temas y fuentes de la creación y consume saldo; si ya no valen, abre la herramienta con el pedido;
    - leer, ampliar o copiar no crea el recurso editable: se crea con «Editar y guardar» o con el traspaso a Actividades.
  - **9f.2 (FX-8):** sumar el plan a la agenda, creando el evento desde el cliente con el alta actual de Agenda y pidiendo la fecha:
    - «Sumar a la agenda» sólo en la tarjeta del plan de clase; el diálogo pide fecha y hora, y la duración sale de la línea del plan (60 minutos si no la tiene);
    - el evento es una clase privada con el título del plan, validada con las reglas del editor de Agenda; un mismo diálogo reintenta con el mismo evento;
    - el aviso dice el día y la hora y ofrece «Ver agenda».
- **Scope:** ["apps/web/src/features/foxy/conversations/foxy-resultado.tsx", "apps/web/src/features/foxy/conversations/foxy-otra-version.ts", "apps/web/src/features/foxy/conversations/foxy-transcript.tsx", "apps/web/src/features/foxy/workspace/foxy-workspace.tsx", "apps/web/src/features/foxy/styles/rediseno/foxy.css", "tests/rediseno-foxy-resultado.test.mjs", "apps/web/src/features/foxy/conversations/foxy-agenda.tsx", "apps/web/src/application/workflows/foxy-workspace/foxy-plan-agenda.ts", "apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx", "tests/rediseno-foxy-agenda.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && --group fast; browser brujula-responsive-browser brujula-browser p9-home-integration", "result": "CHECK=0; fast 3666 passed 0 failed; browser 3/3 exit=0", "candidate": "sha256:67b65fd687fff8ae9e70512f4fba553d32626b2d235f2d37ef0a97169c31f296"}
- **Blocker:** none

### TASK-008 — Retiro de lo anterior
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-foxy-retiro.test.mjs
- **Acceptance:** Parte 9g.
  - La ventana anterior y su modo en línea (`FoxyToolDialog`, retirada en la 9c.2) y la tarjeta compacta (retirada en la 9f.1) no vuelven; el selector de herramientas anterior (`FoxyToolPicker`), sin uso, se borra.
  - Foxy no usa la bandeja «Creaciones» del diseño anterior: del archivo compartido sólo toma el diálogo y la firma. La bandeja queda para Mi estudio, que la reemplaza en el corte 11.
  - Se borran los estilos que quedaron sin uso en `parity-ai-fidelity.css`, `expedition-foxy.css` y `expedition-desk.css`. Lo que todavía usan Mi estudio y los visuales de Foxy sigue.
  - El lector de visuales conserva su modo en línea: es el esquema abierto junto al chat, no la ventana anterior.
- **Scope:** ["tests/rediseno-foxy-retiro.test.mjs", "apps/web/src/application/shell/styles/parity-ai-fidelity.css", "apps/web/src/features/foxy/styles/expedition-foxy.css", "apps/web/src/features/study/styles/expedition-desk.css", "tests/agenda-ui-helpers.test.mjs", "docs/design/README.md"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check && --group fast; browser brujula-responsive-browser brujula-browser p9-home-integration entry-glass-browser p5-integration", "result": "CHECK=0; fast 3669 passed 0 failed; browser 5/5 exit=0", "candidate": "sha256:887ae4bee3cc5207200dc9842891e5f8e9d397e0df7c2c273cb2373399c2fe2c"}
- **Blocker:** none
