# Feature: Retención de conversaciones de Foxy borradas e idempotencia de IA (S8, segunda tanda)

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-11-29 el usuario eligió, de los restos de S7 y S8 de la [auditoría](../../docs/work-log/2026-11-26-root-full-stack-audit.md), las partes A y B. Autorizó commit y push a `main` corte por corte, con `fast`, `owned-db` y `wrappers` en verde ([registro](../../docs/work-log/2026-11-29-root-audit-data-retention.md)). No concede despliegue. El borrado de cuenta y los pasos pendientes de S7 quedan fuera. La primera tanda de S8 está en [seguimiento de base de datos](audit-database-followups.md).

## Seguimiento Git

Base `main` en `82d6966`. Un commit por corte.

## Especificacion

- **REQ-001:** (B) `classroom_ai_requests` y `activity_ai_requests` registran cuándo se crearon. La retención borra los registros de más de 90 días, como la idempotencia de Foxy. La migración no reescribe la tabla y no toca ningún otro dato.
- **REQ-002:** (A) Una conversación de Foxy borrada hace más de 30 días se purga con todo lo que sólo le pertenece a ella: turnos, recursos, adjuntos, trabajos y activos visuales privados. Sus archivos pasan a la custodia de archivos para que los borre.
- **REQ-003:** (A) Lo publicado en un aula sobrevive a la purga: un recurso o una visual que tienen publicación (material) no se borran, y la conversación que los contiene tampoco. Una conversación vigente nunca se toca.
- **REQ-004:** La purga trabaja por lotes acotados con `FOR UPDATE SKIP LOCKED`, dentro de la purga periódica que ya existe.

## Diseno

B va primero: es una migración aditiva (`ADD COLUMN ... DEFAULT now()`, sin reescritura) y dos reglas más en `retentionRules`. Las filas que ya existen toman la fecha de la migración, así que se borran 90 días después de aplicarla.

A se diseña al empezar su corte, después de leer el grafo de dependencias de `foxy_conversations` (turnos, recursos, publicaciones, materiales, visuales, adjuntos) y la custodia de archivos.

## Tasks

### TASK-001 — Idempotencia de extracciones y actividades con fecha y retención
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-004
- **Verification:** tests/data-retention-database.test.mjs con filas viejas y recientes de ambas tablas
- **Acceptance:** La migración agrega `created_at timestamptz NOT NULL DEFAULT now()`; la retención borra la fila de 200 días y conserva la de 5. Además, los recibos inmutables de Foxy salen de la retención: la purga termina aunque haya recibos de más de 90 días.
- **Scope:** ["prisma/schema.prisma", "prisma/migrations/", "tests/helpers/migration-inventory.mjs", "apps/api/src/platform/database/retention.ts", "tests/data-retention-database.test.mjs", "docs/engineering/data-model.md"]
- **Evidence:** {"command": "tests/data-retention-database.test.mjs y pruebas de migraciones; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 82d6966", "result": "RED: falta la columna; sin la regla no se borran; con la retención de main, Foxy command receipt is immutable; GREEN: 1/1; fast 3309/3309, owned-db 973/973, wrappers 19/19", "candidate": "sha256:d6fb7d8ae088e0fceb04ba7f3cc37bb7d00bbf235f3a3284e6df83ac370928ec (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-002 — Purga de conversaciones de Foxy borradas
- **State:** TODO
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003, REQ-004
- **Verification:** prueba owned-db: conversación borrada vieja purgada, una reciente y una vigente intactas, una con material publicado conservada
- **Acceptance:** Se define al diseñar el corte.
- **Scope:** []
- **Evidence:** pending
- **Blocker:** none
