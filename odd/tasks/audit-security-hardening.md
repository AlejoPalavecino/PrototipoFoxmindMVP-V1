# Feature: Bloque 1 de la auditoría del 13 de diciembre (seguridad)

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-12-14 el usuario eligió el bloque 1 de la [auditoría de backend y base](../../docs/work-log/2026-12-13-root-backend-database-audit.md) («Bloque 1: seguridad»): NS1, NC1 y lo que el código puede hacer de NC3, NC4 y NC7. El registro es [2026-12-14-root-audit-security-hardening](../../docs/work-log/2026-12-14-root-audit-security-hardening.md).

No concede commits, push, PR, despliegue ni operar sobre el entorno local del usuario. Elegir cifrado de disco, de bucket o una herramienta de cifrado del backup son decisiones del despliegue: el código las deja configurables y documentadas.

## Especificacion

- **REQ-001:** NS1: `npm audit --omit=dev` no informa vulnerabilidades. `fast-xml-parser`, `ws` y `cross-spawn` resuelven a versiones parcheadas y una prueba fija el piso de cada una.
- **REQ-002:** NC1: con `NODE_ENV=production`, la API no arranca si `DATABASE_URL` apunta a un host que no es loopback sin `sslmode=verify-full`. Fuera de producción, y hacia loopback, no cambia nada.
- **REQ-003:** NC3: `FILES_S3_SERVER_SIDE_ENCRYPTION` es opcional (`AES256` o `aws:kms`). Si está, cada `PutObject` pide ese cifrado; si falta, la escritura queda igual que hoy. Un valor distinto se rechaza al arrancar.
- **REQ-004:** NC4: el backup se escribe con permisos `0600` y nunca sobre un archivo existente.
- **REQ-005:** NC7: al abrir un sobre de entrega se exige una etiqueta de 16 bytes y un largo mínimo, antes de descifrar.

## Diseno

- `verify-full` y no `require`: en `pg` sin compatibilidad libpq, `require` ya verifica, pero con `uselibpqcompat=true` deja de hacerlo. Exigir `verify-full` es inequívoco en los dos modos.
- El cifrado de S3 no es obligatorio en producción: el bucket puede tenerlo por defecto, y MinIO local sin KMS rechaza `AES256`.
- El backup no se cifra en el script: elegir age, gpg o el cifrado del almacenamiento es del despliegue. Se documenta el paso.

## Tasks

### TASK-001 — Dependencias sin avisos
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/dependency-security.test.mjs; npm audit --omit=dev
- **Acceptance:** RED con las versiones actuales; GREEN tras actualizar; `npm audit` sin vulnerabilidades de producción.
- **Scope:** ["package.json", "package-lock.json", "tests/dependency-security.test.mjs"]
- **Evidence:** {"command": "node --test tests/dependency-security.test.mjs; npm audit; npm audit --omit=dev; run-complete-suite --group fast con Node 24.20.0 sobre 15f1e0fd y el árbol de trabajo", "result": "RED: 3 pisos fallan (fast-xml-parser 5.12.0, ws 8.22.0, cross-spawn 7.0.6); GREEN 15/15 con fast-xml-parser 5.12.1 y overrides ws 8.23.2, cross-spawn 7.1.2 y minimatch 11.0.13 (este último por avisos nuevos de desarrollo); npm audit: 0 vulnerabilidades, con y sin desarrollo; fast 3806/3806", "candidate": "sha256:87a108405cef45beb2f07769a947d20f617dc06dfe982c447ae842c5e7ab2a70"}
- **Blocker:** none

### TASK-002 — TLS verificado hacia Postgres en producción
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/database-tls-configuration.test.mjs; tests/audit-architecture.test.mjs
- **Acceptance:** producción con host remoto sin `sslmode=verify-full` se rechaza; loopback y fuera de producción siguen aceptándose.
- **Scope:** ["apps/api/src/platform/configuration.ts", "tests"]
- **Evidence:** {"command": "node --test tests/database-tls-configuration.test.mjs tests/audit-architecture.test.mjs; run-complete-suite --group fast", "result": "RED: producción aceptaba un host remoto sin TLS; GREEN 3/3 y audit-architecture sin cambios; fast 3806/3806. Falta owned-db: p33-identity-http arranca la API en producción contra una base propia en loopback, y no se corrió porque Docker no estaba en marcha", "candidate": "sha256:87a108405cef45beb2f07769a947d20f617dc06dfe982c447ae842c5e7ab2a70"}
- **Blocker:** none

### TASK-003 — Cifrado de S3, backup y sobre
- **State:** VERIFYING
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-003, REQ-004, REQ-005
- **Verification:** tests/files-storage-encryption.test.mjs; tests/database-backup-output.test.mjs; delivery-envelope.test.mjs; p4-configuration
- **Acceptance:** cada requisito con su prueba en rojo antes y en verde después.
- **Scope:** ["apps/api/src/modules/files/custody/infrastructure", "apps/api/src/modules/classrooms/invitations/infrastructure/delivery-envelope.ts", "scripts/database-backup.mjs", "tests"]
- **Evidence:** {"command": "node --test tests/files-storage-encryption.test.mjs tests/database-backup-output.test.mjs tests/p4-configuration.test.mjs delivery-envelope.test.mjs foxy-s3-owned-send.test.mjs; run-complete-suite --group fast", "result": "RED: 3/4 de S3, export inexistente del backup y mensaje distinto del sobre; GREEN 4/4, 2/2 y 6/6; fast 3806/3806. Falta owned-db: database-backup-restore usa Docker y no se corrió", "candidate": "sha256:87a108405cef45beb2f07769a947d20f617dc06dfe982c447ae842c5e7ab2a70"}
- **Blocker:** none
