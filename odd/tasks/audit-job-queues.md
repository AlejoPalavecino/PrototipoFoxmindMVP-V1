# Feature: Una primitiva común para las colas durables de la API (D4)

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-11-28 el usuario eligió la opción A de D4 de la [auditoría](../../docs/work-log/2026-11-26-root-full-stack-audit.md): una primitiva de colas propia, sin dependencias como pg-boss o graphile-worker. El mismo día autorizó commit y push a `main` corte por corte con `fast`, `owned-db` y `wrappers` en verde, y eligió hacer D3 antes que D4 ([registro](../../docs/work-log/2026-11-28-root-audit-transport-queues.md)). No concede despliegue.

## Seguimiento Git

Base `main` en `8f4d860`. Un commit por corte, si el usuario autoriza la publicación.

## Especificacion

- **REQ-001:** Sin migraciones ni cambios de datos: la primitiva trabaja sobre las tablas y columnas que ya usa cada cola. Los datos retenidos no se tocan.
- **REQ-002:** La primitiva reclama con `FOR UPDATE SKIP LOCKED`, renueva el *lease*, recupera los vencidos y completa o falla un trabajo con el reloj de la base, como hacen hoy las colas.
- **REQ-003:** Los nombres de tabla y columna que recibe son constantes del código, validadas contra un patrón de identificador; ningún valor de usuario entra en el SQL (relacionado con B7).
- **REQ-004:** Cada cola migrada conserva su orden, su concurrencia, sus reintentos y sus estados visibles; sus pruebas actuales siguen en verde sin cambios de expectativa.

## Diseno

Inventario del 2026-11-28 (`SKIP LOCKED` en 14 archivos de `apps/api/src`): unas 9 colas con reclamo y *lease* (correo, invitaciones, generación de actividades, extracción curricular, turnos de Foxy, escritura docente, análisis del alumno, IA de calificación y adjuntos) y 5 purgas o recuperaciones (purga de identidad, retención, recuperación de turnos, recuperación de generaciones y avance de repasos). La auditoría había contado 12 archivos. Las purgas y recuperaciones quedan fuera de alcance salvo que encajen sin esfuerzo; se indicará en su corte.

Orden: la primitiva sola contra una tabla sintética; después las dos colas casi iguales (generación y extracción); después los trabajadores de calificación y análisis; invitaciones y adjuntos; y al final correo (con `wrappers` y la seguridad de identidad) y turnos de Foxy (liquidación de presupuesto y recuperación).

## Tasks

### TASK-001 — Primitiva de cola probada contra una tabla sintética
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003
- **Verification:** prueba owned-db con concurrencia real: dos consumidores no toman el mismo trabajo; un *lease* vencido se recupera; identificadores inválidos se rechazan
- **Acceptance:** La primitiva existe y no la usa todavía ninguna cola.
- **Scope:** ["apps/api/src/platform/database/job-queue.ts","apps/api/src/platform/database/job-queue.test.mjs","tests/job-queue-database.test.mjs","scripts/ci-suites.mjs","scripts/complete-suite-inventory.json","scripts/complete-suite-routes.json"]
- **Evidence:** {"command":"node --test job-queue, job-queue-database; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 357f561","result":"RED: el módulo no existía; GREEN: job-queue 2/2, job-queue-database 1/1, que falla si se quita SKIP LOCKED o se invierte el orden de recuperación; fast 3307/3307, owned-db 973/973, wrappers 19/19","candidate":"sha256:5b3001e0e234e13638ff053d39d5cd5fdae86f3f0ff4eeb3479c7f7269306e47 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-002 — Generación de actividades y extracción curricular
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-004
- **Verification:** pruebas actuales de ambas colas sin cambios
- **Acceptance:** Las dos colas usan la primitiva.
- **Scope:** ["apps/api/src/modules/activities/generation/infrastructure/activity-ai/queue.ts", "apps/api/src/modules/curriculum/generation/infrastructure/ai/queue.ts", "apps/api/src/platform/ai/generation-recovery.ts", "apps/api/src/platform/database/job-queue.ts", "apps/api/src/platform/database/job-queue.test.mjs", "tests/job-queue-database.test.mjs"]
- **Evidence:** {"command":"21 pruebas de estas colas y su recuperación, job-queue y job-queue-database; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main d05e932","result":"pruebas de las colas en verde sin cambios de expectativa; la primitiva suma lease según el candidato y nonce nulo; fast 3307/3307, owned-db 973/973, wrappers 19/19","candidate":"sha256:788994dd65c2451283bb05f17fcc015fcd2e2e85a0fac86db7ff9f049e27a980 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-003 — IA de calificación, análisis del alumno y escritura docente
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-004
- **Verification:** pruebas actuales de los tres trabajadores sin cambios
- **Acceptance:** Los tres usan la primitiva donde coincide exactamente: recuperación en los tres y verificación del *lease* en análisis del alumno y escritura docente. Los reclamos sin `SKIP LOCKED`, el upsert del análisis y las verificaciones con uniones o sin vencimiento quedan propios, por REQ-004 (detalle en el registro).
- **Scope:** ["apps/api/src/modules/grading/assistance/infrastructure/grading-ai/sql-queue.ts","apps/api/src/modules/grading/student-analysis/infrastructure/student-ai/worker.ts","apps/api/src/modules/grading/student-analysis/infrastructure/teacher-writing-worker.ts"]
- **Evidence:** {"command":"21 pruebas de los tres trabajadores; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 6ca93fc","result":"recuperación y verificación del lease migradas donde coinciden; reclamos, upsert y verificaciones distintas quedan propios; pruebas sin cambios de expectativa; fast 3307/3307, owned-db 973/973, wrappers 19/19","candidate":"sha256:f0199798f2d9f20163471b27b110dc86e5a7c3cc2325dbdef719d325dcd81618 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-004 — Invitaciones y adjuntos
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-004
- **Verification:** pruebas actuales sin cambios
- **Acceptance:** No aplica la primitiva: invitaciones usa `background_jobs` (retoma por id, con `status`/`available_at`/`claimed_until`) y adjuntos es una limpieza por lotes sin *lease*. Quedan propias por REQ-004; el usuario eligió cerrar D4 con lo que encaja.
- **Scope:** ["apps/api/src/modules/classrooms/invitations/infrastructure/delivery.ts", "apps/api/src/modules/files/custody/infrastructure/chat-attachment-service.ts"]
- **Evidence:** {"command":"55 archivos de prueba de turnos de Foxy; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 832c18c","result":"fast 3307/3307, owned-db 973/973, wrappers 19/19","candidate":"sha256:23ad90f491b6b6f731519b85e48426538c10a5eed50612849c971073202ccd57 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-005 — Correo y turnos de Foxy
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-004
- **Verification:** pruebas actuales sin cambios, incluidas `wrappers` (correo e identidad) y la liquidación de presupuesto de Foxy
- **Acceptance:** Turnos de Foxy recuperan con `expiredLeases`; su reclamo (uniones, límite de antigüedad, `FOR UPDATE OF t`) y el correo (`background_jobs` reclamado con Prisma) quedan propios por REQ-004.
- **Scope:** ["apps/api/src/modules/identity/mail-delivery/", "apps/api/src/modules/foxy/turns/infrastructure/"]
- **Evidence:** {"command":"55 archivos de prueba de turnos de Foxy; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 832c18c","result":"fast 3307/3307, owned-db 973/973, wrappers 19/19","candidate":"sha256:23ad90f491b6b6f731519b85e48426538c10a5eed50612849c971073202ccd57 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none
