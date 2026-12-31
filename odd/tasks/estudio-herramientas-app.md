# Feature: la maqueta de las herramientas de Mi estudio en la aplicación

- **Spec:** #especificacion
- **Design:** ../../design/estudio-herramientas/README.md
- **Approval:** approved
- Decisión: el 2026-12-29 el usuario pidió pasar la maqueta a la aplicación («Sí, empezá a pasar la maqueta a la aplicación»), en la rama `claude/upbeat-turing-ww41nt`, incluida la corrección de los botones superpuestos de «Organizar mi repaso». Es la fase 2 y 3 de la issue [#233](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/233).
- Rigen sus decisiones sobre la maqueta: se quedan las opciones nuevas (cómo venís con el tema, extensión y contenido del apunte, estilo de la imagen) y los ajustes rápidos debajo de cada creación, y «Organizar mi repaso» conserva su pantalla actual.
- El 2026-12-30 autorizó abrir el pull request hacia main («Si abri el pull») y el 2026-12-31, integrarlo («Sí, integrá el pull request en main»). Se integró como [#236](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/pull/236), con el merge commit `01f153f`. No autoriza despliegue, gastar IA real, cambiar contratos ni datos.

## Especificacion

- **REQ-001:** Foxy docente se ve y se comporta igual que antes: compartir sus piezas no la cambia.
- **REQ-002:** Siete herramientas abren la ventana de la maqueta, con partes tocables en cualquier orden, el botón principal siempre a la vista y la hoja que muestra cómo va a quedar. Lo que falta lleva a su parte.
- **REQ-003:** El estudiante ve y cambia en la ventana los materiales que Foxy va a leer. Los elegidos viajan en `sourceIds` y vuelven con «Volver a preparar», junto con las opciones.
- **REQ-004:** Las opciones nuevas viajan como texto del pedido y se leen de vuelta. No cambia el contrato ni la base.
- **REQ-005:** Bienvenida, menú, pedido, espera, fallo y resultados se ven como la maqueta. La espera muestra sólo etapas reales.
- **REQ-006:** Cada creación ofrece ajustes rápidos y «Cambiar el pedido»; cada ajuste avisa que usa saldo de IA.
- **REQ-007:** La práctica se resuelve con la hoja de respuestas a la vista y termina en un informe por tema. No lleva nota académica y el simulacro se corrige al final.
- **REQ-008:** Se conservan varias conversaciones, adjuntos, detener, biblioteca, «Temas», «Se apoyó en», «Otra versión», «Ponete a prueba», compartir apagado por defecto y la carpeta archivada de sólo lectura. Lo guardado antes se sigue abriendo.
- **REQ-009:** Ningún texto lleva puntos medios, flechas sueltas ni marcas de formato. Sin desplegables del sistema.

## Diseño

Las piezas de la ventana docente (marco, campos, dibujos, hoja, menú y bienvenida) pasan de `features/foxy` a `apps/shared-ui/rediseno/herramientas/`, sin cambiar su aspecto. Mi estudio define sus herramientas en `features/study/tools/` y codifica las opciones nuevas en `src/core/domain/study/study-tool-lines.ts`, con el mismo método de «Cómo tiene que quedar» de Foxy.

## Tasks

### TASK-001 — Piezas comunes de las herramientas
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-001
- **Acceptance:** Las pruebas de Foxy docente pasan y su pantalla no cambia.
- **Evidence:** Las piezas pasaron a `apps/shared-ui/rediseno/herramientas/`. Pasan las pruebas de Foxy docente, sin cambiar lo que afirman, y se compararon 36 pantallas con la versión anterior a 1440 y 375 px. Cambian dos detalles, a la vista en el [registro](../../docs/work-log/2026-12-29-root-estudio-herramientas-app.md): el pie de la ventana en el celular y el texto «Fuentes (1)».
- **Blocker:** none

### TASK-002 — Las siete ventanas, sus materiales y sus opciones
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** root
- **Requirements:** REQ-002, REQ-003, REQ-004
- **Acceptance:** Cada ventana arma el pedido correcto, los materiales elegidos se envían y «Volver a preparar» recupera todo.
- **Evidence:** `tests/rediseno-estudio-herramientas.test.mjs`, `tests/study-tool-drafts-ui.test.mjs` y `tests/study-exact-generation-ui.test.mjs`. Las siete ventanas se revisaron en el navegador a 1440, 1024 y 375 px.
- **Blocker:** none

### TASK-003 — Bienvenida, menú, pedido, espera y fallo
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** root
- **Requirements:** REQ-005, REQ-008, REQ-009
- **Acceptance:** La pantalla coincide con la maqueta en escritorio y a 375 px, con teclado y movimiento reducido.
- **Evidence:** `tests/rediseno-estudio-carpeta.test.mjs` y `tests/study-workbench-ui.test.mjs`. Bienvenida, menú, pedido, espera y fallo se revisaron en el navegador a 1440, 1024 y 375 px.
- **Blocker:** none

### TASK-004 — Resultados y ajustes rápidos
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** root
- **Requirements:** REQ-006, REQ-008
- **Acceptance:** Un ajuste repite el pedido con otro valor y los mismos temas y materiales.
- **Evidence:** Pruebas de los ajustes en `tests/rediseno-estudio-herramientas.test.mjs`; tarjetas revisadas en el navegador en los tres anchos.
- **Blocker:** none

### TASK-005 — Resolver y ver el informe
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** root
- **Requirements:** REQ-007, REQ-009
- **Acceptance:** Guardado, confirmación, cierre e intentos funcionan como antes, con la hoja a la vista.
- **Evidence:** `tests/study-exact-practice.test.mjs`, `tests/rediseno-estudio-practica.test.mjs`, `tests/study-practice-report.test.mjs` y `tests/estudio-herramientas-app.test.mjs`. Resolver, terminar e informe se recorrieron en el navegador en los tres anchos.
- **Blocker:** none

### TASK-006 — Botones superpuestos del repaso, historial y documentación
- **State:** DONE
- **Depends on:** TASK-002, TASK-003, TASK-004, TASK-005
- **Owner:** root
- **Requirements:** REQ-008, REQ-009
- **Acceptance:** «Elegir toda la carpeta» no tapa «Elegir todos», las suites pasan y la especificación y las guías dicen lo que hace la aplicación.
- **Evidence:** El paso Temas del repaso se revisó a 1440 y 375 px: los botones ya no se tapan. Especificación, guía de diseño y guía de Estudio al día. Los resultados de las suites están en el [registro](../../docs/work-log/2026-12-29-root-estudio-herramientas-app.md).
- **Blocker:** none
