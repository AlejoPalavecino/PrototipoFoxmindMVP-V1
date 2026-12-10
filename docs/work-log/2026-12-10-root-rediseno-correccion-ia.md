# 2026-12-10 · Corrección con IA a pedido

- **Alcance autorizado:** corte 14 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El 2026-12-10 el usuario respondió «Sí, autorizo el corte 14»: commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-correccion-ia.md](../../odd/tasks/rediseno-correccion-ia.md).
- **Trabajo en paralelo:** los cortes 10 (Documentos) y 11 (Mi estudio) avanzan en otras ramas. Este corte toca la corrección de actividades, la cola de corrección asistida y Ajustes del aula, no sus pantallas.
- **Decisiones del usuario (2026-12-10), a las preguntas abiertas de AU-1 y AT-16:**
  - la corrección con IA es sólo a pedido: se apaga el automático para todas las aulas;
  - las propuestas automáticas existentes se siguen mostrando y se pueden usar o descartar;
  - una propuesta vigente por entrega a la vez; se vuelve a pedir después de usarla, descartarla o si falló, y cada pedido descuenta del saldo del docente.
- **Por las reglas del mapa (D-C1):**
  - se reescribe `odd/tasks/grading-ai-issue-2.md` sin retirarlo ni renombrarlo;
  - la propuesta pasa a proponer un nivel por criterio;
  - no entra «Deshacer» al descartar, porque no hay operación inversa.
- **Invalidación sin interruptor:** la vigencia de cada trabajo sigue atada a `ai_grading_epoch`. Un trabajo automático sólo se creaba con el aula encendida, y apagarla aumentaba el epoch. Por eso, quitar la condición `ai_grading_enabled` y conservar la del epoch no revive propuestas que el docente ya había invalidado al apagar.
- **Partes previstas:**
  - 14a: el pedido a pedido, la vigencia sin interruptor y el contrato reescrito, con la migración aditiva de `request_id`;
  - 14b: la propuesta por criterio con la rúbrica;
  - 14c: la tarjeta «Corregir con Foxy» en la mesa de corrección y el retiro del interruptor de Ajustes.
- **Base:** la rama `claude/rediseno-correccion-ia-pedido` sale de la 13b (`claude/rediseno-perfil`, `2b6e44b`), que ya contiene el cierre del corte 7 (7e).

## 14a · Pedir la corrección con IA

- **Rama:** `claude/rediseno-correccion-ia-pedido`, pull request contra `claude/rediseno-perfil`.
- **API:** `POST /classrooms/{aula}/attempts/{intento}/grading-ai` con `{requestId, revision}` crea un trabajo `MANUAL` del docente. Orden de las comprobaciones:
  1. la sesión, los permisos y el bloqueo de la entrega;
  2. un `requestId` repetido devuelve su trabajo, o `CONFLICT` si era de otra entrega;
  3. `CONFLICT` con la entrega publicada, una actividad sin nota u otra revisión del aula;
  4. `SERVICE_UNAVAILABLE` con la IA global apagada;
  5. una propuesta propia en cola, en curso o lista se devuelve, sin crear otra;
  6. sin saldo mensual, `FAILED` con `AI_MONTHLY_BUDGET_EXCEEDED`, sin crear trabajo.

  La regla del proxy web admite el POST con esas dos claves.
- **Automático apagado:** confirmar una entrega de TP o de cuestionario ya no llama al encolado; se borró `grading-ai/enqueue.ts`. La cola, el runtime y la API dejan de leer `ai_grading_enabled`; la vigencia sigue atada al epoch y al archivo del aula.
- **Migración aditiva:** `202612100014_grading_ai_request` agrega `grading_ai_jobs.request_id` y el índice único `(owner_id, request_id)`. No es parcial: los NULL de los trabajos anteriores no chocan. Se regeneró `rows.generated.ts`.
- **Pruebas:**
  - `tests/rediseno-correccion-ia.test.mjs` es nueva, con 12 casos del servicio.
  - Las pruebas de base que necesitaban un trabajo lo piden con `tests/helpers/grading-ai-request.mjs`, que usa la misma inserción de la API.
  - `grading-ai-integration`, `grading-ai-files-integration` y `grading-ai-api` piden la corrección por el servicio o por HTTP, y comprueban que confirmar no crea trabajos.
  - Se borró `tests/grading-ai-enqueue.test.mjs`, junto con su exigencia en `issue2-ci.yml` y en `scripts/ci-local.mjs`, porque el módulo que probaba ya no existe.
  - Se actualizaron las dos huellas del SQL revisado del repositorio de la corrección con IA: suma la búsqueda por `requestId` y la inserción a pedido.
- **Contrato y documentos:** se reescribió `odd/tasks/grading-ai-issue-2.md` sin moverlo. También se actualizaron:
  - la guía de corrección asistida;
  - la especificación;
  - el modelo de datos;
  - una nota en el README de aulas: el interruptor sigue visible hasta la 14c, pero ya no decide nada.
- **Ajustes que pidió la verificación:**
  - la ruta de corrección superaba el tope de complejidad (48), así que se separó la rama de `grading-ai` en `gradingAiRoute`, sin subir la línea base;
  - el conteo congelado de `teacher_id` de grading bajó de 3 a 1, porque desapareció el encolado;
  - el fixture académico pasa de 76 a 77 operaciones.
- **Verificación (local, 2026-12-10):**
  - `tsc` de la API y de la web, eslint, `lint:boundaries` y `docs:check` (272 archivos, 0 problemas): en verde.
  - Unitarias: `tests/rediseno-correccion-ia.test.mjs` 12/12.
  - Con PostgreSQL propio: las pruebas de corrección con IA (lifecycle, runtime, preflight, before-count, runtime-files, pdf, api, integration, authorization, sql y availability-sql), más `row-types-database` y `partial-unique-indexes-database`, todas en verde.
  - `grading-ai-files-integration` falló una vez porque el antivirus local no estaba listo (`scan=false`), un problema del entorno. Pasó al repetirla con el ajuste local habitual de `p4-services.mjs`, que se revirtió.
  - Las reglas de migración y los inventarios, en verde.
  - Suite rápida: 3616/0. CI `pure`: 1188/0. CI `transport`: 153/0.
- **Límites:** no se probó con un proveedor real ni en el navegador; la tarjeta web llega en la 14c. La migración llega al entorno local del usuario sólo cuando corre `local:up`.
- **CI del #141:**
  - Falló `foreign-key-indexes-database`: el índice único `(owner_id, request_id)` empieza por `owner_id` y ya cubre esa clave foránea, así que `grading_ai_jobs(owner_id)` sale de la lista revisada de claves sin índice (ahora 55). La prueba pasó en la rama de la 14a.
  - `p32-mail-capture` falló con `spawnSync docker ETIMEDOUT`, en la captura de correo, que este corte no toca. Se vuelve a correr con este push.
