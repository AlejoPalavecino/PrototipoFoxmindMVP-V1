# Feature: Corrección con IA a pedido

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 14 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Sí, autorizo el corte 14»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-correccion-ia.md). Se apila sobre el corte 13, que ya contiene el cierre del corte 7 (7e).

## Especificacion

- **REQ-001:** El docente pide «Corregir con Foxy» en cada entrega (AT-11, 14a). El pedido es `POST /api/v1/classrooms/:classroomId/attempts/:attemptId/grading-ai` con `{requestId, revision}`:
  - sólo lo puede hacer el docente de un aula activa, sobre una entrega confirmada, sin nota publicada, de una actividad que no sea «sin nota», con la revisión vigente del aula y con el servicio disponible;
  - crea un trabajo de origen `MANUAL` a nombre del docente y responde con la misma vista que la consulta;
  - con el mismo `requestId` devuelve el mismo trabajo, sin crear otro ni volver a cobrar;
  - si la entrega ya tiene una propuesta vigente (en cola, en curso o lista), no crea otra y devuelve esa (AT-16, una a la vez);
  - sin saldo mensual no crea el trabajo y responde con el estado `FAILED` y `AI_MONTHLY_BUDGET_EXCEEDED`; con saldo, el costo se reserva y se liquida contra el saldo del docente, como ya lo hacía la automática (AT-16);
  - pedir no avanza la revisión del aula ni toca la corrección guardada.
- **REQ-002:** La corrección con IA es sólo a pedido (AU-1, 14a):
  - confirmar una entrega ya no encola una propuesta, aunque el aula tenga encendido el campo heredado `aiGradingEnabled`;
  - ese campo deja de gobernar la cola, la consulta, usar y descartar. La vigencia de cada trabajo sigue atada a `ai_grading_epoch`, que ya no cambia desde la web;
  - las propuestas automáticas existentes se siguen mostrando, y se pueden usar o descartar como hasta ahora. Las que estaban en cola terminan normalmente;
  - después de usar, descartar o fallar, se puede volver a pedir, y cada pedido descuenta del saldo.
- **REQ-003:** El contrato y la documentación describen la corrección a pedido (14a):
  - `odd/tasks/grading-ai-issue-2.md` se reescribe sin retirarlo ni renombrarlo, porque es un marcador de CI;
  - se actualizan la guía de la corrección asistida, la especificación funcional y la de aulas.
- **REQ-004:** Foxy propone un nivel por criterio de la rúbrica (14b):
  - en una actividad «con rúbrica», la instantánea y el pedido al proveedor incluyen los criterios, con su nombre, lo que se espera ver y su peso;
  - la propuesta trae un nivel por criterio (Logrado, En proceso o Inicial), validado contra la rúbrica de la entrega, junto con la nota y la devolución;
  - usar la propuesta guarda esos niveles en `rubricMarks` como 10, 6,5 y 3 (AT-13), sin publicar.
- **REQ-005:** La mesa de corrección ofrece «Corregir con Foxy» (14c):
  - la tarjeta explica qué hace y que no publica nada; mientras corre, avisa que Foxy está corrigiendo;
  - con la propuesta lista muestra la nota, los niveles y la devolución propuestos, con «Usar la propuesta» y «Descartar»;
  - una falla o la falta de saldo se dicen con su motivo y dejan corregir a mano;
  - se oculta cuando el servicio no está disponible o la actividad es «sin nota».
- **REQ-006:** El interruptor sale de la web (AU-1, 14c):
  - Ajustes del aula deja de mostrar «Corrección asistida», la web deja de enviar `aiGradingEnabled` y la regla del proxy deja de nombrarlo. Por F2 el proxy reenvía el cuerpo intacto, así que la API sigue validando el campo;
  - se retiran `GradingAiReview` y su gancho, reemplazados por la tarjeta.

Se excluye: el encolado automático como opción (AU-1), «Deshacer» al descartar porque no hay operación inversa, retirar el campo `aiGradingEnabled` de la API o las columnas `ai_grading_enabled` y `ai_grading_epoch`, y el tope diario de IA (AR-7, corte 15).

## Diseno tecnico

El pedido vive en `GradingAiService.requestGradingAi` (`apps/api/src/modules/grading/assistance/application/grading-ai/service.ts`). Usa `gradingContext` en modo escritura, que bloquea la entrega y serializa los pedidos sobre ella, y el repositorio inserta el trabajo `MANUAL` con `request_id`. La migración aditiva agrega `grading_ai_jobs.request_id` con un índice único por docente. El saldo se consulta con `readAiMonthlyBudget`, como «Pedir lectura» (AU-10); la reserva y la liquidación siguen en la cola.

El encolado al confirmar se retira de `practical-submissions.ts` y `questionnaire-attempts.ts`. La cola (`sql-queue.ts`, `runtime.ts`) y el servicio dejan de exigir `ai_grading_enabled` y conservan `ai_grading_epoch=j.epoch`. Un trabajo automático sólo existió con el aula encendida, y apagarla aumentaba el epoch, así que la vigencia de los trabajos viejos no cambia.

La propuesta por criterio extiende `src/core/domain/grading/grading-ai.ts` y la instantánea (`snapshot.ts`, `snapshot-sql.ts`, `provider.ts`) con `evaluation_rubric`. La tarjeta vive con la mesa de corrección del corte 7 (`apps/web/src/features/grading/`).

## Tasks

### TASK-001 — Pedir la corrección con IA a pedido
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** tests/rediseno-correccion-ia.test.mjs
- **Acceptance:** parte 14a. El pedido, la vigencia sin interruptor y el contrato reescrito, con su migración aditiva.
- **Scope:** ["apps/api/src/modules/grading/", "apps/api/src/modules/participation/", "apps/api/src/bootstrap/", "apps/api/src/platform/database/rows.generated.ts", "apps/web/src/application/server/classroom-proxy.ts", "prisma/", "odd/tasks/grading-ai-issue-2.md", "docs/engineering/ai/grading-assistance.md", "docs/engineering/data-model.md", "docs/engineering/classrooms/README.md", "docs/foxmind-v1-functional-spec.md", "scripts/ci-local.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", ".github/workflows/issue2-ci.yml", "tests/"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport; grading-ai database tests","result":"fast 3616/0, pure 1188/0, transport 153/0, grading-ai database tests passed","candidate":"sha256:60e01f3b8d045bcbb8d22579bd6d57318301ff0e50f53ad5ad5475b3ae9d9a80"}
- **Blocker:** none

### TASK-002 — Propuesta por criterio
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-correccion-ia.test.mjs, tests/rediseno-correccion-ia-criterios-database.test.mjs
- **Acceptance:** parte 14b. La rúbrica llega al proveedor y usar la propuesta guarda los niveles.
- **Scope:** ["src/core/domain/grading/", "apps/api/src/modules/grading/assistance/", "apps/api/src/platform/ai/execution-snapshot.ts", "apps/api/src/platform/database/rows.generated.ts", "prisma/", "odd/tasks/grading-ai-issue-2.md", "docs/engineering/ai/grading-assistance.md", "docs/engineering/data-model.md", "docs/foxmind-v1-functional-spec.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport; grading-ai database tests","result":"fast 3621/0, pure 1188/0, transport 153/0, grading-ai and criteria database tests passed","candidate":"sha256:482f589cc23e1d1c347cc579fc328547330eff8c10a5d106a2f538337411d2f3"}
- **Blocker:** none

### TASK-003 — «Corregir con Foxy» en la mesa de corrección
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-005, REQ-006
- **Verification:** tests/rediseno-correccion-ia-web.test.mjs, tests/rediseno-correccion-ia-browser.test.mjs
- **Acceptance:** parte 14c. La tarjeta en la mesa y el interruptor fuera de Ajustes.
- **Scope:** ["apps/web/src/features/grading/", "apps/web/src/features/classrooms/settings/", "apps/web/src/features/classrooms/styles/rediseno/aula.css", "apps/web/src/application/server/classroom-proxy.ts", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "scripts/p4-integration-runtime.mjs", "scripts/p9-runtime-controls.mjs", "scripts/frontend-size-baseline.json", "scripts/ci-local.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", ".github/workflows/issue2-ci.yml", "odd/tasks/grading-ai-issue-2.md", "docs/engineering/ai/grading-assistance.md", "docs/engineering/classrooms/README.md", "tests/"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport; tests/rediseno-correccion-ia-browser.test.mjs","result":"fast 3626/0, pure 1186/0, transport 153/0, browser passed","candidate":"sha256:4170ee65027b16c52c49cb223be4c8d992e0b7b5f47903ce99661252a8125bfe"}
- **Blocker:** none
