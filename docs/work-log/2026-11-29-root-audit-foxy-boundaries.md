# Foxy sin ciclo con files y puertos por capacidad (D11 y D12)

Coordinador /root, sesión en la nube del 2026-11-29, sin identificador expuesto. Rama de trabajo `ccr-9af7730d-b67ekz`, igual a `main` `c50533d`. Mismo contenedor que en [retención](2026-11-29-root-audit-data-retention.md). No se leyó `.env` ni `.test-artifacts/`.

Encargo: D11 y D12 de la [auditoría](2026-11-26-root-full-stack-audit.md), elegidos por el usuario el 2026-11-29, con commit y push a `main` corte por corte. Tablero: [audit-foxy-boundaries](../../odd/tasks/audit-foxy-boundaries.md).

## D11: el ciclo era más grande

Un análisis de las importaciones relativas entre `apps/api/src/modules/*` (sin pruebas) encontró un solo ciclo que reunía seis módulos: `classrooms`, `curriculum`, `activities`, `foxy`, `files` y `materials`. La auditoría había visto sólo `foxy` y `files`. La única arista que salía de `files` hacia ese grupo era la de los puertos de autoridad de Foxy, así que al cortarla se rompe todo el ciclo.

- `foxy/application/authority-ports.ts` pasa, sin cambios, a [files/custody/application/foxy-authority-ports.ts](../../apps/api/src/modules/files/custody/application/foxy-authority-ports.ts). Lo exportan `files/custody/public.ts` y `files/public.ts`.
- Foxy (tres archivos) y la composición `files-foxy-publication-composition` lo importan desde `files/public.ts`.
- Los adaptadores de `files` lo importan desde su propia capa de aplicación.
- [boundary-cycles](../../scripts/boundary-cycles.mjs) suma `moduleCycleEdges`: marca toda arista entre módulos cuyo módulo de destino alcanza al de origen. [check-boundaries](../../scripts/check-boundaries.mjs) informa esas aristas como `module cycle`.

## D12: puertos por capacidad

- `foxy/application/ports.ts` tenía 301 líneas y 18 puertos de 7 capacidades. Ahora sólo tiene `FoxyActor`, `FoxyUnitOfWork` y `FoxyDigest`.
- Los puertos pasan a `conversations`, `turns`, `resources`, `private-assets`, `publications` y `visuals` (`<capacidad>/application/ports.ts`). Las declaraciones se copiaron con un script, sin editarlas.
- Los tipos auxiliares `Metadata`, `Page` y `Citation` sólo los usaba `turns`.
- Las importaciones se reescribieron según el dueño de cada símbolo:
  - el núcleo, desde el archivo compartido;
  - lo de la propia capacidad, desde su `application/ports.ts`;
  - lo de otra capacidad, desde su `public.ts`. Por ejemplo, `publications` lee `FoxyPrivateAssetReadRepositoryPort` desde `private-assets/public.ts`.
- `foxy/public.ts` reexporta desde los `public.ts` de cada capacidad.

## Comprobaciones de D11

| Prueba | RED | GREEN |
| --- | --- | --- |
| `audit-boundaries-guard`: dos módulos que se importan por sus `public.ts` son `module cycle` y una sola dirección no lo es | no existía la detección | 29/29 |
| `lint:boundaries` con el verificador nuevo sobre el código anterior, sin D11 | 92 aristas `module cycle` | 0, sin excepciones congeladas |

D11 y D12 se publican en commits separados. Para correr las suites de D11 solo, D12 se apartó en un parche del scratchpad y se volvió a aplicar después.

Suites de D11 sobre `main` `c50533d` más el candidato `sha256:b0cbffe457368181c80ed3162830ca7a3f71623b44a792479bcbba444663439c`, que incluye el archivo nuevo:

| Suite | Resultado |
| --- | --- |
| `fast` | 3311/3311 |
| `owned-db` | 976/976 |
| `wrappers` | 19/19 |

## Comprobaciones de D12

- Los scripts de separación y reescritura se volvieron a correr sobre `main` `3735afc`: dieron el mismo reparto de símbolos que la primera vez.
- `tsc` y `lint:boundaries` en verde, sin excepciones congeladas.
- `audit-boundaries-guard` suma una prueba (30/30): el archivo compartido exporta sólo `FoxyActor`, `FoxyDigest` y `FoxyUnitOfWork`, los puertos de autoridad siguen en `files` y no hay ciclos entre módulos.

Suites sobre `main` `3735afc` más el candidato `sha256:1b84113f08638b1232f131731b0bb1596aea76cd183a07fe5b8298b05568ee61`:

| Suite | Resultado |
| --- | --- |
| `fast` | 3312/3312 |
| `owned-db` | 976/976 |
| `wrappers` | 19/19 |

## Estado

- D11 y D12 quedan implementados, verificados localmente y publicados en `main`. Sin despliegue.
- Primer paso al retomar: no queda nada abierto en este tablero.
- Siguen pendientes de la auditoría: D9, la unificación de los lectores de cuerpo de D3 y la deuda sin tablero (D1, D5 a D8, D10, D14, B4, B5 y B7 a B10).
