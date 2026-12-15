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
| H4 | #184 → #185 | main, encadenadas |
| H9 | #187 → #188 | #183 |
| H10 | #189 | #188 |
| H12 | #190 | #189 |
| H8 | #191 → #192 → #193 | #190, encadenadas |

H7 lo implementó un trabajador en su worktree. El coordinador verificó la cadena completa desde afuera, con la web compilada: 128/128. Quedan fuera de `Nota` `fmr-pdf-aviso` (un pie que puede quedar vacío), `fmr-estudio-aviso` (un contenedor), `fmr-foxy-rec-aviso` (en el archivo que parte #177) y `fmr-h-notice` de `PlanExtraction.tsx`.

H11 deja los textos de los tres rechazos de cupo en `src/core/contracts/ai-budget-copy.ts`. Va en `contracts` y no en `domain` porque lee el contrato de cupo.

H4 crea `src/core/http` (plazos, cancelación, sobre de error y token CSRF). Esa capa sólo puede importar `http` y `contracts`. Foxy y Mi estudio la usan con sus plazos de siempre: 30 s, 120 s y 65 s.

H9, H10, H12 y H8 los implementó un trabajador en su worktree, en siete ramas apiladas, cada una con su prueba de guarda en rojo sobre la rama anterior.
- Piezas nuevas en `apps/shared-ui/rediseno/`: `useConfirmar`, `Avatar`, `Segmentado` y `CampoPlazo`.
- Se retira el `Dialog` anterior.
- Las hojas de CSS que usan varias features pasan a `shared-ui`.

El coordinador verificó la punta (12d) desde afuera, con la API y la web compiladas:
- `tsc`, límites, arquitectura del frontend y `docs:check` en verde;
- 122/122 pruebas: las seis guardas nuevas, `audit-complete-suite` y las de navegador de las pantallas tocadas.

Quedan fuera:
- las nueve familias de CSS de avatar, porque se ven distinto;
- los usos de `aria-pressed` que no son un grupo, en una lista de excepciones con su motivo;
- `FoxyDialog` y su `fmr-h-dialog`;
- los botones de los tres archivos de Foxy de #177.

## Integración en main

El 2026-12-15 el usuario autorizó integrar los PR en main en orden. Se armó la rama `claude/front-audit-integracion` desde `main@4a8e7317`, con un merge commit por PR en este orden: #171 a #175, #177 a #179, #180 a #185, #187 a #193 y #170 al final. Los conflictos aparecieron sólo donde una cadena tocaba lo que otra ya había cambiado, y se resolvieron dentro del merge de cada PR:
- `docs/engineering/frontend/README.md`: el párrafo de piezas compartidas conserva la frase de `texto.ts` (H6) y suma `Nota`, `useConfirmar` y las demás. La frase «Dialog vive en `feedback.tsx`» se va con #188.
- Imports de la cadena de `Nota` y de H8 a H10 contra H3, H11, H13 y H14: se conservan las funciones de API de cada feature (H3) y las rutas nuevas (`covers`, carpetas de avisos).
- `ActivityGeneration.tsx`: `<Nota tono="error">` con `generationError()` de H11.
- `tests/rediseno-confirmaciones` y `tests/rediseno-segmentado` apuntaban a `agenda/rediseno/`, que H13 movió a `calendar/` y `event-editor/`. La primera corrida del CI completo sobre la integración falló por eso en `complete-suite (fast)`. Las rutas se corrigieron en los merges de #187 y #192, y la segunda corrida pasó.

`tsc` pasa en cada uno de los merges. Ningún merge en main queda sin compilar.

## Fallos, omisiones y límites

- `tests/rediseno-agenda-browser.test.mjs` falló al principio en el worktree con «Owned integration web process exited», también sobre `main`: le faltaba la web compilada. Con `npm run web:build` pasa.
- No se corrieron las suites con base de datos. `backend.test.mjs` y `p33-registration-profile.test.mjs` exigen el runner con base propia y fallan fuera de él.

## Primer paso pendiente

Ninguno para #169. Quedan como posibles pasadas aparte el aviso `fmr-h-notice` de `PlanExtraction.tsx`, `fmr-foxy-rec-aviso` y los botones de los tres archivos de Foxy de #177.
