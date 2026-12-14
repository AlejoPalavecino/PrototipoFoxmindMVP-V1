# Hallazgos de la auditoría del frontend (#169)

Coordinador /root, 2026-12-14. Worktree propio `FoxMind-frontend`, ramas desde `origin/main` en `4a8e7317`. Pedido del usuario: crear una issue con los hallazgos de la auditoría del frontend y resolverlos con PRs de unas 400 líneas, encadenadas si pasan ese tope, aplicando las recomendaciones del agente en las decisiones ambiguas. No concede merge, push a `main` ni despliegue.

Trabajo ajeno: otra sesión trabaja el backend y la base (#166) en el worktree `FoxMind-audit`. No se tocan sus archivos. Sus propuestas P1, P3 y P5 tocan clientes de Foxy y Mi estudio, así que H4 y H11 quedan para el final.

## Antes de empezar

- La issue es [#169](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/169). El punto 1 de la auditoría ya estaba en `main` ([registro](2026-12-14-root-frontend-cleanup.md)).
- Un explorador de sólo lectura releyó las pistas que la auditoría no había verificado. Confirmó la mayoría, con más casos que los listados: 9 avatares de iniciales en vez de 4, unos 15 selectores segmentados a mano, dos `Notice` distintos y seis textos para el mismo error de IA. Esos números están en la issue.
- Alias de rutas: los 791 imports largos apuntan fuera de `apps/web` (423 a `src/core` y 360 a `apps/shared-ui`). Los `imports` de `package.json` no pueden salir del paquete y Node no lee los `paths` de `tsconfig`, así que quedan fuera hasta pasar a workspaces.

## PRs

El tablero ([audit-frontend-remediation](../../odd/tasks/audit-frontend-remediation.md)) lleva el estado y la evidencia de cada una.

## Fallos, omisiones y límites

- `tests/rediseno-agenda-browser.test.mjs` falla en el worktree con «Owned integration web process exited», también sobre `main` sin cambios: no levanta el servidor web propio en esta máquina. El CI de cada PR la corre.
- No se corrieron las suites con base de datos.

## Primer paso pendiente

Ver el tablero.
