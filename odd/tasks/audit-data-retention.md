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

A: la elegibilidad completa va en la consulta de candidatos, con una transacción por conversación. Lo que no se puede borrar (publicación, visual, turno activo, adjunto con bytes) excluye la conversación entera. El detalle está en el registro.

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
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003, REQ-004
- **Verification:** tests/foxy-conversation-retention-database.test.mjs (base propia, con claves foráneas y disparadores reales) y runtime-lifecycle.test.mjs
- **Acceptance:** Se purga la conversación borrada hace 40 días con turnos, recursos, pedidos, vínculos y lápidas de adjuntos vaciados. Se conservan enteras la borrada hace 5 días, la viva, la del turno en cola, la que tiene una publicación, la que tiene una visual y la del adjunto con bytes. Un adjunto llevado a una conversación viva conserva ese vínculo. Una conversación que falla no frena la pasada. Las tablas alcanzables por clave foránea coinciden con la lista revisada. Una parte de la purga periódica que falla no frena a las demás.
- **Scope:** ["apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts", "apps/api/src/bootstrap/identity-controls-purge.ts", "apps/api/src/bootstrap/identity-runtime.ts", "apps/api/src/modules/identity/accounts/application/runtime-lifecycle.test.mjs", "tests/foxy-conversation-retention-database.test.mjs", "scripts/ci-suites.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/engineering/data-model.md"]
- **Evidence:** {"command": "tests/foxy-conversation-retention-database.test.mjs, runtime-lifecycle.test.mjs y 4 mutaciones; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 3ada0d3", "result": "RED: modulo inexistente; purga de main sin aislamiento; las 4 mutaciones fallan; GREEN: 1/1 y 8/8; fast 3310/3310, owned-db 974/974, wrappers 19/19", "candidate": "sha256:69480f1cea3d08c07f1c3a8f4d15f2d4077e8303edd6e9076c1a7ad2aa8a9dc8 (git diff --binary HEAD -- apps tests scripts src, con los archivos nuevos)"}
- **Blocker:** none

### TASK-003 — Cada regla de retención falla por separado y ninguna tabla de la retención rechaza borrados
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/data-retention-database.test.mjs: una regla que falla no impide las siguientes; el catálogo `pg_trigger` no tiene disparadores sobre `DELETE` en ninguna tabla de `retentionRules`
- **Acceptance:** Decidido por el usuario el 2026-11-29. Los recibos inmutables de Foxy se conservan; las conversaciones con publicaciones o visuales quedan como están.
- **Scope:** ["apps/api/src/platform/database/retention.ts", "tests/data-retention-database.test.mjs"]
- **Evidence:** {"command": "tests/data-retention-database.test.mjs; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 7ab0c94", "result": "RED: con la retención de main una regla que falla corta las siguientes; GREEN: 3/3; el chequeo del catálogo ve el disparador de los recibos; fast 3310/3310, owned-db 976/976, wrappers 19/19", "candidate": "sha256:34c2513c4850b6279d673edeb6c25b558be62153016bebfe76d1ee962e989f10 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-004 — Especificación del borrado de cuenta
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** revisión del usuario
- **Acceptance:** Documento con qué se borra, qué se anonimiza y qué se conserva, tabla por tabla. Sin código hasta que el usuario lo apruebe.
- **Scope:** ["docs/engineering/identity/account-deletion.md"]
- **Evidence:** {"command":"catálogo de una base migrada propia (claves foráneas hacia users y columnas con datos personales); npm run docs:check","result":"especificación publicada con 41 claves foráneas inventariadas y 5 preguntas; sin código","candidate":"documental"}
- **Blocker:** none. El usuario respondió las cinco preguntas el 2026-11-30 (ver AGENTS.md) y la implementación siguió en [audit-closure](audit-closure.md), TASK-001 a TASK-003, detrás de una bandera apagada hasta la revisión legal.
