# Feature: Remediación de la auditoría de backend y base (issue #166)

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-12-14 el usuario pidió completar los cinco bloques de la [auditoría del 13 de diciembre](../../docs/work-log/2026-12-13-root-backend-database-audit.md) y aceptó las recomendaciones en las decisiones abiertas. Autorizó abrir la issue #166, ramas, PRs encadenadas de unas 400 líneas de autoría y el merge a `main`. No concede despliegue, `local:up`, operar sobre datos retenidos ni prender la bandera del borrado de cuenta. El registro es [2026-12-14-root-audit-backend-remediation](../../docs/work-log/2026-12-14-root-audit-backend-remediation.md). Lo hecho antes del bloque 1 está en [audit-security-hardening](audit-security-hardening.md).

## Especificacion

- **REQ-001:** NC5: la API habla SMTP sólo con un relay en `127.0.0.1` y nunca lee un host del entorno; la guía de despliegue exige que el relay salga con TLS verificado.
- **REQ-002:** NC6: en producción, la web manda HSTS aunque el borde no informe `x-forwarded-proto`.
- **REQ-003:** NC2: una guía de despliegue exige cifrado de volumen para la base y el almacenamiento, y cifrado de backups.
- **REQ-004:** NS2: una reserva vencida sigue sin cobrarse al usuario (regla de la guía de IA, confirmada el 2026-12-14); el control diario registra cuántas vencieron y su exposición, y la API lo avisa.
- **REQ-005:** NB4: el borrado de cuenta elimina el texto libre de las visuales privadas de Foxy y los correos de los recibos de invitaciones por lote.
- **REQ-006:** NB1 y NB2: la base rechaza publicaciones de Foxy e informes de IA que apunten a datos de otra aula.
- **REQ-007:** NB3 y NB6: hay índices en las claves foráneas que recorre la purga de Foxy, y la base rechaza los cuatro estados inválidos de NB6.
- **REQ-008:** P1 a P3: todas las respuestas de error usan `{error:{code, requestId, details?}}`, con `X-Request-Id`, un catálogo único de códigos y el saldo agotado como 429 con `details.quota`.
- **REQ-009:** P4 y P5: paginación `Page<T>` con un cursor firmado por una clave de configuración, límites en actividades y aulas, y DTO de Estudio compartidos.
- **REQ-010:** ND1, ND3, P6 y P7: el predicado de membresía vigente vive en classrooms con su guarda, `files/custody` queda dividido sin cambiar comportamiento, un manifiesto de rutas se prueba contra los proxies, y queda documentado el criterio de guardas propias.

## Diseno

- **Estrategia:** PRs encadenadas, cada una con base en la anterior, de unas 400 líneas de autoría. Se integran de abajo hacia arriba con merge commit, sólo con el CI completo en verde.
- **NS2:** no se agrega un freno diario por cuenta (AR-7) ni se cobra el vencimiento al usuario: el usuario eligió conservar la regla vigente. Se suma visibilidad en `ai_monthly_integrity_checks`.
- **Dependencias:** el orden de la cadena es de Git, no funcional. Cada tarea depende sólo de lo que necesita su comportamiento; las tareas pasan a DONE en TASK-009, con la huella de sus archivos sobre main después de integrar, porque las ramas encadenadas cambian el registro compartido en cada PR.
- **NC5:** no se elige proveedor ni se meten credenciales en la API: el relay local carga con el TLS.
- **P7:** sin dependencia nueva.

## Tasks

### TASK-001 — Correo con TLS, HSTS y guía de cifrado (PR 1a)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** pruebas de configuración de correo y de cabeceras de la web
- **Acceptance:** el correo sale sólo por el relay de loopback, con la guía que exige TLS y verificación del relay al proveedor (decisión NC5 del 2026-12-14); HSTS presente en producción; guía de cifrado enlazada.
- **Scope:** ["AGENTS.md", "apps/web/next.config.mjs", "docs/documentation-map.json", "docs/engineering/README.md", "docs/engineering/deployment-encryption.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/mail-loopback-relay.test.mjs", "tests/web-security-headers.test.mjs"]
- **Evidence:** {"command":"node --test cabeceras y correo; docs:check","result":"PR #167; cabeceras RED\u2192GREEN 4/4, correo y documentaci\u00f3n 17/17; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:c8b97f715c2739592bf138824fb46fd595d1704a1f6546a5b62cf98f591c45c0"}
- **Blocker:** none

### TASK-002 — Exposición de reservas vencidas (PR 1b)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** prueba con base propia del presupuesto mensual
- **Acceptance:** el usuario conserva el saldo de la reserva vencida; el control diario guarda cantidad y exposición de las últimas 24 horas.
- **Scope:** ["AGENTS.md", "apps/api/src/platform/ai/monthly-audit.ts", "apps/api/src/platform/ai/monthly-budget-runtime.ts", "apps/api/src/platform/database/rows.generated.ts", "docs/engineering/ai/README.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "prisma/migrations/202612140001_ai_expired_exposure/migration.sql", "prisma/schema.prisma", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/ai-expired-exposure-database.test.mjs", "tests/helpers/migration-inventory.mjs"]
- **Evidence:** {"command":"node --test ai-expired-exposure y presupuesto mensual","result":"PR #168; ai-expired-exposure RED\u2192GREEN; r\u00e1pida 3809/3809; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:ca7073f602bc2e3b71a362c67bceabcb9c3122a1452c08fa00d0dc989f1e8bbf"}
- **Blocker:** none

### TASK-003 — Borrado de cuenta completo (PR 2)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** pruebas con base propia del borrado de cuenta
- **Acceptance:** tras borrar, no queda texto libre de la cuenta en visuales ni correos en recibos.
- **Scope:** ["apps/api/src/modules/classrooms/memberships/infrastructure/account-deletion.ts", "apps/api/src/modules/foxy/conversations/infrastructure/account-erasure.ts", "apps/api/src/platform/database/retention.ts", "docs/engineering/data-model.md", "docs/engineering/identity/account-deletion.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "prisma/migrations/202612140002_account_erasure_free_text/migration.sql", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/account-erasure-free-text-database.test.mjs", "tests/helpers/migration-inventory.mjs"]
- **Evidence:** {"command":"node --test account-erasure-free-text, borrado y retenci\u00f3n","result":"PR #176; account-erasure-free-text RED\u2192GREEN; r\u00e1pida 3809/3809; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:1d192ebfc95e25fb9a4321f186ecfada1c38d484d4618b0341bc15cc3247976c"}
- **Blocker:** none

### TASK-004 — Claves foráneas por aula (PR 3a)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** pruebas con base propia de migraciones
- **Acceptance:** la base rechaza la mezcla de aulas en publicaciones e informes.
- **Scope:** ["apps/api/src/modules/foxy/publications/infrastructure/tests/foxy-publication-repository.test.mjs", "docs/engineering/data-model.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "prisma/migrations/202612140003_classroom_scoped_references/migration.sql", "prisma/schema.prisma", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/classroom-scoped-keys-database.test.mjs", "tests/foreign-key-indexes-database.test.mjs", "tests/helpers/migration-inventory.mjs"]
- **Evidence:** {"command":"node --test classroom-scoped-keys; owned-db","result":"PR #186; classroom-scoped-keys RED\u2192GREEN; con base 213/214 m\u00e1s database 38/38; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:28e2194c8d4175f6defdda021d529a2493a4ccbe0836196e0887a183eee88bfa"}
- **Blocker:** none

### TASK-005 — Índices e invariantes (PR 3b)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** prueba de índices de claves foráneas y pruebas de restricciones
- **Acceptance:** cada estado inválido de NB6 se rechaza en la base.
- **Scope:** ["docs/engineering/data-model.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "prisma/migrations/202612140004_integrity_invariants/migration.sql", "prisma/schema.prisma", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "tests/foreign-key-indexes-database.test.mjs", "tests/helpers/migration-inventory.mjs", "tests/integrity-invariants-database.test.mjs"]
- **Evidence:** {"command":"node --test integrity-invariants; owned-db","result":"PR #194; integrity-invariants RED\u2192GREEN; owned-db 1008/1008; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:d675da8558d5baa2da25c0f1447cb953dc5c67487450960242105955b9749a2a"}
- **Blocker:** none

### TASK-006 — Sobre de error, catálogo y saldo agotado (PR 4a y 4b)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-008
- **Verification:** tests/api-error-characterization.test.mjs y las de Foxy y corrección
- **Acceptance:** un solo formato de error en todos los transportes.
- **Scope:** ["apps/api/src/modules/foxy/conversations/infrastructure/tests/foxy-http.test.mjs", "apps/api/src/modules/foxy/presentation/http.ts", "apps/api/src/modules/grading/assistance/application/grading-ai/service.ts", "apps/api/src/modules/grading/assistance/infrastructure/grading-ai/service-repository.ts", "apps/api/src/modules/grading/progress/application/progress.ts", "apps/api/src/modules/grading/progress/infrastructure/progress-repository.ts", "apps/api/src/platform/ai/monthly-budget.ts", "apps/api/src/platform/http/json-response.test.mjs", "apps/api/src/platform/http/json-response.ts", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/saldo.tsx", "apps/web/src/features/grading/ai-review/CorregirConFoxy.tsx", "apps/web/src/features/grading/model/grading-operations.ts", "apps/web/src/features/grading/progress/StudentAiSummary.tsx", "apps/web/src/features/study/api/study-http.ts", "docs/engineering/architecture.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "odd/tasks/grading-ai-issue-2.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/contracts/ai-budget-copy.ts", "src/core/contracts/ai-quota.ts", "src/core/contracts/api-errors.ts", "tests/agenda-client-http.test.mjs", "tests/agenda-http.test.mjs", "tests/api-error-catalog.test.mjs", "tests/api-error-characterization.test.mjs", "tests/classroom-attempt-api-database.test.mjs", "tests/classroom-query-forwarding.test.mjs", "tests/foxmind-3d-http.test.mjs", "tests/foxy-exact-attachment-transport.test.mjs", "tests/home-order.test.mjs", "tests/rediseno-correccion-ia-web.test.mjs", "tests/rediseno-correccion-ia.test.mjs", "tests/student-ai-integration.test.mjs", "tests/student-ai-references.test.mjs", "tests/study-ai-execution.test.mjs", "tests/study-image-database.test.mjs", "tests/study-upload-deadline.test.mjs"]
- **Evidence:** {"command":"run-complete-suite fast y owned-db; api-error-catalog; ai-budget-copy","result":"PR #195 y #196; r\u00e1pida 3810/3810, owned-db 1008/1008; conflicto con ai-budget-copy del frontend resuelto conservando la fecha de P3; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:c52e1c68fa87826b32be6af1e2853bb2910f18150b6bf1aada9369b56a1c5dca"}
- **Blocker:** none

### TASK-007 — Paginación y DTO de Estudio (PR 4c y 4d)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-009
- **Verification:** pruebas de agenda, Inicio, autoría y Estudio
- **Acceptance:** los cursores sobreviven a un reinicio y las listas tienen límite.
- **Scope:** ["apps/api/src/bootstrap/academic-composition.ts", "apps/api/src/bootstrap/academic-http.ts", "apps/api/src/bootstrap/application.ts", "apps/api/src/modules/activities/authoring/application/activity-authoring.ts", "apps/api/src/modules/activities/authoring/application/authoring-repository.ts", "apps/api/src/modules/activities/authoring/application/http-operations.ts", "apps/api/src/modules/activities/authoring/infrastructure/authoring-repository.ts", "apps/api/src/modules/activities/authoring/presentation/academic-routes.ts", "apps/api/src/modules/agenda/events/application/agenda-service.ts", "apps/api/src/modules/agenda/events/application/pagination.ts", "apps/api/src/modules/agenda/events/infrastructure/page-cursor.ts", "apps/api/src/modules/classrooms/access/infrastructure/context.ts", "apps/api/src/modules/classrooms/catalog/application/classroom-queries-repository.ts", "apps/api/src/modules/classrooms/catalog/application/classroom-queries.ts", "apps/api/src/modules/classrooms/catalog/application/http-operations.ts", "apps/api/src/modules/classrooms/catalog/infrastructure/classroom-queries-repository.ts", "apps/api/src/modules/classrooms/catalog/presentation/academic-routes.ts", "apps/api/src/modules/classrooms/drafts/infrastructure/classrooms-persistence.test.ts", "apps/api/src/modules/home/dashboard/infrastructure/cursor.ts", "apps/api/src/modules/home/dashboard/infrastructure/miniagenda.ts", "apps/api/src/modules/home/dashboard/infrastructure/read-port.ts", "apps/api/src/modules/home/dashboard/infrastructure/sql-page.ts", "apps/api/src/modules/home/dashboard/infrastructure/unit-of-work.ts", "apps/api/src/modules/identity/accounts/application/ports.ts", "apps/api/src/modules/identity/accounts/infrastructure/security/configuration.ts", "apps/api/src/modules/study/application/contracts.ts", "apps/api/src/platform/pagination/signed-page-cursor.ts", "apps/web/src/features/study/model/study-contracts.ts", "docs/engineering/activities/authoring.md", "docs/engineering/architecture.md", "docs/engineering/study/README.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "src/core/contracts/page.ts", "src/core/contracts/study.ts", "src/core/domain/agenda/types.ts", "src/core/domain/home/home.ts", "src/core/domain/shared/page.ts", "tests/audit-list-pages-database.test.mjs", "tests/audit-page-cursors.test.mjs", "tests/backend-authoring-repository.test.mjs", "tests/classroom-list-student-count.test.mjs", "tests/classroom-query-forwarding.test.mjs", "tests/rediseno-estudio-aulas-listado.test.mjs", "tests/rediseno-estudio-compartida.test.mjs", "tests/rediseno-estudio-plan-aula.test.mjs"]
- **Evidence:** {"command":"run-complete-suite fast y owned-db","result":"PR #197, #198 y #199; fast 3819/3819, owned-db 1010/1010; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:9abd4deb2b454be998262f7d6368b72f64929bb3a6b1ca2ced0ac66ad926a947"}
- **Blocker:** none

### TASK-008 — Deuda estructural (PR 5a a 5d)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-010
- **Verification:** suites completas y guardas de límites
- **Acceptance:** sin cambios de comportamiento y con las guardas nuevas en verde.
- **Scope:** [".github/workflows/issue2-ci.yml", "apps/api/src/bootstrap/academic-activity-ai-runtime.ts", "apps/api/src/bootstrap/academic-classrooms.module.ts", "apps/api/src/bootstrap/academic-curriculum-ai-runtime.ts", "apps/api/src/bootstrap/chat-attachment-transport.ts", "apps/api/src/bootstrap/files-composition.ts", "apps/api/src/bootstrap/files-foxy-publication-composition.ts", "apps/api/src/bootstrap/foxy-file-integration.ts", "apps/api/src/bootstrap/foxy-runtime.ts", "apps/api/src/bootstrap/study-file-integration.ts", "apps/api/src/bootstrap/study-images.ts", "apps/api/src/bootstrap/study-runtime.ts", "apps/api/src/modules/classrooms/access/application/access-sql.ts", "apps/api/src/modules/classrooms/access/public.ts", "apps/api/src/modules/classrooms/public.ts", "apps/api/src/modules/communication/wall/infrastructure/wall-repository.ts", "apps/api/src/modules/files/custody/infrastructure/chat-attachments/chat-attachment-repository.ts", "apps/api/src/modules/files/custody/infrastructure/chat-attachments/chat-attachment-service.ts", "apps/api/src/modules/files/custody/infrastructure/chat-attachments/tests/chat-attachment-custody.test.mjs", "apps/api/src/modules/files/custody/infrastructure/chat-attachments/tests/chat-attachment-transfer.test.mjs", "apps/api/src/modules/files/custody/infrastructure/configuration.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/activity-document-worker.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/activity-document.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/content-worker.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/content.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/docx-archive.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/docx-text.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/docx-xml.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/legacy-office.test.mjs", "apps/api/src/modules/files/custody/infrastructure/document-text/legacy-office.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/pdf-inflate-guard.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/plan-document-worker.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/pptx-text.ts", "apps/api/src/modules/files/custody/infrastructure/document-text/tests/pdf-bomb-fixture.mjs", "apps/api/src/modules/files/custody/infrastructure/document-text/tests/pdf-inflate-bomb.test.mjs", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-asset-cleanup.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-asset-files-lifecycle.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-asset-files.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-image-inspector-entry.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-image-inspector-format.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-image-inspector.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-publication-files.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-publication-raster-source.ts", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/tests/foxy-private-asset-files.test.mjs", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/tests/foxy-private-image-inspector.test.mjs", "apps/api/src/modules/files/custody/infrastructure/foxy-assets/tests/foxy-publication-files.test.mjs", "apps/api/src/modules/files/custody/infrastructure/readers/activity-source-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/activity-source-snapshot.ts", "apps/api/src/modules/files/custody/infrastructure/readers/approved-plan-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/durable-grading-ai-attachment-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/durable-grading-ai-instruction-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/durable-plan-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/foxy-document-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/foxy-durable-document-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/grading-ai-attachment-reader.ts", "apps/api/src/modules/files/custody/infrastructure/readers/study-source-reads.ts", "apps/api/src/modules/files/custody/infrastructure/readers/tests/foxy-document-reader.test.mjs", "apps/api/src/modules/files/custody/infrastructure/readers/tests/foxy-durable-document-reader.test.mjs", "apps/api/src/modules/files/custody/infrastructure/service.ts", "apps/api/src/modules/foxy/conversations/infrastructure/tests/foxy-application-text.test.mjs", "apps/api/src/modules/foxy/conversations/infrastructure/tests/foxy-application.test.mjs", "apps/api/src/modules/foxy/visuals/infrastructure/tests/foxy-visual-authority-recovery.test.mjs", "apps/api/src/modules/grading/progress/infrastructure/progress-repository.ts", "apps/api/src/modules/grading/progress/infrastructure/teacher-support-repository.ts", "apps/api/src/modules/grading/review/application/repository-contracts.test.mjs", "apps/api/src/modules/grading/student-analysis/infrastructure/student-ai/worker.ts", "apps/api/src/modules/grading/student-analysis/infrastructure/teacher-writing-repository.ts", "apps/api/src/modules/home/dashboard/infrastructure/queries-participation.ts", "apps/api/src/modules/home/notifications/infrastructure/academic-notifications.ts", "apps/api/src/modules/home/notifications/infrastructure/grade-notifications.ts", "apps/api/src/modules/home/notifications/infrastructure/notification-selection.ts", "apps/api/src/modules/home/notifications/infrastructure/repository.test.ts", "apps/api/src/modules/participation/attempts/application/repository-contracts.test.mjs", "apps/api/src/modules/participation/attempts/infrastructure/activity-eligibility-repository.ts", "apps/api/src/modules/participation/attempts/infrastructure/activity-events-repository.ts", "apps/api/src/modules/participation/attempts/infrastructure/activity-participation-repository.ts", "apps/api/src/modules/participation/history/infrastructure/activity-history-repository.ts", "apps/api/src/modules/study/folders/infrastructure/tests/integrations.test.mjs", "apps/api/src/modules/study/sources/infrastructure/sources.ts", "docs/engineering/architecture.md", "docs/engineering/data-model.md", "docs/engineering/files/README.md", "docs/engineering/identity/account-deletion.md", "docs/work-log/2026-11-26-root-audit-bounded-fixes.md", "docs/work-log/2026-11-30-root-audit-closure.md", "docs/work-log/2026-12-14-root-audit-backend-remediation.md", "scripts/ci-local.mjs", "scripts/ci-suites.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/complexity-baseline.json", "scripts/static-sql.mjs", "scripts/test-boundaries-baseline.json", "src/core/contracts/api-routes.ts", "tests/activity-ai-publication.test.mjs", "tests/activity-ai-reader.test.mjs", "tests/activity-document-format-isolation.test.mjs", "tests/api-routes-parity.test.mjs", "tests/architecture-host.test.mjs", "tests/byte-cleaners-database.test.mjs", "tests/classroom-ai-document.test.mjs", "tests/classroom-ai-reader.test.mjs", "tests/classroom-membership-sql-guard.test.mjs", "tests/grading-ai-attachment-reader.test.mjs", "tests/grading-ai-durable-reader.test.mjs", "tests/grading-ai-files-integration.test.mjs", "tests/grading-ai-instruction-reader.test.mjs", "tests/grading-ai-pdf.test.mjs", "tests/grading-participation-modules.test.mjs", "tests/input-guards-policy.test.mjs", "tests/issue2-ci-workflow.test.mjs", "tests/office-document-parity.test.mjs", "tests/office-legacy-conversion.test.mjs", "tests/p4-content.test.mjs", "tests/p9-binary-max-files.test.mjs", "tests/p9-max-file-diagnostic-integration.test.mjs", "tests/p9-positive-max-files.test.mjs", "tests/shared-primitives-guard.test.mjs", "tests/study-runtime.test.mjs"]
- **Evidence:** {"command":"run-complete-suite fast, owned-db y wrappers; check-boundaries; api-routes-parity; input-guards-policy","result":"PR #200 a #204; membership_periods 34\u219211 con el mismo SQL est\u00e1tico; 41 traslados sin cambio; paridad 9/9 en rojo con cuatro mutaciones; guarda de imports en rojo con dos sondas; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:a53fd25cc3bf48e2444db7771fddb2fab70015baa455a6c5d35365ef010e1335"}
- **Blocker:** none

### TASK-009 — Integración en main
- **State:** DONE
- **Depends on:** TASK-001, TASK-002, TASK-003, TASK-004, TASK-005, TASK-006, TASK-007, TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010
- **Verification:** full-suite por workflow_dispatch sobre la rama de arriba y CI de cada PR en verde
- **Acceptance:** cada PR de la cadena entra en main de abajo hacia arriba con merge commit, sólo con el CI en verde, y la issue #166 queda con su lista al día.
- **Scope:** ["docs/work-log/2026-12-14-root-audit-backend-remediation.md"]
- **Evidence:** {"command":"taskboard.py check; docs:check; gh pr view","result":"issue #166, PR #167, #168, #176, #186 y #194 a #204 integradas en main en orden con un merge commit cada una; main dbb14db7\u21922deefa8c; integraci\u00f3n en main: CI completo (run 49617862996 sobre 2deefa8c) en verde, con verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned","candidate":"sha256:1ff3a29aec6219665a03b42fbf1d31afca5f85d93fab6037bf979a6133bc3ba0"}
- **Blocker:** none
