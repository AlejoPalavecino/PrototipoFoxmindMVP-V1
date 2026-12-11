> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# B · Aulas y aula por dentro: relevamiento para el mapa de migración

**Base:** repo en la rama `claude/rediseno-migracion-mapa`, commit e93df133. Solo lectura.

**Dominio:** Mis aulas, asistente de creación, unirse con código, invitaciones, y el interior del aula: Plan, Muro, Biblioteca, lista de Actividades, Estudiantes/ficha, Mi progreso y Ajustes.

**Fuera de alcance:** crear, resolver y corregir actividades.

**Marcas:**
- **[leído]:** abrí el código.
- **[inferido]:** sale del nombre o de una lectura parcial.

Las rutas son relativas a la raíz del repo.

---

## 1. Pantallas

### 1.1 Cómo se rutea hoy y cómo en la maqueta (punto a)

| Aspecto | Maqueta | Hoy en la app | Marca |
|---|---|---|---|
| Lista de aulas | `#/aulas` (design/foxmind-rediseno/js/inicio.js:106-135) | `/mis-aulas`: apps/web/pages/mis-aulas.tsx → screens/classrooms-screen.tsx → application/workflows/classroom-collection/ClassroomsApp.tsx | [leído] |
| Entrar a un aula | `#/aula/<id>/<pestaña>[/<sub>]`, con la expresión de aula.js:229 `/aula/(\w+)/(plan\|muro\|biblioteca\|actividades\|estudiantes\|progreso\|ajustes)(?:/([\w-]+))?` | La misma página `/mis-aulas?aula=<id>`. Al entrar se hace `router.push('/mis-aulas?aula=<id>')` (classrooms-screen.tsx:86). Además ClassroomsApp guarda `classroomId` en estado interno | [leído] |
| Pestaña activa | Va en la URL | Estado `tab` en useState de ClassroomWorkspace.tsx; no está en la URL. La pestaña inicial sale de `homeClassroomTab` (classroom-home-target.ts:3-10), que vale `plan` por defecto | [leído] |
| Subrecurso | `/plan/<unidad-tema>` y `/estudiantes/<id>` (ficha) | El tema elegido y la ficha (TeacherSupportDialog, ClassroomWorkspace.tsx:586-623) son estado o diálogo, sin URL | [leído] |
| Otros parámetros de entrada | — | `invitacion` (classrooms-screen.tsx:78), `notificacion` (96-98), `destino` (destinations.ts:7-34), `section` (HomeClassCards.tsx:11; `classroomHomeDestination` no lo interpreta) y `actividad` (agenda-screen.tsx:114) | [leído] |
| Asistente | `#/crear/aula` o `#/crear/aula/<borrador>`, con el paso como estado de la vista (asistente.js) | Componente montado dentro de ClassroomsApp (estado `draft`); la URL sigue siendo `/mis-aulas` | [leído] |

**Qué implica.** Para tener una URL por pestaña hay que crear páginas nuevas, por ejemplo `pages/aulas/[id]/[[...seccion]].tsx` [inferido]. Además hay que reescribir todos los armadores de enlaces a `/mis-aulas?aula=`:
- apps/web/src/application/navigation/destinations.ts:7-34
- src/core/domain/classrooms/brujula-search.ts:52-57
- account-navbar.tsx:51 y :60
- HomeClassCards.tsx:11
- notification-destinations.ts:6-11
- agenda-screen.tsx:114
- use-agenda-target.ts:8
- ClassroomsApp.tsx:204
- el enlace del correo de invitación que arma la API: `/mis-aulas?invitacion=` en invitations-operations.ts:76

Hay 26 archivos de tests/ que contienen `mis-aulas?` [leído, por grep].

**Recomendación:** dejar una redirección desde `/mis-aulas?aula=` para no romper los enlaces de correos ya enviados [inferido].

### 1.2 Pantalla por pantalla

| Ruta de la maqueta | Qué muestra y qué hace (maqueta) | Equivalente hoy | Qué cambia | Marca |
|---|---|---|---|---|
| `#/aulas`, docente | Pestañas Activas, Borradores y Archivadas (Archivadas muestra siempre el estado vacío). Tarjeta con portada, «materia · grupo», «X de N temas dados» y alumnos. Mosaico «Crear aula». Fila de borrador «quedaste en el paso N … · guardado ayer» con retomar y descartar con deshacer (inicio.js:106-135; asistente.js:21) | ClassroomCollection (búsqueda, filtros, estados active/pending/archived), ClassroomCollectionHero («Crear aula» / «Unirme con código») y PendingClassroomCard («Paso N de 4», «Continuar creación»). Datos de GET '', /drafts e /invitations (collection-api.ts:15-20). El borrado de borrador es un diálogo con confirmación (ClassroomsApp.tsx:320-338) | El héroe pasa a mosaico. Descartar pasa a tener deshacer en lugar de confirmación. Aparece el texto «guardado ayer», que requiere fecha en el borrador (hoy no la tiene). La búsqueda de la colección no aparece en la maqueta | [leído] |
| `#/aulas`, estudiante | Tarjeta de invitación en línea («Ahora no» / «Sumarme») y diálogo de código XXXX-XXXX → «Buscar aula» → vista previa → «Sumarme a esta aula» (inicio.js:125-135) | Diálogo de unión (ClassroomsApp.tsx:339-384) que usa enrollment-api.ts: /codes/preview, /codes/confirm e /invitations/{id}/{accept\|decline} | Se mantiene el flujo; cambia la presentación | [leído] |
| `#/crear/aula` | Asistente de 4 pasos (ver 1.3) | ClassroomWizard.tsx (643 líneas) | Ver 1.3 | [leído] |
| Cabecera del aula | Fondo de color `a.color` con textura sembrada (aula.js:14-18); texto oscuro o blanco según la luminancia (19); foto de portada. Cifras del docente: alumnos, «X de N temas dados», entregas por corregir. Cifras del estudiante: docente, temas dados, actividades abiertas. Acción «Invitar» (docente) o «Mi carpeta de estudio / Estudiar esta aula» (estudiante). «Volver a Mis aulas» (aula.js:26-35) | ClassroomHeader.tsx: portada en miniatura (`learningCover(coverKey)`), pendingCount con «por revisar» / «por hacer», temas dados sobre el total, «Invitar» o «Mi progreso». No usa color | Hay que agregar el color (no existe en el contrato), cambiar los textos de las cifras y cambiar la acción del estudiante | [leído] |
| `#/aula/:id/plan` | Tarjeta superior «Tu grupo va por» / «Ahora están viendo» con barra segmentada por unidad y «Ir a ese tema». El tema actual es el primero no dado (aula.js:39). Unidades plegables: Terminada, En curso, Todavía no empezó. Temas: Dado, Estamos acá, Próximo. Un tema abierto muestra Materiales (Subir, Relacionar) y Actividades (Crear, Relacionar). Docente: «Marcar como dado en clase» / «Volver a pendiente» con deshacer (96). Estudiante: «Estudiar este tema con Foxy». Panel Relacionar con búsqueda, casillas, confirmar y deshacer (69-89) | Plan.tsx y PlanWorkspace.tsx (302 líneas, lista y detalle de temas). Materiales filtrados por topicId o por unitId (130-137) y actividades por topicIds (138-139). Marcar dado/pendiente (231-235). El enlace del estudiante es `/carpetas-de-estudio?crear=1&aula=` | Cambia la estructura: tarjeta «estamos acá» y unidades plegables. «Relacionar» no existe (ver 3). El estudiante pasa a estudiar por tema | [leído] |
| `#/aula/:id/muro` | Publicaciones con un nivel de respuestas; la respuesta puede indicar a quién contesta (campo `a`). Etiquetas «Docente» y «Fijado». Redactor «Lo ve toda el aula» (aula.js:151-170). Sin título ni tipo visibles | Wall.tsx (566 líneas): un nivel de respuestas con cursor, editar y borrar, tipo Aviso o Consulta, título | Hay que agregar «a quién responde», el rol del autor y fijar. Título, tipo, editar y borrar no aparecen en la maqueta (ver 5) | [leído] |
| `#/aula/:id/biblioteca` | Búsqueda, filtro por unidad y «Subir material» (docente). Diálogo con Un archivo / Un apunte escrito, título, unidad, tema y descripción opcional; el aviso dice «PDF, Word y PowerPoint hasta 20 MB · imágenes, Excel y ZIP hasta 50 MB». Panel del material: vista previa, Archivo, Publicado, Tema, «También en», «Se usa en», Descargar / Ver completo / Retirar con deshacer (aula.js:99-141). No tiene «Analizar con Foxy» | MaterialCatalog.tsx (336 líneas; búsqueda, filtro por unidad y tema, etiquetas resourceUse), MaterialReader.tsx (vista previa y Descargar, 56-57), MaterialPublishing.tsx y MaterialForm.tsx (dos pasos) | «También en» requiere relación con varios temas (no existe). «Retirar con deshacer» choca con el borrado con `confirm:true` (library.ts:119-127). Hay que verificar que los límites de tamaño coincidan con la API (no lo verifiqué) | [leído] |
| `#/aula/:id/actividades` | Cantidad de publicadas y borradores, más «Crear actividad» (aula.js:146-148) | La pestaña activities de ClassroomWorkspace (GET /{id}/activities, ClassroomWorkspace.tsx:87) | La lista se mantiene; el detalle pertenece a otro dominio | [leído] |
| `#/aula/:id/estudiantes` | Tabla con Estudiante, Acompañamiento, Promedio, Entregas a término (tira) y Ver ficha (aula.js:189-193) | Docente: pestaña members (ClassroomRoster, ClassroomMembers) y pestaña progress (Progress), por separado | Une el plantel con el progreso. La gestión de invitaciones y códigos pasa a Ajustes o al diálogo «Invitar» | [leído] |
| `#/aula/:id/estudiantes/:sid` (ficha) | Estado y motivo. KPI: Promedio publicado, Entregas a término, Estudio propio. Gráfico de notas con línea en 6, tira de entregas, Puntos fuertes / Para reforzar, nota de estudio compartido. «Lectura de Foxy» con «Pedir lectura» (alrededor del 1 % del saldo). Pie: «Escribirle», «Ver sus entregas» y un menú con Análisis de escritura (pronto), Ver progreso por tema (pronto) y Dar de baja (aula.js:200-221) | TeacherSupportDialog con Progress y StudentAiSummary (ClassroomWorkspace.tsx:586-623); teacher-support-client.ts; GET /members/{sid}, /support y /ai-summary; baja con POST /members/{sid}/remove (618 y 656) | No existen «Pedir lectura» bajo demanda ni «Escribirle». Pasa a ser una página con URL | [leído] |
| `#/aula/:id/progreso` (estudiante) | Gráfico de notas, tabla con devolución, Para reforzar, Lo que mejor te sale (aula.js:224-227) | Pestaña «Mi progreso» (Progress, scope self; grading/api.ts:41) | Para reforzar y Lo que mejor te sale no tienen fuente para el propio estudiante (las observaciones son sólo para el docente) | [leído] |
| `#/aula/:id/ajustes` | Nombre (máximo 60), materia, grupo, año editable. Código de acceso con copiar. Invitar por correo. «Generar un código nuevo» con confirmación. Archivar con confirmación. Sin interruptor de IA y sin selector de portada (aula.js:173-186) | ClassroomSettings.tsx (221 líneas): nombre, materia, división, año sólo lectura («Se define al crear el aula»), interruptor «Corrección asistida» (131-155), selector de portada (156-173), archivar y reactivar (205). El código y las invitaciones viven en ClassroomMembers.tsx (45, 90, 111) | Quitar el interruptor (decisión REQ-016). El selector de portada no aparece (ver 5). El año pasa a editable aunque la API ya lo acepta en PATCH. El código y las invitaciones se mudan a Ajustes | [leído] |
| Pestañas que la maqueta no tiene | — | Docente: progress (Progreso) y history (Historial). Estudiante: Compañeros, donde está «Salir de esta aula» con POST /leave (ClassroomWorkspace.tsx:550-583). Pestañas definidas en ClassroomNavigation.tsx | Ver 5 | [leído] |

Las pestañas de la maqueta están en aula.js:28. Docente: plan, muro, biblioteca, actividades, estudiantes, ajustes. Estudiante: plan, muro, biblioteca, actividades, progreso [leído].

### 1.3 Asistente de creación (punto b)

| Aspecto | Maqueta (asistente.js) | Hoy (ClassroomWizard.tsx y otros) | Marca |
|---|---|---|---|
| Pasos | 4: datos, origen, unidades y temas, resumen | 4: Tu aula, El programa, El recorrido, Todo listo | [leído] |
| Paso 1 | Nombre (máximo 60), Materia de una lista fija (MATERIAS) que fija la portada sola, Grupo opcional, 7 portadas. Sin año ni zona horaria | WizardGeneral: nombre, materia y división obligatorios, academicYear y timezone; ClassroomWizardCover | [leído] |
| Paso 2 | Origen «programa» (subir el archivo; el botón «Analizar con Foxy» muestra la carga) o «a mano» (sin archivo). Flujo «as-falla» cuando Foxy no encuentra unidades | El archivo es obligatorio en los dos métodos (wizard-validation.ts:11-16). Método ai o manual, habilitado recién con el archivo listo. ClassroomProcessing muestra subida, análisis y error | [leído] |
| Paso 3 | Editor que dice «Foxy lo armó… Cuando continuás, queda aceptado.» Deshacer, mover y quitar unidades | usePlanExtraction más WizardSuggestions/ExtractionEditor; hay que pulsar «Usar unidades revisadas» (POST …/apply) y confirmar el reemplazo | [leído] |
| Paso 4 | Resumen con Editar / Cambiar; «Te damos un código» | Todo listo y publicar (POST /drafts/{id}/publish) | [leído] |
| Navegación | El riel deja saltar a cualquier paso ya visitado | El riel sólo deja volver (`disabled={blocked \|\| index > step}`, ClassroomWizard.tsx:417) | [leído] |
| Borradores | «Guardar y salir» guarda sólo si hay nombre; se retoma en su paso; descartar con deshacer. El README dice que en la maqueta los borradores sólo duran la visita (design/foxmind-rediseno/README.md:68-84) | El borrador se crea en el servidor al pulsar «Crear» (ClassroomsApp.tsx:278), se autoguarda cada 650 ms (PATCH /drafts/{id}) y se retoma por `payload.wizardStep`. La especificación admite borradores sin nombre (docs/foxmind-v1-functional-spec.md §3, 37-55) | [leído] |
| Al publicar | Navega a `#/aula/<id>/plan` y muestra un diálogo de éxito con el código e «Invitar por correo» | onPublished vuelve a Mis aulas con un aviso e ignora el id y el código (ClassroomsApp.tsx:235-248), aunque publish devuelve `{id, code}` | [leído] |
| Diálogo «Invitar» | Copiar código, área de correos, «Hasta 40 por vez» (asistente.js:164-169) | InvitationBatchDialog.tsx (29, 62) e invitation-batch.ts (43, 47) con POST /invitations/batch. No verifiqué el tope de 40 contra la API | [leído] / tope [inferido] |
| Alfabeto del código | `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, que incluye U | src/core/domain/classrooms/access-code.ts: 8 caracteres, excluye U. La especificación §3 todavía dice «seis dígitos», lo que está desactualizado | [leído] |

---

## 2. Inventario de endpoints existentes del dominio

**Rutas de la API.** Se registran en apps/api/src/bootstrap/academic-http.ts:80-88 (lista de AcademicRoute con `order`) y en :145 (despacho de la extracción). El prefijo es `/api/v1/classrooms`, salvo `/teacher-support` y `/files`.

**Proxy web.** Salvo indicación, lo atiende apps/web/pages/api/v1/classrooms/[[...path]].ts → application/server/classroom-proxy.ts, con lista permitida en las líneas 14-76.

### 2.1 Colección, borradores, ingreso e invitaciones del estudiante
Módulo: modules/classrooms/catalog/presentation/academic-routes.ts, order 0.

| Método | Ruta | Archivo:línea | Contrato | Consumidor web | Marca |
|---|---|---|---|---|---|
| GET | `` (mis aulas) | academic-routes.ts:10-11 | Classroom[] (src/core/contracts/classrooms.ts) | collection-api.ts:15 | [leído] |
| GET | `search` | :12 | — | buscador (brujula-search, [inferido]) | [leído] ruta / consumidor [inferido] |
| GET | `drafts` | :14 | ClassroomDraft[] (sin fecha) | collection-api.ts:16 | [leído] |
| POST | `drafts` | :16 | crea el borrador | collection-api.ts:18; ClassroomsApp.tsx:278 | [leído] |
| GET | `drafts/:id` | :20 | ClassroomDraft con payload (wizardStep, wizardMethod, name, subject, division, academicYear, timezone, coverKey, planFileId, units) | collection-api.ts:19 | [leído] |
| PATCH | `drafts/:id` | :22 | `{revision, payload}` | autoguardado de ClassroomWizard | [leído] |
| DELETE | `drafts/:id` | :24 | `{revision, confirm}` | collection-api.ts:20 | [leído] |
| POST | `drafts/:id/publish` | :26 | devuelve `{id, code}` | ClassroomWizard | [leído] |
| POST | `drafts/:id/curriculum-extractions`, GET `/:eid`, POST `retry`, POST `apply` | curriculum/generation/presentation/ai/http.ts:214-231; despacho academic-http.ts:145 | extracción de unidades | usePlanExtraction; proxy classroom-proxy.ts:23-26 | [leído] |
| POST | `codes/preview` | :31 | ClassroomCodePreview | enrollment-api.ts | [leído] |
| POST | `codes/confirm` | :33 | — | enrollment-api.ts | [leído] |
| GET | `invitations` | :35 | Invitation[] | collection-api.ts:17 | [leído] |
| POST | `invitations/:id/accept` y `invitations/:id/decline` | :37-43 | — | enrollment-api.ts | [leído] |

### 2.2 Aula, ajustes, miembros e invitaciones del docente
Mismo archivo, order 16, 41 y 47.

| Método | Ruta | Archivo:línea | Contrato | Consumidor web | Marca |
|---|---|---|---|---|---|
| GET | `/:id` | :53 | ClassroomDetail (accessCode, aiGradingEnabled, aiGradingAvailable, units, plans, coverKey, revision, planProgress…) | ClassroomWorkspace.tsx:85 | [leído] |
| PATCH | `/:id/settings` | :64-67 | revisión exacta, name, subject, division, academicYear; opcionales aiGradingEnabled y coverKey | ClassroomSettings.tsx:89; proxy classroom-proxy.ts:67 | [leído] |
| POST | `/:id/archive` | :68 | archived (alterna) | ClassroomSettings.tsx:205 | [leído] |
| POST | `/:id/code` | :70 | código nuevo | ClassroomMembers.tsx:45 | [leído] |
| GET | `/:id/members` y `/:id/history` | :74 | Member[] e historial | ClassroomWorkspace.tsx:103-104 | [leído] |
| GET | `/:id/members/:sid` | :87 | studentSummary | ClassroomRoster.tsx:71; ClassroomWorkspace.tsx:459 | [leído] |
| GET | `/:id/invitations` | :89 | Invitation[] del aula | ClassroomWorkspace.tsx:105 | [leído] |
| POST | `/:id/invitations` | :93 | `{email}` (reenviar o invitar) | ClassroomMembers.tsx:90 | [leído] |
| POST, GET, POST | `/:id/invitations/batch` (reservar), lectura, envío por índice de destinatario | :97-107 | tipos batch en classrooms.ts | InvitationBatchDialog.tsx:29 y :62; invitation-batch.ts:43 y :47 | [leído] |
| POST | `/:id/invitations/:iid/revoke` | :109 | — | ClassroomMembers.tsx:111 | [leído] |
| POST | `/:id/leave` | :116 | — | ClassroomWorkspace.tsx:550-583 (pestaña Compañeros) | [leído] |
| POST | `/:id/members/:sid/remove` | :122 | — | ClassroomWorkspace.tsx:618 y :656 | [leído] |

El correo de invitación arma el enlace `/mis-aulas?invitacion=` en invitations-operations.ts:76 [leído].

### 2.3 Plan, biblioteca y muro

| Método | Ruta | Archivo:línea | Contrato | Consumidor web | Marca |
|---|---|---|---|---|---|
| POST | `/:id/plan` | curriculum/plan/presentation/academic-routes.ts:143 (order 17) | `{action:'setTopicState', id, status: PENDING\|NEXT\|TAUGHT}`; NEXT pone en otro estado a los demás temas (plan.ts:13-25) | Plan.tsx:24-35 | [leído] |
| GET | `/:id/library` | materials/library/presentation/academic-routes.ts (order 18) | Material[] (materials.ts: unitId y topicId únicos, activityIds, resourceUse…) | materials-api.ts; use-plan-workspace.ts | [leído] |
| POST | `/:id/library` | ídem | acciones publish, edit, organize, revise (TEXT), delete (`confirm:true`; CONFLICT si está vinculado, library.ts:119-127; borrado lógico con deleted_at, library-repository.ts:236) | materials-api.ts | [leído] |
| GET | `/:id/activities` | módulo activities ([inferido] para la línea exacta) | lista de actividades | ClassroomWorkspace.tsx:87; use-plan-workspace.ts; materials-api.ts | [leído] consumidores |
| POST | `/:id/activities` con acción `metadata` | activity-policy.ts:73-87; activity-authoring.ts:86-91 | título y topicIds; reemplaza activity_topics incluso en publicadas | editor de actividades (otro dominio) | [leído] |
| GET | `/:id/wall` | communication/wall/presentation/academic-routes.ts (order 37) | WallPost (src/core/domain/communication/wall.ts) | Wall.tsx | [leído] |
| GET | `/:id/wall/:pid?replyId` y `/:id/wall/:pid/replies` (cursor) | ídem | hilo y respuestas | Wall.tsx | [leído] |
| POST | `/:id/wall` | ídem | publish, reply(postId), editPost, editReply, removePost, removeReply | Wall.tsx | [leído] |

### 2.4 Progreso, acompañamiento y ficha

| Método | Ruta | Archivo:línea | Contrato | Consumidor web | Marca |
|---|---|---|---|---|---|
| GET | `/teacher-support?page&classroomId&roster` | grading/progress/presentation/teacher-support-routes.ts (order 15) | teacher-support.ts: priority, completion, performance, grades, observations, sharedStudy | teacher-support-client.ts | [leído] |
| GET | `/:id/members/:sid/support` y `/support/evidence/:aid` | ídem | ficha | teacher-support-client.ts | [leído] |
| GET y POST | `/:id/members/:sid/support/writing` y su evidencia | grading/student-analysis/presentation/teacher-writing-routes.ts | análisis de escritura | teacher-support-client.ts | [leído] |
| GET | `/:id/members/:sid/ai-summary` | grading/review/presentation/academic-routes.ts:64 (order 45) | getStudentAiReport con estados DISABLED, INSUFFICIENT_EVIDENCE, PENDING, READY, STALE, FAILED. Lo genera un worker; no hay pedido bajo demanda (progress.ts:87-110) | grading/api.ts:44 (StudentAiSummary) | [leído] |
| GET | `/:id/progress` y `/:id/members/:sid/progress` | ídem :70-74 | ProgressData (grading.ts): scope classroom con students[] (average, activities[].firstSubmission.late), además self y member | grading/api.ts:41 | [leído] |

### 2.5 Archivos (página `files.tsx` y subidas del aula)

| Método | Ruta | Archivo:línea | Proxy | Consumidor | Marca |
|---|---|---|---|---|---|
| POST | `/files` | files/uploads/presentation/http.ts:94-147; montado en bootstrap/files-host.ts:41 | pages/api/v1/files/[[...path]].ts → file-proxy.ts:15-23 | classroom-client.ts (upload, uploadClassroom, uploadAttachment); PrivateFilePanel | [leído] |
| GET | `/files/usage` | ídem | ídem | sólo PrivateFilePanel y pruebas (p4-web-client, p4-integration, p4-host) | [leído] |
| PUT | `/files/:id/content` | ídem | ídem | subida del asistente, biblioteca y adjuntos | [leído] |
| GET | `/files/:id` y `/files/:id/content?mode` | ídem | ídem | vista previa y descarga (MaterialReader) | [leído] |

### 2.6 Trabajos en segundo plano ligados al dominio

| Trabajo | Archivo | Qué lee o escribe | Marca |
|---|---|---|---|
| Encolado automático de la corrección con IA | grading/assistance/infrastructure/grading-ai/enqueue.ts:10-25, llamado desde bootstrap/academic-student-composition.ts:5 | `classrooms.ai_grading_enabled`; origen 'AUTO' al entregar | [leído] |
| Cola, runtime y servicio de corrección con IA | grading-ai/sql-queue.ts:47-73; runtime.ts:55; service.ts:48, 64 y 94 | ai_grading_enabled y ai_grading_epoch | [leído] |
| Resumen de IA del estudiante | worker detrás de getStudentAiReport (progress.ts:87-110) | estados del informe | [leído] el contrato / worker [inferido] |
| Extracción del programa | curriculum/generation (cola de extracción) | borrador y archivo del plan | [inferido] |

---

## 3. Contratos frente a la maqueta

| Dato o acción de la maqueta | Endpoint y contrato | Estado | Detalle | Marca |
|---|---|---|---|---|
| Lista de aulas (portada, materia · grupo, temas dados, alumnos) | GET `` / Classroom | SE MANTIENE | planProgress, studentCount, coverKey | [leído] |
| Pestaña Archivadas | GET `` (archived) | SE MANTIENE | — | [leído] |
| Fila de borrador «paso N · guardado ayer» | GET drafts / ClassroomDraft | SE MODIFICA | Agregar `updatedAt` (hoy el borrador no tiene fecha) | [leído] |
| Descartar borrador con deshacer | DELETE drafts/:id (`confirm`) | SE MODIFICA (en la web) o decisión | Hoy el borrado es definitivo con confirmación. Para deshacer hay dos caminos: borrado diferido en el cliente o borrado lógico con restauración (ver 5) | [leído] |
| Unirse con código y aceptar o rechazar invitación | codes/preview, codes/confirm, invitations/:id/* | SE MANTIENE | — | [leído] |
| Asistente: crear y guardar borrador | POST/PATCH drafts | SE MANTIENE | Cambia sólo cuándo se crea (hoy al empezar; la maqueta lo guarda al salir y con nombre). Decisión en 5 | [leído] |
| Asistente: armar el plan a mano sin archivo | validación de publish y wizard-validation.ts:11-16 | SE MODIFICA | Hoy el archivo es obligatorio. Hay que revisar si la API también lo exige al publicar; sólo vi la validación web, la de la API es [inferido]. La especificación §3 lo exige, así que es una contradicción (ver 5) | [leído] web / [inferido] API |
| Asistente: «Continuar» acepta el análisis | curriculum-extractions/:eid/apply | SE MANTIENE (API) / SE MODIFICA (web) | La web llama a apply al pasar de paso, sin el botón explícito | [leído] |
| Asistente: sin año ni zona horaria, grupo opcional, materia de lista fija | payload del borrador; settings | SE MODIFICA o decisión | La especificación los exige; habría que fijar valores por defecto (año actual, zona del usuario) | [leído] |
| Al publicar, abrir el aula y mostrar el código | POST drafts/:id/publish → `{id, code}` | SE MANTIENE | Cambia la web (ClassroomsApp.tsx:235-248) | [leído] |
| Rutas por pestaña | — (web) | SE CREA (web) | Páginas `aulas/[id]/[seccion]` y redirección desde `/mis-aulas?aula=` | [inferido] |
| Color de la cabecera (punto g) | Classroom y ClassroomDetail | SE MODIFICA o SE CREA | No hay color en el contrato ni en Prisma (el único `color` es AgendaEvent:171). Opción A: derivarlo de coverKey en el cliente, sin cambiar la API. Opción B: columna `color` más campo en el contrato | [leído] |
| Portada de la cabecera | coverKey | SE MANTIENE | learningCover (parity-assets.ts:4) | [leído] |
| Cabecera: «entregas por corregir» y «actividades abiertas» | pendingCount (ClassroomHeader) | SE MANTIENE | Cambia el texto | [leído] |
| Plan: dado / pendiente con deshacer | POST /:id/plan setTopicState | SE MANTIENE | — | [leído] |
| Plan: «Estamos acá» y «Próximo» | Topic.status (PENDING, NEXT, TAUGHT) | SE MANTIENE (si se deriva) o decisión | La maqueta lo deriva como el primero no dado (aula.js:39). Existe NEXT, pero no se usa | [leído] |
| Plan: relacionar un material con temas de otras unidades (`vinc`) | Material.unitId y topicId únicos (materials.ts), library.ts | SE CREA | No existe. Propuesta: tabla `material_topics(material_id, topic_id)`; acción `relate` / `unrelate` en POST /:id/library con `{materialId, topicIds, revision}`; sólo para el docente del aula; Material gana `relatedTopicIds[]`. El tema de origen se conserva | [leído] lo que falta / propuesta [inferido] |
| Plan: relacionar una actividad con un tema | POST /:id/activities `metadata` (topicIds) | SE MANTIENE o SE MODIFICA | Ya se puede reemplazar activity_topics, incluso en publicadas (activity-policy.ts:73-87). La maqueta distingue temas «propios» y «relacionados»; la API no lo hace. Si se quiere esa distinción, SE MODIFICA. Afecta al dominio de actividades | [leído] |
| Plan: «Subir» material desde el tema | POST /:id/library publish (unitId, topicId) | SE MANTIENE | — | [leído] |
| Plan del estudiante: «Estudiar este tema con Foxy» | carpetas de estudio (`/carpetas-de-estudio?crear=1&aula=`) | SE MODIFICA [inferido] | Hoy se va al aula entera; pasar el tema requiere un parámetro de tema. Corresponde al dominio de estudio | [inferido] |
| Muro: un nivel de respuestas | GET/POST /:id/wall | SE MANTIENE | — | [leído] |
| Muro: «a quién responde» (campo `a`) | WallContent | SE MODIFICA | Agregar `replyToId` y `replyToName`; la operación reply acepta replyToId | [leído] |
| Muro: etiqueta «Docente» | WallContent | SE MODIFICA | Agregar `authorRole` (TEACHER o STUDENT) | [leído] |
| Muro: «Fijado» | WallPost | SE CREA | Columna `pinned_at`, operación `pin` / `unpin` sólo para el docente; orden con fijadas primero. Hay que decidir quién fija (la maqueta no muestra la acción, sólo la etiqueta) | [leído] |
| Muro: publicar sin título | WallPost.title y la operación publish | SE MODIFICA o decisión | docs/engineering/teaching/wall.md:9 dice que hace falta título; la maqueta no lo tiene | [leído] |
| Biblioteca: lista, búsqueda y filtro | GET /:id/library | SE MANTIENE | — | [leído] |
| Biblioteca: «También en» | Material | SE MODIFICA | Depende de `material_topics` | [inferido] |
| Biblioteca: «Se usa en» | activityIds / resourceUse | SE MANTIENE | — | [leído] |
| Biblioteca: Retirar con deshacer | POST library delete | SE MODIFICA o decisión | Hoy pide confirm y rechaza si el material está vinculado | [leído] |
| Biblioteca: «Analizar con Foxy» (punto e) | — | No existe; nada que retirar | REQ-016 lo saca de la maqueta (odd/tasks/foxmind-rediseno-maqueta.md:28; README.md:51-57; work-log líneas 332-333). No hay código de análisis en la biblioteca y la especificación no lo concede | [leído] |
| Biblioteca: «Guardar en mi carpeta» y «Vincular con temas» | — | No existen en la app (decisión de la sexta ronda, work-log líneas 281-300) | — | [leído] |
| Ajustes: nombre, materia, grupo, año editable | PATCH /:id/settings | SE MANTIENE (API) | La web hoy muestra el año en sólo lectura; la API ya lo acepta | [leído] |
| Ajustes: interruptor «Corrección asistida» (punto f) | PATCH settings `aiGradingEnabled`; columna `classrooms.ai_grading_enabled` y `ai_grading_epoch` | **SE ELIMINA** (sólo el control de la web) | La quita es explícita en REQ-016 (odd/tasks/foxmind-rediseno-maqueta.md:28) y en README.md:51-57 («se decide en cada entrega»). Pero la especificación (docs/foxmind-v1-functional-spec.md:123-127) todavía concede la corrección asistida, y la columna la leen enqueue.ts:10-25, service.ts:48, 64 y 94, runtime.ts:55, sql-queue.ts:47-73 y context.ts:99. Si se quita el interruptor sin reemplazo, la corrección automática queda inalcanzable o siempre en su valor por defecto. Reemplazo: «Corregir con Foxy» por entrega, con un origen manual nuevo distinto de 'AUTO', en el dominio de corrección. **El campo de la API y la columna no se tocan** | [leído] |
| Ajustes: selector de portada | PATCH settings coverKey | Decisión (no SE ELIMINA) | La maqueta no lo muestra y fija la portada por materia en el asistente; ningún registro decide quitarlo | [leído] |
| Ajustes: código, copiar, generar uno nuevo | GET /:id (accessCode), POST /:id/code | SE MANTIENE | — | [leído] |
| Ajustes / Invitar: correos en lote | invitations/batch | SE MANTIENE | Hay que verificar el tope de 40 | [leído] / tope [inferido] |
| Ajustes: archivar con confirmación | POST /:id/archive | SE MANTIENE | Reactivar no aparece en la maqueta (ver 5) | [leído] |
| Estudiantes: tabla con Acompañamiento, Promedio y Entregas a término | GET /:id/progress (students[], average, late) y GET /teacher-support?classroomId&roster=true (priority) | SE MANTIENE (dos llamadas) o SE MODIFICA | Conviene una lectura única para la tabla, pero alcanza con combinar | [leído] |
| Ficha: KPI, gráfico, tira, puntos fuertes y para reforzar | /members/:sid/support y /members/:sid/progress | SE MANTIENE | «Estudio propio» y la nota de estudio compartido salen de sharedStudy | [leído] |
| Ficha: «Lectura de Foxy» | GET /members/:sid/ai-summary | SE MANTIENE para leer | — | [leído] |
| Ficha: «Pedir lectura» (alrededor del 1 % del saldo) | — | SE CREA | Propuesta: POST /:id/members/:sid/ai-summary sólo para el docente del aula, con cupo y saldo, que devuelva el estado PENDING. Hoy el resumen lo genera un worker | [leído] lo que falta / propuesta [inferido] |
| Ficha: Análisis de escritura («pronto») | POST /support/writing | SE MANTIENE (ya existe) | La maqueta lo pone como «pronto», aunque la capacidad existe (ver 5) | [leído] |
| Ficha: «Escribirle» (aviso privado) | — | SE CREA o decisión | No existe mensajería privada; la especificación (línea 67) dice que el muro no es mensajería privada | [leído] |
| Ficha: «Ver sus entregas» | entregas (dominio de corrección) | SE MANTIENE [inferido] | — | [inferido] |
| Ficha: Dar de baja | POST /:id/members/:sid/remove | SE MANTIENE | — | [leído] |
| Mi progreso: notas y devolución | GET /:id/progress (self) | SE MANTIENE | — | [leído] |
| Mi progreso: Para reforzar y Lo que mejor te sale | — | SE CREA o decisión | Las observaciones son sólo para el docente; no hay lectura para el propio estudiante | [leído] |
| Lista de actividades | GET /:id/activities | SE MANTIENE | — | [leído] |
| Página `/files` (Archivos privados, punto i) | GET /files/usage, parseFileContext, PrivateFilePanel | Decisión (no SE ELIMINA) | Página huérfana: nada de la app enlaza a ella, sólo pruebas. Ningún registro de la maqueta la decide | [leído] |

---

## 4. Candidatos a retiro (sólo si se migra como la maqueta)

**Certeza:** **A** = sin otros consumidores comprobados. **M** = depende de una decisión abierta o de otros dominios. **B** = inferido.

| Candidato | Tipo | Consumidores hoy (archivo:línea) | Búsqueda hecha | Certeza | Tablas y columnas de Prisma que dejarían de usarse |
|---|---|---|---|---|---|
| Interruptor «Corrección asistida» en ClassroomSettings.tsx:131-155 | componente | sólo ClassroomSettings | `aiGradingEnabled` en apps/web | A | Ninguna: `classrooms.ai_grading_enabled` y `ai_grading_epoch` (schema.prisma:266-267) siguen leídas por enqueue, cola y runtime. Sólo dejarían de escribirse desde la web |
| Proxy de PATCH settings para `aiGradingEnabled` (classroom-proxy.ts:67) | proxy | ClassroomSettings | ídem | M (el campo es opcional; puede quedar) | — |
| Selector de portada en ajustes (ClassroomSettings.tsx:156-173) | componente | ClassroomSettings | `coverOptions` | M (decisión) | — (cover_key sigue en uso) |
| Pestañas progress, history y Compañeros en ClassroomNavigation.tsx y ClassroomWorkspace.tsx | componentes | ClassroomWorkspace | `classroomSections` | M (decisión) | — (el historial sale de tablas de eventos; no lo relevé [inferido]) |
| ClassroomWorkspace.tsx (669 líneas), ClassroomsApp.tsx (387 líneas) y el ruteo por `?aula=` | estructura | classrooms-screen.tsx | — | M (se reemplazan por páginas por pestaña) | — |
| ClassroomCollectionHero.tsx | componente | ClassroomCollection | — | B | — |
| WizardSuggestions/ExtractionEditor, botón «Usar unidades revisadas» y diálogo de reemplazo | componentes | ClassroomWizard | — | M | — |
| TeacherSupportDialog dentro del aula (ClassroomWorkspace.tsx:586-623) | componente | ClassroomWorkspace | — | M (la ficha pasa a página; la pantalla general de acompañamiento docente también lo usa [inferido]) | — |
| pages/files.tsx, screens/files-screen.tsx y PrivateFilePanel (114 líneas) | página | sólo pruebas: tests/p4-integration.test.mjs:59, tests/helpers/platform-polish/index.tsx:18, harness.mjs:41, api-fixture.ts | `/files?` y `PrivateFilePanel` en apps/web y tests | M (decisión del usuario) | — |
| createFileClient, parseFileContext y GET /files/usage | cliente y endpoint | PrivateFilePanel y pruebas p4-web-client, p4-integration, p4-host | ídem | M | — (el uso se calcula a partir de las tablas de archivos [inferido]) |
| features/files/styles/foxmind-3d-files.css | estilo | importado por features/identity/styles/foxmind-3d-account.css; la clase `.platform-files` también aparece en folders-academic.css, folders-controls.css y workspace-editors.css | `.platform-files` | B (compartido; **no retirar**) | — |
| /foxmind/classroom-world.webp | imagen | ClassroomWizard.tsx:122, ClassroomCollection.tsx:126, ClassroomCollectionHero.tsx:42, ClassroomProcessing.tsx:23 | grep `classroom-world` | M (depende del rediseño de esos componentes) | — |
| Estilos globales del aula: parity-\*, expedition-\*, classroom-\*-redesign, brujula-wizard.css | estilos | importados en application/shell/styles/product.css:11-32 y workspace.css:5-36; classrooms-surface.module.css en ClassroomsApp | — | B (habría que verificar archivo por archivo al migrar) | — |
| Pruebas de la estructura actual: classroom-interior-redesign, classroom-sections-redesign, classroom-workspace-shell, classroom-people-wall-exact, classroom-plan-library-exact, classroom-progress-exact, classroom-creation-four-steps, classroom-wizard-file-step, wizard-reference-suggestions, expedition-settings, grading-ai-settings (UI), classroom-collection-workspace, pending-classrooms\*, classrooms-reference-\*, brujula-wizard-\*, foxmind-3d-flows-plan/collection, classroom-draft-wizard-state, classroom-processing, classroom-preview-cover | pruebas y entradas de scripts/complete-suite-inventory.json | todas presentes en el inventario | grep de los nombres en el inventario | M (se reescriben, no se borran sin reemplazo; grading-ai-settings-http cubre la API y **se mantiene**) | — |
| Capturas en docs/design/current: vigente-ajustes-aula-docente-1440.png, vigente-plan-aula-\*, vigente-crear-aula-\*, vigente-aulas-\*, vigente-ingresar-aula-estudiante-390.png y sus entradas en catalog.json | documentación | catálogo documental (el parser y sus pruebas siguen activos) | — | A (se reemplazan) | — |
| Documentos para actualizar (no retirar): docs/design/classroom-teacher-redesign.md, docs/engineering/teaching/{plan,library,wall}.md, docs/engineering/classrooms/README.md, docs/foxmind-v1-functional-spec.md §3-§4 | documentación | — | — | A (actualizar) | — |
| Estado NEXT del tema | dominio | plan.ts:13-25; la web no lo usa | `NEXT` | B (no proponer retiro; puede servir para «Estamos acá») | Valor del enum del estado del tema; la columna sigue en uso |

No hay tablas de Prisma que dejen de usarse por esta migración. Lo único es que `ai_grading_enabled` dejaría de escribirse desde la web si se quita el interruptor sin reemplazo [leído].

---

## 5. Decisiones abiertas

| # | Tema | Fuente A | Fuente B | Opciones y recomendación |
|---|---|---|---|---|
| D1 | Corrección con IA sin interruptor | REQ-016 y README.md:51-57: «se decide en cada entrega» | Especificación 123-127 concede la corrección asistida; enqueue.ts:10-25 encola automáticamente si `ai_grading_enabled` | (a) Quitar el interruptor y crear «Corregir con Foxy» por entrega (dominio de corrección; origen manual). (b) Mantener el automático con un valor fijo. (c) Dejar el interruptor en otro lugar. Recomiendo (a), en un corte coordinado con corrección; mientras tanto, no quitar el interruptor |
| D2 | Color de la cabecera | aula.js:14-19; work-log línea 354 (decidido sin consultar) | No hay `color` en el contrato ni en Prisma | (a) Derivarlo de coverKey o de la materia en el cliente, sin API. (b) Columna nueva. Recomiendo (a) |
| D3 | Plan a mano sin archivo, año, zona horaria y grupo opcional | asistente.js, paso 1 y 2 | Especificación §3 (37-55): archivo obligatorio, división y año obligatorios; wizard-validation.ts:11-16 | Confirmar si se relajan las reglas. Si se relajan, hay que actualizar la especificación y la validación (web y API) |
| D4 | Cuándo se crea el borrador y si puede no tener nombre | asistente.js: «Guardar y salir» sólo con nombre | Especificación §3: borradores sin nombre; ClassroomsApp.tsx:278 lo crea al empezar y lo autoguarda | Recomiendo conservar el autoguardado en servidor y sólo exigir el nombre para listar el borrador, o fijar una regla única |
| D5 | Relacionar materiales con otros temas (`vinc`) | aula.js:69-89; work-log, octava ronda 393-406 | materials.ts con un único tema; especificación línea 61 | Hace falta una tabla nueva y una migración. Confirmar el alcance: ¿sólo materiales o también una distinción propio/relacionado en actividades? |
| D6 | «Estamos acá» | aula.js:39 lo deriva | NEXT existe y no se usa (plan.ts:13-25); la especificación (línea 59) no promete NEXT | Recomiendo derivarlo en el cliente; ¿el docente puede fijarlo a mano? |
| D7 | Muro: fijar, rol y a quién se responde | aula.js:151-170 | wall.ts no tiene esos campos | Confirmar quién fija y si hay un límite de fijadas |
| D8 | Muro: título, tipo Aviso/Consulta, editar y borrar no aparecen | aula.js:151-170 | Wall.tsx y docs/engineering/teaching/wall.md:9 (título obligatorio) | ¿Se conservan? La maqueta no los muestra; no se retiran sin decisión |
| D9 | Pestañas Progreso e Historial (docente) y Compañeros con «Salir del aula» (estudiante) | aula.js:28 no las tiene | ClassroomNavigation.tsx; docs/product/features-by-role.md:25 | ¿Dónde quedan el historial y la salida del estudiante? Recomiendo poner «Salir del aula» en la cabecera o en un menú del estudiante |
| D10 | Selector de portada en Ajustes | aula.js:173-186 no lo tiene; el asistente fija la portada por materia | ClassroomSettings.tsx:156-173; la especificación admite portadas predefinidas | ¿Se puede cambiar la portada después de crear el aula? |
| D11 | Reactivar un aula archivada | La maqueta deja Archivadas siempre vacía | ClassroomSettings.tsx:205 (archived con reactivación) | ¿Se conserva reactivar? ¿Dónde? |
| D12 | Borrar un borrador o retirar un material con deshacer | asistente.js:21; aula.js:99-141 | DELETE con confirm; library.ts:119-127 da CONFLICT si el material está vinculado | (a) Deshacer en el cliente difiriendo la llamada. (b) Restauración en el servidor. ¿Qué pasa con un material vinculado a actividades? |
| D13 | «Pedir lectura» de Foxy con costo | aula.js:200-221 | progress.ts:87-110 (sólo el worker) | Endpoint nuevo, cupo y saldo. ¿Se conserva la generación automática? |
| D14 | «Escribirle» (aviso privado) | aula.js:200-221 | Especificación línea 67: el muro no es mensajería privada; no existe la capacidad | ¿Es un producto nuevo (notificación privada) o queda fuera? |
| D15 | Análisis de escritura marcado «pronto» | aula.js:200-221 | Existe POST /support/writing; features-by-role lo incluye en la fila de Progreso | ¿Se oculta una capacidad existente o se muestra? |
| D16 | Para reforzar y Lo que mejor te sale para el propio estudiante | aula.js:224-227 | Las observaciones son sólo para el docente (teacher-support) | ¿Se exponen al estudiante? Es una decisión de permisos y producto |
| D17 | Página `/files` (Archivos privados) | Sin enlaces desde la app | Pruebas p4-\* la usan | ¿Se retira junto con GET /files/usage o se conserva como página técnica? |
| D18 | Alfabeto y largo del código | asistente.js incluye U | access-code.ts: 8 caracteres sin U; la especificación §3 dice «seis dígitos» (desactualizada) | Mantener el código del dominio; corregir la especificación y el texto de la maqueta |
| D19 | Tope de 40 correos y límites de tamaño de la biblioteca | asistente.js:164-169; aula.js (20 y 50 MB) | No lo verifiqué contra la API [inferido] | Verificar antes del corte |
| D20 | Búsqueda en Mis aulas | No aparece en la maqueta | ClassroomCollection la tiene | ¿Se conserva? |
| D21 | Estudiante: «Mi progreso» en la cabecera, o «Mi carpeta» / «Estudiar esta aula» | aula.js:26-35 | ClassroomHeader | Cambio de texto y de destino; ¿se crea la carpeta desde la cabecera? |

---

## 6. Riesgos para el corte

| Riesgo | Detalle | Marca |
|---|---|---|
| Componentes compartidos | shared-ui/academic-plan.tsx (WizardCurriculum, WizardPlanSource) y academic-cover.tsx (coverCatalog con 7 portadas, Cover, WizardCover) los usan también study-folder-wizard, la portada de inicio (HomeRoomPicker, HomeShortcuts), teacher-support y el StudentRecord de corrección. learningCover (parity-assets.ts:4) es compartido. Progress y StudentAiSummary son del dominio de corrección. TeacherSupportDialog lo usa también la pantalla general de acompañamiento [inferido] | [leído] |
| Estilos globales | Las hojas del aula se importan de forma global (product.css:11-32, workspace.css:5-36). Borrar una clase puede romper otra pantalla; `.platform-files` aparece en hojas de carpetas y editores | [leído] |
| Enlaces profundos | Más de 9 armadores de enlaces a `/mis-aulas?aula=` y el enlace del correo de invitación de la API. Los correos ya enviados necesitan una redirección | [leído] |
| Orden de dependencias | 1) Rutas por pestaña con redirección (sin cambios de API). 2) Cabecera, plan (marcar y derivar «estamos acá»), lista de actividades y biblioteca sin `vinc`. 3) Estudiantes y ficha con los endpoints existentes. 4) Ajustes con el código y las invitaciones mudados (el interruptor de IA espera a D1). 5) Asistente (D3 y D4). 6) Cambios de contrato: wall (rol, a quién responde, fijar), material_topics, updatedAt del borrador, pedir lectura. Cada uno es un corte con su migración | [inferido] |
| Revisión optimista | Toda mutación lleva la `revision` del aula. Las acciones nuevas (relacionar, fijar) deben respetarla | [leído] |
| Tamaño estimado | Interior del aula: ClassroomWorkspace (669) más plan, biblioteca, muro, ajustes y miembros, alrededor de 2.500 a 3.500 líneas tocadas en la web. Asistente: 643 líneas más los subcomponentes, entre 800 y 1.200. Cambios de API y contrato: entre 400 y 800 por capacidad nueva con su migración. Pruebas: más de 20 archivos para reescribir. Supera holgadamente las 400 líneas por corte, así que hace falta dividir según el orden de arriba | [inferido] |
| Pruebas que cubren el dominio (todas en scripts/complete-suite-inventory.json) | expedition-settings, grading-ai-settings, grading-ai-settings-http, p4-integration, p4-web-client, classroom-people-wall-exact, classroom-sections-redesign, classroom-interior-redesign, classroom-workspace-shell, classroom-creation-four-steps, classroom-wizard-file-step, wizard-reference-suggestions, classroom-plan-library-exact, p6-plan, p6-wall, p6-library\*, classroom-progress-exact, teacher-support-ui, teacher-support-\*, expedition-classrooms, classroom-collection-workspace, p5-\*, wizard-reference-\*, classroom-ai-ui, audit-wall-\*, pending-classrooms\*, classrooms-reference-\*, brujula-wizard-\*, frontend-classroom-workflows, product-parity-library-ui, product-parity-invitation-ui, classroom-library-modes, classroom-library-search, classroom-plan-filters, classroom-curriculum-workspace, classroom-content-workspace, classroom-draft-wizard-state, classroom-processing, classroom-preview-cover, foxmind-3d-flows-plan, foxmind-3d-flows-collection, home-parity-navigation, p9-membership-journey-integration. Además hay 26 archivos que contienen `mis-aulas?` | [leído] |
| Contratos vigentes | docs/api/accounts-sessions.openapi.json no es de este dominio, pero el parser del mapa documental y catalog.json de docs/design/current sí se ven afectados al reemplazar capturas | [leído] |
| Límites de capas | Las capas de presentación de la API sólo pueden importar apps/api/src/platform/http/ (regla de límites). Los endpoints nuevos deben respetarla | [leído] (AGENTS.md) |
