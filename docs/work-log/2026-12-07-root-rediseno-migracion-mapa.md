# 2026-12-07 · Mapa de migración del rediseño

- **Alcance autorizado:** primera entrega del pedido de migración del 2026-12-07: un mapa con pantallas, contratos, código a retirar, decisiones abiertas y propuesta de cortes. Sin código de producto. Al empezar no había autorización de commit, push ni PR; el usuario la dio el mismo día para el mapa (ver «Aprobación»). Sin merge ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Siete relevadores de sólo lectura, uno por dominio, devolvieron evidencia al coordinador; no escribieron en el repositorio.
- **Rama y worktree:** `claude/rediseno-migracion-mapa`, local y sin publicar, en el árbol principal. Los otros tres worktrees de `.claude/worktrees/` no se tocaron.
- **Commit inicial:** `e93df133` (`main` igual a `origin/main` tras `git fetch`).
- **Entregable:** [mapa de migración](../verification/rediseno-migracion-mapa.md).

## Cómo se hizo

- Lectura de `AGENTS.md`, `apps/web/AGENTS.md`, la especificación funcional, la matriz por rol, arquitectura, frontend, pruebas, diseño, política documental, el README y el tablero de la maqueta y su registro de diez rondas.
- Relevamiento por dominio, cruzando cada módulo de `design/foxmind-rediseno/js/` con páginas, pantallas, features, proxies, módulos de la API y contratos.
- Todas las búsquedas excluyeron `.claude/worktrees`, `node_modules`, `.next` y `.test-artifacts`: las copias del repositorio en los worktrees dan consumidores que no existen.
- No se levantó la aplicación (`local:up` usa Gemini real) ni se corrió ninguna suite: el mapa no cambia código.

## Cambios

- `docs/verification/rediseno-migracion-mapa.md` (nuevo): correcciones al pedido, errores de la maqueta, cuatro tablas y propuesta de cortes.
- `docs/verification/rediseno-migracion-mapa/anexo-{a..g}-*.md` (nuevos): los siete relevamientos por dominio, como evidencia atribuida. Cada uno abre con una nota que aclara su origen y que, si difiere del mapa, vale el mapa.
- `docs/documentation-map.json`: ocho rutas nuevas en `activeFiles`.
- `docs/verification/README.md`: una fila que enlaza el mapa.
- Este registro.

No se tocó `apps/`, `src/`, `prisma/`, `tests/`, `scripts/` ni `design/foxmind-rediseno/`.

## Evidencia

| Comando o búsqueda | Resultado |
| --- | --- |
| `npm run docs:check` | `Checked 272 files and 1409 links; 0 issues.` |
| `node --test tests/documentation-links.test.mjs` | 11 pruebas, 11 pasan |
| `aiGradingEnabled` en `apps/web` | 5 archivos: `ClassroomSettings.tsx`, `use-classroom-settings.ts`, `use-settings-reload.ts`, `classroom-proxy.ts` y una prueba de Foxy |
| `HomeShortcuts\|HomeFocus\|HomeModulePanel\|HomeWorkList` en el repositorio | Sólo definiciones, `features/home/index.ts`, pruebas, una línea base de tamaño y documentos. Sin importadores de producción |
| `/submissions\|/receipt` en `apps/web` | Sólo las reglas de `classroom-proxy.ts:62-63` |
| Enlaces a la página `/files` en `apps/web/src` | Ninguno. Las coincidencias son la subida `POST /files` |
| `removeConversation` en `apps/web` | La definición del cliente y una prueba |
| `FM.ruta(` en `design/foxmind-rediseno/js` | 21 registros de ruta, base de la tabla de pantallas |

## Fallos y omisiones

- El anexo G se copió antes de que su relevador terminara; se volvió a copiar la versión final. Las conclusiones no cambiaron.
- No se corrió ninguna suite de producto ni se levantó la aplicación: no hay cambios de código que verificar.
- No se abrió un tablero en `odd/tasks/`: esta entrega es un relevamiento sin unidades de implementación. Cada corte abrirá el suyo.

## Límites

- Las filas [inferido] de los anexos no están verificadas. El coordinador repitió sólo las búsquedas de la tabla de arriba.
- Quedaron sin confirmar: el tope de 40 correos por invitación, los límites de tamaño de la biblioteca y si la API acepta practicar sin temas.
- Los tamaños de corte son estimaciones.
- Los números de línea citados corresponden a `e93df133`.
- Nada está integrado en `main`. La publicación de la rama y su pull request se informan en la conversación; este registro no inventa su propio hash.

## Aprobación

El 2026-12-07 el usuario respondió «Aprobado» al mapa. Después respondió ocho preguntas; sus respuestas están en la sección «Decisiones tomadas» del mapa y en `AGENTS.md`:

- conservar las reglas vigentes en las 26 contradicciones;
- migrar pantalla por pantalla;
- corrección con IA a pedido, en un corte propio;
- quitar el tope diario de IA por persona, en un corte propio;
- títulos en Bricolage Grotesque y variables de marca de la maqueta;
- commit, push de rama y pull request del mapa;
- autorización del corte 1, Cimientos, con pull request por parte.

## Primer paso pendiente

Corte 1, Cimientos, en rama y registro propios. Los cortes siguientes necesitan su autorización.
