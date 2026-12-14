# Hallazgos de la auditoría del frontend (#169)

Coordinador /root, 2026-12-14. Worktree propio `FoxMind-frontend`, ramas desde `origin/main` en `4a8e7317`. Pedido del usuario: crear una issue con los hallazgos de la auditoría del frontend y resolverlos con PRs de unas 400 líneas, encadenadas si pasan ese tope, aplicando las recomendaciones del agente en las decisiones ambiguas. No concede merge, push a `main` ni despliegue.

Trabajo ajeno: otra sesión trabaja el backend y la base (#166) en el worktree `FoxMind-audit`. No se tocan sus archivos. Sus propuestas P1, P3 y P5 tocan clientes de Foxy y Mi estudio, así que H4 y H11 quedan para el final.

## Antes de empezar

- La issue es [#169](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/169). El punto 1 de la auditoría ya estaba en `main` ([registro](2026-12-14-root-frontend-cleanup.md)).
- Un explorador de sólo lectura releyó las pistas que la auditoría no había verificado. Confirmó la mayoría, con más casos que los listados: 9 avatares de iniciales en vez de 4, unos 15 selectores segmentados a mano, dos `Notice` distintos y seis textos para el mismo error de IA. Esos números están en la issue.
- Alias de rutas: los 791 imports largos apuntan fuera de `apps/web` (423 a `src/core` y 360 a `apps/shared-ui`). Los `imports` de `package.json` no pueden salir del paquete y Node no lee los `paths` de `tsconfig`, así que quedan fuera hasta pasar a workspaces.

## PRs

El tablero ([audit-frontend-remediation](../../odd/tasks/audit-frontend-remediation.md)) lleva el estado y la evidencia de cada una.

| Hallazgo | PR | Base |
| --- | --- | --- |
| Registro | #170 | main |
| H1 | #171 | main |
| H2 | #172 | main |
| H3 | #173 | main |
| H13 | #174 | #173 |
| H6 | #175 | main |
| H5 | #177 | main |
| H11 | #178 | #175 |
| H14 y H15 | #179 | main |
| H7 | #180 → #181 → #182 → #183 | main, encadenadas |

H7 lo implementó un trabajador en su worktree. El coordinador verificó la cadena completa desde afuera, con la web compilada: 128/128. Quedan fuera de `Nota` `fmr-pdf-aviso` (un pie que puede quedar vacío), `fmr-estudio-aviso` (un contenedor), `fmr-foxy-rec-aviso` (en el archivo que parte #177) y `fmr-h-notice` de `PlanExtraction.tsx`.

H11 deja los textos de los tres rechazos de cupo en `src/core/contracts/ai-budget-copy.ts`. Va en `contracts` y no en `domain` porque lee el contrato de cupo.

## Fallos, omisiones y límites

- `tests/rediseno-agenda-browser.test.mjs` falla en el worktree con «Owned integration web process exited», también sobre `main` sin cambios: no levanta el servidor web propio en esta máquina. El CI de cada PR la corre.
- No se corrieron las suites con base de datos. `backend.test.mjs` y `p33-registration-profile.test.mjs` exigen el runner con base propia y fallan fuera de él.

## Primer paso pendiente

Ver el tablero.
