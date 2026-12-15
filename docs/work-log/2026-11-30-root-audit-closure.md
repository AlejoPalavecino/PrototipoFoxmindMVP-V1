# Cierre de la auditoría full-stack

Coordinador /root, sesión en la nube del 2026-11-30, sin identificador expuesto. Rama de trabajo `ccr-9af7730d-b67ekz`, igual a `main` `12c71c5`. Mismo contenedor que en las sesiones anteriores: Node 24.22.3 en el scratchpad, Docker propio y envoltorios sin privilegios de `initdb` y `pg_ctl`. No se leyó `.env` ni `.test-artifacts/`.

## Decisiones del usuario (2026-11-30)

El usuario pidió las preguntas que faltaban para terminar la auditoría. Contestó cuatro tandas:

- **Borrado de cuenta:**
  - 14 días de gracia;
  - el docente tiene que archivar antes sus aulas activas con alumnos;
  - la historia académica se conserva anonimizada;
  - el muro conserva el texto con el autor «Cuenta eliminada»;
  - se implementa sin publicar, detrás de una bandera apagada hasta una revisión legal.
- **Base de datos:**
  - SQL con tipos generados desde una base migrada, e identidad al mismo estilo (B5 y D5);
  - aula vinculada como columna con clave foránea (B4);
  - reglas B7, B8 y B9 con B10.
- **Arquitectura:**
  - fragmentos SQL de acceso de aula en classrooms (D1);
  - contexto tipado en toda la API (D7);
  - imports de pruebas al código fuente y límites para pruebas (D10);
  - los focos de complejidad más un tope (D8);
  - D9, D6, D14 y los lectores de cuerpo de D3.
- **S7:** no tiene datos que conservar en su entorno local, así que se quita la lectura por SHA-256 sin el recálculo.
- **Orden:** primero el riesgo.
- **Publicación:** commit y push a `main` corte por corte, con las tres suites en verde.

El plan está en el tablero [audit-closure](../../odd/tasks/audit-closure.md).

## Respuestas finales y revisión previa

La revisión del plan encontró cuatro puntos que cambiaban lo preguntado, y el usuario los decidió:

- vaciar el contenido de las conversaciones de Foxy que sostienen material publicado;
- crear un limpiador de los archivos de visuales descartadas;
- archivar las aulas activas vacías al pedir el borrado;
- verificar el SQL fijo con `PREPARE`, porque los tipos generados no cubren el texto SQL.

Las correcciones de la revisión están en el diseño del [tablero](../../odd/tasks/audit-closure.md).

## TASK-001: pedido, gracia y bloqueo

### Qué cambió

- **Migración [202611300001](../../prisma/migrations/202611300001_account_deletion/migration.sql):**
  - valor `ACCOUNT_DELETION_CANCEL` del enum `TokenPurpose`;
  - `users.deletion_requested_at` y `users.deleted_at`;
  - un `CHECK` de orden entre las dos fechas, agregado con `NOT VALID` y `VALIDATE`;
  - un índice parcial de las cuentas pendientes.
- **Identidad:**
  - `requestAccountDeletion` y `cancelAccountDeletion`;
  - el inicio de sesión responde `ACCOUNT_DELETION_PENDING` sólo después de probar la contraseña;
  - la recuperación de una cuenta pendiente toma el camino del correo desconocido;
  - `authenticateSession` descarta las cuentas pendientes;
  - la persistencia nueva está en SQL plano (`deletionState`, `markDeletionRequested`, `cancelDeletion`), y el token de cancelación tiene su propia rama en `consumeToken`.
- **Correo:**
  - tercer propósito en el sobre cifrado, el trabajador, el servicio SMTP y las plantillas;
  - el mensaje dice que la cuenta quedó bloqueada y que se elimina en 14 días;
  - el enlace es `/cancel-account-deletion#token=…`.
- **Aulas:** [account-deletion](../../apps/api/src/modules/classrooms/memberships/infrastructure/account-deletion.ts), que `bootstrap` arma desde `identity-runtime`, bloquea al docente con aulas activas que tienen miembros y archiva las activas vacías.
- **Bandera:** `ACCOUNT_DELETION_ENABLED` (`true` o `false`; cualquier otro valor es configuración inválida). Por defecto está apagada, y con ella apagada las dos rutas responden 404.
- **Contrato [accounts-sessions](../api/accounts-sessions.openapi.json):**
  - dos operaciones con `x-implementation-status: implemented-behind-flag` y `x-feature-flag`;
  - los códigos `ACCOUNT_DELETION_BLOCKED` y `ACCOUNT_DELETION_PENDING`, este último también en el 403 del inicio de sesión;
  - `p31-contracts` acepta el estado nuevo y cuenta 14 operaciones.
- **Envoltorio [test-p33-account-deletion](../../scripts/test-p33-account-deletion.mjs):** base aislada y Mailpit propios, registrado en `ci-suites`, el inventario y las rutas (775 pruebas en 24 rutas).

### Comprobaciones

| Prueba | RED (código anterior) | GREEN |
| --- | --- | --- |
| `p33-account-deletion` (4 casos): con la bandera apagada no hay rutas; el pedido prueba la contraseña y la confirmación, cierra sesiones, deja 14 días, bloquea el inicio de sesión y la recuperación y encola el correo; el enlace que llega a Mailpit, con su asunto y su fragmento, cancela una sola vez; un docente con un aula ocupada queda bloqueado sin cambios, y las aulas activas vacías se archivan | 4/4 fallan | 4/4 |
| `p31-contracts` | — | 9/9 |

La primera versión buscaba el trabajo de correo por `payload->>'tokenId'`, y el trabajador ya lo había enviado y vaciado. Se corrigió para buscarlo por su clave de deduplicación.

### Suites de TASK-001

La primera corrida de `fast` falló en `runtime.test.mjs`: su doble del almacén no tenía `deletionState`. Es el caso que prevé REQ-013, un doble que cambia con la forma del puerto. Se completó el doble y se relanzaron las tres suites.

Suites sobre `main` `81d406b` más el candidato `sha256:97587c3838bd0b5d799415be0001db873d0e86720cefa18a2daf9de6c95906e3`. El hash no incluye `prisma/`, donde está la migración, que forma parte del commit.

| Suite | Resultado |
| --- | --- |
| `fast` | 3312/3312 |
| `owned-db` | 976/976 |
| `wrappers` | 20/20, con el envoltorio nuevo |

## TASK-002a: anonimización al vencer la gracia

Al leer Estudio apareció otro hueco: ni las subidas ni las imágenes de Estudio tienen un proceso que borre sus bytes, ni siquiera al borrar una carpeta. TASK-002 se parte en dos:

- **002a:** sólo base de datos;
- **002b:** limpiadores de bytes de visuales y de Estudio, fuera de transacción (B1).

### Qué cambió

- **Orquestador [account-erasure](../../apps/api/src/modules/identity/accounts/infrastructure/account-erasure.ts):**
  - candidatos con la gracia vencida, con `FOR UPDATE SKIP LOCKED`, una cuenta por transacción;
  - se saltea la que falla o queda bloqueada;
  - el paso de identidad va último: cancela el correo pendiente, borra sesiones y tokens, y anonimiza la fila con correo `eliminada+<id>@invalid`, nombre «Cuenta eliminada», hash inutilizable y `deleted_at`.
- **Pasos por módulo:**
  - **aulas:** vuelve a mirar las aulas activas con alumnos (si hay, la cuenta sigue pendiente); borra de forma lógica los borradores sin publicar; termina las pertenencias con `LEFT`; borra las invitaciones pendientes al correo y anonimiza el correo en las respondidas;
  - **Estudio:** carpetas a `DELETED` con el estado mínimo, y fuera las sesiones de repaso, las estrategias compartidas y los despachos terminados;
  - **agenda:** fuera los eventos propios;
  - **comunicación:** fuera los avisos propios; el muro conserva el texto;
  - **Foxy:** conversaciones borradas de forma lógica, turnos y recursos vaciados (`[eliminado]`) y visuales descartadas.
- La purga de conversaciones de Foxy no espera los 30 días para una cuenta borrada.
- `identity-runtime` arma la anonimización antes de la purga de Foxy. Corre con la bandera apagada también: un pedido ya hecho se cumple.
- **Especificación precisada:** los informes de IA se conservan, porque son registros del aula.

### Comprobaciones

| Prueba | RED | GREEN |
| --- | --- | --- |
| `account-erasure-database` (nueva, base propia, por Prisma como en producción). Un alumno y un docente con la gracia vencida se anonimizan tabla por tabla. Una segunda pasada no hace nada. Se conservan la cuenta en gracia y el docente con un aula activa ocupada. Foxy queda vaciada y la visual descartada. La conversación sin publicación sale apenas no tiene visual | módulos inexistentes | 1/1 |

Problemas de los datos de prueba, corregidos en la prueba y no en el código:

- un parámetro usado como `uuid` y como `text` en la misma sentencia;
- columnas obligatorias de la agenda y del muro;
- Foxy es sólo para docentes, así que las conversaciones pasaron a un docente.

### Suites de TASK-002a

Sobre `main` `d313b89` más el candidato `sha256:1418e930454e7d1b449d41306f8820722b6f452990fad4cbfdc1e8e609c26ae8`:

| Suite | Resultado |
| --- | --- |
| `fast` | 3312/3312 |
| `owned-db` | 977/977 |
| `wrappers` | 20/20 |

TASK-002 sigue en curso: falta 002b, los limpiadores de bytes.

## TASK-002b: limpiadores de bytes

- **Visuales:** [foxy-private-asset-cleanup](../../apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-asset-cleanup.ts).
  - Toma las visuales `DISCARDED` sin `blob_deleted_at` y sin un *lease* vigente.
  - Borra la clave fuera de transacción. Después registra, en una transacción corta, `blob_deleted_at`, `quota_released_at` y `charge_bytes=0`, la transición que el disparador de visuales ya preveía. Eso libera la cuota del dueño, que es la suma de `charge_bytes`.
  - Lo programa `foxy-runtime` con el ciclo de `FileCleanupWorker`, cada 60 s.
- **Estudio:** [deleted-folder-cleanup](../../apps/api/src/modules/study/sources/infrastructure/uploads/deleted-folder-cleanup.ts).
  - Las subidas de carpetas `DELETED`: primero la clave, después la fila.
  - Las imágenes guardan los bytes en la propia fila, así que se borran con una sentencia acotada.
  - Corre en el intervalo que `study-runtime` ya tenía para los adjuntos.
- Los dos sirven también fuera del borrado de cuenta: hasta ahora una visual descartada o una carpeta borrada por su dueño dejaban sus bytes para siempre.

| Prueba | RED | GREEN |
| --- | --- | --- |
| `byte-cleaners-database` (nueva). Visual descartada: bytes y cuota liberados juntos. Una con fallo de almacenamiento queda y se reintenta. Una con *lease* vigente y una viva no se tocan. Carpeta borrada: subida e imagen fuera. Carpeta activa: intacta | módulos inexistentes | 1/1 |

### Suites de TASK-002b

La primera corrida de `fast` falló en `study-runtime`: su base falsa no tiene `$transaction`, así que el limpiador nuevo avisaba y ese aviso extra rompía la comparación exacta de avisos. Se agregó un doble del limpiador en el fixture (REQ-013) y se relanzaron las tres suites.

Sobre `main` `dee6b9e` más el candidato `sha256:74542461d84d205327cdfb22f35f54b6cd86baa3688fa803ef13a65fce15e992`:

| Suite | Resultado |
| --- | --- |
| `fast` | 3312/3312 |
| `owned-db` | 978/978 |
| `wrappers` | 20/20 |

## TASK-003: pantalla en Configuración y página de cancelación

### Qué cambió

- **Configuración:** sección «Eliminar cuenta», con contraseña y confirmación `ELIMINAR`.
  - Explica los 14 días, qué se borra y qué queda como «Cuenta eliminada». Al docente le dice que archive antes sus aulas con estudiantes.
  - Se muestra sólo si la web corre con `ACCOUNT_DELETION_ENABLED=true`: `pages/settings.tsx` lo lee del lado del servidor.
  - Al aceptar el pedido, la pantalla cierra la sesión local y muestra la fecha que devolvió la API.
- **Página `/cancel-account-deletion`:** nueva vista de cuenta.
  - `token-capture` la trata como prueba de un solo uso, como la verificación y la recuperación.
  - `proofViews` reúne las tres vistas, y la pantalla dejó de repetir la lista.
- **Mensajes nuevos:** `ACCOUNT_DELETION_BLOCKED` y `ACCOUNT_DELETION_PENDING`. Este último aparece en el inicio de sesión de una cuenta en gracia.
- **Proxy de identidad:** deja pasar sólo `POST /account/deletion` y `POST /auth/account-deletion/cancel`.

### Comprobaciones

| Prueba | RED | GREEN |
| --- | --- | --- |
| `account-deletion-web` (nueva): el proxy pasa las dos operaciones y sólo con POST; la página de cancelación toma el token del fragmento y lo entrega una sola vez; Configuración oculta la sección sin la bandera y la muestra con ella, con la nota de aulas sólo para docentes; los dos códigos tienen su mensaje | sin rutas, sin vista ni sección | 3/3 |
| `p3-web-proxy`, `foxmind-3d-flows-account`, `identity-feature`, `brujula-auth-parity`, `expedition-access` | — | en verde |

### Límite

No hay capturas de la pantalla real. La función está apagada por defecto, y verla exige levantar la API y la web con la bandera encendida. Las pruebas cubren la estructura y los estados, no el diseño visual. Cuando se encienda la bandera, conviene revisarla en escritorio y en celular.

Suites de TASK-003 sobre `main` `19ffad9` más el candidato `sha256:74821f033c3c921a907c5722ec68985ae5df1123f52c2e5c171d164635be9416`: `fast` 3315/3315, `owned-db` 978/978 y `wrappers` 20/20. Con esto queda completo el borrado de cuenta (TASK-001 a TASK-003), apagado hasta la revisión legal.

## TASK-004: S7, sólo HMAC

El usuario confirmó que su entorno local no tiene datos que conservar, así que no hizo falta el recálculo previo.

- `classroomCodeLookupDigests` devuelve sólo el digest `h1:`. La inyectan las dos composiciones que buscan un código: la inscripción y la vista previa, y la vista del docente de su propio código.
- La generación sigue usando `classroomCodeDigests`, que compara también el SHA-256 de los revocados para no reemitir uno.
- Se conserva el script de recálculo. Es el camino para una base con códigos vigentes todavía sin recalcular, que dejan de funcionar hasta pasar por él.
- [Guía de aulas](../engineering/classrooms/README.md) actualizada.

| Prueba | RED | GREEN |
| --- | --- | --- |
| `classroom-code-digest-database`: un digest viejo ya no se encuentra antes del recálculo y sí después; la búsqueda devuelve sólo el HMAC; las dos composiciones inyectan la búsqueda nueva | la expectativa anterior aceptaba el digest viejo (cambio de comportamiento pedido por REQ-002) | 3/3 |

La primera corrida de `owned-db` falló en `p5-codes-invitation-batches`. Dos subpruebas insertaban códigos con el SHA-256 sin clave y esperaban que siguieran funcionando, el contrato que S7 retira por decisión del usuario. Ahora los insertan con el digest HMAC, el estado que deja el recálculo. El sentido de la prueba se conserva: los códigos antiguos y los de 6 dígitos siguen funcionando sin rotación forzada. La prueba dio 11/11 y se relanzaron las tres suites.

Suites de TASK-004 sobre `main` `469353d` más el candidato `sha256:05a3c39d0ec03f5c0e0179c6322a6fdd58088921a41f35e6e92b794626642746`: `fast` 3315/3315, `owned-db` 979/979 y `wrappers` 20/20. S7 queda cerrado.

## TASK-005: B7, interpolación de SQL vigilada

### Diseño

Se midieron con el AST las 190 interpolaciones en plantillas de consultas de `apps/api/src`. Una regla sólo sintáctica dejaba 106 sin poder decidir: casi todas eran constantes importadas o funciones que arman fragmentos. Por eso la regla se apoya en el *type checker* de TypeScript. Una interpolación pasa si:

- es estática en el archivo;
- o su tipo es un literal, una unión de literales, un número o `SqlFragment`.

`SqlFragment` es un tipo marcado que sólo producen cuatro funciones:

- `sql`: una etiqueta de plantilla cuyas partes TypeScript exige que sean fragmentos;
- `sqlIdentifier`: valida el nombre en tiempo de ejecución;
- `sqlJoin`;
- `sqlFragment`: el verificador exige que su argumento sea estático.

### Qué cambió

- [platform/database/sql](../../apps/api/src/platform/database/sql.ts): el tipo y sus cuatro funciones.
- [check-sql-interpolation](../../scripts/check-sql-interpolation.mjs): el verificador, sumado a `lint:boundaries`.
- Tipados como fragmentos:
  - la cola común: nombres con `sqlIdentifier`, `where` y `columns` como fragmentos, y sus llamadores envueltos;
  - los fragmentos de admisión de IA;
  - los ayudantes y las consultas de Inicio, convertidos con un script a la etiqueta `sql`;
  - el plazo académico del seguimiento docente;
  - las selecciones y proyecciones de avisos.
- La constante de espacios en blanco de pendientes usa `sqlFragment(String.raw…)`, y el verificador acepta `String.raw` sin interpolaciones.
- La etiqueta `sql` usa el texto ya interpretado. Se comprobó que ninguna plantilla convertida tuviera barras invertidas.
- La unión de dueños con IA activa cambió de separador, de `\n      UNION ALL ` a ` UNION ALL `: sólo espacios en blanco del SQL.

### Comprobaciones

| Prueba | RED | GREEN |
| --- | --- | --- |
| `sql-interpolation-guard` (nueva): acepta texto estático, uniones de literales, números y fragmentos; rechaza entradas en una consulta y en un fragmento; la API pasa | 106 hallazgos antes de tipar | 3/3 |
| 17 pruebas que usan estos ayudantes o la cola, sin base | — | en verde |

Suites de TASK-005 sobre `main` `ce7c9d0` más el candidato `sha256:bf3eb29abc37e73625c444b11873c4f59d11649b5115a2ac0081140a7944be2a`: `fast` 3318/3318, `owned-db` 979/979 y `wrappers` 20/20.

## TASK-006: B8, B9 y B10

- **[migration-rules](../../tests/migration-rules.test.mjs)**, sin base:
  - las migraciones aplicadas conservan su nombre;
  - los cuatro prefijos repetidos de la historia son una lista congelada y exacta;
  - desde `202611300001`: prefijo único, `snake_case`, y `CHECK` agregados con `NOT VALID` y validados.
  - Una segunda prueba comprueba que las reglas rechazan cada caso.
- **[partial-unique-indexes-database](../../tests/partial-unique-indexes-database.test.mjs):** los ocho índices únicos parciales de una base migrada coinciden con la lista revisada, y `schema.prisma` los nombra en un comentario.
- **`CONCURRENTLY`:** Prisma migra dentro de transacciones, así que queda documentado como práctica en la guía del modelo de datos y no como regla automática.

| Prueba | RED | GREEN |
| --- | --- | --- |
| `migration-rules` | no existía | 2/2 |
| `partial-unique-indexes-database` | no existía | 2/2 |

Suites de TASK-006 sobre `main` `079814e` más el candidato `sha256:1060b2e9f1e944498ac35bf3c6b1f63e9554d32dde12f3da6a353f57ff42c82b`: `fast` 3320/3320, `owned-db` 981/981 y `wrappers` 20/20.

## TASK-007: B4, aula vinculada como columna

- **Fuente de verdad:** el dominio de Estudio escribe el documento, y un disparador `BEFORE INSERT OR UPDATE OF state, linked_classroom_id` deriva la columna en la misma sentencia. No hay doble escritura desde el código ni forma de que diverjan. La clave foránea exige que el aula exista.
- **Migración [202611300002](../../prisma/migrations/202611300002_study_linked_classroom/migration.sql):**
  - agrega la columna;
  - deja en `null` dentro del documento los vínculos mal formados o huérfanos (comparando como texto, sin un *cast* que pueda fallar);
  - llena la columna;
  - agrega la clave foránea con `NOT VALID` y `VALIDATE`, y un índice parcial;
  - reemplaza la verificación de estrategias y su disparador de revocación para que usen la columna.
- **Lectores SQL:** el repositorio de estrategias y la integración de archivos de Estudio leen la columna.

| Prueba | RED | GREEN |
| --- | --- | --- |
| `study-linked-classroom-database` (nueva). Sobre filas escritas con el esquema anterior: el vínculo válido (en mayúsculas) se conserva; el huérfano y el mal formado se limpian; el borrador sin campos no se toca. Después: la columna sigue al documento, una escritura directa se pisa, un aula inexistente da `23503` y un valor mal formado `23514` | sin columna | 1/1 |
| estrategias compartidas, inventario y reglas de migraciones, archivos de Estudio | — | en verde |

La primera corrida de TASK-007 falló en `owned-db` (`foxy-publication-repository`) y en `wrappers` (`wrapper-database`), por el mismo motivo: la comparación de deriva de Prisma veía la clave foránea nueva en la base y no en `schema.prisma`. Se declaró la relación (`StudyFolderLinkedClassroom`, con `map: "study_folders_linked_classroom_fkey"`) y su contraparte en `Classroom`. La prueba de deriva dio 9/9 y se relanzaron las tres suites.

La segunda corrida falló en `owned-db` por `foreign-key-indexes-database` (B6): esa prueba sólo cuenta índices no parciales, y la clave foránea nueva se consulta y la recorren los borrados de aulas. El índice pasó a ser completo y se declaró con `@@index` en `schema.prisma`, para que la comparación de deriva no lo marque. Las tres pruebas afectadas dan verde y se relanzaron las suites.

Suites de TASK-007 sobre `main` `4bdb760` más el candidato `sha256:73553328d33d73056373543c3c693ca803637bb44297642f020381dd626aea43`, que desde esta tarea incluye `prisma/`: `fast` 3320/3320, `owned-db` 982/982 y `wrappers` 20/20.

## TASK-008, primer corte: tipos generados y SQL preparado (B5)

- **[generate-row-types](../../scripts/generate-row-types.mjs):** lee tablas, columnas y enums de una base migrada propia y escribe [rows.generated](../../apps/api/src/platform/database/rows.generated.ts), con 1012 líneas.
  - Las enumeraciones salen como uniones de literales y los nulos como `| null`.
  - `int8` se tipa como `bigint`, `numeric` como `string` y JSON como `unknown`.
- **[static-sql](../../scripts/static-sql.mjs):** extrae del AST las 754 consultas fijas de la API: literales, plantillas de literales y constantes literales del mismo archivo.
- **[sql-prepare-database](../../tests/sql-prepare-database.test.mjs):** prepara cada consulta con parámetros `unknown` contra una base migrada. Excluye las de control de transacción (`BEGIN`, `SAVEPOINT`, `RELEASE`, `SET` y similares). La primera corrida sólo falló en los `SAVEPOINT` y `RELEASE` de Inicio, que no se pueden preparar.

| Prueba | RED | GREEN |
| --- | --- | --- |
| `row-types-database`: el archivo coincide con las migraciones | no existía | 1/1 |
| `sql-prepare-database`: las 754 consultas se preparan, y con `users.first_name` renombrada fallan las que la usan | no existía | 2/2 |

Pendiente en TASK-008: que los repositorios usen los tipos generados, empezando por identidad sin Prisma Client (D5).

### Suites del primer corte de TASK-008

Sobre `main` `c078dfc` más el candidato `sha256:1abb13c6bfe9ced720e3dd86dc10e5a83ceafa384563bf432c3012a077b393ec`: `fast` 3320/3320 y `owned-db` 985/985.

La primera corrida de `wrappers` falló en `p33-identity-http`, en la prueba que simula una caída de la base y espera que `health` vuelva a 200 (dio 503). El corte no toca código que corra: agrega tipos que nadie importa todavía, dos scripts y pruebas. Ese envoltorio, corrido solo dos veces, dio 23/23 las dos veces. El grupo `wrappers` completo, repetido, dio 20/20 con el mismo candidato. Queda anotado como intermitencia de esa prueba: no se ocultó ni se reintentó dentro del grupo.

## TASK-008, segundo corte: identidad sin la API de modelos de Prisma (D5)

- **Puerto de transacción:** pasó de la forma de Prisma (`tx.user.findUnique`, `tx.session.updateMany`, `tx.accountToken.findMany`…) a 13 operaciones de dominio.
  - Los 44 usos de `runtime.ts` se reemplazaron con un script y se revisaron uno por uno.
  - `findUniqueOrThrow` se volvió `sessionById(...)`, que rechaza con un error genérico; el almacén lo sigue traduciendo a `SERVICE_UNAVAILABLE`, como antes.
- **[identity-sql](../../apps/api/src/modules/identity/accounts/infrastructure/identity-sql.ts):** implementa el puerto en SQL.
  - Tipa sus filas con `UsersRow`, `SessionsRow` y `AccountTokensRow` de los tipos generados: una columna renombrada rompe la compilación.
  - Sus 13 consultas pasan por `db.query(...)`, así que también las ven el verificador de interpolación y la prueba de `PREPARE`, que ahora cubre 768 consultas.
- **Persistencia, adaptador y correo:** usan el mismo puerto. El correo saliente inserta su trabajo con SQL en vez de `tx.backgroundJob.create`. No queda ningún `tx.<modelo>.<operación>` en la API.
- **Doble de prueba:** el de `runtime.test.mjs` cambió de forma (REQ-013); sus expectativas, no.

| Prueba | Resultado |
| --- | --- |
| `tsc` en los cuatro builds (API, `p33-mail`, `p33-security`, `p33-outbox`) | en verde |
| `runtime.test.mjs` | 8/8 |
| `sql-prepare-database`, con las 13 consultas de identidad | 2/2 |
| envoltorios de identidad, dentro de `wrappers` | ver suites |

Suites del segundo corte de TASK-008 sobre `main` `f993730` más el candidato `sha256:a88e44738c43f104dbe60d527ecdebe28a1ea461f3933494bbb308de1372e160`: `fast` 3320/3320, `owned-db` 985/985 y `wrappers` 20/20, con todos los envoltorios de identidad.

**Límite de TASK-008.** Los demás módulos siguen tipando sus filas a mano.

- El texto SQL fijo de todos los módulos está cubierto por `PREPARE`: una columna renombrada hace fallar una prueba.
- El uso de esas columnas en TypeScript sólo lo verifica el compilador en identidad.

Adoptar los tipos generados en el resto es un cambio mecánico y grande, sin dependencias. Queda para que el usuario decida si lo quiere.

## TASK-009, primer corte: acceso de aula en classrooms, convertido en Foxy (D1)

- **Primitivas:** `sql.ts` pasó a [sql-fragment](../../src/core/contracts/sql-fragment.ts). `platform/database/sql.ts` la reexporta, así que nadie más cambió de import. La razón: la capa de aplicación de classrooms puede importar `src/core/contracts` y no `platform/`; la de dominio, ninguna de las dos.
- **Constructores:** [access-sql](../../apps/api/src/modules/classrooms/access/application/access-sql.ts) define `taughtBy`, `taughtClassroomExists` y `taughtClassroomRow`, publicados en `classrooms/public.ts`.
  - El dueño, el estado del aula y el bloqueo son explícitos en cada uso.
  - No se unificó ninguna variante: donde una consulta no filtraba aulas archivadas, sigue sin filtrarlas.
- **Cobertura de `PREPARE`:** el extractor perdía toda consulta que interpolara un fragmento importado.
  - Ahora evalúa la etiqueta `sql`, `sqlFragment`, `sqlIdentifier` y los constructores con su implementación real.
  - De paso recuperó una consulta de Estudio que antes no veía: 769 estáticas.
  - La prueba congela además las 147 consultas que no son estáticas.
- **Foxy:** 29 archivos usan los constructores. Se convirtieron con un script y los seis casos de varias líneas se convirtieron a mano. `creation-repository.ts` tenía una constante local llamada `sql`; se renombró a `CREATIONS`.
- **Prueba de identidad del texto:** se tomó el conjunto de las 769 consultas estáticas, con los espacios normalizados, antes y después de convertir Foxy.
  - Son idénticos, salvo un `EXISTS(` que pasó a `EXISTS (` en `creation-repository.ts`.
  - Esto prueba que el corte es mecánico: ninguna consulta cambió de significado.
- **Regla:** [classroom-access-sql-guard](../../tests/classroom-access-sql-guard.test.mjs) congela cuántas veces nombra `teacher_id` cada módulo y fija el texto exacto de los constructores.
  - Con el código anterior, Foxy lo nombraba 70 veces y la prueba fallaba contra la línea base de 18.
  - Las 18 que quedan en Foxy leen `teacher_id` y lo comparan en código, junto con el estado archivado y una segunda aula: publicación (alcances, confirmación, cierre y reserva de archivo), recuperación de visuales y el bloqueo por lotes de la publicación de visuales. Pasarlas a un predicado cambia la forma de la consulta, así que quedan fuera de este corte con la razón escrita en la prueba.
  - Línea base del resto: activities 8, communication 8, files 7, grading 21, home 11, materials 2, participation 6, study 1.

| Prueba | Resultado |
| --- | --- |
| `tsc` en los cuatro builds | en verde |
| `lint:boundaries` (límites, interpolación SQL, frontend) | en verde |
| `classroom-access-sql-guard` | 2/2 |
| conjunto de SQL estático antes y después | idéntico, salvo el espacio de `EXISTS(` |

Suites del primer corte de TASK-009 sobre `main` `2a53ba9` más el candidato `sha256:3a70dd2ffea277908bb95c3a53f9a9f5d8014f17ae81e91f4bd76f7768a34778`: `fast` 3322/3322, `owned-db` 986/986 y `wrappers` 20/20.

**Pendiente de TASK-009:** convertir el resto de los módulos (grading, home, activities, communication, files, participation, materials, study) y bajar su línea base.

## TASK-009, segundo corte: el resto de los módulos (D1)

- **Constructores nuevos:**
  - `teacherOf(aula)` en SQL, para unir con el docente, proyectarlo o compararlo sin decidir el acceso;
  - `isClassroomTeacher(aula, usuario)` en el dominio de classrooms, para las comparaciones en código.
- **Conversión:** con un script, sobre 22 archivos de grading, home, activities, communication, participation, materials y study. A mano:
  - `authorizedRooms` de Home pasó a la etiqueta `sql`, porque ahora interpola fragmentos;
  - la proyección de respuestas del docente en Home;
  - la lectura con bloqueo del aula en materiales.
- **SQL sin cambios:** el conjunto de las 769 consultas estáticas es idéntico al del primer corte.
- **Lo que no se convirtió, con la razón escrita en la prueba (38 usos en total):**
  - **files (7):** classrooms ya depende de files, así que files no puede importar classrooms sin un ciclo de módulos. La regla lo rechazó.
  - **participation (2):** el reparto de notificaciones de un intento. La primera corrida de `fast` falló porque `repository-contracts.test.mjs` fija el hash del texto fuente de ese SQL. No se cambió la expectativa: se revirtió ese archivo. Lo libera D10.
  - **grading (3):** el listado con un bloqueo elegido en ejecución y el dueño de un trabajo de corrección, leído como valor.
  - **activities (3) y communication (5):** tipos de fila y el docente como destinatario de una notificación o dueño de una generación, leído como valor.
  - **foxy (18):** comparaciones en código, ya anotadas en el primer corte.
- **Bajaron a cero:** home, materials y study. Participation pasó de 6 a 2.
- **Prueba que dependía de la fecha (divergencia anotada):** el 2026-12-01 `owned-db` falló en `foxy-turn-cancel-budget.test.mjs`, también sobre `main` limpio.
  - La prueba retrocedía `reserved_at` 25 horas. En las primeras 25 horas de cada mes (hora de Buenos Aires), eso pasa al mes anterior y viola la restricción que ata `period_start` al mes de `reserved_at`.
  - El barrido sólo mira `expires_at`. Se cambió sólo la preparación: `reserved_at` dos segundos atrás y `expires_at` uno. Las expectativas no cambiaron.
  - No afecta al producto: en producción `reserved_at` es siempre la hora de la reserva.

Suites sobre `main` `1ae7d07` más el candidato `sha256:5cd434a321a7331e5d28c722e33c8e09e8d3f0f03f72d092db82d95257739fd8`: `fast` 3322/3322, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-010, primer corte: un solo lector de cuerpo JSON (D3)

- **[json-body](../../apps/api/src/platform/http/json-body.ts):** `readJsonBody(request, policy)` lee con un límite de bytes y rechaza con `JsonBodyError` y un tipo de fallo. Cada host traduce el fallo a su error.
- **Lectores reemplazados (5):** Agenda, Foxy, el host académico, identidad y carpetas de Estudio. Cada política conserva lo de antes:
  - el tipo de contenido aceptado y si se rechaza `Content-Encoding`;
  - el límite: 32 kB, 1 MB, 512 kB, el de identidad y el que pide cada ruta de Estudio;
  - si se exige UTF-8 estricto;
  - el plazo de 10 s, o ninguno en identidad y Estudio;
  - el error de cada fallo;
  - qué hacer con el resto del cuerpo tras un fallo: el host académico lo pausa y el resto lo drena;
  - el recibo de la entrega, que se toma al llegar el último byte;
  - el `{}` de identidad para un cuerpo vacío.
- **Diferencias aceptadas (divergencias anotadas):**
  - Estudio leía con `for await` y comprobaba el tipo de contenido después de leer. Ahora lo comprueba antes y drena el cuerpo. Con un cuerpo enorme y un tipo de contenido incorrecto, la respuesta pasa de 413 a 400. Lo demás no cambia.
  - Identidad no drenaba tras un `aborted` o un error del flujo; ahora sí. No hay respuesta que dependa de eso.
- **Regla:** [json-body-reader](../../tests/json-body-reader.test.mjs) prueba cada fallo del lector. También rechaza que una capa `presentation` o `bootstrap` lea bytes por su cuenta, salvo los dos lectores binarios de subidas. Con el código anterior, listaba cinco lectores de más.

Suites sobre `main` `f78b168` más el candidato `sha256:dcaad69626beaff37013e06faa5dc9c362756fe27dbe87c417a1cde78f864500`: `fast` 3325/3325, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-010, segundo corte: el dominio de Estudio sin prompt ni proveedor (D9)

- **[study-engine](../../apps/api/src/modules/study/generation/application/study-engine.ts):** recibe `executeStudy`, `runStudy`, `generateDevelopmentFeedback` y el puerto `StudyProvider`. El texto se movió sin cambios.
- **`pedagogy.ts`:** es texto de prompt, así que pasó de `src/core/domain/study` a la misma capa de aplicación.
- **El dominio conserva:**
  - las formas;
  - la validación de lo que devuelve el modelo, exportada con nombres propios (`studyText`, `parseStudyPractice`…);
  - el puntaje, la evidencia y el plan de examen;
  - el tipo `StudyDevelopmentFeedback`, que ahora usa el dominio del módulo en lugar de derivarlo de la función.
- **Pruebas:** siete cambiaron sólo su `import` a la nueva ruta. `study-runtime` reemplaza el módulo por su ruta nueva. `architecture-host` sigue prohibiendo que la raíz importe el motor, ahora en su ruta nueva. Ninguna expectativa cambió.
- **Regla:** [core-domain-purity](../../tests/core-domain-purity.test.mjs) rechaza en `src/core/domain` las funciones asíncronas, los puertos `*Provider` y las llamadas a `.generate(`. Con el código anterior marcaba `StudyProvider` y dos funciones asíncronas del motor.
- **Incidente local, sin efecto en el resultado:** al comprobar la regla contra el código anterior, un `git stash` guardó por error el cambio del motor. Se restauró desde ese mismo stash antes de compilar y de correr las suites.

Suites sobre `main` `786248a` más el candidato `sha256:29baba94af4a90d151284b37cfa0a4fd94dc848634e898a2323fbcfb3fd71c55`: `fast` 3326/3326, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-010, tercer corte: piezas compartidas (D14)

- **Adaptador de transacción:** `sqlTransaction(raw)`, en `src/core/contracts/sql.ts`, reemplaza 48 adaptadores escritos a mano.
  - Fueron 47 con un script y uno a mano, en `monthly-budget-runtime`.
  - Como esos adaptadores llamaban a `$queryRawUnsafe` con texto variable, la cuenta congelada de consultas no estáticas bajó de 147 a 100.
- **Objeto plano:** `isRecord`, en `src/core/domain/shared/record.ts`, reemplaza las comprobaciones repetidas: 38 usos en 30 archivos. Las funciones que lanzan un error propio siguen en su módulo; sólo comparten la comprobación.
  - Al estrechar el tipo, tres conversiones `as` de un objeto a un tipo concreto pasaron a `as unknown as`. Leen el mismo valor.
- **Errores con código:** `CodedError` es la base de `AgendaError`, `ClassroomError`, `HomeError`, `StudyError`, `FileError`, `PlanDocumentError`, `MailError` e `InvalidExtractionInput`.
  - Cada clase se conserva, así que `instanceof` sigue distinguiéndolas.
  - El mensaje sigue siendo el código. Las propiedades propias y su orden no cambian: primero `code` y después `name`, `details` o `retryAfter`.
- **Lo que queda, con la razón escrita en la prueba (14 clases que extienden `Error` directamente):**
  - el rechazo de identidad y sus dos espejos, en files y classrooms, que llevan estado HTTP;
  - errores internos: outbox, PDF, el centinela del borrado, el repositorio de Foxy, la configuración y el lector de cuerpo;
  - los errores de cliente y de IA, que llevan detalles de respuesta;
  - `FilePolicyError` e `IdentitySecurityError`.
- **Regla:** [shared-primitives-guard](../../tests/shared-primitives-guard.test.mjs). Con el código anterior encontraba los adaptadores, las comprobaciones repetidas y dos clases fuera de la lista.

Suites sobre `main` `e593bf0` más el candidato `sha256:be47455c65662c4bdd966bef6b1bc4188295b85ec4159979a7ee7d13727087e0`: `fast` 3329/3329, `owned-db` 986/986 y `wrappers` 20/20. La web compila con `tsc --noEmit`.

## TASK-010, cuarto corte: bootstrap sólo compone (D6)

- **Integración Estudio–Agenda:** pasó a `modules/study/reviews/infrastructure/agenda-integration.ts`. Recibe del host la fábrica del repositorio privado de Agenda, tipada con los tipos públicos de Agenda. El host sólo la compone.
- **SQL fuera del host:** las cinco consultas de `study-file-integration.ts` pasaron a funciones con nombre.
  - Las de Estudio están en `modules/study/sources/infrastructure/source-reads.ts`.
  - Las de Archivos (adjuntos listos y archivo de material publicado) están en `modules/files/custody/infrastructure/study-source-reads.ts`.
  - El SQL estático es idéntico al del corte anterior. Con D14, `bootstrap` ya no tiene texto SQL ni llamadas a `$queryRawUnsafe`.
- **Temporizador de Estudio:** pasó a `modules/study/sources/infrastructure/cleanup-loop.ts`, con el mismo orden y los mismos avisos.
  - Al cerrar, el temporizador se detiene antes de cerrar los recordatorios. La prueba de ciclo de vida lo exige y la primera versión lo invertía; se corrigió antes de correr las suites.
- **Rama de fixtures:** `createClassroomsHandler` e `installClassroomsTransport` reciben sólo los servicios agrupados por capacidad.
  - Las 27 pruebas que pasaban un objeto plano lo agrupan con `tests/helpers/academic-http-fixture.mjs`.
  - Sólo cambió cómo cargan el handler; las expectativas, no.
- **Regla:** [bootstrap-composition](../../tests/bootstrap-composition.test.mjs) rechaza texto SQL y llamadas al cliente crudo en `bootstrap`. Congela los ciclos de vida con temporizador que siguen ahí y comprueba que no vuelva la rama de fixtures. Con el código anterior fallaba en las tres.
- **Lo que queda (congelado en la prueba):** los temporizadores del flujo de cuota de IA, la recuperación de Foxy, la purga de identidad y el correo de identidad.

Suites sobre `main` `6a504fd` más el candidato `sha256:183bdfc5a51db3f4f608a944cdba5e9f2da7908881390f5ae387c88aa643abf6`: `fast` 3332/3332, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-011, primer corte: `RequestContext` y los pedidos sin tablas laterales (D7)

- **[request-context](../../src/core/contracts/request-context.ts):** `RequestContext` es el pedido tal como lo recibe la capa de aplicación.
  - La unidad de trabajo sigue autenticándolo dentro de su transacción.
  - Lo que el transporte sabe del pedido viaja en él como campo tipado, con símbolos propios: la hora de recepción de la entrega y la cuenta admitida.
- **Sin `WeakMap` sobre el pedido:**
  - `submission-receipt.ts` guarda la hora en `SUBMISSION_RECEIVED_AT` del propio pedido. La primera captura sigue ganando.
  - `files-host.ts` guarda la cuenta admitida en `ADMITTED_ACCOUNT`.
- **Contrato de rutas académicas:** `AcademicRouteContext.request` pasa a `RequestContext`.
- **Participación:** sus 35 `request: unknown` de la capa de aplicación pasan a `RequestContext`.
- **Regla:** [request-context-guard](../../tests/request-context-guard.test.mjs) congela por módulo los `request: unknown` que quedan en la capa de aplicación y prohíbe que vuelvan los `WeakMap` de esos dos archivos.

Suites sobre `main` `0447886` más el candidato `sha256:e41fa3edaf23b8c66562729b487d93036db69ab65a945c589c0f5494c32e8fe1`: `fast` 3334/3334, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-011, segundo corte: el resto de la API (D7)

- **Barrido:** los 321 `request: unknown` y `req: unknown` que quedaban fuera de Participación pasaron a `RequestContext`, en todas las capas de la API y en los contratos. La cuenta congelada de la regla queda en cero para todos los módulos.
- **Divergencia anotada: un commit para el resto, no uno por módulo.** El plan pedía un commit por módulo, pero tipar la capa de aplicación de un módulo obliga a tipar a quien lo llama, y esos llamadores están en otros módulos (Agenda desde Actividades y Foxy, Archivos desde Foxy y Estudio…). Los commits por módulo no compilaban de a uno. Participación salió sola en el primer corte porque nadie la llama desde otro módulo.
- **Forma del contrato:** `RequestContext` pasó a ser `object` con campos opcionales.
  - Los trabajadores de IA pasan su autorización (`ActivitySourceGrant`, `PlanGrant`) en el lugar del pedido.
  - Las pruebas pasan dobles como `{ owner }`.
  - Un tipo con `headers` obligatorio los rechazaba. El contrato sigue rechazando primitivos y `undefined`, y nombra los campos que la API lee.
- **Ajustes de tipo:** las unidades de trabajo de Agenda y Home tipan su `run`, y `approved-plan-reader` declara que su autorización devuelve un `RequestContext`.
- **Pruebas:** cuatro llamadas en dos pruebas de Estudio pasan su doble con `as object`. Las expectativas no cambiaron.
- **Lo que queda:** los puertos de unidad de trabajo de `src/core/domain/agenda` y `src/core/domain/home` conservan `request: unknown`, porque el dominio no importa contratos.

Suites sobre `main` `5b01db5` más el candidato `sha256:f9678844db4b899dddb716fe6202026cb539bb03359b017374b00e6fc2318fdd`: `fast` 3334/3334, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-012, primer corte: complejidad acotada (D8)

- **Medida:** [complexity](../../scripts/complexity.mjs) cuenta la complejidad ciclomática de cada función sobre el AST: uno, más cada `if`, `?:`, `case`, bucle, `catch`, `&&`, `||` y `??`.
  - Reproduce los números de la auditoría: 162 funciones con 15 o más, 30 con 30 o más, y `runStudy` en 100.
- **`runStudy`:** partido por fase, en el orden de siempre.
  - Las fases son forma de la entrada, fuentes, prompt de sistema, prompt, llamada al proveedor y respuesta.
  - Las partes miden 20, 25, 10, 15, 30 y 5.
  - El texto de cada bloque se movió sin cambios.
  - Hay un solo reordenamiento: el prompt de sistema se arma después de validar la evidencia. Es texto puro y no lanza errores, así que el orden de los errores no cambia.
- **`foxyRoute`:** ya había quedado partido en el corte de transporte de D3. Ninguna de sus partes pasa de 13.
- **Máquina de estados de la carpeta:** pasó a [folder-status](../../apps/api/src/modules/study/domain/folder-status.ts). Antes estaba repartida en siete lugares de `service.ts` y `commands.ts`. Cubre:
  - el estado inicial;
  - el cambio por `PATCH`;
  - los comandos aceptados mientras la carpeta está archivada;
  - el estado que deja cada comando;
  - escritura e importación del plan.
  - Los errores y su orden no cambian.
- **Regla:** [complexity-guard](../../tests/complexity-guard.test.mjs) congela en [complexity-baseline](../../scripts/complexity-baseline.json) las 26 funciones que quedan por encima de 30. Además fija las transiciones de la carpeta.

Suites sobre `main` `17ed3d8` más el candidato `sha256:41b7e998ed4fef071891575275906cb48dc0d552941e47bb6b1e7bf049ce2e0c`: `fast` 3337/3337, `owned-db` 986/986 y `wrappers` 20/20.

## TASK-012, segundo corte: pruebas dentro de los límites (D10)

- **Importaciones del build:** de las 16 pruebas de módulo que importaban `.build/`, 14 importan ahora el código fuente. Fueron 642 especificadores: 641 reescritos con un script y uno a mano (el cliente de Prisma generado); la ruta de cada uno se comprobó contra un archivo existente.
- **Excepción (divergencia anotada):** `foxy-storage-startup-close` y `foxy-provider-composition` arrancan la aplicación Nest. Sus decoradores no los compila el soporte de tipos de Node.
  - La primera prueba con código fuente falló con `SyntaxError`.
  - La segunda reemplaza módulos del build para interceptar la composición, así que debe seguir entera sobre el build. Se revirtieron.
- **Regla:** [test-boundaries](../../scripts/test-boundaries.mjs) lee los especificadores de las pruebas de cada módulo: importaciones estáticas y dinámicas, y `new URL`. Marca dos cosas: el build compilado y los archivos privados de otro módulo.
  - [test-boundaries-guard](../../tests/test-boundaries-guard.test.mjs) congela los 238 cruces de hoy, en 34 archivos, en [test-boundaries-baseline](../../scripts/test-boundaries-baseline.json). La cuenta sólo puede bajar.
  - Exige que sólo esas dos pruebas importen el build.
- **Fuera del alcance:** `tests/` de raíz no es prueba de módulo. Sus importaciones del build siguen como están; la auditoría contaba las 16 de los módulos.
- **Pruebas:** las 14 convertidas pasan solas sobre el código fuente. Las expectativas no cambiaron.

Suites sobre `main` `2a759d0` más el candidato `sha256:683beecfb25faeba4a21464de6e9d84c81df53dbc3c8f5d01cd85be96ba75477`: `fast` 3339/3339, `owned-db` 986/986 y `wrappers` 20/20.

## Cierre del plan

Las doce tareas del [tablero](../../odd/tasks/audit-closure.md) están en `main`, cada corte con `fast`, `owned-db` y `wrappers` en verde sobre el candidato exacto. No hubo despliegue.

**Pendiente del usuario y límites que se mantienen:**

- **Borrado de cuenta:** está implementado detrás de `ACCOUNT_DELETION_ENABLED`, apagada, hasta la revisión legal. No hay capturas reales de su pantalla.
- **Migraciones nuevas:** `202611300001_account_deletion` y `202611300002_study_linked_classroom` llegan al entorno local del usuario sólo cuando él corre `local:up`.
- **Líneas base congeladas que sólo pueden bajar:**
  - acceso de aula: 38 usos de `teacher_id` fuera de classrooms;
  - complejidad: 26 funciones por encima de 30;
  - cruces de las pruebas de módulo: 238, en 34 archivos;
  - errores que extienden `Error` directamente: 14;
  - consultas no estáticas: 100;
  - ciclos de vida con temporizador en `bootstrap`: 4.
- **Tipos de fila generados:** sólo los usa identidad. El SQL fijo de todos los módulos está cubierto por `PREPARE`.
- **`tests/` de raíz:** sigue importando el build compilado. D10 cubría las pruebas de módulo.
- **Puertos de dominio:** los de unidad de trabajo de `src/core/domain` conservan `request: unknown`.

**Primer paso pendiente:** que el usuario corra `npm run local:up` para aplicar las migraciones en su entorno y que decida cuándo hacer la revisión legal del borrado de cuenta.

**Enlace corregido después del cierre.** `npm run docs:check` encontró un enlace roto en `docs/engineering/study/README.md`: apuntaba a la ruta vieja de la integración con Agenda, movida en D6. Se corrigió en un commit sólo de documentación. `docs:check` quedó con 0 problemas en 1370 enlaces. El código no cambió, así que siguen valiendo las suites del corte D10.
