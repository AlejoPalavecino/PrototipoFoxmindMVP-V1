# Modelo de datos de FoxMind

El modelo físico vive en [schema.prisma](../../prisma/schema.prisma) y las restricciones adicionales en [migrations](../../prisma/migrations/). Al 26 de noviembre de 2026 hay 71 modelos Prisma y 72 migraciones SQL. SQL agrega checks, índices parciales y triggers que deben revisarse junto con el esquema.

## Roles de base

La [migración 202611260001](../../prisma/migrations/202611260001_application_role/migration.sql) crea el rol sin login `foxmind_app`: `SELECT`, `INSERT`, `UPDATE` y `DELETE` sobre las tablas y vistas de `public`, uso de secuencias, y los mismos permisos sobre lo que cree después el rol que migra (`ALTER DEFAULT PRIVILEGES`). No puede crear objetos, alterar ni truncar tablas, ni tocar `_prisma_migrations`; `public` deja de admitir `CREATE` para `PUBLIC`. Las migraciones corren con `MIGRATION_DATABASE_URL` (si falta, con `DATABASE_URL`) y siempre con el mismo rol dueño, para que los permisos por defecto alcancen a las tablas nuevas. La app usa en `DATABASE_URL` un login miembro de `foxmind_app`, que se crea fuera de las migraciones porque lleva contraseña. Con `NODE_ENV=production` la API tampoco arranca si `DATABASE_URL` apunta a un host que no es loopback sin `sslmode=verify-full`: TLS con verificación del certificado y del nombre, que es lo único que `pg` garantiza en sus dos modos de lectura de la URL (NC1 de la [auditoría del 13 de diciembre](../work-log/2026-12-13-root-backend-database-audit.md)). Para una CA propia, sumá `sslrootcert=<ruta>`. Además, no arranca si esa conexión es superusuario, puede crear roles, bases u objetos en `public`, saltea RLS o es dueña de algún objeto. [Prueba de privilegios](../../tests/database-roles.test.mjs). RLS no está activo: el aislamiento entre cuentas sigue en los filtros de cada consulta.

Para un servidor nuevo: aplicar las migraciones con el rol dueño y después crear el login de la app, por ejemplo `CREATE ROLE foxmind_app_prod LOGIN PASSWORD '…' IN ROLE foxmind_app;`.

## Índices de claves foráneas

Una clave foránea cuenta como indexada cuando un índice no parcial empieza por su primera columna. La [migración 202611260002](../../prisma/migrations/202611260002_foreign_key_indexes/migration.sql) indexa las ocho que el SQL de la app lee o que recorre el borrado del padre: `file_id` de `materials`, `study_plan_versions` y `activity_instruction_files` (comprobación de referencias antes de limpiar un archivo), `question_id` de `answers` y `question_grades` y `option_id` de `answer_selections` (borrado de preguntas y opciones), `study_review_sessions.agenda_event_id` (borrar un evento pone NULL) y `grading_ai_jobs.attempt_id` (búsqueda del trabajo de un intento). Las otras 55 quedan sin índice a propósito (eran 56 hasta que la migración 202612100014 cubrió `grading_ai_jobs.owner_id`): ninguna consulta filtra por ellas y sus padres no se borran físicamente. La [prueba de índices](../../tests/foreign-key-indexes-database.test.mjs) mantiene esa lista explícita: una clave foránea nueva sin índice la hace fallar hasta que se decida y se agregue.

## Backup y restauración

Ver [backup y restauración](database-backup.md): imagen de Postgres fijada por digest, volcado desde el contenedor y restauración en una base vacía que recrea el rol `foxmind_app`.

## Entidades por dominio

Actualización Carpetas de estudio (2026-11-08): cuatro migraciones aditivas `202611080003`–`202611080006`. `StudyFolder` conserva dueño estudiante, estado, revisión y documento JSON versionado (plan, materiales, chats, prácticas, exámenes y recibos). `StudyFolderUpload` custodia cargas privadas con digests y estados; `StudyReviewSession` une sesión privada con evento/revisión de Agenda y aviso durable; `StudyAiDispatch` conserva admisión, deduplicación y presupuesto compartido. CHECKs e índices parciales permanecen en SQL. No se reescriben migraciones anteriores ni se convierten carpetas en aulas. [Reglas y conservación](study/README.md).

La revisión de Estudio del 2026-11-16 incorpora `subject` y `wizardStep` al documento JSON existente, sin migración SQL. Materia admite hasta 100 caracteres; el paso 0–3 sólo corresponde a borradores y se retira al activar. Omitir campos en PATCH conserva sus valores. Renombrar modifica únicamente el título de la conversación indicada y conserva turnos, propiedad, revisión y recibo idempotente.

Verificación de integración del 2026-11-10: la declaración Prisma de `StudyFolder` refleja los defaults `clock_timestamp()` y el índice nombrado `study_folders_owner_status_updated` ya definidos por la [migración existente](../../prisma/migrations/202611080003_study_folders/migration.sql). Es alineación declarativa con el modelo físico existente; no agrega migraciones ni modifica bases retenidas. El control `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` retorna 0 sobre una base de prueba propia con las migraciones aplicadas.

Actualización 2026-11-08: migración `202611080001_pending_classroom_deletion` agrega `ClassroomDraft.deleted_at` para baja lógica irreversible desde UI. La restricción impide combinar borrador eliminado y aula publicada. Mantiene relaciones con archivos/extracciones y revisión concurrente; no elimina bytes ni registros dependientes. [Reglas](classrooms/README.md).

| Dominio | Modelos Prisma | Propiedad y relación principal |
|---|---|---|
| Contabilidad mensual IA | AiMonthlyReservation, AiMonthlyBudgetMovement, AiMonthlyProviderReceipt, AiMonthlyIntegrityCheck | Reserva por trabajo, cuenta y mes de origen con desglose de importes del usuario y de FoxMind. Los movimientos permiten reconstruir el saldo y los comprobantes externos quedan vinculados a una operación concreta. El historial de verificaciones conserva fecha y cantidad de discrepancias. |
| Identidad | User, Session, AccountToken, AccountActionControl | Usuario con rol exclusivo; sesiones/tokens asociados y controles de acciones |
| Agenda | AgendaEvent | Evento por cuenta, calendario local, zona, proyección temporal y configuración opcional de aviso |
| Aulas e ingreso | ClassroomDraft, Classroom, ClassroomCode, Invitation, ClassroomInvitationBatch, Enrollment, MembershipPeriod | Borrador y aula separados, código vigente con historial, lote recuperable por solicitud, decisión de invitación con fecha y destinatario, inscripción estable e historial de pertenencia |
| Plan | Unit, Topic, StudyPlanVersion | Unidades del aula, temas de unidad y versiones documentales del plan |
| Materiales y archivos | Material, MaterialRevision, FileObject, Upload, FileCustody | Recurso académico con descripción opcional, revisiones, metadatos de bytes, carga y custodia |
| Actividades | Activity, ActivityInstructionFile, ActivityMaterial, ActivityTopic, Question, QuestionOption | Actividad del aula con recursos, preguntas y temas ordenados de una o más unidades de la misma aula. La idea de IA queda en `Activity.teacher_brief` y en la carga privada del trabajo |
| Participación | StudentActivity, Attempt, Answer, AnswerSelection, AttemptAttachment | Obligación individual, intentos, respuestas y adjuntos por intento |
| Calificación | AttemptGrade, QuestionGrade, GradeCorrection | Corrección de intento, puntos por pregunta y auditoría de cambios publicados |
| Comunicación | WallPost, WallReply, Notification, NotificationProjectionRead | Publicaciones y respuestas por aula, avisos con destinatario y destino autorizado, y marcas de lectura por cuenta e identidad de proyección |
| Procesamiento y uso IA | BackgroundJob, ClassroomCurriculumExtraction, ClassroomAiRequest, AiUsageDaily, ActivityAiGeneration, ActivityAiRequest, StudentAiReport, GradingAiJob, AiExecutionPolicy | Trabajos, idempotencia, solicitudes, consumo, política técnica y resultados con alcance propio |
| Foxy: conversación y recursos | FoxyConversation, FoxyConversationRequest, FoxyTurn, FoxyResource, FoxyResourceRequest | Conversación docente privada, turnos, recursos derivados y estado durable de cancelación |
| Adjuntos privados del chat | ChatAttachment, FoxyChatAttachmentLink | Objeto privado con dueño, digest y estados de carga, revocación y limpieza; cada conversación docente conserva su vínculo de custodia. La copia estudiantil confirmada comparte bytes con su `StudyFolderUpload` |
| Foxy: publicación y visuales | FoxyPublication, FoxyPublicationConfirmRequest, FoxyPublicationCommandRequest, FoxyVisualAsset, FoxyPrivateAssetCommand, FoxyVisualJob | Confirmaciones y comandos, publicación, recursos privados y trabajos visuales |
| Carpetas de estudio | StudyFolder, StudyFolderUpload, StudyReviewSession, StudyAiDispatch | Dueño estudiante, estado privado versionado con carpeta y plan importable, custodia de archivos, sesiones de repaso y admisión de IA |

Creaciones es una consulta privada de esas entidades existentes, no una nueva entidad o copia. Su ID estable es el turno de herramienta o trabajo visual; un recurso materializado conserva el mismo resultado de catálogo. Los destinos se obtienen de publicaciones y recibos de traspaso con su material/actividad actual; el contexto de conversación no constituye una asignación. No se agrega migración para esta proyección.

## Relaciones principales

```mermaid
erDiagram
    User ||--o{ Classroom : ensena
    User ||--o{ Enrollment : se_inscribe
    Classroom ||--o{ Enrollment : contiene
    Enrollment ||--o{ MembershipPeriod : conserva
    Classroom ||--o{ Unit : organiza
    Unit ||--o{ Topic : contiene
    Classroom ||--o{ Activity : publica
    Activity ||--o{ StudentActivity : asigna
    StudentActivity ||--o{ Attempt : conserva
    Attempt ||--o| AttemptGrade : recibe
    AttemptGrade ||--o{ QuestionGrade : detalla
    AttemptGrade ||--o{ GradeCorrection : audita
    User ||--o{ AgendaEvent : posee
    User ||--o{ FoxyConversation : posee
```

Es un subconjunto conceptual de cardinalidades físicas, no un esquema de migración. Los vínculos a archivos, temas múltiples, publicación efectiva y claves compuestas se consultan en Prisma/SQL.

## Invariantes que importan al modificarlo

- `User.avatar_key` conserva una elección del catálogo fijo Foxy o `initials` (default de cuentas nuevas/existentes), protegida por CHECK SQL. Es personalización de cuenta propia; no guarda URLs ni imágenes subidas.
- `User.accessibility` guarda las preferencias de accesibilidad, siempre completas y del catálogo cerrado, o `NULL` si la persona nunca eligió. Pueden revelar una discapacidad: sólo las lee su dueño, no van a reportes ni registros y el borrado de la cuenta las vacía.

- `User.account_role` identifica docente o estudiante; propiedad del aula y membresía siguen siendo condiciones adicionales. Una relación histórica no habilita acceso actual.
- ClassroomDraft conserva trabajo incompleto; publicar requiere construir un agregado válido. La existencia de un borrador no prueba un aula creada.
- Enrollment sobrevive a la salida; MembershipPeriod conserva períodos. StudentActivity separa obligación de intentos. El primer envío confirmado define puntualidad; reentregas no borran ese historial.
- FileObject y Upload distinguen custodia, validación, escaneo y transferencia. Material y MaterialRevision agregan significado académico; el recurso privado no es una URL pública permanente.
- Las claves compuestas impiden mezclar aula, actividad, pregunta, intento o archivo ajenos. Las operaciones deben conservar también la autorización y atomicidad del servicio.
- AttemptGrade mantiene datos privados hasta publicar. StudentActivity enlaza la calificación efectiva; GradeCorrection conserva auditoría. Sugerencia, nota final editable y publicación son estados distintos.
- Los puntos por pregunta conservan numerador/denominador; las notas usan NUMERIC sin redondeo silencioso de entradas. El cálculo y el formato pertenecen al motor de aplicación, no a la columna SQL.
- Los trabajos de Foxy conservan el estado de cancelación del dueño. Una respuesta tardía sin autorización de ejecución no se aplica. Estudio conserva la cancelación en el recibo de generación de la carpeta. Reintentar preparación o publicación para la misma revisión y destino reutiliza el resultado existente.
- El plan importado se guarda como copia editable en el documento de la carpeta. Los materiales del aula vinculada siguen siendo referencias autorizadas y se vuelven a verificar al leer o generar.
- La lectura de un aviso proyectado se guarda por cuenta e identidad de proyección. El origen vigente y su autorización determinan si una invitación, un ingreso o un aviso de evento sigue visible. Los repasos conservan la lectura en su sesión durable.

## Agenda: trazabilidad de invariantes físicos

`AgendaEvent` declara columnas, tipos, defaults, relación restrictiva con `User` e índice por dueño/fecha en [Prisma](../../prisma/schema.prisma). Los CHECKs viven en SQL, no quedan expresados por `String`, `Json` o `Int` de Prisma. Esta matriz es un recorte verificado de Agenda, no cobertura exhaustiva de los demás dominios.

| Invariante | Prisma / DDL que lo protege | Prueba SQL o de persistencia |
|---|---|---|
| Título recortado 1–160, descripción ≤4000, categoría de los siete tipos (CLASS, MEETING, ACTIVITY, EVALUATION, STUDY, REMINDER, OTHER; [agenda_event_types](../../prisma/migrations/202612100001_agenda_event_types/migration.sql)), revisión ≥0 y dueño existente | `title`, `description`, `category`, `revision`, `owner`; CHECKs y FK de [agenda_events](../../prisma/migrations/202610230001_agenda_events/migration.sql) | [agenda-database](../../tests/agenda-database.test.mjs): `database rejects invalid title/category/revision…`; límites válidos, rechazo 23514 y dueño inexistente 23503, sin cambiar la fila |
| Fechas con fin exclusivo posterior; ALL_DAY sin campos horarios; TIMED con locales, zona e instantes coherentes y offsets opcionales entre −1440 y 1440 | `schedule_kind`, fechas y campos horarios opcionales; `agenda_event_dates`, `agenda_event_schedule` y CHECK de kind en la misma migración | `SQL schedule…` y `SQL timed schedule…`: controles ALL_DAY/TIMED (UTC y no UTC), campos ausentes/mezclados, orden, proyección y extremos de offsets; rechazo 23514 sin cambios |
| NONE sin fin; DAILY/WEEKLY/MONTHLY con fin ≥ inicio y distancia <53 días / <371 días / <8 años | `repeat_kind`, `repeat_until`; CHECKs de [agenda_recurrence](../../prisma/migrations/202610280001_agenda_recurrence/migration.sql) reemplazan los originales | `SQL recurrence…`: inicio incluido, último permitido y primer excluido por kind, fin ausente/anterior y kind inválido; rechazo 23514 sin cambios |
| WEEKDAYS <77 días, MONTHLY_WEEKDAY <5 años y CUSTOM <371 días; `repeat_weekdays` sólo en CUSTOM, de 1 a 7 días entre 1 y 7 | `repeat_weekdays smallint[]` y los CHECKs ampliados de [agenda_repeat_patterns](../../prisma/migrations/202612100003_agenda_repeat_patterns/migration.sql); el dominio limita a 53 fechas | `agenda-repeat-patterns-database`: último permitido y primer excluido de cada kind nuevo, días fuera de CUSTOM, vacíos, fuera de rango o de más; rechazo 23514 |
| Excepciones JSON no nulas, array de hasta 53 entradas, default `[]` | `exceptions Json @default("[]")`; NOT NULL y `agenda_event_exceptions_array` de [agenda_occurrence_exceptions](../../prisma/migrations/202611050003_agenda_occurrence_exceptions/migration.sql) | `SQL exceptions…`: default, 0/53/54 entradas, JSON no-array y SQL NULL; rechazo 23514/23502 sin cambios |
| Color opcional, sin default, ocho tokens admitidos (incluye GRAPHITE y, desde la 12c, RED) | `color String?`; [agenda_event_color](../../prisma/migrations/202610240001_agenda_event_color/migration.sql) y ampliaciones [agenda_graphite_color](../../prisma/migrations/202611050006_agenda_graphite_color/migration.sql) y [agenda_red_color](../../prisma/migrations/202612100002_agenda_red_color/migration.sql) | [agenda-event-color-database](../../tests/agenda-event-color-database.test.mjs): todos los tokens persisten, omisión limpia a NULL, colores SQL inválidos dan 23514 sin cambios; migración incremental conserva fila legacy |

Los casos de rechazo consultan filas completas después de recuperar el savepoint; comparan también revisión y cantidad de eventos. Los controles y cleanup usan la [fixture Docker propia](../../tests/agenda-database-helpers.test.mjs): PostgreSQL vacío en tmpfs, migraciones existentes, rollback por caso y limpieza sólo tras comprobar ownership. Comando focal: `node --test tests/agenda-database.test.mjs tests/agenda-event-color-database.test.mjs`; no usa `.env` ni bases retenidas.

### Límites de esta protección

- El CHECK de horario no valida que los offsets suministrados coincidan con la zona (sólo su rango), ni exige que `end_date_exclusive` sea la proyección exacta del fin horario. La resolución DST y otras reglas del calendario requieren validación de dominio; los casos SQL no certifican todos los valores malformados o zonas inválidas.
- El límite físico mensual es una ventana menor a ocho años, no un conteo de 53 ocurrencias. La generación de ocurrencias y su máximo pertenecen al dominio; estas pruebas caracterizan los bordes SQL, no todas las variantes de repetición.
- El CHECK de excepciones sólo valida contenedor y cantidad: no fechas, unicidad, pertenencia a la serie o estructura de cada elemento. Un array mixto y duplicados se aceptan a nivel SQL; no representan un payload válido del servicio.
- FK y revisión no conceden autorización ni implementan CAS por sí solas. Los casos existentes de servicio verifican persistencia, aislamiento por dueño y conflicto de revisión/color con autenticación sintética; sesiones/CSRF HTTP, upgrade de datos retenidos y el resto del esquema no quedan acreditados aquí. No se modifica ningún invariante ni runtime de base.

## Instantánea de ejecución IA

La [migración aditiva 202611160001](../../prisma/migrations/202611160001_ai_execution_profiles/migration.sql) agrega `execution_profile jsonb` nullable en `classroom_curriculum_extractions`, `activity_ai_generations`, `student_ai_reports`, `grading_ai_jobs`, `foxy_turns` y `study_ai_dispatches`. Los registros históricos conservan NULL; no se inventa un proveedor/modelo original ni se modifica su resultado. La generación visual queda fuera de este contrato textual.

Desde el corte 14 la corrección con IA nace a pedido del docente. La [migración aditiva 202612100014](../../prisma/migrations/202612100014_grading_ai_request/migration.sql) agrega `grading_ai_jobs.request_id uuid` nullable y el índice único `(owner_id, request_id)`: el mismo pedido devuelve el mismo trabajo. Ese índice empieza por `owner_id`, así que esa clave foránea deja la lista de las que quedan sin índice. Los trabajos automáticos anteriores conservan NULL. `classrooms.ai_grading_enabled` sigue en la tabla, pero ni la cola ni la API lo consultan; un trabajo queda vigente mientras el `ai_grading_epoch` del aula no cambie. La [migración aditiva 202612100015](../../prisma/migrations/202612100015_grading_ai_criteria/migration.sql) agrega `grading_ai_jobs.criteria_snapshot jsonb` nullable: el pedido congela allí la rúbrica por criterios de una actividad «con rúbrica». Los trabajos anteriores y los de actividades sin rúbrica conservan NULL.

El JSON `ai-execution-v1` guarda tarea, proveedor/modelo, ID/versión de perfil, versiones de prompt/respuesta, límites de entrada/salida/documentos/plazo y tarifas de entrada/salida por millón de tokens. Su contrato tiene campos cerrados, sin claves, prompts, documentos ni respuestas. CHECKs validan estructura y tarea; triggers impiden cambiar el snapshot de un trabajo. Los workers y la contabilidad usan esa identidad, sin resolver nuevamente el perfil activo para un trabajo ya creado.

`AiExecutionPolicy` representa `ai_execution_policy`: una única fila `singleton=true`, `baseline_profiles` inmutable, `active_profiles` validado y `updated_at`. Al crear trabajos con política vigente, el trigger exige snapshot no nulo e idéntico al perfil activo de su tarea. La creación de política y los cambios distintos al baseline se bloquean si `foxmind_ai_legacy_pending()` detecta trabajos NULL en `QUEUED`/`RUNNING` de las seis tablas. No se borra ni reescribe la historia para superar ese control.

Los pendientes legacy deben drenar con el ejecutor y configuración Gemini anteriores **antes del primer arranque de la nueva política**. Una política ya inicializada conserva el baseline para compatibilidad. El fence `application_name=foxmind-api-ai-execution-v1` protege frente a versiones incompatibles; no constituye una frontera de seguridad contra sesiones con permisos SQL. Ver [transición y configuración](local-development/README.md#perfiles-ia-y-transición-de-pendientes).

Estas declaraciones describen código y migración versionados. No acreditan aplicación sobre datos retenidos ni una verificación nueva de PostgreSQL en esta actualización documental.

## Cuota mensual de IA e imágenes privadas

`AiMonthlyReservation` identifica cada trabajo por espacio de nombres e ID y conserva dueño, herramienta, período, proveedor, modelo e importes de reserva y liquidación en microdólares. `AiMonthlyBudgetMovement` registra los movimientos con los que se reconstruyen los importes. `AiMonthlyProviderReceipt` impide aplicar dos veces la misma referencia de facturación del proveedor. `AiMonthlyIntegrityCheck` guarda el resultado del control interno diario. La vista `ai_monthly_operation_discrepancies` compara movimientos y reservas. El histórico diario sigue en `AiUsageDaily`. [Migración contable](../../prisma/migrations/202611180010_ai_monthly_budget/migration.sql) · [Control de integridad](../../prisma/migrations/202611180011_monthly_ai_integrity/migration.sql) · [Operación y conciliación](ai/README.md#cuota-mensual-por-cuenta).

`StudyImageAsset` relaciona carpeta y creación con dueño, tipo y bytes aprobados. La lectura exige acceso vigente a esa carpeta y su creación. La referencia y la creación se guardan dentro de la misma transacción. [Migración](../../prisma/migrations/202611180004_study_image_assets/migration.sql) · [Reglas de Estudio](study/README.md#contratos-y-operación).

## Conservación y eliminación

No hay una regla global de borrado en cascada para todo el producto. Las relaciones restrictivas, períodos, tombstones de comunicación, revisiones y auditorías preservan historia; los servicios definen qué puede eliminarse y cuándo limpiar bytes incompletos. Las políticas de [archivos](files/README.md), [participación](activities/participation.md), [calificaciones](grading/README.md) y [Foxy](ai/foxy.md) deben consultarse antes de diseñar una eliminación.

### Cortes de día

Los contadores diarios de IA (`ai_usage_daily.day`, `usage_day` de cada trabajo y `operational_day` de las reservas mensuales) usan el día calendario de `America/Argentina/Buenos_Aires`, la misma zona que la cuota mensual ([decisión B11](../work-log/2026-11-26-audit-database-followups.md#b11-corte-diario-y-borrado-lógico)). Las filas anteriores a ese cambio conservan su día UTC.

### Borrado lógico

Conviven varias formas, sin una convención única: `deleted_at` (`materials`, `classroom_drafts`, `foxy_conversations`), `archived_at` (`classrooms`), `removed_at` con su autor (`wall_posts`, `wall_replies`, `chat_attachments`, `foxy_chat_attachment_links`), `discarded_at` (`foxy_publications`, `foxy_visual_assets`), fin de vigencia con `revoked_at`, `ended_at` o `cancelled_at` (`sessions`, `invitations`, `classroom_codes`, `membership_periods`, `study_review_sessions`) y `blob_deleted_at`, que sólo marca bytes eliminados (`files`, `foxy_visual_assets`). Cada forma tiene reglas propias en su dominio; no se reescriben sin una decisión.

### Retención y códigos de aula

La purga periódica de identidad (cada 10 minutos, lotes de 1000 por tabla y hasta cinco por pasada) aplica las [reglas de retención](../../apps/api/src/platform/database/retention.ts): sesiones y tokens de cuenta 30 días después de dejar de servir, avisos leídos a los 180 días, despachos de Estudio y trabajos de fondo terminados y registros de idempotencia de Foxy, de extracciones curriculares y de generación de actividades a los 90 días, recibos de invitaciones por lote a los 7 días (NB4: listan correos, y así ninguno sobrevive a la gracia de un borrado de cuenta), y contadores diarios de IA a los 13 meses. `account_action_controls` ya tenía su propia retención. La [migración 202611290001](../../prisma/migrations/202611290001_ai_request_created_at/migration.sql) agregó `created_at` a `classroom_ai_requests` y `activity_ai_requests`; las filas anteriores tomaron la fecha de la migración. Los recibos de comandos de publicación y de activos privados de Foxy (`foxy_publication_command_requests`, `foxy_private_asset_commands`) no se purgan: sus disparadores rechazan todo `DELETE`, y el usuario decidió conservarlos. Cada regla falla por separado, y una prueba verifica en el catálogo que ninguna tabla de la retención tenga un disparador o una regla sobre `DELETE`. Las conversaciones de Foxy borradas hace más de 30 días se [purgan](../../apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts) con lo que sólo les pertenece a ellas: turnos, recursos y sus pedidos, pedidos de la conversación, vínculos de adjuntos y las lápidas de adjuntos ya vaciados. Se conserva entera la conversación que tenga una publicación (en cualquier estado), una visual o un trabajo visual (sus disparadores rechazan `DELETE` y nada borra todavía sus bytes), un turno en curso o un adjunto propio cuyos bytes la limpieza de adjuntos todavía no borró. Cada conversación se purga en su propia transacción, y una que falla no frena a las demás. El borrado de cuenta sigue [su especificación](identity/account-deletion.md). Al vencer la gracia, la purga anonimiza la cuenta y las conversaciones de Foxy de una cuenta borrada no esperan los 30 días. Las visuales privadas descartadas y las carpetas de Estudio borradas liberan sus bytes con sus [limpiadores](../../tests/byte-cleaners-database.test.mjs). Antes del 2026-11-30 no los liberaba ningún proceso. [Prueba](../../tests/foxy-conversation-retention-database.test.mjs). [Prueba de retención](../../tests/data-retention-database.test.mjs).

Los códigos de aula se guardan como HMAC con clave; ver [aulas](classrooms/README.md#ingreso-y-pertenencia).

La capacidad de base no sustituye permisos HTTP, publicación docente, escaneo ni privacidad. Las [pruebas de base](local-development/database.md) acreditan ese nivel; su éxito no verifica toda la aplicación.

## Evolución del modelo

El candidato de Mis aulas del 2026-11-11 agrega `ClassroomInvitationBatch` mediante `202611110001_classroom_invitation_batches`: clave compuesta `(classroom_id, request_id)`, fecha y recibo cifrado. La referencia al aula es restrictiva. Conserva destinatarios y resultados para reconciliación/idempotencia; no incorpora una purga automática. La emisión de cada posición comparte transacción con Invitation y outbox. ClassroomCode conserva digest/envelope e historia global única: los códigos revocados no se reasignan; el espacio de 8 caracteres (unos 6,5 x 10^11) reduce el riesgo de agotamiento, pero los códigos anteriores de seis dígitos ya ocupan su propio espacio.

Las migraciones siguientes incorporan cambios de UX, ejecución IA y cuota. El orden de directorios sirve para ubicar los cambios. Para una instalación existente, consultá su registro de migraciones y la guía de transición.

| Migración | Cambio físico |
|---|---|
| [001 · Autoría interunidad](../../prisma/migrations/202611150001_activity_interunit_brief/migration.sql) | Agrega `activities.teacher_brief` opcional, de hasta 1200 caracteres. `activity_topics` referencia la actividad por aula y conserva la pertenencia del tema a su propia unidad del aula. |
| [002 · Formatos Office](../../prisma/migrations/202611150002_office_formats/migration.sql) | Amplía los CHECK de extensiones de `files` y `chat_attachments`. Los límites por propósito, inspección y escaneo se aplican en los servicios. |
| [003 · Agenda y lecturas](../../prisma/migrations/202611150003_agenda_projected_notifications/migration.sql) | Guarda minutos de anticipación y zona del aviso en `agenda_events`. Crea `notification_projection_reads` con clave compuesta `(user_id, notification_id)`. |
| [004 · Cancelación de Foxy](../../prisma/migrations/202611150004_foxy_cancellation/migration.sql) | Admite `CANCELLED` en turnos y trabajos visuales y actualiza las transiciones del trigger de trabajos visuales. |
| [006 · Rechazo de invitación](../../prisma/migrations/202611150006_invitation_decline/migration.sql) | Registra fecha y cuenta del rechazo. El índice parcial de invitaciones pendientes excluye las rechazadas. |
| [007 · Descripción de material](../../prisma/migrations/202611150007_material_description/migration.sql) | Agrega `materials.description` opcional, con límite de 2000 caracteres. Los vínculos siguen en `ActivityMaterial`. |
| [20261116-001 · Perfiles de ejecución IA](../../prisma/migrations/202611160001_ai_execution_profiles/migration.sql) | Agrega la política y las instantáneas de ejecución textual, manteniendo NULL en trabajos históricos. Ver [instantánea de ejecución IA](#instantánea-de-ejecución-ia). |
| [20261116-001 · Custodia de adjuntos Foxy](../../prisma/migrations/202611160001_foxy_attachment_links/migration.sql) | Agrega `foxy_chat_attachment_links` con claves compuestas de propietario y backfill de adjuntos docentes existentes. `cleanup_claimed_at` impide revivir objetos reclamados para limpieza. Las conversaciones comparten el objeto aprobado sin duplicar bytes. |
| [20261116-002 · Edición de visuales Foxy](../../prisma/migrations/202611160002_foxy_visual_editorial/migration.sql) | Agrega la revisión, el título y el texto editorial sobre el activo listo. La publicación conserva una instantánea independiente del archivo generado y de futuras ediciones; las filas y recibos previos siguen siendo legibles. |

| [20261118-001 · PDF etiquetado](../../prisma/migrations/202611180001_foxy_tagged_pdf/migration.sql) | Admite el renderizador PDF v2 y conserva los registros y archivos v1. |
| [20261211-001 · PDF con la hoja FoxMind](../../prisma/migrations/202612110001_foxy_pdf_v3/migration.sql) | Aditiva: admite `foxy-pdf-v3` en la restricción de `foxy_publications`. Los archivos v1 y v2 ya publicados conservan su versión, su digest y sus bytes. |
| [20261214-001 · Reservas vencidas](../../prisma/migrations/202612140001_ai_expired_exposure/migration.sql) | Aditiva: el control mensual diario guarda cuántas reservas vencieron en las últimas 24 horas y cuánto gasto dejaron sin cobrar. |
| [20261214-002 · Texto libre en el borrado](../../prisma/migrations/202612140002_account_erasure_free_text/migration.sql) | El disparador de trabajos visuales admite una única escritura: el pedido, la selección y la instantánea a `[eliminado]`, `{}` y `{}`. |
| [20261214-003 · Claves por aula](../../prisma/migrations/202612140003_classroom_scoped_references/migration.sql) | Aditiva. Agrega claves compuestas con el aula para el material y el archivo de `foxy_publications` y para la inscripción y el período de los informes de análisis. La unidad y el tema de una publicación se verifican contra su aula al escribirlos, sin clave, porque deben poder retirarse. |
| [20261214-004 · Índices e invariantes](../../prisma/migrations/202612140004_integrity_invariants/migration.sql) | Aditiva. Indexa las claves hijas que recorre la purga de Foxy. Agrega cuatro restricciones: una respuesta del muro no se contesta a sí misma, una publicación fijada no está retirada, los días elegidos de la agenda no se repiten y una actividad publicada con rúbrica tiene rúbrica. |
| [20261228-001 · Perfil del chat de Mi estudio](../../prisma/migrations/202612280001_ai_study_chat_profile/migration.sql) | Aditiva, sin tocar datos. La política de IA acepta la entrada opcional `study_chat` y un trabajo de Mi estudio puede llevar ese perfil o el de `study`. |
| [20261230-001 · Preferencias de accesibilidad](../../prisma/migrations/202612300001_account_accessibility/migration.sql) | Aditiva, sin tocar datos. `users.accessibility` empieza en `NULL` y un CHECK repite el catálogo cerrado. |
| [20261118-003 · Rechazos de cuota](../../prisma/migrations/202611180003_monthly_quota_rejections/migration.sql) | Admite el motivo de cuota mensual en los estados de trabajo que informan el rechazo. |
| [20261118-004 · Imágenes privadas](../../prisma/migrations/202611180004_study_image_assets/migration.sql) | Guarda el activo aprobado con custodia de carpeta y creación. |
| [20261118-010 · Contabilidad mensual](../../prisma/migrations/202611180010_ai_monthly_budget/migration.sql) | Agrega reservas, movimientos y comprobantes por operación. |
| [20261118-011 · Integridad mensual](../../prisma/migrations/202611180011_monthly_ai_integrity/migration.sql) | Agrega la vista de diferencias y el registro de controles diarios. |

Una base que ya aplicó estas migraciones puede contener estados, vínculos, archivos y avisos nuevos. Volver a ejecutar el binario anterior no constituye una reversión de esos datos. Cualquier reversión requiere evaluar su compatibilidad, planificar una migración propia y probarla sobre una copia aislada. [Registro de migraciones y pruebas aisladas](../work-log/2026-11-15-activity_backend_impl-product-parity.md).

Actualizar Prisma y agregar una migración hacia adelante revisada, conservando checks, índices parciales y triggers SQL. Probar en una base aislada. No reescribir migraciones aplicadas ni usar db push/reset como sustituto sobre datos que deban conservarse. Una transición de roles o de conservación requiere decisión y plan explícitos.

Al agregar entidades, actualizar esta tabla, las relaciones afectadas y el contrato de su dominio; registrar criterios y prueba de migración conforme a la [política documental](../documentation-policy.md).

### Texto SQL (B7)

Lo que se interpola en una consulta es código, nunca una entrada. El [verificador](../../scripts/check-sql-interpolation.mjs), parte de `npm run lint:boundaries`, revisa cada `${}` de una plantilla pasada a `.query(`, `$queryRawUnsafe(` o `$executeRawUnsafe(` y acepta sólo:

- texto estático: literales, condicionales entre literales y constantes estáticas del mismo archivo;
- un literal o una unión de literales, como `'a' | 'b'`;
- un número;
- el tipo `SqlFragment` de [sql-fragment](../../src/core/contracts/sql-fragment.ts), que `platform/database/sql.ts` reexporta.

Los fragmentos se arman de cuatro formas:

- con la etiqueta `sql`, donde TypeScript exige que cada parte también sea un fragmento;
- con `sqlIdentifier`, que valida un nombre en tiempo de ejecución;
- con `sqlJoin`;
- con `sqlFragment`, que el verificador sólo acepta con un argumento estático.

### Acceso de aula en SQL (D1)

Qué es «un aula del docente» en SQL lo define classrooms, en [access-sql](../../apps/api/src/modules/classrooms/access/application/access-sql.ts), y lo publica en `classrooms/public.ts`:

- `taughtBy(aula, dueño, estado)`: `aula.teacher_id=dueño`, y además `aula.archived_at IS NULL` si el estado es `'active'`;
- `taughtClassroomExists(aula, id, dueño, estado)`: el `EXISTS (SELECT 1 FROM classrooms …)` con esa condición;
- `taughtClassroomRow(columnas, id, dueño, estado, bloqueo)`: la lectura de la fila con `FOR SHARE`, `FOR UPDATE` o sin bloqueo;
- `teacherOf(aula)`: `aula.teacher_id`, para uniones, proyecciones y comparaciones que no deciden el acceso.

Fuera del SQL, `isClassroomTeacher(aula, usuario)` del dominio de classrooms responde si el usuario es el docente del aula.

Ninguna variante tiene un valor por defecto: el dueño, si el aula archivada cuenta y el bloqueo se escriben en cada uso. Los argumentos son fragmentos escritos con la etiqueta `sql`; los valores siguen viajando como `$n`.

Los demás módulos no escriben `teacher_id`. La [prueba](../../tests/classroom-access-sql-guard.test.mjs) congela cuántas veces lo nombra cada módulo y exige bajar el número cuando un módulo se convierte.

El extractor de [SQL fijo](../../scripts/static-sql.mjs) evalúa la etiqueta `sql` y estos constructores con su implementación real, así que las consultas convertidas siguen pasando por `PREPARE`. La misma prueba congela cuántas consultas no son estáticas (147): ese número sólo puede bajar.

### Pertenencia vigente del estudiante en SQL (ND1)

Qué es «un estudiante que hoy está en el aula» lo define el mismo archivo: una inscripción con un período de pertenencia sin terminar (`ended_at IS NULL`).

- `currentPeriodJoin(período, inscripción)`: el `JOIN membership_periods` del período vigente;
- `currentEnrollment(período, inscripción)`: el `EXISTS` de un período vigente para esa inscripción;
- `studiedClassroomExists(inscripción, período, aula, estudiante)`: el `EXISTS` de una inscripción vigente de ese estudiante en esa aula.

Los demás módulos los usan en lugar de copiar la condición. La [prueba](../../tests/classroom-membership-sql-guard.test.mjs) congela cuántas veces nombra cada módulo `membership_periods` y anota por qué queda cada mención: files no puede importar classrooms sin formar un ciclo, y el resto lee otra cosa (un período ya terminado, todos los períodos, el período guardado en un compartido o el período vigente que se bloquea para guardarlo).

Las primitivas de fragmentos viven en `src/core/contracts/sql-fragment.ts` porque la capa de aplicación de un módulo puede importar `src/core/contracts` y no `platform/`. Ese directorio también lo ve `apps/web`, pero el web no arma SQL.

Los valores van siempre como parámetros.

### Migraciones nuevas e índices parciales (B8, B9 y B10)

- **Nombres:** las migraciones aplicadas no se renombran, porque Prisma las identifica por el nombre de la carpeta y renombrarlas rompería toda base existente. Los cuatro prefijos repetidos anteriores quedan en una lista congelada.
- **Desde `202611300001`**, la [prueba de reglas](../../tests/migration-rules.test.mjs) exige:
  - un prefijo único;
  - un nombre en `snake_case`;
  - que todo `CHECK` nuevo se agregue con `NOT VALID` y se valide con `VALIDATE CONSTRAINT`, en la misma migración o en una posterior.
- **Índices:** Prisma corre cada migración en una transacción, así que `CREATE INDEX CONCURRENTLY` no está disponible. Un índice nuevo sobre una tabla grande se agrega en una ventana de poca escritura, o con un script fuera de Prisma, y se anota en su migración.
- **Índices únicos parciales:** Prisma no los modela. Están en una [lista revisada](../../tests/partial-unique-indexes-database.test.mjs) que compara una base migrada, y `schema.prisma` la nombra.

### Aula vinculada de una carpeta de Estudio (B4)

`study_folders.linked_classroom_id` es una columna con clave foránea a `classrooms` e índice propio, declarados también en `schema.prisma`. El dominio de Estudio sigue escribiendo `state.fields.linkedClassroomId`, y un disparador `BEFORE` deriva la columna en la misma sentencia, así que no pueden desalinearse.

- Una escritura directa a la columna se pisa con lo que dice el documento.
- Un valor mal formado se rechaza con `23514`, y un aula inexistente con `23503`.
- Los lectores SQL leen la columna: la verificación de estrategias compartidas, su revocación al cambiar la carpeta y las fuentes de archivos de Estudio.
- La [migración](../../prisma/migrations/202611300002_study_linked_classroom/migration.sql) deja en `null` los vínculos mal formados o a aulas inexistentes antes de llenar la columna. Si no lo hiciera, la clave foránea haría fallar cualquier actualización posterior de esas carpetas.

El resto del estado sigue siendo un documento JSON que se reescribe entero. Normalizarlo fue la opción que el usuario no eligió.

### Tipos de fila y SQL verificado (B5)

- **Tipos de fila:** [rows.generated](../../apps/api/src/platform/database/rows.generated.ts) tiene una interfaz `<Tabla>Row` por tabla, generada desde una base migrada con `node scripts/generate-row-types.mjs` (necesita Docker). La [prueba de tipos](../../tests/row-types-database.test.mjs) falla si el archivo no coincide con lo que producen las migraciones. Un repositorio que tipa sus filas con ellos deja de compilar si se renombra o se quita una columna.
- **Consultas fijas:** el texto SQL no lo ve el compilador. Por eso [static-sql](../../scripts/static-sql.mjs) extrae las consultas fijas de la API (754 al 2026-11-30), y la [prueba de PREPARE](../../tests/sql-prepare-database.test.mjs) las prepara todas contra una base migrada.
  - Una tabla, una columna, una función o un tipo inexistente hace fallar la prueba.
  - Una segunda prueba renombra `users.first_name` y comprueba que las consultas que la usan dejan de prepararse.
  - Las consultas armadas con fragmentos en tiempo de ejecución quedan cubiertas por sus propias pruebas con base.
