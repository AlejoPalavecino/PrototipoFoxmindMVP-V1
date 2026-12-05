# 2026-12-05 · Arnés de p5-runtime desactualizado tras D6

## Alcance

- Pedido: reproducir y corregir la falla de `tests/p5-runtime.test.mjs` (grupo `complete-suite (owned-services)` de CI), que apareció en el PR de marca (run 47514695842, commit `95068c1c`). El usuario decidió tratarla aparte de ese PR.
- Rol: sesión derivada, único escritor de esta tarea. Worktree `audit-web-headers-3443a0`, rama `claude/great-wozniak-59ffe5`, commit inicial `3ffe0958` (main local). Sesión no expuesta.
- El 2026-12-05 el usuario autorizó el commit en la rama del PR de marca, `claude/platform-visual-improvements-72b8f4` (tip `95068c1c`). No autorizó push ni despliegue. Sin cambios de producto.

## Síntoma

En CI fallaban 8 de 9 subpruebas. La primera: `POST /files` responde 400 cuando la prueba espera 201 (`tests/p5-runtime.test.mjs:63`). Las demás dependen de ese borrador o de ese archivo. En Windows 11 con Docker Desktop se reprodujo igual.

## Causa comprobada

Un script de diagnóstico fuera del árbol leyó los cuerpos de las respuestas:

| Pedido | Respuesta |
|---|---|
| `POST /classrooms/drafts` | `503 {"error":{"code":"SERVICE_UNAVAILABLE"}}` |
| `POST /files` con `scope.id` indefinido | `400 {"error":{"code":"INVALID_UPLOAD"}}` |

Al llamar `service.createDraft` directamente, el borrador se crea bien. Un log temporal en el `catch` del handler compilado (`.build`, que se regenera) mostró la excepción convertida en 503: `TypeError: Cannot read properties of undefined (reading 'createDraft')` en `classrooms/catalog/presentation/academic-routes`.

D6 de la auditoría (`04478860`) quitó del handler académico la rama que aceptaba un objeto plano de operaciones. Desde entonces el handler recibe sólo servicios agrupados por capacidad (`catalog`, `plan`, `library`, …). Ese commit adaptó las pruebas con `tests/helpers/academic-http-fixture.mjs`, pero no `scripts/p5-runtime.mjs`, que no es una prueba y seguía pasando el `ClassroomService` plano del fixture. Así `services.catalog` quedaba `undefined`, el 503 dejaba el borrador sin `id` y la validación de `scope` devolvía 400.

La API no tiene un bug: el contrato del handler es el de D6 y la producción ya lo cumple.

## Cambio

- `scripts/p5-runtime.mjs` agrupa los servicios con `academicHttpServices(service.runtime)`, el mismo adaptador que usa la API en `bootstrap/application.ts`, en vez de pasar el objeto plano. No cambia ninguna aserción de la prueba.

## Comprobaciones (Windows 11, Docker Desktop 29.9.3)

| Comando | Resultado |
|---|---|
| `node scripts/build-api.mjs` y `node --test tests/p5-runtime.test.mjs` antes del cambio | Falla reproducida: 400 en la línea 63 y el resto en cascada |
| `run-complete-suite.mjs --group owned-services`, primera corrida | Se detiene en `p33-outbox-runner` (falta `record.ts`, la falla ya corregida en `95068c1c`, que main no tiene); p4 y p5 no corren |
| Mismo grupo con `95068c1c` aplicado sin commit (`git cherry-pick -n`) | 52/52; `p4-scanner-start` 4/4, `p4-services` 27/27, `p5-runtime` 9/9 |
| Mismo grupo sobre `claude/platform-visual-improvements-72b8f4` con el arreglo | 52/52 |

No se corrieron `fast`, `owned-db` ni `wrappers`: el cambio toca sólo el arnés de p5, que usa únicamente este grupo. No se verificó en Linux.

## Estado

Commit en `claude/platform-visual-improvements-72b8f4`, encima de `95068c1c`. Primer paso pendiente: push al PR si el usuario lo autoriza.
