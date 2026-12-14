# Auditoría de backend y base de datos (segunda pasada)

Coordinador /root, 2026-12-13, sesión sin identificador expuesto. Rama `main`, worktree principal, commit `15f1e0fd`, árbol limpio. Pedido del usuario: auditoría completa del backend y la base de datos (arquitectura, organización de carpetas y archivos, relaciones entre entidades, seguridad, cifrado) y mejora de endpoints y contratos con el frontend. Se leyó como auditoría de sólo lectura con propuestas listas para implementar: cambiar contratos necesita autorización específica según `AGENTS.md`. No autoriza cambios de producto, commits, publicación ni despliegue.

## Cómo se hizo y qué limita las conclusiones

La [auditoría del 26 de noviembre](2026-11-26-root-full-stack-audit.md) se cerró el 30 de noviembre ([tablero](../../odd/tasks/audit-closure.md)). Esta pasada no repite sus hallazgos S, B, D y F. Cubre tres cosas:

- lo que entró después del cierre: 14 migraciones y los cortes del rediseño;
- lo que aquella declaró sin revisar: cifrado del outbox de mail, `platform/ai`, workers de publicaciones de Foxy y cuerpos de disparadores;
- lo que el pedido suma: cifrado en reposo y en tránsito, y endpoints y contratos.

Cuatro revisores de sólo lectura cubrieron seguridad y cifrado, esquema y relaciones, endpoints y contratos, y arquitectura y carpetas. **Confirmado** significa que el revisor leyó el código que produce el hallazgo; **plausible**, que falta una medición o un dato de despliegue. Los identificadores llevan el prefijo N para no chocar con los de la auditoría anterior ni con los del rediseño.

El coordinador releyó en el código una parte: NS1, NS2, NC1, NC3, NC4, NC7, NB1 a NB4, las migraciones del muro de NB6, NE1, NE3, NE4, la falta de `requestId` al crear un borrador (NE6), ND1, ND3, el tope por sesión de ND5, ND7 y la configuración de ND8. El resto queda confirmado sólo por su revisor: NC5, NC6, NB5, NB7 a NB9, NE2, NE5, NE7, NE8, la parte de `X-Request-Id` de NE6, ND2, ND4 y ND6.

- Lectura estática. No se ejecutaron pruebas, build, la aplicación ni ninguna base.
- No se leyeron `.env` ni `.test-artifacts/`.
- El repositorio no tiene configuración de producción: TLS, cifrado de disco y de bucket pueden estar resueltos fuera del árbol.
- Sin revisar: workers de visuales de Foxy, cuerpos de los disparadores de las migraciones `202610150002/3`, `p6_*` y `file_custody`, `apps/shared-ui/document-pdf.ts`, el chequeo de rol de `relate` en biblioteca, y el tope de las listas de miembros, invitaciones, biblioteca y entregas.
- Los costos de carga (pool, índices, cursores) no se midieron.

Comprobaciones ejecutadas: `npm audit --omit=dev` (3 vulnerabilidades), `npm run docs:check` (272 archivos, 1421 enlaces, 0 problemas), `scripts/complexity.mjs` y `scripts/static-sql.mjs` (sólo lectura).

## Qué está bien resuelto

- **Cifrado propio.** Los sobres de códigos de aula, recibos de lotes e invitaciones y el outbox de mail usan AES-256-GCM con IV aleatorio de 12 bytes, datos asociados con versión, identificador de clave y propósito, claves de 32 bytes validadas y anillo de claves anteriores.
- **Contraseñas y tokens.** Argon2id (m=19456 KiB, t=2, p=1) con verificación de costo equivalente para cuentas inexistentes. Tokens de 256 bits guardados como digest. HMAC-SHA256 con claves separadas por propósito y `timingSafeEqual` para CSRF, cursores y códigos de aula.
- **Tránsito ya restringido.** Web a API sólo por https o loopback; S3 por https salvo loopback; ClamAV y el conversor de Office sólo en loopback; cookie `__Host-`, `Secure`, `HttpOnly`, `SameSite=Lax`.
- **Rutas nuevas.** El revisor de seguridad no encontró acceso a recursos ajenos en la vista previa del plan, `SAVE_TURN_AS_NOTE`, el módulo `study` de Inicio, fijar en el muro, la corrección con IA a pedido, el estudio compartido ni el borrado de cuenta con la bandera apagada. Relacionar materiales con temas pasa por la misma entrada que los demás cambios de biblioteca (`this.classroom(tx, actor, classroomId, true, true)`), busca material y temas dentro del aula y corre en la transacción; no se abrió ese control de acceso ni el lado de actividades. De Origin y CSRF en estas rutas sólo se vio que usan la entrada de escritura común. La vista previa del plan no excluye aulas archivadas, igual que la importación anterior: queda anotado, no como hallazgo. La hoja FoxMind de la API usa nombres de archivo fijos, sin recorrido de rutas.
- **Esquema.** Todas las fechas son `timestamptz` y las notas `NUMERIC`. Ninguna función usa `SECURITY DEFINER`. `material_topics` y `wall_replies.reply_to` usan claves compuestas; «una publicación fijada por aula» es un índice único parcial real.
- **Líneas base.** Según el revisor de arquitectura, durante el rediseño no creció ninguna: complejidad (24 entradas, máximo 58, antes 26 y 67), cruces de pruebas (238), colas y temporizadores de `bootstrap`. `teacher_id` fuera de classrooms está congelado en 36 (`tests/classroom-access-sql-guard.test.mjs`, leído por el coordinador). El revisor contó 100 consultas no estáticas con `scripts/static-sql.mjs`, sin cambios archivo por archivo desde `cc4998bb`; `data-model.md` anota 147 y esa diferencia no se reconcilió. El grafo de imports entre módulos sigue sin ciclos.

## Seguridad y cifrado

| # | Severidad | Hallazgo | Ubicación | Estado |
| --- | --- | --- | --- | --- |
| NS1 | Media | Avisos nuevos sobre versiones que no cambiaron desde `c5298e77`: `npm audit` daba 0 y ahora da 3. `fast-xml-parser@5.12.0` (ReDoS en el validador) procesa XML de archivos subidos; lo acota un worker con plazo. `ws` llega por `@google/genai` y `cross-spawn` por herramientas de Prisma; no parecen alcanzables. | `package.json`; `apps/api/src/modules/files/custody/infrastructure/content-worker.ts` | Confirmado |
| NS2 | Media | Desde el corte 15 el único freno diario de IA es el global. Una reserva que vence sin uso informado consume el global entero y, en el mensual, queda a cargo de la plataforma. Una cuenta puede gastar del global hasta su saldo cada día, y el registro es abierto. | `apps/api/src/platform/ai/text-budget.ts:43-54`; `monthly-budget.ts` | Mecanismo confirmado; agotamiento plausible |
| NC1 | Media | La API no exige TLS hacia Postgres: no pasa opción `ssl` y acepta `DATABASE_URL` sin `sslmode` aunque el host no sea loopback. S3 sí lo restringe. | `apps/api/src/platform/configuration.ts:10-17`; `platform/database/prisma.service.ts:10-16` | Plausible |
| NC2 | Media | Contenido de menores y datos personales en texto plano: correo y nombre, respuestas de desarrollo, turnos de Foxy y el documento de las carpetas de Estudio. La protección en reposo depende entera del cifrado del volumen y del backup, que el repositorio no exige ni documenta. | `prisma/schema.prisma` (`users`, `answers`, `foxy_turns`, `study_folders`) | Ausencia confirmada; riesgo plausible |
| NC3 | Baja | Las subidas a S3 no piden cifrado del lado del servidor. | `apps/api/src/modules/files/custody/infrastructure/storage.ts:59-63` | Ausencia confirmada; impacto plausible |
| NC4 | Baja | El backup se escribe sin cifrar y con permisos por defecto; cifrarlo es un paso manual. | `scripts/database-backup.mjs:34-39` | Confirmado |
| NC5 | Baja | Los dos emisores de correo son SMTP en claro a `127.0.0.1`. No hay emisor de producción con TLS en el árbol. | `apps/api/src/modules/identity/mail-delivery/infrastructure/mail/account-mail.service.ts`; `classrooms/invitations/infrastructure/delivery.ts` | Ausencia confirmada; riesgo plausible |
| NC6 | Baja | HSTS sólo sale si el borde manda `x-forwarded-proto: https`. | `apps/web/next.config.mjs` | Plausible |
| NC7 | Baja | Al abrir un sobre no se fija el largo de la etiqueta de autenticación ni el largo mínimo. Sin impacto demostrado. | `apps/api/src/modules/classrooms/invitations/infrastructure/delivery-envelope.ts:20-24` | Confirmado |

## Base de datos y relaciones

| # | Severidad | Hallazgo | Ubicación | Estado |
| --- | --- | --- | --- | --- |
| NB1 | Media | `foxy_publications.unit_id` y `topic_id` no tienen clave foránea, y `material_id` y `file_id` tienen claves simples sin `classroom_id`. La base no ata la publicación al tema o material de su propia aula. | `prisma/migrations/202610310008_foxy_publications/migration.sql:4-5` | Confirmado |
| NB2 | Media | `student_ai_reports` y `teacher_writing_reports` tienen claves separadas a inscripción, aula y período: la base acepta un informe con la inscripción de un aula y el `classroom_id` de otra. | `prisma/migrations/202610280001_student_ai/migration.sql:2-3`; `202611190002_teacher_writing_analysis` | Confirmado |
| NB3 | Media | La prueba de índices justifica 55 claves foráneas sin índice con que sus padres nunca se borran. La purga de Foxy ya borra `foxy_resources`, `foxy_conversations` y `chat_attachments`, y cada borrado recorre entera la tabla hija. | `tests/foreign-key-indexes-database.test.mjs:12-13`; `apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts:38-50` | Borrado confirmado; costo plausible |
| NB4 | Media | El borrado de cuenta no alcanza todo el texto libre. El disparador de trabajos visuales prohíbe borrar y cambiar `prompt`, `selection` y `snapshot`; el paso de Foxy sólo marca las visuales como descartadas. Los recibos cifrados de lotes de invitación conservan correos de destinatarios. La [especificación](../engineering/identity/account-deletion.md) dice «borrar» para las visuales privadas. | `prisma/migrations/202611150004_foxy_cancellation/migration.sql:8-14`; `apps/api/src/modules/foxy/conversations/infrastructure/account-erasure.ts` | Confirmado |
| NB5 | Baja | La regla de `NOT VALID` más `VALIDATE` se cumple dentro de la misma migración, que Prisma corre en una transacción: el bloqueo dura todo el escaneo igual. | migraciones `202612090005`, `202612100001`, `202612100003`, `202612110001` | Confirmado por semántica de PostgreSQL |
| NB6 | Baja | Invariantes que sólo sostiene el código: una respuesta del muro puede apuntarse a sí misma; una publicación puede quedar fijada y retirada; `repeat_weekdays` admite días repetidos; una actividad «con rúbrica» puede no tener rúbrica. | migraciones `202612090002`, `202612090003`, `202612090004`, `202612100003` | Confirmado |
| NB7 | Baja | «Una propuesta de corrección vigente por entrega» se cumple sólo por código, y las instantáneas de rúbrica del trabajo no son inmutables. El disparador que fija el modo de corrección lee `attempts` sin bloquear. | migraciones `202612100014`, `202612100015`, `202612090004` | Plausible |
| NB8 | Baja | En Estudio, dueño y carpeta tienen claves separadas en cargas, imágenes, repasos y adjuntos: falta la unicidad `(id, owner_id)` en `study_folders`. | `prisma/schema.prisma` (`StudyFolderUpload`, `StudyImageAsset`, `StudyReviewSession`) | Confirmado |
| NB9 | Baja | Las tarifas de `foxy_turns` son de doble precisión; el resto del dinero va en microdólares enteros. | `prisma/schema.prisma` (`FoxyTurn`) | Confirmado |
| NB10 | Baja | `data-model.md` declara 71 modelos y 72 migraciones; hay 73 y 87. Faltan en la tabla `MaterialTopic`, `StudySharedStrategy`, `StudyProgressShare`, `StudyImageAsset` y `TeacherWritingReport`, y el diagrama omite muro, Foxy, Estudio y corrección con IA. También anota 38 usos de `teacher_id`; el guard congela 36. | `docs/engineering/data-model.md:3` | Confirmado |

Relaciones que le faltan al diagrama de `data-model.md`:

- `Material` → `MaterialTopic` ← `Topic`, y `ActivityTopic` ← `Topic`;
- `WallPost` → `WallReply`, y `WallReply` → `WallReply` (respuesta a otra respuesta);
- `StudyFolder` → `Classroom` (aula vinculada), `StudyFolder` → `StudyProgressShare`, y `StudySharedStrategy` → `MembershipPeriod`;
- `Attempt` → `GradingAiJob` ← `Activity`;
- `Enrollment` y `MembershipPeriod` → `StudentAiReport` y `TeacherWritingReport`;
- `FoxyConversation` → `FoxyTurn` → `FoxyResource` → `FoxyPublication` → `Material`;
- `StudyReviewSession` → `AgendaEvent`, que queda en nulo al borrar el evento.

## Endpoints y contratos

La API expone unas 184 operaciones de negocio bajo `/api/v1`, según el conteo del revisor, más dos de salud que no pasan por los proxies. El único OpenAPI cubre las 14 de identidad. Los contratos sumados desde el 30 de noviembre coinciden entre API y web en sus valores.

| Dominio | Operaciones | Qué cubre |
| --- | --- | --- |
| Identidad | 14 | Sesión, CSRF, registro, verificación, recuperación, cuenta y borrado (con bandera) |
| Archivos | 5 | Intención de subida, uso, estado y contenido |
| Adjuntos de chat | 7 | Listar, subir, borrar y leer, para docente y estudiante |
| Aulas: catálogo e ingreso | 28 | Aulas, borradores, códigos, invitaciones y lotes, miembros, historial, ajustes |
| Plan, biblioteca y muro | 11 | Plan, extracción curricular, biblioteca y muro, por comandos |
| Actividades | 11 | Autoría, plazo, vista previa y generación con IA |
| Participación | 16 | Sesión, intentos, respuestas, entregas e historial |
| Corrección y seguimiento | 16 | Corrección, publicación, corrección con IA, progreso y apoyo docente |
| Avisos | 6 | Bandeja paginada y marcas de lectura, bajo `classrooms/notifications` |
| Agenda | 9 | Rango, próximos, eventos y ocurrencias |
| Inicio | 2 | Resumen y diez módulos paginados |
| Cupo de IA | 2 | Saldo y flujo de eventos |
| Foxy | 36 | Conversaciones, turnos, fuentes, visuales, recursos y publicaciones |
| Estudio | 21 | Carpetas, un endpoint de comandos con 22 acciones, compartir, repasos y cargas |

Dos dialectos de comando conviven: aulas usa `{revision, operation:{action}}` en minúsculas, y Estudio `{revision, requestId?, action}` en mayúsculas. Los dos dan una revisión única con control de concurrencia; a cambio, la autorización por acción queda dentro del servicio y el proxy no puede limitar por acción. Conviene conservarlos y describirlos como unión discriminada en `src/core/contracts`.

| # | Impacto | Hallazgo | Ubicación | Estado |
| --- | --- | --- | --- | --- |
| NE1 | Medio | El sobre de error tiene cuatro formas según el host (`{code}`, `{code,requestId}`, `{code,details}`, `{code,quota}`), y el mismo problema recibe códigos distintos: `VALIDATION_ERROR` 422 en identidad, `INVALID_INPUT` 400 en el resto; una ruta desconocida de aulas responde 404 con `INVALID_INPUT`. | `apps/api/src/bootstrap/academic-http.ts:151-170`; `modules/study/folders/presentation/http.ts:94-97`; `modules/foxy/presentation/http.ts:8-13` | Confirmado |
| NE2 | Medio | El saldo de IA agotado se avisa de tres maneras: 200 con estado `FAILED`, 429 con `quota` y 429 sin `quota`. | `modules/grading/`, `modules/study/`, `modules/foxy/` | Confirmado |
| NE3 | Medio | Cuatro mecanismos de paginación. El cursor de Inicio se firma con una clave aleatoria por proceso: un reinicio o una segunda instancia lo invalida. El de Agenda no está firmado. | `modules/home/dashboard/infrastructure/cursor.ts:4`; `modules/agenda/events/application/pagination.ts:9-22` | Confirmado |
| NE4 | Medio | Listas sin límite: actividades de un aula y aulas propias. Agenda ordena toda la ventana en memoria antes de paginar. | `modules/activities/authoring/infrastructure/authoring-repository.ts:6-7` | Confirmado |
| NE5 | Medio | No hay esquema de validación compartido: la entrada se valida con guardas a mano y la web no valida respuestas, salvo Inicio y la cuota. Los DTO de Estudio están copiados a mano en la web. | `apps/web/src/features/study/model/study-contracts.ts`; `modules/study/domain/state.ts` | Confirmado |
| NE6 | Medio | `requestId` significa dos cosas (correlación y clave de idempotencia), y tres transportes no mandan `X-Request-Id`. Crear un borrador de aula, invitar y abrir una subida no tienen protección ante doble envío. | `apps/api/src/bootstrap/application.ts`; `modules/classrooms/catalog/presentation/academic-routes.ts:17` | Confirmado; el doble borrador no se reprodujo |
| NE7 | Bajo | Un recurso ajeno responde 403 en aulas, agenda y Estudio, y 404 en Foxy. Aulas responde 200 a todo, también al crear. | `src/core/domain/classrooms/policy.ts`; `apps/api/src/bootstrap/academic-http.ts:149` | Confirmado |
| NE8 | Bajo | Restos sin uso: la lista vieja `GET classrooms/notifications`, `createFileClient` y la rama de respaldo del token CSRF. Cada mutación de cuenta hace cinco pedidos. | `apps/web/src/application/server/classroom-proxy.ts`; `apps/web/src/features/files/api/client.ts` | Confirmado |

### Propuestas

Ninguna está implementada. El orden es el recomendado.

| # | Cambio | Contrato | Tamaño |
| --- | --- | --- | --- |
| P1 | Sobre único `{error:{code, requestId, details?}}` con una función común en `platform/http`, y `X-Request-Id` en todos los transportes. `quota` pasa a `details.quota` y se conserva duplicado una versión. | Aditivo para la web; cambia lo que fija `tests/api-error-characterization.test.mjs` | M |
| P2 | Catálogo único de códigos y estados en `src/core/contracts`, sin renombrar códigos. | Aditivo | S |
| P3 | Saldo agotado: 429 con `details.quota` en Foxy, y `quota` sumado a los estados `FAILED`. | Aditivo | S |
| P4 | `Page<T> = {items, nextCursor}` con el firmador de plataforma y una clave de configuración para Inicio y Agenda. `?limit&cursor` opcional en actividades y aulas. | Aditivo; invalida los cursores en curso | M |
| P5 | DTO de Estudio en `src/core/contracts`, importados por ambos lados. | Sólo tipos | S |
| P6 | Manifiesto de rutas en `src/core/contracts`, leído por los proxies y por una prueba de paridad; el OpenAPI de cada dominio se genera desde ahí. | Aditivo | L |
| P7 | Esquema de validación compartido. Suma una dependencia, así que es decisión del usuario: seguir con guardas, TypeBox o Zod. | Neutro si conserva los códigos | L |
| P8 | `requestId` opcional en el cuerpo para crear borrador, invitar y abrir una subida, con recibo. | Aditivo | M |
| P9 | Retirar la lista vieja de avisos y la rama de respaldo del token; reusar la fuente de CSRF en la cuenta. | Rompe sólo para consumidores externos | S |

Qué toca cada una, según el revisor de contratos:

| # | Web afectada | Pruebas |
| --- | --- | --- |
| P1 | `agenda-client.ts` (lee `details`) y `study-error.ts` (lee `quota`); ningún cliente lee `error.requestId` | `tests/api-error-characterization.test.mjs`, `apps/api/src/platform/http/json-response.test.mjs` |
| P2 | Tipos de `client-error.ts` | Las mismas de P1 |
| P3 | `foxy-client.ts`, `CorregirConFoxy.tsx` | Las de Foxy y de corrección con IA |
| P4 | Clientes de agenda, Inicio, Foxy y autoría de actividades | Las de agenda, Inicio, Foxy, autoría y del cursor firmado |
| P5 | `apps/web/src/features/study/model/study-contracts.ts` y quienes lo importan | Compilación y reglas de límites |
| P6 | Todos los `*-proxy.ts` | Las de proxies, más una prueba nueva de paridad |
| P7 | Lectores de entrada de `src/core/domain` | Las de validación por dominio |
| P8 | Clientes de aulas y de archivos | Las de borradores, invitaciones y archivos |
| P9 | `classroom-proxy.ts`, `account-client.ts` | Las del proxy de aulas y de cuenta |

## Arquitectura y organización

| # | Impacto | Hallazgo | Ubicación | Estado |
| --- | --- | --- | --- | --- |
| ND1 | Medio | D1 se cerró del lado docente. El predicado de membresía vigente del estudiante (`ended_at IS NULL`) sigue copiado fuera de classrooms, en 21 archivos de seis módulos, sin guard. | `apps/api/src/modules/` (grading, participation, home, study, files, communication) | Confirmado |
| ND2 | Medio | Dependencias inversas por datos que el detector de imports no ve: agenda lee tablas de Estudio mientras Estudio importa agenda; files lee tablas de classrooms, Foxy y Estudio. Inicio importa dos módulos y lee tablas de diez. | `apps/api/src/modules/agenda/events/infrastructure/event-repository.ts` | Confirmado; conteos del revisor |
| ND3 | Medio | `files/custody/infrastructure` reúne 43 archivos: lectores para Foxy, corrección, actividades y Estudio, extracción de texto y el servicio de adjuntos. La capacidad `chat-attachments` sólo tiene su política. | `apps/api/src/modules/files/custody/infrastructure/` | Confirmado |
| ND4 | Medio | El ejecutor de IA neutral se vuelve a envolver como cliente Gemini en cinco de las seis tareas, y los prompts se arman con tipos de `@google/genai` dentro de los módulos. Activar Claude depende de esa doble traducción. | `apps/api/src/platform/ai/sdk-text-compat.ts` | Estructura confirmada; riesgo plausible |
| ND5 | Medio | Un solo pool de 5 conexiones con plazo de 1 s sirve a HTTP y a unos 20 bucles periódicos. El flujo de cupo de IA muestrea cada 900 ms, admite 6 conexiones por sesión y no tiene tope global. | `apps/api/src/platform/database/prisma.service.ts:11`; `bootstrap/ai-quota-http.ts:16-18` | Plausible |
| ND6 | Bajo | Las funciones con complejidad entre 26 y 30 pasaron de 11 a 17: se acumulan bajo el tope. | `scripts/complexity.mjs` | Confirmado por el revisor |
| ND7 | Bajo | `IdentityRuntime` es una clase de 30 kB con 14 casos de uso. `study/application/home-resume.ts` es el único SQL en una capa de aplicación. | `apps/api/src/modules/identity/accounts/application/runtime.ts`; `modules/study/application/home-resume.ts:11-19` | Confirmado |
| ND8 | Bajo | Nombres que no significan lo mismo entre módulos (`runtime`, `service`, `http`, `transport`), 182 pruebas dentro de `src` sin criterio escrito, y `apps/api/tsconfig.json` compila los `.test.ts`. `bootstrap` y `platform/ai` son listas planas de 49 y 28 archivos. | `apps/api/tsconfig.json:18` | Confirmado |
| ND9 | Bajo | Nombres por fase que ya no describen nada (170 pruebas `p<n>-*`, 29 scripts, `compose.p4.yaml`), y un paquete raíz llamado `foxmind-database-foundation` con las dependencias de web y API juntas. | `package.json` | Confirmado |

Reorganización sugerida, sin cambiar comportamiento:

```text
modules/files/custody/infrastructure/ (43)
  -> custody/infrastructure/            almacenamiento, escáner, promoción, acceso, limpieza
  -> document-text/infrastructure/      docx, pptx, Office heredado, guardas de PDF
  -> chat-attachments/infrastructure/   servicio y custodia de adjuntos
  -> custody/infrastructure/consumers/  lectores para Foxy, corrección, actividades, plan y Estudio
modules/study/application/home-resume.ts -> study/folders/infrastructure/home-resume.ts
modules/identity/accounts/application/runtime.ts -> sesión, registro, recuperación, perfil y borrado
platform/ai/ (28 planos)  -> providers/ · budget/ · execution/
bootstrap/ (49 planos)    -> academic/ · files/ · foxy/ · identity/ · study/ · http/
```

Cada movimiento obliga a actualizar las líneas base de complejidad y de pruebas, el inventario de suites y el mapa documental. Mover `bootstrap` exige además que `tests/bootstrap-composition.test.mjs` recorra subcarpetas. `apps/api/src/application.ts` y `configuration.ts` son reexportaciones que usan 28 pruebas y scripts: no se tocan.

## Orden recomendado

1. **Antes de exponer a usuarios reales:** NS1, NC1, y decidir NC2 a NC5 junto con el despliegue.
2. **Antes de activar el borrado de cuenta:** NB4.
3. **Integridad de bajo costo:** NB1, NB2, NB3 y NB6, con migraciones aditivas.
4. **Contratos:** P1 a P5.
5. **Deuda estructural:** ND1, ND3, P6 y P7.

## Decisiones pendientes del usuario

- Qué bloque implementar primero.
- NS2: si se agrega un freno por cuenta al presupuesto global, o se cobra al actor la reserva vencida. Toca la decisión AR-7.
- NC2: si alcanza con exigir cifrado de volumen y backup, o se cifra por columna el contenido de menores.
- P1: cambiar lo que fija la prueba de caracterización de errores.
- P7: sumar o no una librería de esquemas.
- ND9: renombrar los restos por fase y pasar a workspaces.

## Cambios, comprobaciones y siguiente paso

Cambios de esta sesión: este registro, su entrada en `docs/documentation-map.json` y su enlace en `docs/verification/README.md`. No se modificó código de producto ni se hicieron commits.

Primer paso pendiente: que el usuario elija el bloque a remediar; recién entonces abrir el tablero en `odd/tasks/`.
