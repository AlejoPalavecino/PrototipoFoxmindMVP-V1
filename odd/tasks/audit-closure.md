# Feature: Cierre de la auditoría full-stack

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-11-30 el usuario contestó todas las preguntas que quedaban de la [auditoría](../../docs/work-log/2026-11-26-root-full-stack-audit.md) y pidió un plan para terminarla. Autorizó commit y push a `main` de todo el plan, corte por corte, con `fast`, `owned-db` y `wrappers` en verde ([registro](../../docs/work-log/2026-11-30-root-audit-closure.md)).

No concede:

- despliegue;
- activar el borrado de cuenta, que queda detrás de una bandera apagada hasta una revisión legal;
- operar sobre el entorno local del usuario, adonde las migraciones llegan sólo cuando él corre `local:up`.

## Estado de partida

- Ya están cerrados en `main`:
  - seguridad: S1 a S6, S9 a S17 y la parte implementada de S7 y S8;
  - frontend: F1 a F11;
  - base de datos: B1 a B3, B6, B11 y B12;
  - arquitectura de la API: D2 a D4 y D11 a D13.
- Faltan:
  - el borrado de cuenta;
  - quitar la lectura por SHA-256 de S7;
  - B4, B5 y B7 a B10;
  - D1, D3 (lectores de cuerpo), D5 a D10 y D14.

## Especificacion

- **REQ-001 (borrado de cuenta):** sigue la [especificación](../../docs/engineering/identity/account-deletion.md) con las respuestas del usuario:
  - 14 días de gracia, con cancelación por enlace;
  - un docente con aulas activas con alumnos tiene que archivarlas antes;
  - la historia académica se conserva anonimizada;
  - el muro conserva el texto con el autor «Cuenta eliminada»;
  - con la bandera apagada, la API responde 404 y la web no muestra la opción.
- **REQ-002 (S7):** los códigos de aula se buscan sólo por HMAC (`h1:`). Se conserva la comparación con los SHA-256 de códigos revocados al generar uno nuevo, para no reemitir un código revocado, y el script de recálculo sigue disponible para bases con códigos vigentes sin recalcular.
- **REQ-003 (B7):** todo nombre interpolado en SQL pasa por un único helper que valida identificadores, y una regla rechaza cualquier otra interpolación de texto en SQL.
- **REQ-004 (B8):** una prueba compara los índices únicos parciales de una base migrada con una lista revisada.
- **REQ-005 (B9, B10):** las migraciones aplicadas no se renombran. Una prueba exige que toda migración nueva tenga prefijo único y que agregue sus `CHECK` con `NOT VALID` y una validación aparte.
- **REQ-006 (B4):** `study_folders.linked_classroom_id` es una columna con clave foránea, completada desde el JSON, y el disparador la usa.
- **REQ-007 (B5, D5):** un script genera los tipos de fila de cada tabla desde una base migrada, y una prueba falla si quedaron viejos. Los repositorios usan esos tipos, e identidad deja Prisma Client por el mismo estilo de SQL. Los tipos sólo cubren el uso de columnas en TypeScript. Para el texto SQL, una prueba prepara (`PREPARE`) contra una base migrada todas las consultas fijas extraídas del código. Las consultas armadas con fragmentos quedan cubiertas por sus pruebas con base.
- **REQ-008 (D1):** la regla de acceso docente o alumno a un aula vive en fragmentos SQL de `classrooms/public.ts`, y una regla impide escribirla a mano en otros módulos.
- **REQ-009 (D3, D9, D6, D14):**
  - un solo lector de cuerpo JSON acotado en `platform/http`;
  - el dominio de Estudio no tiene prompt ni llamada al proveedor;
  - `bootstrap` sólo compone, con reglas de límites;
  - errores, guards y adaptadores de transacción comunes.
- **REQ-010 (D7):** la capa de aplicación recibe un `RequestContext` tipado, no `request: unknown`, y no hay `WeakMap` sobre el pedido.
- **REQ-011 (D8):** se parten `runStudy` y `foxyRoute`, y la máquina de estados de la carpeta queda en un solo lugar. Ninguna función nueva supera complejidad 30; la línea base queda congelada.
- **REQ-012 (D10):** las pruebas importan código fuente, no el build. Las pruebas de un módulo sólo importan ese módulo o contratos públicos, con línea base congelada.
- **REQ-013:** cada corte deja las pruebas actuales en verde, sin cambiar sus expectativas salvo donde el requisito cambia el comportamiento, y lo dice en su evidencia. D5 y D7 cambian la forma de los puertos, así que sus dobles de prueba cambian con ellos; las expectativas de comportamiento, no.
- **REQ-014 (visuales):** un limpiador borra los archivos de las visuales descartadas, fuera de transacción, con su *lease* y su reintento.

## Diseno

Orden elegido por el usuario: primero el riesgo. Cada tarea es al menos un commit. Las grandes (B5/D5, D1 y D7) se publican por módulo.

Correcciones de la revisión previa al primer corte:

- **Borrado de cuenta:**
  - nada de almacenamiento de objetos dentro de una transacción (B1): los bytes los borran los limpiadores existentes;
  - fases cortas e idempotentes, porque el controlador tiene `statement_timeout` de 1 s y 5 conexiones;
  - la elegibilidad va en la consulta de candidatos, con una cuenta por transacción, y se saltea la que falla;
  - la prueba con base propia también pasa por el camino de Prisma;
  - el SQL nuevo se escribe en SQL plano;
  - el token de cancelación no se borra con los demás tokens, y `TokenPurpose` es un enum que hay que migrar;
  - inicio de sesión, recuperación, verificación, reenvío y registro sobre una cuenta pendiente se revisan sin abrir un oráculo de enumeración;
  - los datos personales copiados dentro de JSON guardado (entradas de IA, avisos, correos, recibos de invitación) se inventarían antes de anonimizar.
- **B7 y D1:** la forma permitida de los fragmentos constantes (`${eligible}`) se define junto con los fragmentos de acceso de aula.
- **B4:**
  - una sola fuente de verdad, no doble escritura;
  - un backfill tolerante a valores huérfanos o mal formados;
  - una prueba que aplica la migración sobre filas existentes.
- **D7:** la unidad de trabajo sigue autenticando dentro de la transacción; `RequestContext` no sube la autenticación a la presentación.
- **D10:** el registro de pruebas mapea `.ts` sólo a `.build/api`, así que cada una de las 16 pruebas se revisa por separado; `p33-identity-security` usa `.build/p33-security`.

## Tasks

### TASK-001 — Borrado de cuenta: pedido, gracia y bloqueo (bandera apagada)
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-013
- **Verification:** pruebas de identidad con base propia: pedido con contraseña y confirmación; rechazo con aulas activas con alumnos; inicio de sesión bloqueado durante la gracia; cancelación por enlace; 404 con la bandera apagada
- **Acceptance:** Migración aditiva (`users.deleted_at`, `users.deletion_requested_at`) y token de cancelación en `account_tokens`. Correo con el enlace de cancelación. Sesiones cerradas al pedir.
- **Scope:** ["prisma/", "apps/api/src/modules/identity/", "docs/api/accounts-sessions.openapi.json", "docs/engineering/identity/"]
- **Evidence:** {"command": "scripts/test-p33-account-deletion.mjs --group=all; tests/p31-contracts.test.mjs; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 81d406b", "result": "RED: 4/4 fallan con el codigo anterior; GREEN: 4/4 con el correo real en Mailpit, contrato 9/9; la primera corrida de fast fallo por un doble sin deletionState y se corrigio; fast 3312/3312, owned-db 976/976, wrappers 20/20", "candidate": "sha256:97587c3838bd0b5d799415be0001db873d0e86720cefa18a2daf9de6c95906e3 (git diff --binary HEAD -- apps tests scripts src, con los archivos nuevos; la migracion esta en prisma/)"}
- **Blocker:** none

### TASK-002 — Borrado de cuenta: anonimización y purga al vencer la gracia
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-013, REQ-014
- **Verification:** prueba con base propia, tabla por tabla según la especificación; idempotente y reanudable
- **Acceptance:** Paso de la purga periódica, con una transacción por cuenta.
  - Espacio personal borrado: los archivos, por los limpiadores.
  - Foxy con publicaciones, vaciada.
  - Pertenencias terminadas por la salida normal.
  - Historia académica y muro anonimizados.
  - Facturación conservada.
  - Incluye el limpiador de visuales descartadas (REQ-014).
- **Scope:** ["apps/api/src/modules/identity/", "apps/api/src/bootstrap/", "tests/"]
- **Evidence:** {"command": "tests/account-erasure-database.test.mjs (por Prisma) y tests/byte-cleaners-database.test.mjs; run-complete-suite fast, owned-db, wrappers con Node 24.22.3", "result": "002a en dee6b9e (fast 3312, owned-db 977, wrappers 20); 002b: RED con modulos inexistentes, GREEN 1/1; primera corrida de fast fallo por el doble de study-runtime y se corrigio; fast 3312/3312, owned-db 978/978, wrappers 20/20", "candidate": "sha256:74542461d84d205327cdfb22f35f54b6cd86baa3688fa803ef13a65fce15e992 (002b; git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-003 — Borrado de cuenta: pantalla en Configuración (oculta con la bandera)
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** prueba de la web y captura con la bandera encendida en una cuenta sintética; con la bandera apagada no aparece
- **Acceptance:** Confirmación con contraseña y texto explícito, mensaje para el docente con aulas activas, aviso del plazo de gracia.
- **Scope:** ["apps/web/src/features/", "apps/web/src/application/server/identity-proxy.ts"]
- **Evidence:** {"command": "tests/account-deletion-web.test.mjs y pruebas de identidad web; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 19ffad9", "result": "GREEN 3/3; fast 3315/3315, owned-db 978/978, wrappers 20/20; sin capturas reales: la funcion esta apagada por defecto (limite en el registro)", "candidate": "sha256:74821f033c3c921a907c5722ec68985ae5df1123f52c2e5c171d164635be9416 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-004 — S7: sólo HMAC en códigos de aula
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** prueba de códigos con base propia: un digest SHA-256 viejo ya no se encuentra
- **Acceptance:** Sin búsqueda por SHA-256 en la vista previa ni en la inscripción. Se conserva la comparación con revocados al generar, y el script de recálculo.
- **Scope:** ["apps/api/src/modules/classrooms/memberships/", "apps/api/src/platform/crypto/", "scripts/rehash-classroom-codes.mjs"]
- **Evidence:** {"command": "tests/classroom-code-digest-database.test.mjs y p5-codes-invitation-batches; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 469353d", "result": "un digest viejo ya no se encuentra hasta recalcularse (cambio pedido por REQ-002); la primera corrida de owned-db fallo en dos fixtures que insertaban el SHA-256 viejo, ahora usan HMAC; fast 3315/3315, owned-db 979/979, wrappers 20/20", "candidate": "sha256:05a3c39d0ec03f5c0e0179c6322a6fdd58088921a41f35e6e92b794626642746 (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-005 — B7: identificadores SQL por un único helper
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** regla de límites con prueba de fixture; inventario de las interpolaciones actuales migrado
- **Acceptance:** `SqlFragment`, `sql`, `sqlIdentifier`, `sqlJoin` y `sqlFragment` en `platform/database/sql.ts`. El verificador, basado en tipos y sumado a `lint:boundaries`, no deja ninguna interpolación sin un tipo seguro.
- **Scope:** ["apps/api/src/", "scripts/", "tests/"]
- **Evidence:** {"command": "tests/sql-interpolation-guard.test.mjs, npm run lint:boundaries; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main ce7c9d0", "result": "RED: 106 hallazgos antes de tipar; GREEN: guard 3/3 y 0 hallazgos; fast 3318/3318, owned-db 979/979, wrappers 20/20", "candidate": "sha256:bf3eb29abc37e73625c444b11873c4f59d11649b5115a2ac0081140a7944be2a (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-006 — B8, B9 y B10: índices parciales y reglas para migraciones nuevas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-005
- **Verification:** prueba con base propia de índices parciales; prueba de las migraciones nuevas
- **Acceptance:** Lista revisada de índices únicos parciales; las migraciones nuevas tienen prefijo único y CHECK con NOT VALID. Se documenta en la guía de base de datos.
- **Scope:** ["tests/", "docs/engineering/"]
- **Evidence:** {"command": "tests/migration-rules.test.mjs, tests/partial-unique-indexes-database.test.mjs; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 079814e", "result": "GREEN 2/2 y 2/2; fast 3320/3320, owned-db 981/981, wrappers 20/20", "candidate": "sha256:1060b2e9f1e944498ac35bf3c6b1f63e9554d32dde12f3da6a353f57ff42c82b (git diff --binary HEAD -- apps tests scripts src)"}
- **Blocker:** none

### TASK-007 — B4: aula vinculada como columna con clave foránea
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** prueba con base propia: el valor se completa desde el JSON, la clave foránea rechaza un aula inexistente y el disparador usa la columna
- **Acceptance:** Migración aditiva con backfill tolerante. La columna se deriva del documento en la misma sentencia, con clave foránea e índice declarados en Prisma. La prueba aplica la migración sobre filas existentes.
- **Scope:** ["prisma/", "apps/api/src/modules/study/"]
- **Evidence:** {"command": "tests/study-linked-classroom-database.test.mjs, foreign-key-indexes-database, deriva de Prisma; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 4bdb760", "result": "GREEN 1/1; dos corridas fallaron (deriva de la FK no declarada en Prisma; indice parcial que B6 no cuenta) y se corrigieron; fast 3320/3320, owned-db 982/982, wrappers 20/20", "candidate": "sha256:73553328d33d73056373543c3c693ca803637bb44297642f020381dd626aea43 (git diff --binary HEAD -- apps tests scripts src prisma)"}
- **Blocker:** none

### TASK-008 — B5 y D5: tipos de fila generados e identidad sin Prisma Client
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** prueba de tipos al día contra una base migrada; tsc falla si un repositorio usa una columna que no existe
- **Acceptance:** Generador sin dependencias nuevas, con prueba de que los tipos están al día. Las 768 consultas fijas de la API se preparan contra el esquema. Identidad usa los tipos generados y no usa la API de modelos de Prisma (D5). Límite: los demás módulos conservan sus tipos de fila escritos a mano. Su texto SQL fijo está cubierto por `PREPARE`, pero el uso de columnas en TypeScript no.
- **Scope:** ["scripts/", "apps/api/src/"]
- **Evidence:** {"command": "row-types-database, sql-prepare-database (768 consultas), runtime.test.mjs; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main f993730", "result": "primer corte en f993730; D5: fast 3320/3320, owned-db 985/985, wrappers 20/20 con los envoltorios de identidad", "candidate": "sha256:a88e44738c43f104dbe60d527ecdebe28a1ea461f3933494bbb308de1372e160 (git diff --binary HEAD -- apps tests scripts src prisma)"}
- **Blocker:** none

### TASK-009 — D1: acceso de aula centralizado en classrooms
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-008
- **Verification:** regla que rechaza `teacher_id` y `classrooms` escritos a mano fuera de classrooms, con línea base que baja por corte; pruebas actuales en verde
- **Acceptance:** Fragmentos en `classrooms/public.ts`; Foxy y luego el resto de los módulos los usan.
- **Scope:** ["apps/api/src/modules/"]
- **Evidence:** primer corte en el registro (`taughtBy`, `taughtClassroomExists`, `taughtClassroomRow`; Foxy de 70 a 18 usos de `teacher_id`, el SQL estático idéntico antes y después). Segundo corte: el resto de los módulos; quedan 38 usos con su razón escrita en la prueba.
- **Blocker:** none

### TASK-010 — D3, D9, D6 y D14: lectores de cuerpo, motor de Estudio, bootstrap y duplicados
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-009
- **Verification:** pruebas actuales sin cambios; reglas de límites nuevas para bootstrap y `src/core/domain`
- **Acceptance:** Un commit por cada una.
- **Scope:** ["apps/api/src/", "src/core/domain/study/", "scripts/"]
- **Evidence:** cuatro commits en el registro: D3 (`786248a`), D9 (`e593bf0`), D14 (`6a504fd`) y D6 (este corte), cada uno con su regla y las tres suites en verde.
- **Blocker:** none

### TASK-011 — D7: RequestContext tipado
- **State:** DONE
- **Depends on:** TASK-010
- **Owner:** orchestrator
- **Requirements:** REQ-010
- **Verification:** regla que rechaza `request: unknown` en capas de aplicación, con línea base que baja por módulo
- **Acceptance:** Un commit por módulo; sin `WeakMap` sobre el pedido.
- **Scope:** ["apps/api/src/"]
- **Evidence:** dos commits en el registro (Participación y el resto). Divergencia anotada: un commit por módulo no compilaba, porque los tipos cruzan módulos.
- **Blocker:** none

### TASK-012 — D8 y D10: complejidad acotada y pruebas dentro de los límites
- **State:** DONE
- **Depends on:** TASK-011
- **Owner:** orchestrator
- **Requirements:** REQ-011, REQ-012
- **Verification:** regla de complejidad y de límites de pruebas con línea base; pruebas actuales en verde
- **Acceptance:** `runStudy`, `foxyRoute` y la máquina de estados de la carpeta refactorizados; 16 pruebas importan código fuente.
- **Scope:** ["src/core/domain/study/", "apps/api/src/", "tests/", "scripts/"]
- **Evidence:** dos commits en el registro (D8 y D10). Divergencia anotada: 14 de las 16 pruebas importan código fuente; las dos que arrancan Nest siguen sobre el build.
- **Blocker:** none
