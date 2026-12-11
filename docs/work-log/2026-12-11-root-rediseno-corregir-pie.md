# 2026-12-11 · Corregir: el pie no flota

- **Alcance autorizado:** la revisión del rediseño contra la maqueta encontró que en la corrección el pie de acciones flota. El usuario pidió «Seguí con la barra flotante de Corregir». Cubre commit, push de rama y pull request; no cubre push a `main`, merge ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-actividades.md](../../odd/tasks/rediseno-actividades.md), TASK-011.
- **Rama:** `claude/rediseno-corregir-pie-sin-flotar`, sale de `claude/rediseno-estudio-temas-escritorio` (#153). Se apila sobre esa rama para no chocar en `AGENTS.md`.
- **Worktree:** `ProtipoFoxMind-revision-rediseno`, el mismo del arreglo anterior.

## Causa

La maqueta pide que «Guardar sin publicar» y «Publicar nota» queden al final de la página, sin barra flotante (README de la maqueta; `actividades.js` usa `.pie-flujo`, que no es fijo). En 7d el pie de `GradingEditor` reutilizó la clase `fmr-res-pie` de resolver. Esa clase es `position: sticky` por la decisión de 7c, «siempre a mano», tomada para resolver. Ningún tablero ni registro decidió llevarla a la corrección.

## Reproducción

Script descartable fuera del repositorio. Carga `product.css` y el marcado del pie en una página de 2400 px de alto, a 1280×800, en el Chromium de Playwright:

| | Antes (`fmr-res-pie fmr-cor-pie`) | Después (`fmr-cor-pie`) |
| --- | --- | --- |
| `position` | `sticky` | `static` |
| sombra | sí | no |
| visible sin bajar | sí, flota sobre la entrega | no, queda al final |

## Cambio

- `GradingEditor.tsx`: el pie usa sólo `fmr-cor-pie`.
- `corregir.css`: `fmr-cor-pie` suma `padding-top: 4px`, como el `.pie-flujo` de la maqueta, y un comentario que explica por qué no flota.
- `tests/rediseno-actividades-corregir.test.mjs`: una prueba dibuja el editor, toma las clases de su pie y falla si alguna regla de las hojas de `product.css` las hace `sticky` o `fixed`.

Resolver conserva su pie fijo.

## Comandos y resultados

- RED: la prueba nueva falla y nombra `resolver.css: .fmr .fmr-res-pie`.
- GREEN: `tests/rediseno-actividades-corregir.test.mjs` da 5 pasan y 0 fallan.
- Suite rápida: pasan 2366 y fallan 3, todas por las rutas de Windows de `tests/rediseno-estudio-retiro.test.mjs`, igual que en el arreglo anterior. Los 280 archivos que quedaron sin correr se pasaron por `executeFastFile`: 1394 pasan y 0 fallan.
- `docs:check` y `taskboard.py check`: sin problemas.

## Fallos, omisiones y límites

- No se levantó la aplicación completa (Docker no estaba corriendo). La reproducción cubre la cascada CSS del pie, no el recorrido.
- Quedan para la CI del pull request las pruebas de navegador de la corrección (`p8-grading`, `p8-publication` y las de `brujula-*`). Playwright desplaza hasta el botón antes de tocarlo, así que no deberían depender de que el pie flote.
- No se tocaron los otros desvíos de Corregir que encontró la revisión: la devolución en una pestaña de la derecha y los textos «Guardar corrección privada» y «Publicar calificación». Cambiarlos es una decisión de producto aparte.

## Primer paso pendiente

Revisar el pull request, apilado sobre #153. Sin merge ni despliegue por parte del agente.
