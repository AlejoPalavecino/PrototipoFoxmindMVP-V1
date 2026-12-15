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
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** pruebas de configuración de correo y de cabeceras de la web
- **Acceptance:** el correo sale sólo por el relay de loopback, con la guía que exige TLS y verificación del relay al proveedor (decisión NC5 del 2026-12-14); HSTS presente en producción; guía de cifrado enlazada.
- **Scope:** ["apps/api/src/modules/identity/mail-delivery", "apps/api/src/modules/classrooms/invitations", "apps/web/next.config.mjs", "docs", "tests"]
- **Evidence:** PR #167; local: cabeceras RED→GREEN 4/4, correo y documentación 17/17, docs:check 0; CI de la PR en verde. El cierre con huella del candidato va en TASK-009, sobre main.
- **Blocker:** none

### TASK-002 — Exposición de reservas vencidas (PR 1b)
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** prueba con base propia del presupuesto mensual
- **Acceptance:** el usuario conserva el saldo de la reserva vencida; el control diario guarda cantidad y exposición de las últimas 24 horas.
- **Scope:** ["apps/api/src/platform/ai", "tests"]
- **Evidence:** PR #168; ai-expired-exposure RED→GREEN, presupuesto mensual, tipos de filas y carrera de cuota en verde; rápida 3809/3809; CI fast, critical y owned-services en verde.
- **Blocker:** none

### TASK-003 — Borrado de cuenta completo (PR 2)
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** pruebas con base propia del borrado de cuenta
- **Acceptance:** tras borrar, no queda texto libre de la cuenta en visuales ni correos en recibos.
- **Scope:** ["prisma/migrations", "apps/api/src/modules/foxy", "apps/api/src/modules/classrooms/invitations", "tests"]
- **Evidence:** PR #176; account-erasure-free-text RED→GREEN, borrado, retención, PREPARE y tipos de filas en verde; rápida 3809/3809; CI de la PR en verde (fast, critical, owned-services, integration-owned, verify).
- **Blocker:** none

### TASK-004 — Claves foráneas por aula (PR 3a)
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** pruebas con base propia de migraciones
- **Acceptance:** la base rechaza la mezcla de aulas en publicaciones e informes.
- **Scope:** ["prisma", "tests"]
- **Evidence:** PR #186; classroom-scoped-keys RED→GREEN; con base 213/214 más database.test.mjs por su envoltorio 38/38; rápida 3809/3809.
- **Blocker:** none

### TASK-005 — Índices e invariantes (PR 3b)
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** prueba de índices de claves foráneas y pruebas de restricciones
- **Acceptance:** cada estado inválido de NB6 se rechaza en la base.
- **Scope:** ["prisma", "tests"]
- **Evidence:** #194. Local: integrity-invariants en RED y después en GREEN, owned-db 1008 de 1008, rápida 3809 de 3809. CI de la PR y `full-suite` 49414741937 en verde.
- **Blocker:** none

### TASK-006 — Sobre de error, catálogo y saldo agotado (PR 4a y 4b)
- **State:** IN_PROGRESS
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-008
- **Verification:** tests/api-error-characterization.test.mjs y las de Foxy y corrección
- **Acceptance:** un solo formato de error en todos los transportes.
- **Scope:** ["apps/api/src", "apps/web/src", "src/core/contracts", "tests"]
- **Evidence:** 4a en #195: rápida 3810 de 3810 y owned-db 1008 de 1008. 4b en curso.
- **Blocker:** none

### TASK-007 — Paginación y DTO de Estudio (PR 4c y 4d)
- **State:** IN_PROGRESS
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-009
- **Verification:** pruebas de agenda, Inicio, autoría y Estudio
- **Acceptance:** los cursores sobreviven a un reinicio y las listas tienen límite.
- **Scope:** ["apps/api/src", "apps/web/src", "src/core/contracts", "tests"]
- **Evidence:** 4c (cursores firmados de Inicio y Agenda): fast 3818/3818 y owned-db 1008/1008 locales; 4c2 (`?limit&cursor` opcional en aulas y actividades, como pide P4; la web todavía no lo usa): fast 3819/3819 y owned-db 1010/1010 locales; 4d (DTO de Estudio en `src/core/contracts` con comprobación de la API en compilación) en curso.
- **Blocker:** none

### TASK-008 — Deuda estructural (PR 5a a 5d)
- **State:** IN_PROGRESS
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-010
- **Verification:** suites completas y guardas de límites
- **Acceptance:** sin cambios de comportamiento y con las guardas nuevas en verde.
- **Scope:** ["apps/api/src", "src/core/contracts", "scripts", "tests", "docs"]
- **Evidence:** 5a (ND1): guarda de `membership_periods` 34→11, mismo SQL estático (803/100), fast 3821/3821, owned-db 1010/1010. 5b (ND3, primera parte): 18 traslados en subcarpetas de custody, sin otro cambio; fast 3821/3821, owned-db 1010/1010 y wrappers en verde. 5b2 (ND3, segunda parte): 23 traslados a `readers/` y `foxy-assets/`; fast 3821/3821, owned-db 1010/1010 y wrappers en verde. 5c (P6): manifiesto y paridad con los ocho proxies, 9/9, rojo con cuatro mutaciones. 5d (P7): criterio documentado y guarda de imports, RED con dos sondas.
- **Blocker:** none

### TASK-009 — Integración en main
- **State:** PLANNED
- **Depends on:** TASK-001, TASK-002, TASK-003, TASK-004, TASK-005, TASK-006, TASK-007, TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010
- **Verification:** full-suite por workflow_dispatch sobre la rama de arriba y CI de cada PR en verde
- **Acceptance:** cada PR de la cadena entra en main de abajo hacia arriba con merge commit, sólo con el CI en verde, y la issue #166 queda con su lista al día.
- **Scope:** ["git", "docs/work-log", "odd/tasks"]
- **Evidence:** pending
- **Blocker:** none
