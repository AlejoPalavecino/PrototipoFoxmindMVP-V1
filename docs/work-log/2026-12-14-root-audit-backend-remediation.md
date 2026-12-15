# Remediación de la auditoría de backend y base (issue #166)

Coordinador /root, desde el 2026-12-14. El trabajo va en el worktree `../FoxMind-audit`, para no tocar `main` en el checkout principal, donde trabaja otra sesión. Base: `origin/main` en `4a8e7317`, que ya incluye la parte de código del bloque 1 ([registro](2026-12-14-root-audit-security-hardening.md)). Tablero: [audit-backend-remediation](../../odd/tasks/audit-backend-remediation.md). Issue: #166.

Pedido del usuario: completar los cinco bloques de la [auditoría](2026-12-13-root-backend-database-audit.md) con PRs encadenadas de unas 400 líneas de autoría, asignadas a una issue, e integrarlas en `main`. Aceptó las recomendaciones en las decisiones abiertas; están en `AGENTS.md` y en la issue.

## PRs

| PR | Rama | Base | Contenido | Estado |
| --- | --- | --- | --- | --- |
| 1a | `claude/audit-b1-tls-correo` | `main` | NC5, NC6, NC2 y autorización | #167 integrada en main |
| 1b | `claude/audit-b1-reserva-vencida` | 1a | NS2 | #168 integrada en main |
| 2 | `claude/audit-b2-borrado-cuenta` | 1b | NB4 | #176 integrada en main |
| 3a | `claude/audit-b3a-claves-aula` | 2 | NB1 y NB2 | #186 integrada en main |
| 3b | `claude/audit-b3b-indices-invariantes` | 3a | NB3 y NB6 | #194 integrada en main |
| 4a | `claude/audit-b4a-sobre-error` | 3b | P1 | #195 integrada en main |
| 4b | `claude/audit-b4b-catalogo-saldo` | 4a | P2 y P3 | #196 integrada en main |
| 4c | `claude/audit-b4c-paginacion` | 4b | P4: `Page<T>` y cursores firmados | #197 integrada en main |
| 4c2 | `claude/audit-b4c2-limite-listas` | 4c | P4: `?limit&cursor` en aulas y actividades | #198 integrada en main |
| 4d | `claude/audit-b4d-dto-estudio` | 4c2 | P5: DTO de Estudio compartidos | #199 integrada en main |
| 5a | `claude/audit-b5a-membresia` | 4d | ND1: pertenencia vigente del estudiante | #200 integrada en main |
| 5b | `claude/audit-b5b-custodia` | 5a | ND3: texto de documentos y adjuntos de chat | #201 integrada en main |
| 5b2 | `claude/audit-b5b2-lectores` | 5b | ND3: lectores y recursos de Foxy | #202 integrada en main |
| 5c | `claude/audit-b5c-manifiesto-rutas` | 5b2 | P6: manifiesto de rutas y paridad con los proxies | #203 integrada en main |
| 5d | `claude/audit-b5d-guardas` | 5c | P7: guardas propias como criterio | #204 integrada en main |

## PR 1a · Correo, HSTS y guía de cifrado

- **NC5.** Cambia el diseño respecto de la issue. La API ya habla SMTP sólo con `127.0.0.1`, con un socket propio que se puede cancelar. Sumarle un host remoto con TLS obligaría a meter credenciales de un proveedor en la API y a rehacer ese socket. Por eso se queda así, y el TLS verificado pasa a ser requisito del relay local, en la [guía de cifrado en un despliegue](../engineering/deployment-encryption.md). La prueba `mail-loopback-relay` fija que ninguno de los dos emisores lea un host del entorno. Como la propiedad ya se cumplía, esa prueba no tiene RED: es una guarda contra regresiones.
- **NC6.** `next.config.mjs` manda HSTS en todas las rutas cuando compila en producción. Fuera de producción conserva la condición `x-forwarded-proto: https`. RED: la prueba de producción encontró la condición puesta.
- **NC2.** La guía de despliegue exige cifrado de volumen para la base, el bucket y los backups, y descarta el cifrado por columna.

## PR 1b · Exposición de reservas vencidas (NS2)

- **Decisión.** Lo recomendado en la issue era cobrarle al usuario la reserva vencida. Al leer la [guía de IA](../engineering/ai/README.md) apareció la regla vigente: una reserva que vence porque el proceso se cayó o no llegó la medición le devuelve el saldo al usuario, y el costo lo absorbe FoxMind. Las pruebas de carrera y de conciliación fijan esa regla. Se le planteó el conflicto al usuario, que eligió conservarla (2026-12-14).
- **Cambio.** La migración aditiva `202612140001_ai_expired_exposure` suma `expired_operations` y `expired_exposure_microusd` a `ai_monthly_integrity_checks`. El control diario cuenta los movimientos `EXPIRED` de las últimas 24 horas y la API los avisa en el registro. Se regeneraron los tipos de filas.
- **Pruebas.** RED en `ai-expired-exposure-database`: el saldo y las discrepancias estaban bien, pero faltaba el campo. Después, GREEN junto con `ai-monthly-budget-database`, `ai-quota-completion-race` (con los flags del CI) y `row-types-database`, sobre una base propia en Docker.
- **Corrección.** La PR 1b no sumaba la migración a `tests/helpers/migration-inventory.mjs`, y la suite rápida lo detectó al correr el bloque 2. Se agregó en la 1b, y la suite rápida pasó 3809 de 3809.

## PR 2 · Texto libre en el borrado de cuenta (NB4)

- **Visuales de Foxy.** La migración `202612140002_account_erasure_free_text` reemplaza `guard_foxy_visual_job`. Además de lo que ya permitía, acepta una única escritura nueva: `prompt`, `selection` y `snapshot` juntos a `[eliminado]`, `{}` y `{}`. El resto de la fila sigue inmutable y el `DELETE`, prohibido. La fila se conserva porque es el recibo del gasto que el usuario decidió conservar el 2026-11-29. El paso de Foxy del borrado hace esa escritura.
- **Recibos de lotes.** El paso de aulas borra los recibos de las aulas que invitaron al correo, antes de anonimizar las invitaciones. Una regla de retención nueva los borra a los 7 días, que es menos que los 14 días de gracia.
- **Pruebas.** RED en `account-erasure-free-text-database`: el texto de la visual seguía, y las tres guardas negativas ya se cumplían. GREEN con los flags del CI, junto con `account-erasure-database`, `data-retention-database` (que además verifica que ninguna tabla de la retención tenga disparadores de `DELETE`), `foxy-conversation-retention-database`, `sql-prepare-database` y `row-types-database`.
- **Fallo propio corregido.** La primera versión de la prueba volvía a correr el paso de Foxy sobre conversaciones ya borradas, y su disparador lo rechaza. En el flujo real cada paso corre una vez por cuenta, así que se quitó esa segunda llamada.

## PR 3a · Claves por aula (NB1 y NB2)

- **Publicaciones de Foxy.** La migración `202612140003_classroom_scoped_references` agrega claves compuestas `(material_id, classroom_id)` y `(file_id, classroom_id)`. Se suman a las de una columna que ya existían y se crean con `NOT VALID` y `VALIDATE`.
- **Unidad y tema, sin clave.** El primer intento usó claves compuestas también para la unidad y el tema, y rompió `foxy-publication-repository`: una publicación no debe impedir que se retire un tema o una unidad sin otro uso. Por eso esas dos referencias siguen siendo blandas. Un disparador `foxy_publication_plan_scope` las verifica contra el aula al escribirlas, y un retiro posterior deja la referencia como antes.
- **Informes de análisis.** `student_ai_reports` y `teacher_writing_reports` referencian la inscripción por `(enrollment_id, classroom_id)`. El de escritura docente también referencia el período por `(membership_period_id, enrollment_id, classroom_id)`, con un índice único nuevo en `membership_periods`.
- **Esquema de Prisma.** Lleva las relaciones nuevas, sin reformatear el archivo, y la prueba de deriva sale limpia. Las dos claves nuevas de `teacher_writing_reports` entran en la lista revisada de claves sin índice, porque nadie consulta por esas columnas y sus padres no se borran.
- **Pruebas.**
  - `classroom-scoped-keys-database`: RED antes de la migración, porque faltaba la clave de la unidad del primer diseño. GREEN después: las claves están validadas, y un informe con la inscripción de un aula y el id de otra se rechaza con 23503.
  - `foxy-publication-repository`: suma un caso, y la unidad o el tema de otra aula se rechazan al escribir.
  - El caso que mueve una publicación a otra aula ahora limpia también la unidad y el tema.
  - Con los flags del CI, 213 de 214 en las pruebas con base de publicaciones, informes, índices, borrado, PREPARE, tipos de filas y retención. El que faltaba es `tests/database.test.mjs`, que exige su envoltorio: con `node scripts/test-database.mjs`, 38 de 38. Suite rápida: 3809 de 3809. `docs:check`: 0 problemas.
- **Nombre de la migración.** Pasó a llamarse `202612140003_classroom_scoped_references`. Con «keys» en el nombre, gitleaks (regla `generic-api-key`) tomaba la línea siguiente del inventario de migraciones como el valor de una clave: un falso positivo que apareció en la 3b. Se renombró en vez de sumar una excepción al escáner de secretos. La migración no estaba aplicada fuera de las bases de prueba.

## PR 3b · Índices e invariantes (NB3 y NB6)

- **Índices (NB3).** La migración `202612140004_integrity_invariants` indexa las cinco claves hijas que el borrado de la purga de Foxy revisa en cada fila: publicaciones y pedidos de un recurso, pedidos y visuales de una conversación, y vínculos de un adjunto. En `foreign-key-indexes-database` pasan de la lista revisada sin índice a la de indexadas. El esquema de Prisma declara los índices, y los tipos de filas regenerados no cambian.
- **Invariantes (NB6).** Cuatro restricciones, con `NOT VALID` y `VALIDATE`:
  - una respuesta del muro no se contesta a sí misma;
  - una publicación fijada no está retirada (el retiro ya desfija);
  - los días elegidos de la agenda no se repiten, con una función inmutable que cuenta los distintos;
  - una actividad publicada con rúbrica tiene rúbrica. Es la misma regla que aplica el dominio al publicar, así que los borradores y las retiradas no se tocan.
- **Pruebas.** `integrity-invariants-database` dio RED sin la migración, porque las restricciones no existían. Con la migración da GREEN. Cada rechazo tiene que venir de la restricción nueva, por nombre, y no de una regla anterior que rechace la misma escritura.
- **Verificación local de la 3b.** Grupo owned-db completo: 1008 de 1008. `node scripts/test-database.mjs`: 38 de 38. Suite rápida: 3809 de 3809. `docs:check`: 0 problemas.
- **Riesgos revisados.** `evaluation_rubric` no admite nulo, así que la restricción no tiene el hueco de `jsonb_array_length(NULL)`. La función de días es ejecutable por cualquier rol, porque EXECUTE es de PUBLIC por defecto y el rol de la aplicación no lo revoca. El dominio ya rechaza días repetidos (exige orden creciente) y fijar una publicación retirada (CONFLICT), así que ninguna petición válida pasa a fallar.

## PR 4a · Sobre de error único (P1)

- **Un solo punto.** `sendJson`, en `platform/http/json-response.ts`, normaliza todo cuerpo con `error.code`:
  - forma `{ error: { code, requestId, details? } }`;
  - `requestId` sale del encabezado `X-Request-Id`; si el host no lo puso, se genera y se escribe, así que todos los transportes lo mandan en sus errores;
  - los demás campos del error pasan a `details`, y `quota` queda además en `error.quota` durante una versión;
  - los cuerpos que no son de error no cambian.
- **Por qué ahí.** Los errores salen de varios lados: `json` directo, resultados de ruta en Agenda, Foxy y actividades, `studyJson` y el `send` de Inicio. Todos terminan en `sendJson`, así que un ayudante por llamada se habría salteado alguno.
- **La web no cambia.** El transporte web ya reenvía el cuerpo y `X-Request-Id` de la API. Sus errores propios ya tenían la forma `{ code, requestId }`.
- **Sin cambios de códigos ni estados** (P2 pide «sin renombrar»). `VALIDATION_ERROR` 422 y el 404 con `INVALID_INPUT` de una ruta desconocida de aulas quedan como están.
- **Pruebas.** La unidad nueva de `json-response` dio RED y después GREEN. La caracterización de errores (29 cuerpos) y `agenda-client-http` ahora exigen que `requestId` coincida con el encabezado. El primer intento rompía las respuestas falsas de las pruebas que no tienen `getHeader`, así que la lectura del encabezado quedó defensiva.
- **Otras pruebas actualizadas, por la misma diferencia:** `agenda-http`, `classroom-query-forwarding`, `foxmind-3d-http`, `foxy-exact-attachment-transport`, `study-ai-execution`, `study-upload-deadline`, `study-image-database`, `home-order` y `classroom-attempt-api-database`. Además, la guarda de primitivas compartidas obligó a usar `isRecord`.
- **Verificación local.** Suite rápida: 3810 de 3810. owned-db: 1008 de 1008. `database.test.mjs`: 38 de 38.
- **Fallo previo en wrappers.** `backend.test.mjs` · «compiled CLI starts on loopback» vence a los 4 s en esta máquina, y falla igual sobre la base 3b sin la 4a. En el CI de la 3b pasó. El runner se corta en ese wrapper, así que el resto de los wrappers lo cubre el `full-suite` de la rama.

## PR 4b · Catálogo de códigos y saldo agotado (P2 y P3)

- **Catálogo (P2).** `src/core/contracts/api-errors.ts` reúne los 44 códigos públicos y su estado. Es la unión de las tablas de los ocho hosts, que ya coincidían, más `METHOD_NOT_ALLOWED`, que aulas escribe directo. No se renombró nada. `tests/api-error-catalog.test.mjs` recorre cada tabla y falla si un código falta en el catálogo o su estado difiere. Excepción conservada: aulas responde `INVALID_INPUT` con 404 y con 405 a una ruta o un método desconocidos.
- **Códigos internos fuera del catálogo.** `CANCELLED`, `NOT_CURRENT` e `INVALID_AI_OUTPUT`, entre otros, son estados de trabajos o fallas del proveedor que ningún host publica tal cual.
- **429 de Foxy (P3).** Ahora reenvía la cuota del rechazo validada, igual que Estudio, y el sobre de la 4a la copia a `details.quota`. La prueba fue RED sin el cambio.
- **FAILED de corrección y de lectura (P3).** Traen `quota: { availableMicrousd, renewsAt }`. Es una forma propia, `AiMonthlyQuotaExhausted`, porque antes de correr no se sabe cuánto costaría el trabajo y no se inventa un monto. Los puertos pasan de `boolean` al saldo agotado o `null`.
- **Web.** «Corregir con Foxy» y la lectura del estudiante suman «Se renueva el …» sólo con una cuota válida. Estudio lee la cuota con `apiErrorDetails`, primero de `details`.
- **Contrato vivo.** `odd/tasks/grading-ai-issue-2.md` se actualiza sin retirarlo ni renombrarlo.
- **Fuera de alcance.** Los FAILED guardados de antes y los que deja el trabajador no traen cuota.
- **Verificación local.** Suite rápida: 3815 de 3815. owned-db: 1008 de 1008. Límites: sin excepciones. `docs:check`: 0 problemas. Tablero: 9 tareas válidas.
- **Después de abrir la PR.** `student-ai-integration` pasó 9 de 9 con base real. Además se revisó que `quota` llegue al navegador: el host, el proxy y el cliente no rearman el objeto. El `full-suite` 49436609868 de la 4a pasó entero, wrappers incluidos. El fallo local del CLI era de esta máquina.

## PR 4c · `Page<T>` y cursores firmados (P4, primera parte)

- **Decisión sobre la clave:** el firmador `pageCursors` usa un HMAC de `AUTH_ABUSE_HMAC_KEY` con la etiqueta `foxmind.page-cursor.v1`. La clave queda dentro de su clausura: la prueba S4 de `p33-identity-security` exige que la configuración no exponga ningún `Buffer`, y la primera versión, que exponía `pageCursorKey`, la hizo fallar en la suite rápida.
  - La configuración de identidad siempre está, a diferencia de `CLASSROOMS_SIGNING_KEY`, que falta si las aulas están apagadas.
  - No suma una variable nueva.
  - La etiqueta separa su uso del de la clave de abuso, que nunca sale del proceso.
- **Inicio:** deja su HMAC propio con clave aleatoria por proceso y firma con `pageCursors` y `home-cursor-v1:`.
  - Antes, un cursor no servía después de un reinicio ni en otra instancia; ahora sí.
  - El firmador viaja por la unidad de trabajo y el puerto de lectura. Sin él, por ejemplo en las pruebas que arman Inicio directo, se usa uno con clave del proceso, como antes.
- **Agenda:** el cursor, que era JSON en base64 sin firma, pasa a firmarse con `agenda-cursor-v1:`.
  - El servicio recibe un codificador (`AgendaCursorCodec`) que inyecta el arranque. La capa de aplicación no importa `platform`.
  - El codificador sin firma queda sólo para los servicios armados sin configuración.
- **Riesgo aceptado:** un cursor de Agenda emitido antes del cambio responde `INVALID_INPUT`. La web pide todas las páginas en una sola carga (`useAgenda`), así que el caso se limita a un despliegue en medio de una carga, que se resuelve recargando.
- **`Page<T>`** está en `src/core/domain/shared/page.ts`, con reexportación en `src/core/contracts/page.ts`. `AgendaPage` y la variante lista de `HomePage` lo usan sin cambiar la forma de cable.
- **Prueba nueva `tests/audit-page-cursors.test.mjs`:**
  - el firmador es estable para una configuración, distinto entre configuraciones, no mezcla espacios de nombres y no expone su clave;
  - un cursor de Inicio lo lee otro proceso con la misma clave, y no lo lee la clave del proceso, otra clave, otra persona ni un cuerpo editado;
  - Agenda pagina con cursor firmado y rechaza uno sin firma, de otra clave o de otra persona.
- **Verificación local:**
  - suite rápida 3818/3818 (incluye `p33-identity-security`, recompilada con `tsconfig.p33-security.json`);
  - owned-db 1008/1008. Una corrida intermedia se cortó porque falló el contenedor Docker de `foxy-private-asset-files`, sin relación con el cambio; la repetición pasó entera;
  - límites, `docs:check` y tablero en verde.
- **CI de la 4b:** `full-suite` (run 49445624776) falló una vez en owned-db: `foxy-visual-publication-journey` (DIAGRAM) quedó en `PROCESSING` tras 4,5 s. La 4b no toca visuales; al relanzar el trabajo pasó.
- **Siguiente parte:** `?limit&cursor` en actividades y aulas.

## PR 4c2 · `?limit&cursor` en aulas y actividades (P4, segunda parte)

- **Contrato:** `GET /classrooms` y `GET /classrooms/:id/activities` aceptan `limit` (1 a 50, 50 por defecto) y `cursor`, opcionales.
  - Sin parámetros, la respuesta es la de siempre, byte por byte: ni la web ni los demás consumidores cambian.
  - Con parámetros, se suma `nextCursor`. Cualquier otro parámetro, uno repetido o un límite fuera de rango responde `INVALID_INPUT` en la API, antes del servicio.
- **Consulta:** la misma de antes, con la posición `(created_at, id)` y `LIMIT`. Sin página, ambos parámetros van nulos, y `LIMIT NULL` lee todo. El orden `created_at DESC, id` ya tenía un desempate único.
- **Cursor:**
  - guarda la persona, el aula y el rol (en actividades), más el instante con microsegundos y el id;
  - se firma con la clave de aulas en `classrooms-cursor-v1:` y `activities-cursor-v1:`;
  - otra persona, otro rol, un cuerpo editado o uno sin firma responden `INVALID_INPUT`.
- **Aulas:** se pagina la lista combinada y cada página se reparte en `teach` y `study`, como siempre.
- **Pruebas:**
  - `tests/audit-list-pages-database.test.mjs` (owned-db): tres aulas y tres actividades con el mismo instante, de modo que sólo el id desempata; las páginas juntas son la lista completa y en el mismo orden; se rechazan los cursores ajenos o editados;
  - `classroom-query-forwarding`: los parámetros inválidos de las dos listas se rechazan antes del servicio, y la API le pasa la página al servicio sólo si hay parámetros;
  - `classroom-list-student-count`, `classrooms-persistence` y `backend-authoring-repository` actualizan el SQL fijado: la condición de acceso va entre paréntesis, se lee `page_stamp` y los parámetros nuevos van nulos sin página.
- **Clave perezosa:** los codificadores leen `signingKey` con el primer cursor. Al leerla en la composición, `backend-academic-runtime`, que arma el runtime sin clave, falló en la suite rápida.
- **Verificación local:** fast 3819/3819, owned-db 1010/1010 (incluye la prueba nueva), límites y `docs:check` en verde. La primera corrida con base falló porque Docker Desktop no estaba levantado tras un reinicio.
- **CI de la 4c:** `full-suite` 49464668730 en verde, owned-db y wrappers incluidos.
- **Siguiente parte:** 4d, los DTO de Estudio.

## PR 4d · DTO de Estudio compartidos (P5)

- **Traslado:** `apps/web/src/features/study/model/study-contracts.ts` pasa a `src/core/contracts/study.ts` con `git mv`, sin cambiar los tipos. Sólo se ajustan dos rutas relativas.
- **Web:** el archivo viejo queda como `export type *` del nuevo, así sus 63 importadores no cambian. Las tres pruebas que leían su texto leen ahora el contrato.
- **API:** `study/application/contracts.ts` exige en compilación que `StudyFolder` y `StudyFolderSummary` de la API, más `progressShared` del listado, cumplan los DTO compartidos. La API puede mandar campos de más.
  - Comprobación: con un campo obligatorio falso en el DTO, `tsc -p apps/api` falla en las dos líneas; sin él, compila.
- **Límites:** el contrato importa sólo `src/core/contracts` y `src/core/domain`; la capa de aplicación de la API importa el contrato, no `platform`.
- **Verificación local:** `tsc` de la API y de la web, límites, `docs:check` y fast 3819/3819. Sólo cambian tipos, que no existen en ejecución; owned-db queda para el `full-suite` del CI.

## PR 5a · Pertenencia vigente del estudiante (ND1)

- **Fragmentos:** `currentPeriodJoin`, `currentEnrollment` y `studiedClassroomExists` en `classrooms/access/application/access-sql.ts`, junto a los del docente (D1). `scripts/static-sql.mjs` los evalúa con su implementación real.
- **Conversión:** communication, home, study, grading y participation usan los fragmentos. Las menciones de `membership_periods` fuera de classrooms bajan de 34 a 11.
- **Lo que queda:** files (2), porque importar classrooms formaría un ciclo; home (2), la invitación que mira a quien era miembro al emitirse y el aviso de miembros que lee el período; participation (3), el conteo de todos los períodos, el bloqueo que también bloquea el período y el período leído por inscripción; study (4): la lectura une el período guardado en el compartido por su id, y la escritura busca el período vigente junto con su aula y lo bloquea (`FOR SHARE OF c,p`) para guardarlo.
- **Guarda:** `tests/classroom-membership-sql-guard.test.mjs` congela esas cuentas y el SQL exacto de los tres fragmentos. Con las copias de antes, la guarda falla por 23 menciones de más.
- **Mismo SQL:** comparé todo el SQL estático de la API antes y después con `staticSqlReport`: 803 consultas estáticas y 100 dinámicas en los dos lados. Cambian 6: cuatro por el espacio de `EXISTS (` y dos porque `m.ended_at IS NULL` pasa del `WHERE` al `ON` de un `JOIN` interno, que filtra igual. Las tres consultas fijadas en `home/notifications/infrastructure/repository.test.ts` cambian de la misma forma.
- **Huellas de SQL revisado:** se recalcularon las de `progress`, `activity-eligibility`, `activity-events`, `activity-participation` y `activity-history` en las dos pruebas de contratos de repositorio y en `tests/grading-participation-modules.test.mjs`.
- **Verificación local:** `tsc` de la API, límites, fast 3821/3821 y owned-db 1010/1010, que prepara el SQL estático contra una base migrada.

## PR 5b · Texto de documentos y adjuntos de chat (ND3, primera parte)

- **Diseño:** la issue proponía capacidades nuevas. El primer intento las creó y `check-boundaries` lo rechazó con 11 violaciones de «capability private API»: una capacidad no puede importar la infraestructura de otra, y custody, el texto de documentos y los adjuntos se usan entre sí. Por eso la división va en subcarpetas de `custody/infrastructure`, como ya decía la guía de archivos.
- **Traslado:** 18 archivos, sólo con `git mv`:
  - `document-text/`: `docx-*`, `pptx-text`, `legacy-office`, `pdf-inflate-guard`, `content`, `content-worker`, `activity-document`, `activity-document-worker`, `plan-document-worker` y sus pruebas;
  - `chat-attachments/`: `chat-attachment-repository`, `chat-attachment-service` y sus pruebas.
- **Referencias:** 93 líneas en imports, rutas de workers por `new URL`, simulaciones de módulos, scripts, el workflow de CI, las líneas base de complejidad y de límites de pruebas, los inventarios de la suite y los enlaces de la documentación vigente. En los registros históricos sólo se corrigió un enlace que `docs:check` daba por roto.
- **Sólo se mueven archivos:** cada par es idéntico al original salvo los especificadores relativos, y git detecta los 18 como renombres.
- **Verificación local:** con `.build` borrado, `tsc` de la API, límites, `docs:check`, fast 3821/3821, owned-db 1010/1010 y wrappers en verde. La primera corrida rápida detectó un template `../${file}` que el script de traslado había reescrito mal; se corrigió a mano.

## PR 5b2 · Lectores y recursos de Foxy (ND3, segunda parte)

- **Traslado:** 23 archivos, sólo con `git mv`:
  - `readers/`: los diez lectores que consumen Foxy, corrección, actividades y Estudio, y sus pruebas;
  - `foxy-assets/`: los recursos privados de Foxy, el inspector de imágenes con su worker y los archivos de publicación, y sus pruebas.
- **Lo que queda en la raíz:** `access`, `attachment-custody`, `cleanup`, `cleanup-worker`, `configuration`, `promotion`, `scanner`, `service`, `storage` y `store`, con sus tres pruebas.
- **Sólo se mueven archivos:** los 23 pares son idénticos salvo las rutas relativas, y git los detecta como renombres.
- **Referencias:** las de la 5b, más la lista de la porción 06 de `tests/issue2-ci-workflow.test.mjs`, que arma la ruta de los lectores de corrección con un template; la encontró la suite rápida.
- **Verificación local:** con `.build` borrado, `tsc`, límites, `docs:check`, fast 3821/3821, owned-db 1010/1010 y wrappers en verde.

## PR 5c · Manifiesto de rutas (P6)

- **Manifiesto:** `src/core/contracts/api-routes.ts` lista, por proxy, cada ruta bajo `/api/v1` y sus métodos. Los parámetros van tipados (`{id}`, `{date}`, `{notification}`, `{index}`, `{citation}`), y cada alternativa de una regex, como `(apply|discard)`, es una entrada aparte.
- **Prueba de paridad:** `tests/api-routes-parity.test.mjs` levanta cada proxy con una API sintética.
  - Hacia adelante, pide cada ruta con los cinco métodos: los del manifiesto pasan y los demás dan 405.
  - Hacia atrás, prueba con GET, bajo cada ruta y cada padre, cada palabra de ruta del manifiesto y del código del proxy; lo que el manifiesto no lista da 404, o 400 si el proxy ni siquiera toma esa ruta.
  - Los pedidos van sin cuerpo: con un método no permitido, el proxy contesta 405 y cierra la conexión sin leerlo.
- **Mutaciones que la ponen en rojo:** quitar `/agenda/upcoming` del manifiesto, quitar `grading-ai/{id}/discard`, sumar GET a `/agenda/open` en el proxy de agenda y sumar `/{id}/members/{id}/history` al de aulas.
- **Fuera de alcance:** la auditoría también proponía que los proxies leyeran el manifiesto y generar el OpenAPI desde ahí. La issue #166 pidió el manifiesto y la paridad con los proxies. Reescribir los proxies cambiaría el orden de sus respuestas, que fijan las pruebas y las decisiones de F2, y `docs/api/accounts-sessions.openapi.json` es un contrato vigente. La prueba tampoco prueba que la API sirva cada ruta, porque la API las decide en código.
- **Límite de la prueba:** una ruta nueva con una palabra que no aparece en ningún lado no se detecta.
- **Verificación local:** la prueba pasa 9 de 9 en unos 13 s; `tsc` de la API, que incluye el manifiesto, y límites en verde.

## PR 5d · Guardas propias como criterio (P7)

- **Decisión:** se sigue validando con las guardas de cada dominio, sin librería de esquemas, como aceptó el usuario en la issue #166.
- **Documentación:** `architecture.md` describe dónde viven las guardas, el criterio para escribir una nueva y por qué no se suma una librería.
- **Guarda:** `tests/input-guards-policy.test.mjs` exige que el código del proyecto (`apps/api/src`, `apps/web/src`, `apps/web/pages`, `apps/shared-ui` y `src`) no importe Zod, TypeBox, Yup, Ajv, Joi, Valibot, Superstruct, io-ts ni class-validator. Mira los imports y no el lockfile, porque zod, valibot y ajv ya llegan como dependencias de otros paquetes.
  - RED: un `import` de `zod` en `src/core/domain/shared` y un `require` de `@sinclair/typebox/value` en `apps/web/src` la ponen en rojo; sin ellos pasa.

## Integración en main

El 2026-12-15, con el CI de cada PR en verde, se armó la rama `claude/back-audit-integracion` desde `main@dbb14db7`, que ya traía la integración de la auditoría del frontend (#169). Lleva un merge commit por PR, de abajo hacia arriba: #167, #168, #176, #186, #194 a #204.

Hubo conflictos en dos merges, y se resolvieron dentro del merge de cada PR:
- **#167, `AGENTS.md`:** quedan los dos párrafos de autorización, primero el del frontend y después el de este programa.
- **#196, `CorregirConFoxy.tsx`, `StudentAiSummary.tsx` y `study-http.ts`:** la auditoría del frontend ya había llevado el texto de saldo a `src/core/contracts/ai-budget-copy.ts` y el transporte a `fetchJson`.
  - Se conserva esa estructura. `aiBudgetMessage` acepta también el saldo agotado de P3, que no trae costo, y los dos componentes le pasan `job.quota` y `data.quota`.
  - Así la fecha de renovación de P3 sigue apareciendo, con el texto unificado: «No te queda saldo de IA este mes. Se renueva el 1 de enero. Mirá tu saldo al pie del menú.».
  - `fechaDeRenovacion` de `saldo.tsx` quedó sin uso y se quitó; además, el merge automático la había dejado apuntando a un formateador que ya no existía.
  - `rediseno-correccion-ia-web` y `student-ai-references` pasan a fijar ese texto.

**Verificación sobre la rama de integración:**
- `tsc` de la API y la web, límites, `docs:check` y el tablero en verde; fast 3865/3865 local.
- CI completo (run 49617862996 sobre `2deefa8c`) en verde: verify, critical, fast, owned-services, owned-db, owned-browser, wrappers e integration-owned.

**Publicación:** main avanzó de `dbb14db7` a `2deefa8c`, el mismo commit que probó el CI. Antes se pasaron las PR a base `main`, y GitHub las marcó como integradas. No hubo despliegue.

## Fallos, omisiones y límites

- Los `full-suite` de 5b, 5b2, 5c y 5d terminaron en verde después de armada la integración; el de la integración cubre el árbol completo.
- No se corrió `local:up` ni se tocó el entorno local del usuario: las migraciones de 3a y 3b le llegan cuando él lo corra.
- ND9 y el cifrado por columna quedaron fuera, por decisión del 2026-12-14.

