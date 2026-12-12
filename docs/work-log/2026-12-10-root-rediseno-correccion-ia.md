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

## 14b · Un nivel por criterio

- **Rama:** `claude/rediseno-correccion-ia-criterios`, pull request contra `claude/rediseno-correccion-ia-pedido` (#141).
- **Congelar la rúbrica:** el pedido copia `activities.evaluation_rubric` en la columna nueva `grading_ai_jobs.criteria_snapshot` cuando la actividad es «con rúbrica» y la rúbrica tiene criterios, igual que ya copiaba `rubric_snapshot`. La migración aditiva es `202612100015_grading_ai_criteria`, y se regeneró `rows.generated.ts`.
- **Instantánea y proveedor:**
  - la evidencia lleva `criteria` (índice, nombre, lo que se espera ver y peso) y la especificación lleva cuántos son;
  - la respuesta pedida es `grading-proposal-v2`, con `rubricMarks`: un `{criterionIndex, level}` por criterio, con `ACHIEVED`, `IN_PROGRESS` o `INITIAL`;
  - el prompt pasa a `grading-proposal-v2` y `grading-proposal-v1` queda como prompt histórico. La versión de respuesta del perfil no cambia, así que los trabajos ya en cola siguen siendo válidos.
- **Compatibilidad:** sin criterios congelados, la evidencia y la especificación no llevan la clave nueva, y la huella de `snapshot-sql` los suma sólo si existen. Por eso una propuesta anterior conserva su huella y se puede seguir usando. `grading-proposal-v1` vale sólo sin rúbrica.
- **Usar la propuesta:** los niveles se guardan en `rubricMarks` como 10, 6,5 y 3 (AT-13), y la nota sugerida se calcula con la regla de siempre. Si la rúbrica de la corrección ya no es la congelada, la respuesta es `CONFLICT` y no se guarda nada.
- **Pruebas:**
  - 5 casos nuevos en `tests/rediseno-correccion-ia.test.mjs`: dominio, instantánea, proveedor y usar la propuesta;
  - `tests/rediseno-correccion-ia-criterios-database.test.mjs` es nueva. Con base propia e IA sintética comprueba que:
    - el pedido congela la rúbrica y el proveedor la recibe;
    - usar la propuesta guarda 10 y 6,5 con una nota sugerida de 8,60, sin publicar;
    - una propuesta sin un nivel por criterio se rechaza, igual que una v1;
    - con nota no hay criterios.
  - `tests/p8-grading-helpers.mjs` acepta datos extra al guardar la actividad.
  - Las respuestas sintéticas del proveedor pasan a v2.
  - Las dos huellas del SQL revisado suman la columna congelada.
  - `validateEvidence` superó su línea base de complejidad (56 contra 52); se separó `evidenceRow`, sin subir la línea base.
- **Verificación (local, 2026-12-10):**
  - `tsc` de la API y de la web, eslint, `lint:boundaries` y `docs:check`: en verde.
  - Pruebas de corrección con IA sobre PostgreSQL propio, con `foreign-key-indexes`, `row-types` y `partial-unique-indexes`: en verde.
  - Suite rápida: 3621/0. CI `pure`: 1188/0. CI `transport`: 153/0.
- **Límites:** no se probó con un proveedor real. La web todavía no muestra los niveles propuestos; llegan con la tarjeta de la 14c. La migración llega al entorno local sólo con `local:up`.

## 14c · «Corregir con Foxy» en la mesa de corrección

- **Rama:** `claude/rediseno-correccion-ia-tarjeta`, pull request contra `claude/rediseno-correccion-ia-criterios` (#142).
- **Tarjeta:** `CorregirConFoxy` y su gancho `useCorregirConFoxy` reemplazan a `GradingAiReview` y `useGradingAiReview`, que se retiraron (también de `features/grading/index.ts`). La tarjeta sigue la maqueta (`co-foxy`):
  - sin propuesta explica que Foxy lee la entrega, la compara con la consigna y la rúbrica y propone, y que no se publica nada; abajo dice «o corregí a mano acá abajo»;
  - mientras el trabajo está en cola o en curso, avisa «Foxy está corrigiendo la entrega de …» y vuelve a consultar cada 4 segundos, con «Actualizar»;
  - con la propuesta lista muestra la nota, un nivel por criterio (con el nombre del criterio) y la devolución, con «Usar la propuesta» y «Descartar». Pasa a verde, como en la maqueta;
  - una falla dice su motivo: saldo, límites diarios, tiempo, extensión o una falla genérica, y deja pedir otra.
- **Decisiones de diseño dentro de lo autorizado:**
  - la propuesta ya no se edita en un diálogo. «Usar la propuesta» la guarda como corrección privada y el docente la cambia en el editor antes de publicar, que es el «Vos aprobás» de la maqueta;
  - sin cambios locales, usarla no pide confirmación, porque no publica y se puede cambiar. Con cambios sin guardar, pide confirmar el reemplazo;
  - «Descartar» siempre se confirma, porque no tiene «Deshacer»;
  - mientras hay una propuesta lista no se ofrece «Pedir otra» (una a la vez, AT-16). Se puede pedir otra después de usarla, descartarla o si falló.
- **Cuándo se ve:** el editor recibe `aiAvailable`, que `AttemptHistory` calcula con `room.aiGradingAvailable` para el docente. La tarjeta se oculta sin servicio, en una actividad sin nota y con la corrección publicada.
- **Operaciones:** `GradingAiReviewOperations` suma `request({requestId, revision})`, con `POST …/grading-ai`. Cada acción conserva su `requestId` si la red falla, para que el reintento no cree un segundo pedido.
- **Interruptor (REQ-006):** Ajustes del aula ya no muestra «Corrección asistida». `aiGradingEnabled` sale del estado de Ajustes, del guardado y de la lista del proxy. Se borraron las reglas `.fmr-ajustes-ia` y `.fmr-interruptor`, que sólo usaba ese interruptor.
- **Divergencia del tablero:** REQ-006 decía que el proxy «deja de reenviar» `aiGradingEnabled`. Por F2 de la auditoría el proxy reenvía el cuerpo intacto y la lista de campos de la regla no filtra nada: sólo se usa el método. La API sigue aceptando y validando el campo, que no se toca (AU-1). Se corrigió la redacción de REQ-006: la web deja de enviarlo y la regla deja de nombrarlo.
- **Estilos:** la primera captura mostró la imagen de Foxy encima del texto y la propuesta con un fondo celeste ajeno. Había dos choques:
  - `.p8-grading header` aplica `flex-wrap: wrap`, que se anuló en la cabecera de la tarjeta;
  - `.fmr-foxy-propuesta` ya existía en la creación de actividades. Las clases de la tarjeta pasaron a `fmr-cor-foxy*`. Se encontró con el inspector de estilos del navegador sobre el CSS compilado.
- **Entorno de integración:** `withP4IntegrationRuntime` y `withJourney` aceptan `gradingProvider`, un proveedor de corrección sintético que enciende sólo el servicio de corrección, con variables de IA sintéticas y sin red ni gasto. Las demás capacidades de IA quedan apagadas por la sustitución. El proveedor se conserva al reiniciar la API. `readIntegrationOptions` lo exige con aulas y con sus dos métodos.
- **Pruebas:**
  - `tests/grading-ai-review-ui.test.mjs` pasó a `tests/rediseno-correccion-ia-web.test.mjs`, reescrita con 14 casos: pedir, reintento con el mismo `requestId`, «Actualizar», niveles, usar y descartar, confirmación con cambios locales, propuesta v1, motivos de falla, y cuándo se oculta en el editor. Se actualizaron sus pares en `issue2-ci.yml`, `ci-local.mjs` y `issue2-ci-workflow`.
  - `tests/rediseno-correccion-ia-browser.test.mjs` es nueva y corre en la aplicación real con cuentas sintéticas. Comprueba que:
    - entregar no encola nada;
    - el docente pide la corrección y el proveedor recibe la rúbrica congelada;
    - la tarjeta muestra 8,60, «Planteo · Logrado» y «Resolución · En proceso»;
    - usarla guarda 10 y 6,5 sin publicar, y el estudiante sigue viendo `pending`;
    - la rúbrica del editor queda marcada y se puede volver a pedir;
    - no hay desborde a 390 ni a 768 px;
    - Ajustes ya no tiene interruptor.
  - Se reescribieron para el retiro del interruptor `grading-ai-ui`, `expedition-settings`, `classroom-people-wall-exact` y `grading-ai-availability`; los datos de Ajustes de `classroom-sections-redesign`, `classroom-content-workspace` y `rediseno-aulas-ajustes` ya no llevan la clave.
  - Se quitó de `product-parity-activity-ui` la prueba del diálogo de edición, que ya no existe.
  - `p9-runtime-controls` suma el caso del proveedor sintético.
  - La línea base de tamaño pierde `GradingAiReview.tsx` y baja el largo de línea de `GradingEditor.tsx` (248 a 235).
  - `ci-local.test.mjs` leía sólo los pares `tests/grading-ai-*` del flujo de CI; ahora también acepta `tests/rediseno-correccion-ia-*`.
- **Verificación (local, 2026-12-10):**
  - `tsc` de la API y de la web, eslint, `lint:boundaries` y `docs:check`: en verde.
  - `tests/rediseno-correccion-ia-browser.test.mjs` sobre la aplicación compilada, con servicios propios: en verde. Las capturas a 1280, 768 y 390 px se revisaron.
  - Suite rápida: 3626/0. CI `pure`: 1186/0; son 2 casos menos que en la 14b porque se retiraron las pruebas del diálogo de edición. CI `transport`: 153/0.
- **Límites:**
  - no se probó con un proveedor real;
  - el trabajador de la corrección revisa la cola cada 30 segundos cuando está ocioso, así que una propuesta puede tardar eso más lo que tarde el proveedor. Era igual con la corrección automática y no se cambió en este corte.
  - Ningún cambio de contrato ni migración en esta parte.
