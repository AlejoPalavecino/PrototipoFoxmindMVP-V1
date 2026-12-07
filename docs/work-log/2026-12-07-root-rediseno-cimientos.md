# 2026-12-07 · Cimientos del rediseño

- **Alcance autorizado:** corte 1 del [mapa de migración](../verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-07: capa de variables del rediseño acotada a pantallas nuevas, componentes compartidos en `apps/shared-ui/` con sus pruebas e imágenes de Foxy que faltan. No cambia ninguna pantalla existente. Commit, push de rama y un pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Sin delegación en la parte 1a.
- **Rama y worktree:** `claude/rediseno-cimientos-variables`, en el árbol principal, creada desde la punta de `claude/rediseno-migracion-mapa` (`c9c3a892`). Se apila sobre la rama del mapa porque la autorización de este corte está en el `AGENTS.md` de esa rama, que todavía no se integró. Los otros worktrees no se tocaron.
- **Tablero:** [odd/tasks/rediseno-cimientos.md](../../odd/tasks/rediseno-cimientos.md).

## Parte 1a · Variables, fuente e imágenes

### Qué se hizo

- `apps/shared-ui/rediseno/tokens.css` (nuevo): variables de la maqueta con prefijo `--fmr-`, base de tipografía y foco. Todo cuelga de la clase `fmr`.
- `apps/shared-ui/rediseno/assets.ts` (nuevo): catálogo de las siete escenas de Foxy con su tamaño.
- `apps/web/public/rediseno/foxy-*.webp` (7, copiadas sin cambios de la maqueta) y `apps/web/public/fonts/` (Bricolage Grotesque variable, subconjunto latino, con su licencia OFL).
- `apps/web/src/application/shell/styles/product.css`: importa la hoja nueva justo antes de `brand-banners.css`, que sigue última.
- `tests/rediseno-foundation.test.mjs` (nuevo, 8 pruebas), registrado en el inventario y en el grupo `fast`.
- `docs/design/README.md`: sección «Rediseño: capa nueva (en migración)». `apps/web/public/brand/README.md`: la frase sobre fuentes.

No se cambió ningún valor ni prueba de Expedición, ningún componente ni ninguna pantalla. No se tocó `design/foxmind-rediseno/`.

### Decisiones técnicas

- **Alcance por clase y no por `:root`.** La maqueta declara sus variables en `:root` con nombres genéricos. Acá conviven tres capas anteriores, así que la nueva sólo existe dentro de `.fmr` y con prefijo propio.
- **Base con `:where(.fmr)`.** Pesa lo mismo que una regla de elemento de `globals.css` y le gana por orden de carga, sin obligar a los componentes a subir la especificidad.
- **Foco.** Aro con `box-shadow` (lago en claro, sol dentro de `fmr-oscuro`) y contorno transparente, que se vuelve visible con colores forzados. La maqueta usaba un solo color de aro; sobre el menú lago no llegaba a 3:1.
- **La fuente no va en `brand-tokens.css`**, que por contrato no declara fuentes.

### Evidencia

| Comando | Resultado |
| --- | --- |
| `node --test tests/rediseno-foundation.test.mjs` antes de crear la hoja | Falla por la causa esperada: la hoja no está en la cascada |
| `node --test tests/rediseno-foundation.test.mjs` | 8 pruebas, 8 pasan |
| Mutación: `body ::selection` en la hoja | 1 falla en la prueba de alcance; se restauró |
| `npm run test:complete -- --group fast` | `Fast tests: 3455 passed, 0 failed, 0 skipped` |
| `npx tsc --noEmit -p apps/web/tsconfig.json` | Sin errores |
| `npm run web:build` | Compila; el CSS generado conserva `:where(.fmr)`, el foco con contorno transparente y el `@font-face` |
| `node scripts/check-boundaries.mjs` | `Architecture AST boundaries passed (0 frozen exceptions)` |
| `node scripts/check-frontend-architecture.mjs` | `Frontend ownership boundaries passed` |
| `npm run docs:check` | `Checked 272 files and 1414 links; 0 issues.` |
| `taskboard.py check odd/tasks/rediseno-cimientos.md` | `OK: 2 tareas válidas` |

### Fallos y omisiones

- `npm run lint:boundaries` no corre en este equipo: ESLint no encuentra `eslint-plugin-react-hooks`, que está en `package.json` y en el lockfile pero falta en `node_modules`. Es previo a este corte. No se reinstalaron dependencias. Se corrieron por separado los dos chequeos de arquitectura que no dependen de ESLint; la parte de ESLint la corre el trabajo `verify` de la integración continua, que se dispara en todo pull request, también en los apilados.
- La primera versión de la prueba de alcance partía los selectores por cualquier coma y rompía `:is(a, b)`. Se corrigió para partir sólo por comas de primer nivel.
- No hay comprobación en navegador: ninguna pantalla usa todavía la capa, así que no hay nada que mirar. La evidencia de 375, 1024 y 1440 px y de teclado corresponde a la parte 1b y al primer corte de pantalla.
- No se levantó la aplicación (`local:up` usa Gemini real) ni se corrieron los grupos `critical`, `owned-db` ni los wrappers: el cambio es una hoja de estilos sin consumidores, una prueba y archivos estáticos.

- Después de publicar se corrigió el foco: el radio de 10 px estaba en una regla con peso de dos clases y le habría cambiado la forma a un botón redondo o a una píldora al recibir el foco. Pasó a una regla `:where` y la prueba lo vigila.
- `tsc -p apps/web` sólo revisa lo que la web importa, y `assets.ts` todavía no tiene consumidor. La prueba lo carga y lo ejecuta.

### Límites

- La capa todavía no le gana a las hojas anteriores dentro de `#foxmind-product.fm3d-theme`. Sacar de ahí a una pantalla migrada es trabajo del primer corte de pantalla (Acceso), que necesita su autorización.
- La fuente incluye sólo el subconjunto latino, que cubre el español.
- Implementado y verificado localmente. No integrado en `main` ni desplegado. La publicación de la rama y su pull request se informan en la conversación.

## Primer paso pendiente

Parte 1b: componentes compartidos del rediseño (TASK-002 del tablero), con pruebas primero, en su propio pull request.
