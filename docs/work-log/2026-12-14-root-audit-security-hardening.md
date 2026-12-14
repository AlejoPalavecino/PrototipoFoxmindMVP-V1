# Bloque 1 de la auditoría: seguridad

Coordinador /root, 2026-12-14, sesión sin identificador expuesto. Rama `main`, worktree principal, commit inicial `15f1e0fd`, con el informe de la [auditoría del 13 de diciembre](2026-12-13-root-backend-database-audit.md) sin commit. Pedido del usuario: «Bloque 1: seguridad». Autoriza implementar el bloque en local. No concede commits, push, PR, despliegue ni operar sobre su entorno local. Tablero: [audit-security-hardening](../../odd/tasks/audit-security-hardening.md).

Trabajo ajeno en el mismo árbol, que se preserva: la limpieza de frontend de otra sesión ([su registro](2026-12-14-root-frontend-cleanup.md)), que retira archivos de `apps/web` y toca proxies, pruebas y líneas base. No se editó ninguno de sus archivos.

## Qué cambió

| Hallazgo | Cambio | Archivos |
| --- | --- | --- |
| NS1 | `fast-xml-parser` 5.12.1, y overrides `ws` 8.23.2, `cross-spawn` 7.1.2 y `minimatch` 11.0.13. El último no estaba en la auditoría: `npm audit` completo mostró avisos nuevos sobre el override que ya existía. La prueba de dependencias fija el piso de cada uno. | `package.json`, `package-lock.json`, `tests/dependency-security.test.mjs` |
| NC1 | Con `NODE_ENV=production`, `DATABASE_URL` hacia un host que no es loopback exige `sslmode=verify-full`. Se mira el parámetro `host`, que en `pg` pisa la autoridad, y se rechazan `host` o `sslmode` repetidos. Fuera de producción no cambia nada. | `apps/api/src/platform/configuration.ts`, `tests/database-tls-configuration.test.mjs` |
| NC3 | `FILES_S3_SERVER_SIDE_ENCRYPTION` opcional (`AES256` o `aws:kms`): cada `PutObject` pide ese cifrado. Sin la variable, la escritura queda como antes; un valor inválido impide arrancar. | `files/custody/infrastructure/storage.ts` y `configuration.ts`, `tests/files-storage-encryption.test.mjs` |
| NC4 | El backup se crea exclusivo y con modo `0600`, y se niega con `BACKUP_TARGET_EXISTS` si el destino o su `.partial` ya existen. No se cifra en el script: se documenta el paso con age. | `scripts/database-backup.mjs`, `tests/database-backup-output.test.mjs` |
| NC7 | El sobre de entrega exige 29 bytes como mínimo y una etiqueta de 16 bytes (`authTagLength`) antes de descifrar. | `classrooms/invitations/infrastructure/delivery-envelope.ts` y su prueba |

Las tres pruebas nuevas se sumaron al inventario de suites y a la ruta `fast`. Documentación: [modelo de datos](../engineering/data-model.md#roles-de-base) (TLS), [archivos](../engineering/files/README.md) (cifrado de S3) y [backup](../engineering/database-backup.md) (permisos y cifrado).

## Comprobaciones

Con Node 24.20.0, sobre el árbol de trabajo (que incluye la limpieza de frontend ajena):

- **RED antes de cada cambio, por la causa esperada:** tres pisos de versión, producción aceptando un host remoto sin TLS, escrituras a S3 sin el campo de cifrado, el helper de backup inexistente y el sobre corto descifrado en vez de rechazado.
- **Pruebas focalizadas:** 50 de 50 en verde, después de normalizar los archivos a LF.
- **Controles:** `npm audit` y `npm audit --omit=dev` dan 0 vulnerabilidades; `npm run lint:boundaries` en verde; `scripts/build-api.mjs` compila; `docs:check` da 0 problemas.
- **Suite `fast`:** 3806 de 3806.
- **Tablero:** `taskboard.py check` da 3 tareas válidas.

Candidato: `sha256:87a108405cef45beb2f07769a947d20f617dc06dfe982c447ae842c5e7ab2a70`, sobre `git diff --binary HEAD` de los 11 archivos del bloque más el contenido de las 3 pruebas nuevas. Unas 270 líneas propias: 150 de diff (sin el lockfile) y 119 de pruebas nuevas.

## Fallos, omisiones y límites

- **Suites que faltan:** no corrieron `owned-db` ni `wrappers`, porque Docker Desktop no estaba en marcha y prenderlo es operar sobre el entorno del usuario. Las dos pruebas con base que tocan este bloque son `p33-identity-http` (arranca la API en producción contra una base propia en loopback) y `database-backup-restore`. Por eso TASK-002 y TASK-003 quedan en VERIFYING.
- **Finales de línea:** el editor dejó varios archivos en CRLF y el diff parecía reescribirlos enteros. Se normalizaron a LF y se repitieron las pruebas focalizadas, la compilación y los límites; `fast` corrió antes de normalizar.
- **Árbol mezclado:** la suite `fast` corrió con la limpieza de frontend ajena en el árbol, así que su verde vale para el árbol combinado, no para este bloque solo.
- **Lo que el código no puede decidir:** si el cifrado de S3 es obligatorio, qué herramienta cifra el backup y el cifrado de disco del servidor son decisiones del despliegue (NC2, NC3 y NC4). NC5 (correo con TLS) y NC6 (HSTS en el borde) no tienen cambio de código en este bloque.
- **Instalación de npm:** omitió los scripts de instalación de Prisma, `protobufjs` y otros, por la política de aprobación de scripts. La compilación de la API y la generación de Prisma corrieron bien después.

## Primer paso pendiente

Con Docker en marcha, correr `owned-db` y `wrappers`; si pasan, TASK-002 y TASK-003 pasan a DONE. El 2026-12-14 el usuario autorizó un commit en main con todo el árbol de trabajo, incluida la limpieza de frontend de la otra sesión; después autorizó el push a main. Las suites `owned-db` y `wrappers` siguen sin correr.
