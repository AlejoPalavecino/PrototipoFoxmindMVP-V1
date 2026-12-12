# 2026-12-11 · Mi estudio: los temas se ven en escritorio

- **Alcance autorizado:** el usuario pidió revisar el rediseño contra la maqueta. La revisión encontró que en escritorio la carpeta no deja elegir temas. A la pregunta de si reproducirlo y preparar el arreglo en un pull request aparte, respondió «Sí, arreglalo». Cubre commit, push de rama y pull request; no cubre push a `main`, merge ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-estudio.md](../../odd/tasks/rediseno-estudio.md), TASK-015.
- **Rama:** `claude/rediseno-estudio-temas-escritorio`, sale de la punta del rediseño (`claude/rediseno-cierre-galeria`, `b16e937c`). Pull request contra esa rama.
- **Worktree:** `ProtipoFoxMind-revision-rediseno`, junto al repositorio. `node_modules` es una unión a la del checkout principal: `package.json` y `package-lock.json` no cambian entre las dos ramas.

## Causa

En la parte 11g el riel de temas dejó de ser una columna de la carpeta y pasó a vivir sólo en el diálogo «El contexto de tu carpeta» (`study-context-dialog.tsx`, sección `.study-rail-sheet`). Quedó viva una regla de antes de 11g: `parity-study-exact.css` ocultaba esa sección desde 1100 px, porque en escritorio la columna ya mostraba los temas. Desde 11g, en escritorio, «Temas» y el contexto abrían el diálogo sin los temas, sin «Qué me está costando» y sin los estados del mapa.

Las pruebas no lo veían porque dibujan los componentes sin CSS.

## Reproducción

Script descartable fuera del repositorio. Carga `product.css` del worktree y el marcado del diálogo con su sección de temas en el Chromium de Playwright:

| Ancho | Antes | Después |
| --- | --- | --- |
| 390 px | visible | visible |
| 1024 px | visible | visible |
| 1280 px | `display: none`, temas ocultos | visible |
| 1440 px | `display: none`, temas ocultos | visible |

Es una reproducción de la cascada, no de la aplicación completa. Docker no estaba corriendo, así que no se levantaron la API ni la base.

## Cambio

- `parity-study-exact.css`: se retira `@media(min-width:1100px){.study-rail-sheet{display:none}}`.
- `study-context-dialog.tsx`: el comentario de `overview` ya no dice que en escritorio hay una columna.
- `tests/rediseno-estudio-carpeta.test.mjs`: una prueba recorre las hojas que importa `product.css` y falla si alguna oculta `.study-rail-sheet`. También comprueba que la carpeta le pasa los temas al diálogo.

## Comandos y resultados

- RED: `node --test --test-name-pattern="ninguna hoja" tests/rediseno-estudio-carpeta.test.mjs` falla por la causa esperada y nombra `parity-study-exact.css: .study-rail-sheet`.
- GREEN: `node --test tests/rediseno-estudio-carpeta.test.mjs` da 7 pasan y 0 fallan.
- Suite rápida, `node scripts/run-complete-suite.mjs --group fast`:
  - Primero hubo que reescribir la copia de trabajo con saltos LF (`git checkout` con `core.autocrlf=false`). Con CRLF, `tests/rediseno-aulas-progreso.test.mjs` falla en Windows y corta la suite. En el repositorio los archivos ya tienen LF.
  - Después pasaron 2365 pruebas y fallaron 3, todas en `tests/rediseno-estudio-retiro.test.mjs`. La causa es de Windows: la ruta se arma como `C:\C:\…`. Esa prueba pasa en la CI de Linux (#151) y no tiene relación con este cambio.
  - La suite se detiene en el primer fallo. Por eso se corrieron aparte, con los mismos parámetros del ejecutor (`executeFastFile`), los 303 archivos que no llegaron a correr más las pruebas que leen `product.css` o los archivos tocados. Resultado: 1578 pasan y 0 fallan.
- `npm run docs:check`: 0 problemas.
- `taskboard.py check odd/tasks/rediseno-estudio.md`: 15 tareas válidas.

## Fallos, omisiones y límites

- No se levantó la aplicación con API y base de datos porque Docker no estaba corriendo. La reproducción en navegador cubre la cascada CSS con el marcado real del diálogo, no el recorrido completo.
- No se agregó una prueba de navegador de punta a punta. La nueva prueba cubre la causa: ninguna hoja oculta la sección.
- Las suites `owned-db`, `owned-services` y `owned-browser` quedan para la CI del pull request.
- No se tocó la isla del tema anterior de Mi estudio. El diálogo sigue con su diseño viejo; sólo vuelve a mostrar los temas.

## Primer paso pendiente

Revisar el pull request de este arreglo, apilado sobre `claude/rediseno-cierre-galeria`. Sin merge ni despliegue por parte del agente.
