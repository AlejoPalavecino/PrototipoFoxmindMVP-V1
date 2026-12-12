# 2026-12-11 · Agenda: la confirmación no empuja el calendario

- **Alcance autorizado:** la revisión del rediseño contra la maqueta encontró que Agenda confirma con un párrafo que empuja el contenido. El usuario pidió «Seguí con los avisos de Agenda». Cubre commit, push de rama y pull request; no cubre push a `main`, merge ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-agenda.md](../../odd/tasks/rediseno-agenda.md), TASK-006.
- **Rama:** `claude/rediseno-agenda-avisos`, sale de `claude/rediseno-corregir-pie-sin-flotar` (#154).
- **Worktree:** `ProtipoFoxMind-revision-rediseno`.

## Causa

La maqueta dice: «el resultado de una acción sale arriba a la derecha y ofrece "Deshacer"», sin empujar el contenido. En `varios.js` la agenda confirma con `FM.toast`. La aplicación ya tiene ese aviso común (`ProveedorAvisos` y `useAvisosSiHay`, en `apps/shared-ui/rediseno/Avisos.tsx`). El armazón lo monta y Mi estudio lo usa. Agenda (12a) en cambio pintaba la confirmación como un párrafo `.fmr-ag-aviso` entre la cabecera y el calendario. Ningún tablero ni registro lo decidió.

## Reproducción

Script descartable fuera del repositorio. Carga `product.css` en Chromium a 1280×800 y mide dónde empieza el calendario:

| | Sin aviso | Con aviso |
| --- | --- | --- |
| Antes (párrafo en la página) | 88 px | 156 px (lo empuja 68 px) |
| Después (aviso común) | 88 px | 88 px; el aviso es `fixed`, a 18 px de arriba y de la derecha |

## Cambio

- `useAgendaResult.ts`: `saved` devuelve el texto y el evento confirmados, y `showEvent` acepta un evento. El aviso puede tocarse después de otro guardado y tiene que llevar al suyo.
- `AgendaRediseno.tsx`: con proveedor, crear, guardar y eliminar avisan con `tipo: 'ok'`. Crear y guardar suman la acción «Ver evento» o «Ver inicio de la serie», que en vista semanal pasa al día como antes. Sin proveedor se conserva el párrafo.
- Se conservan:
  - los textos;
  - que eliminar no ofrezca ver ni «Deshacer» (decisión de 12a.2);
  - los errores en la página, con `role="alert"`: no confirman una acción y no conviene que se cierren solos.
- `tests/rediseno-agenda-evento.test.mjs`: una prueba carga Agenda con un proveedor de avisos de prueba. Comprueba el aviso, su acción y que la página no tenga `.fmr-ag-aviso`.
- `tests/rediseno-agenda-browser.test.mjs`: espera «Evento creado.» en la región «Avisos», no en el párrafo.

## Comandos y resultados

- RED: la prueba nueva falla, no se emite ningún aviso (esperado 1, recibido 0).
- GREEN: `tests/rediseno-agenda-evento.test.mjs` da 21 pasan y 0 fallan. Las pruebas que montan la pantalla sin proveedor siguen viendo el párrafo.
- `tsc -p apps/web/tsconfig.json --noEmit`: sin errores.
- Suite rápida: pasan 2367 y fallan 3, todas por las rutas de Windows de `tests/rediseno-estudio-retiro.test.mjs`. Los 280 archivos que quedaron sin correr se pasaron por `executeFastFile`: 1394 pasan y 0 fallan.
- `docs:check`: sin problemas.
- `taskboard.py check odd/tasks/rediseno-agenda.md`: TASK-006 es válida. El validador marca TASK-001 a TASK-005 porque su `Scope` lleva rutas de carpeta terminadas en `/`. Esos errores ya estaban en la versión anterior del tablero (comprobado sobre `HEAD~1`) y no se tocan acá.

## Fallos, omisiones y límites

- No se levantó la aplicación completa (Docker no estaba corriendo). La medición en Chromium usa el CSS real y el marcado del aviso común, pero no el recorrido con la API.
- `tests/rediseno-agenda-browser.test.mjs` se ajustó y no se corrió local. Queda para la CI del pull request.
- Siguen en la página otros avisos de Agenda: errores, «Abriendo en tu agenda…», la sesión y el enlace inválido. No son la confirmación de una acción.
- Quedan fuera de este arreglo otros desvíos de Agenda que encontró la revisión: la frase que resume la repetición en el editor y los `<select>` nativos.

## Primer paso pendiente

Revisar el pull request, apilado sobre #154. Sin merge ni despliegue por parte del agente.
