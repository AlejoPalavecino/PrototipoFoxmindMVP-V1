# Línea base de tamaños del frontend, después de las herramientas de Foxy

- **Fecha:** 2026-12-29. **Rol:** coordinador, único escritor. **Rama:** `claude/lucid-ramanujan-aok5qe`, base `1c104bc6`.
- **Pedido:** «Sí, actualizá el archivo de límites y subilo a la rama». Autoriza el commit y el push a esa rama; no concede push a main, pull request, merge ni despliegue. Después: «Sí, actualizá esa prueba y subila a la rama», con el mismo alcance de publicación.
- **Alcance:** `scripts/frontend-size-baseline.json`, una expectativa de `tests/frontend-study-step-views.test.mjs` y este registro. No cambia código de la aplicación, contratos ni datos.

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
- Suite `pure`: en la primera corrida, **1 falla**, descripta abajo. Con la prueba corregida, los 159 archivos en cuatro procesos a la vez: 1225 pruebas, 0 fallas.
- Regresiones P7/P8 y corrección con IA, con PostgreSQL efímero: en verde, salvo `tests/grading-ai-files-integration.test.mjs`: falló dos veces con «P4 Docker inspect unavailable», al levantar los contenedores de archivos y antes de empezar la prueba. No se comprobó acá ni se investigó la causa.

## Fallo encontrado y corregido

`tests/frontend-study-step-views.test.mjs` («practice feedback keeps deliberate emphasis, multiplication…») esperaba que la devolución de una práctica mostrara `2 * 50`. Desde `1c104bc6`, `readablePlain` en `src/core/domain/documents/resource-markdown.ts` lo muestra como `2 × 50`, a propósito. La prueba había quedado con la regla anterior; ahora espera `2 × 50`. La respuesta del estudiante se sigue mostrando tal como la escribió, y la prueba lo sigue exigiendo.

El control de tamaños tapaba esta falla. Quedó fuera del primer commit (`eb9934f6`), que era sólo del archivo de límites, y se corrigió en uno aparte.

## Límites

- El push a esta rama no dispara el CI: corre en main, en pull requests o a mano.
- No se corrieron `web:build` (pasó en el CI de `1c104bc6`), los recorridos con navegador, `owned-db` ni `wrappers`.

## Primer paso pendiente

Que el usuario decida cómo llegan los dos commits a main. Ahí el CI comprobará lo que acá no se pudo.
