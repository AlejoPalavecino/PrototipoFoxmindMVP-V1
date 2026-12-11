# Feature: Tope de IA

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 15 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Sí, autorizo el corte 15»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-tope-ia.md). Se apila sobre el corte 14.

## Especificacion

- **REQ-001:** No hay tope diario de IA por persona (AR-7, 15a):
  - una reserva ya no se rechaza por las solicitudes ni por el gasto del día de la cuenta, en texto, Foxy visual ni imágenes de Estudio;
  - cada cuenta queda limitada por su saldo mensual, que no cambia;
  - `AI_DAILY_ACTOR_REQUESTS` y `AI_DAILY_ACTOR_BUDGET_USD` dejan de leerse. Un `.env` anterior que las tenga sigue arrancando, aunque sus valores fueran inválidos.
- **REQ-002:** El tope diario global se conserva (decisión del 2026-12-10, 15a):
  - `AI_DAILY_BUDGET_USD` y `AI_DAILY_GLOBAL_REQUESTS` siguen siendo obligatorias y siguen rechazando con `AI_GLOBAL_DAILY_BUDGET_EXCEEDED`;
  - el mensaje «FoxMind alcanzó su límite diario general de IA» no cambia;
  - `ai_usage_daily` sigue registrando la fila global y la de cada cuenta, en el mismo orden de bloqueo. La fila de la cuenta queda como historial.
- **REQ-003:** La web deja de hablar de un límite diario personal (15a):
  - donde decía «Alcanzaste tu límite diario de IA», el código `AI_BUDGET_EXCEEDED` se muestra como «No se pudo reservar saldo de IA para este pedido»;
  - el código sigue en el contrato, porque lo tienen los trabajos ya guardados y lo usan las colas cuando una reserva se rechaza sin un motivo más preciso.

Se excluye: retirar `ai_usage_daily`, cambiar el saldo mensual o su presentación, y retirar el código `AI_BUDGET_EXCEEDED` del contrato.

## Diseno tecnico

`requireDailyBudget` (`apps/api/src/platform/ai/text-budget.ts`) sigue creando y bloqueando la fila global y la de la cuenta, en ese orden, pero sólo compara la global con sus topes. Los escritores de reserva y liquidación no cambian, así que la fila de la cuenta sigue sumando uso y el orden de bloqueo que evita deadlocks se mantiene. `readAiConfiguration` deja de leer las variables por persona, y los tipos de configuración de texto, Foxy, visuales, plan y corrección pierden `dailyActorRequests` y `dailyActorBudgetUsd`.

## Tasks

### TASK-001 — Sin tope diario por persona
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** apps/api/src/platform/ai/daily-actor-budget.test.mjs
- **Acceptance:** parte 15a. La API sólo aplica el tope global, la configuración ya no lee las variables por persona y la web cambia el mensaje.
- **Scope:** ["apps/api/src/platform/ai/", "apps/api/src/bootstrap/", "apps/api/src/modules/foxy/", "apps/api/src/modules/curriculum/generation/application/ai-contracts.ts", "apps/api/src/modules/grading/assistance/infrastructure/grading-ai/sql-queue.ts", "apps/web/src/features/", "tests/", "scripts/", ".env.example", "docs/engineering/ai/README.md", "docs/engineering/local-development/README.md", "docs/engineering/study/README.md", "docs/design/README.md"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport; node scripts/run-complete-suite.mjs --group owned-db","result":"fast 3626/0, pure 1186/0, transport 153/0, owned-db 993/1: the one failure and three files not run need initdb, which refuses to run as root in this container (study-shared-strategy-db, teacher-support-backend-db, teacher-writing-backend-db, foxy-quiz-handoff); left to CI","candidate":"sha256:3e8770625fe0bc279c81d6a351a248c286c15d5634ec40888c448f21b5670cc4"}
- **Blocker:** none
