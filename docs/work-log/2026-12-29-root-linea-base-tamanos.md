# Línea base de tamaños del frontend, después de las herramientas de Foxy

- **Fecha:** 2026-12-29. **Rol:** coordinador, único escritor. **Rama:** `claude/lucid-ramanujan-aok5qe`, base `1c104bc6`.
- **Pedido:** «Sí, actualizá el archivo de límites y subilo a la rama». Autoriza el commit y el push a esa rama; no concede push a main, pull request, merge ni despliegue.
- **Alcance:** `scripts/frontend-size-baseline.json` y este registro. No cambia código de la aplicación, contratos, datos ni pruebas.

## Por qué

El push de `1c104bc6` a main dejó en rojo el trabajo `verify` de «FoxMind checks», en «Check architecture boundaries». Cuatro archivos quedaron por debajo de su valor en la línea base, y la regla pide achicarla cuando eso pasa.

## Qué cambió

Con `node scripts/check-frontend-architecture.mjs --shrink-size-baseline`, que nunca sube valores ni agrega archivos:

| Archivo | Medida | Antes | Ahora |
|---|---|---|---|
| `foxy-workspace-actions.ts` | largo de línea | 226 | 222 |
| `foxy-workspace-runtime.ts` | largo de línea | 236 | 225 |
| `foxy-workspace.tsx` | líneas del archivo | 863 | 831 |
| `PublishedResult.tsx` | largo de línea | 233 | sale de la lista: ya cumple el límite de 200 |

## Comprobación

En el contenedor de la sesión, con Node 24.24.0 y sin llamadas a proveedores de IA. Se corrieron también los pasos que el CI no llegó a ejecutar.

- `eslint` con las rutas de `lint:boundaries`, límites de arquitectura, SQL interpolado y control de tamaños: en verde.
- `docs:check`, `api:build` y tipos de la web: en verde.
- Suite `transport`: 154 pruebas, 0 fallas. Contrato del CI: 16, 0 fallas.
- Suite `pure`: **1 falla**, descripta abajo. La suite se detiene en la primera, así que los 86 archivos siguientes se corrieron aparte: 581 pruebas, 0 fallas.
- Regresiones P7/P8 y corrección con IA, con PostgreSQL efímero: en verde, salvo `tests/grading-ai-files-integration.test.mjs`: falló dos veces con «P4 Docker inspect unavailable», al levantar los contenedores de archivos y antes de empezar la prueba. No se comprobó acá ni se investigó la causa.

## Fallo encontrado, sin corregir

`tests/frontend-study-step-views.test.mjs` («practice feedback keeps deliberate emphasis, multiplication…») espera que la devolución de una práctica muestre `2 * 50`. Desde `1c104bc6`, `readablePlain` en `src/core/domain/documents/resource-markdown.ts` lo muestra como `2 × 50`, a propósito. La prueba quedó con la regla anterior. La respuesta del estudiante se sigue mostrando tal como la escribió.

El control de tamaños tapaba esta falla: con sólo este cambio, el CI avanza un paso y se detiene en la suite `pure`. No se tocó la prueba porque el pedido era sólo el archivo de límites.

## Límites

- El push a esta rama no dispara el CI: corre en main, en pull requests o a mano.
- No se corrieron `web:build` (pasó en el CI de `1c104bc6`), los recorridos con navegador, `owned-db` ni `wrappers`.

## Primer paso pendiente

Que el usuario decida si se actualiza esa prueba a `2 × 50` y cómo llegan los cambios a main.
