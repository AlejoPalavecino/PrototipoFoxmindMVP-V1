> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# C · Actividades, entrega y corrección: relevamiento para el mapa de migración

Repo: rama `claude/rediseno-migracion-mapa`, commit e93df133. Sólo lectura. Rutas relativas a la raíz del repo.
Convención: **[leído]** = abrí el código o el documento citado; **[inferido]** = deducido por nombre o por contexto sin abrir el cuerpo completo.
La maqueta tiene líneas muy largas: las citas `actividades.js:N` señalan la línea lógica (una línea puede contener una pantalla entera).

---

## 0. Resumen ejecutivo

- **Tipos de actividad: coinciden.** «Trabajo práctico / Cuestionario / Evaluación» (`design/foxmind-rediseno/js/actividades.js:30`) corresponden a `ASSIGNMENT / QUESTIONNAIRE / EVALUATION` (`src/core/contracts/activities.ts:3`). **No coinciden los tipos de pregunta.** La maqueta sólo edita verdadero o falso (`actividades.js:61`). El producto admite `DEVELOPMENT`, `SINGLE_CHOICE` y `MULTIPLE_CHOICE` con puntos y regla `EXACT/PARTIAL` (`activities.ts:5-12`, `apps/api/src/modules/activities/domain/activity-policy.ts:33-49`).
- **«Cómo se corrige» (con rúbrica, con nota y comentario, o sin nota) no existe como dato.** La actividad guarda `evaluation_rubric` (vacía o con pesos que suman 100) y un texto `ai_grading_rubric` (`prisma/schema.prisma:571-572`). El modo «sin nota» **no se puede publicar hoy**: la publicación exige nota final no nula (`apps/api/src/modules/grading/publication/application/grade-publication.ts:60-61`).
- **«Corregir con Foxy» a pedido no existe.** Hoy la sugerencia se encola **sola** al confirmar una entrega, y sólo si el aula tiene encendido `ai_grading_enabled` (`apps/api/src/modules/grading/assistance/infrastructure/grading-ai/enqueue.ts:10-25`, llamado desde `practical-submissions.ts:99` y `questionnaire-attempts.ts:66`). No hay ruta POST para pedirla (`apps/api/src/modules/grading/review/presentation/academic-routes.ts:33-44`). Además, la propuesta de IA para un TP sólo trae `overallGrade` y `overallFeedback`, **sin niveles por criterio** (`src/core/domain/grading/grading-ai.ts:7-13`, `:52-53`). Y el proveedor recibe el texto `ai_grading_rubric`, no la rúbrica por criterios (`snapshot-sql.ts:13`, `enqueue.ts:12,24`).
- **El interruptor de corrección con IA del aula** está retirado explícitamente por la maqueta (`design/foxmind-rediseno/README.md:57`, `odd/tasks/foxmind-rediseno-maqueta.md:28`). Pero el contrato protegido `odd/tasks/grading-ai-issue-2.md:7` dice «El docente activa/desactiva la capacidad por aula. Nuevas entregas confirmadas elegibles generan propuestas privadas». Hay que **reescribir** ese contrato con autorización explícita, nunca retirarlo (`AGENTS.md:30`, `docs/documentation-policy.md:44`).
- **Contradicciones con la especificación** que necesitan decisión (detalle en §5):
  - El cuestionario muestra el resultado y las respuestas correctas al entregar, contra la especificación §8.
  - El estudiante puede «Cambiar la entrega», contra el bloqueo y la reentrega habilitada por el docente (§7).
  - «Retirar» conserva las entregas y vuelve la actividad a borrador; la API da CONFLICT tras la primera participación.
  - Hay «Deshacer» después de publicar una nota; no existe despublicar.
  - La nota va de 1 a 10 en la maqueta y de 0 a 10 en la especificación.
- **Ruteo.** Hoy no hay páginas de actividad. Todo vive en estado interno de `Activities.tsx` dentro de `/mis-aulas?aula=<id>[&actividad=<id>]` (`apps/web/src/application/navigation/destinations.ts:28`). La maqueta usa rutas propias sin el id del aula (`#/actividad/<id>`, `#/corregir/<act>/<estudiante>`). La API necesita `classroomId` en todas las rutas y corrige por `attemptId`, no por estudiante.

---

## 1. Pantallas

### 1.1 `#/actividad-nueva/<aula>` · ventana «Nueva actividad» (elegir camino)

| Aspecto | Maqueta | Hoy en la app | Estado |
|---|---|---|---|
| Entrada | El botón «Crear actividad» (`data-act="na-elegir"`) abre una ventana con dos opciones del mismo tamaño: «Crear con Foxy» y «Crear a mano» (`actividades.js:37-40`; css `flujos.css:147-149`). Se llega desde la pestaña Actividades (`aula.js:147-148`), desde un tema del plan con el tema preseleccionado (`aula.js:50`, `data-sel="u-t"`), desde Inicio (`inicio.js:71`) y desde Foxy AI (`foxy.js:108,142-144`, `FM.desdeFoxy`). Sin camino, la ruta muestra las mismas opciones a página completa (`actividades.js:166-167`). | El botón «Crear actividad» hace `setChoosing(true)`, carga la biblioteca y abre `ActivityAuthoring` con un borrador local (`apps/web/src/application/workflows/activity-session/Activities.tsx:363-376`, `:149-185`). Dentro del editor, el paso 0 ofrece «Manualmente / Con ayuda de Foxy» como radio (`apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx:301-360`). | [leído] SE MODIFICA (UI). Pasa de radio dentro del editor a una ventana previa. |
| Ruteo | Hash propio, con `/foxy` o `/mano` y un tema opcional `/<u-t>` (`actividades.js:166`). | No hay ruta: estado interno (`choosing`, `editing`, `generating`) en `Activities.tsx:67-102`. La entrada desde el plan llega como `creationContext` (`Activities.tsx:139-147`). | [leído] SE CREA (rutas web). Ver §5 D-R1. |

### 1.2 `#/actividad-nueva/<aula>/foxy` · «Crear con Foxy», tres pasos (Pedido a Foxy → Contenido → Corrección y entrega)

**Paso 1, Pedido** (`actividades.js:48-59`). Muestra a la vista:
- tipo (tres tarjetas);
- unidades y temas con el selector único (`FM.elegirTemas`, `:13-24`), obligatorio;
- materiales de la biblioteca, hasta 6;
- «Sumá otro archivo · sólo para este pedido, no se publica»;
- instrucciones para Foxy (mínimo 8 caracteres, `:141`) e ideas de ejemplo;
- dificultad Inicial / Intermedia / Avanzada;
- duración 20, 40 u 80 min, o «Para hacer en casa»;
- si es TP, cómo se corrige.

El botón es «Generar con Foxy».

**Paso 2, Contenido** (`:64-71`).
- Mientras genera se ve el cargador «Foxy sigue armando la actividad» (`:65`, `:109-115`). Si el docente sale de la pantalla, la generación sigue y avisa con «Tu propuesta está lista · Verla» (`:114`).
- Después se ve la banda «Propuesta de Foxy · leyó N materiales» con «Pedir otra versión» (`:66`).
- Campos: título, objetivo (opcional), indicaciones generales y consignas con título y detalle (si es TP), o preguntas V/F (si no lo es).

**Paso 3:** igual que en 1.4.

| Hoy en la app | Estado |
|---|---|
| `ActivityGeneration.tsx` (450 líneas) con `ActivityGenerationForm.tsx` en tres sub-pasos:<br>• 0: alcance, tipo e idea (`ActivityGenerationForm.tsx:24-41`);<br>• 1: objetivo, nivel del grupo, dificultad, duración en minutos, «¿Qué trabajaron en clase?» y fuentes (`:42-63`);<br>• 2: cantidades (`:64-70`).<br>Polling con `setTimeout` en `use-activity-generation.ts:47-50`. La propuesta se revisa en `ActivityGenerationProposal.tsx` antes de aplicarla. «Aplicar» crea el borrador y abre el editor en Contenido (`Activities.tsx:397-407`). | [leído] SE MODIFICA (UI). Detalle campo por campo en §3.1. |

### 1.3 `#/actividad-nueva/<aula>/mano` · «Crear a mano», dos pasos (La actividad → Corrección y entrega)

`actividades.js:73-79`:
- tipo;
- título;
- si es TP: «La actividad» como texto libre y/o «Archivo de la actividad» opcional («PDF, Word o PowerPoint · hasta 20 MB»);
- si no es TP: preguntas V/F;
- temas, **opcionales** («Si no elegís, queda en la unidad que están viendo», `:43`).

Validación: un TP necesita texto **o** archivo (`:146`); una actividad con preguntas necesita al menos una (`:147`).

| Hoy en la app | Estado |
|---|---|
| `ActivityAuthoring.tsx` (843 líneas). Tres etapas: Alcance → Contenido (pestañas Consigna / Preguntas / Rúbrica, `:364-388`) → Revisión (`:603-680`).<br>El editor web **exige** objetivo, título, instrucciones escritas y rúbrica válida para todos los tipos (`draft-rules.ts:43-52`).<br>No hay control para subir el archivo de consigna: el borrador conserva `files` existentes (`use-activity-draft.ts:27`), pero ningún componente sube `purpose:'instructions'`. `uploadClassroom` no envía `targetId` (`apps/web/src/application/transport/classroom-client.ts:32-40`) y la API lo exige para `instructions` (`apps/api/src/modules/files/uploads/application/file-use-cases.ts:16`). | [leído] SE MODIFICA (UI y reglas del editor web). La API ya admite un TP con archivo sin texto, objetivo opcional y rúbrica vacía (`activity-policy.ts:63-64`, `evaluation-rubric.ts:5`). Subir el archivo de consigna es SE CREA en la web. |

### 1.4 Paso «Corrección y entrega» (común a los dos caminos)

`actividades.js:81-93`.

**Columna izquierda.**
- Si es TP, «Cómo se corrige»:
  - «Con rúbrica»: criterio, peso en %, «Qué se espera ver»; total con «Suma justa / Faltan N / Sobran N»; «Repartir en partes iguales»;
  - «Con nota y comentario»;
  - «Sin nota».
- Si no es TP, un texto fijo: «Se corrige sola…» para el cuestionario, o «Las respuestas se corrigen solas y vos sumás la devolución…» para la evaluación (`:87`).

**Columna derecha.**
- Entrega: «Cierra el» fecha y hora; «Después del cierre» (no se aceptan / se aceptan marcadas como tardías); si es TP, «Cómo entregan» (con un archivo / escribiendo en la app / archivo o texto).
- «Antes de publicar»: aula, temas y «Ver cómo la va a ver tu grupo» (vista previa, `:94-95`).

**Validaciones al publicar** (`:150-152`): la rúbrica suma 100, ningún peso es 0 y cada criterio tiene nombre. Al publicar se crea el plazo en agenda y el aviso al estudiante, con toast «Publicaste la actividad · Deshacer» (`:153-163`).

| Hoy en la app | Estado |
|---|---|
| Plazo en `ActivityAuthoring.tsx:480-535`: fecha y hora del aula con resolución de ocurrencia DST, «Permitir entregas tardías» y el botón «Guardar plazo y recepción». «Archivos de entrega obligatorios» está en Consigna (`:426-435`). Rúbrica en la pestaña propia (`:384-386`, `EvaluationRubric.tsx`). Revisión «Vista del estudiante / Destino / Fecha límite / Entrega» en `:603-680`. | [leído] SE MODIFICA. Hay datos nuevos: modo de corrección y forma de entrega (§3.1). |

### 1.5 `#/actividad/<id>` (docente) · Consigna / Entregas

`actividades.js:172-191`.

**Cabecera.**
- Etiqueta de tipo y estado («Borrador» o «Publicada»).
- Título y «Cierra …» con la unidad.
- Acciones: «Corregir N entregas» (primaria, si hay pendientes), «Editar» (hoy `pronto`: no implementado en la maqueta) y el menú «Más acciones» con:
  - «Habilitar otra entrega»;
  - «Duplicar en otra aula»;
  - «Retirar la actividad», que vuelve a borrador y conserva entregas y notas (`:191`).

**Pestaña Consigna.**
- Objetivo, consigna en pasos numerados con «Tiene que incluir» y archivo adjunto (`FM.docConsigna`, `:8`).
- Para preguntas, cada enunciado con «Correcta: V/F».
- A la derecha, «Cómo se evalúa» (rúbrica corta y «Ver rúbrica completa») y «Entrega» (Cierra / Después del cierre / Forma).

**Pestaña Entregas** (`:181-184`).
- Barra semáforo: con nota publicada / esperan corrección / todavía no entregaron.
- Tabla estudiante / entrega (cuándo, «Tardía») / estado («Nota publicada: 8,5», «Sin corregir», «Pendiente») / acción («Corregir», «Ver» o «Escribirle»).
- Estado vacío: «Todavía no la publicaste» o «N de M ya respondieron».

| Hoy en la app | Estado |
|---|---|
| Docente: `ActivityPreview.tsx` (76 líneas) más `AttemptHistory.tsx` (748 líneas) con vista `overview` o `history` (`AttemptHistory.tsx:81-82`, `:352`). Filtros «Filtrar entregas» (`:414`). Lee `history-submissions` (`:169`). «Reentrega» con plazo individual llama a `reopen` (`:668-735`). La lista de actividades tiene filtros «Compartidas / Borradores privados / Retiradas» (`Activities.tsx:25-29`, `:447-457`) y conteos de entregas tomados de `/progress` (`use-activity-list.ts:52-57`). Publicar y retirar pasan por la confirmación de `Activities.tsx:95`. | [leído] SE MODIFICA (UI). El dato «nota publicada» por fila no viene en `history-submissions` (§3.3). |

### 1.6 `#/corregir/<actividad>/<estudiante>` · corregir y publicar

`actividades.js:194-236`.

**Cabecera.** Avatar, nombre, «entregó …» y «fuera de plazo». «Entrega i de n» con Anterior y Siguiente.

**Izquierda.** El archivo con «Descargar», la vista previa y el «Comentario de <estudiante>». Debajo, la devolución en un cuadro grande.

**Derecha, en este orden:**
1. Tarjeta «Corregir con Foxy». Mientras corre muestra el cargador sobre la entrega y bloquea publicar (`:225-229`, css `flujos.css:140-145`). Al terminar dice «Propuesta de Foxy» con «Pedir otra» y «Descartar la propuesta (Deshacer)» (`:210-211`, `:224`).
2. La nota en grande («Calculada con la rúbrica», «Ajustada a mano», «Usar la calculada»), con el campo «Ajustar la nota» de 1 a 10 con decimales (`:199`, `:212-213`, `:222`).
3. La rúbrica con tres niveles por criterio: Logrado ×1, En proceso ×0,65, Inicial ×0,3. La nota es `Σ peso·factor / 10` (`:195-197`, `:214-215`).

**Pie.** «Guardar sin publicar» y «Publicar nota», que dice «Aprobar y publicar» si vino de Foxy y «Volver a publicar» si ya estaba publicada. Publicar avanza a la entrega siguiente y ofrece «Deshacer» (`:218`, `:230-235`).

**Saldo.** Si se agotó el saldo de IA, `FM.sinSaldo` corta el pedido (`:225`).

| Hoy en la app | Estado |
|---|---|
| `GradingEditor.tsx` (215 líneas), abierto desde `AttemptHistory.tsx:579`.<br>• «Navegar entre entregas» (`GradingEditor.tsx:52`).<br>• Respuestas por pregunta con puntos manuales (`:88-110`).<br>• Panel «Corrección y devolución» (`:114`), con `GradingAiReview` plegable «Sugerencia de Foxy» (`:120`; `GradingAiReview.tsx:23-58`).<br>• Rúbrica con puntaje de 0 a 10 por criterio y «Nota ponderada sugerida» (`brujula-grading-rubric.tsx:12-29`).<br>• «Tu nota · 0 a 10» (`GradingEditor.tsx:141`).<br>• Devolución estructurada en cuatro campos: Lo que hiciste bien / Para mejorar / Próximo paso / Comentario (`overall-feedback.ts:3-8`).<br>• «Guardar corrección privada» (`GradingEditor.tsx:182`) y «Publicar calificación» con la ventana «Así verá la devolución el estudiante» (`:183`, `:190-195`).<br>• Rectificación publicada con motivo (`PublishedGradeCorrection.tsx`, `:169`). | [leído] SE MODIFICA (UI y contrato de IA). Ver §3.4. |

### 1.7 `#/actividad/<id>` (estudiante, TP) · consigna y «Tu entrega»

`estudiante.js:23-46`.
- A la izquierda: la consigna, «Cómo te van a evaluar» (rúbrica o «Sin nota…», `:44`) y «Materiales que te sirven» de la unidad.
- A la derecha, fija, la tarjeta «Tu entrega», con tres estados:
  1. **Sin entregar.** Zona de subida múltiple («PDF, Word o imagen · hasta 20 MB»), «Comentario para tu docente · opcional» y «Entregar trabajo», deshabilitado sin archivo (`:34-40`).
  2. **Entregaste.** Archivos, «Cambiar la entrega» («Podés cambiarla hasta el cierre») y «Deshacer» en el toast (`:30-33`, `:81-82`).
  3. **Ya tenés tu nota.** Nota grande, «Devolución», archivos, «Ver mi progreso» y «Repasar en Mi estudio» (`:25-29`).
- Estados para la lista (`FM.estadoAct`, `:16`): Con nota / Entregada / Borrador guardado / Sin entregar.
- Actividad no publicada o retirada: «Esta actividad no está disponible» (`:72`).

| Hoy en la app | Estado |
|---|---|
| `AttemptSession.tsx` (173 líneas): «Qué tenés que hacer / Objetivo / Comentario docente / Consigna y criterios / Materiales», «Consultar devolución», transferencia de edición y «Guardar borrador y salir» (`AttemptSession.tsx:74-134`). `PracticalAttempt.tsx` (404 líneas): «Prepará tu entrega» (`:154`), archivo (`:176`), respuesta escrita de hasta 5.000 caracteres (`:307`) y confirmación «Texto que vas a entregar» con «Confirmar envío» (`:357-395`). Comprobante en `AttemptReceipt.tsx`. Resultado en `PublishedResult.tsx` («Devolución publicada», «Ver respuestas…», «Archivos entregados», `:22-49`). Estados de lista: `PENDING, CLOSED, DRAFT, RESUBMISSION, SUBMITTED, REVIEWED, READ_ONLY` (`activities.ts:15`; textos en `Activities.tsx:30-38`). | [leído] SE MODIFICA (UI). «Cambiar la entrega» choca con la regla de bloqueo (§5 D-P1). |

### 1.8 `#/actividad/<id>`, `/resolver`, `/devolucion` (estudiante, cuestionario o evaluación)

`estudiante.js:48-74`.
- **Inicio** «Antes de empezar», con tres datos: «N preguntas de verdadero o falso», «Sin límite de tiempo», «Un intento. Podés cambiar las respuestas hasta entregar». Barra «Respondiste h de n» y «Seguir donde quedé». Al pie, «Temas que entran».
- **Resolver.** Una pregunta por pantalla, sendero numerado, opciones grandes V/F con teclas V y F (`:89`), «Saltar por ahora», «Tus respuestas se guardan solas». Después, «Revisá antes de entregar», con «Entregar cuestionario» **deshabilitado si falta alguna** (`:59`).
- **Devolución inmediata.** «Tu resultado: ok de n», cada pregunta con lo que respondió, «Era …» y **el porqué** (`:50-54`). Enlaces a «Repasar en mi carpeta de estudio».
- **La evaluación usa la misma vista:** todo lo que no es TP va a `vistaQ` (`:73-74`).

| Hoy en la app | Estado |
|---|---|
| `QuestionnaireAttempt.tsx` (420 líneas): una pregunta por pantalla, «Pregunta i de n», Anterior/Siguiente/Revisar (`:225`, `:330-350`), autoguardado a los 2 s de inactividad (`questionnaire-draft.ts:3`) y confirmación de entrega con incompletas (`:363-395`; API `confirmIncomplete`, `questionnaire-attempts.ts:56-63`). El resultado sólo aparece cuando el docente publica (`PublishedResult.tsx`; la API indica «never grade or reveal the answer key here», `questionnaire-attempts.ts:61`). | [leído] SE MODIFICA (UI). El resultado inmediato contradice la especificación (§5 D-P2). |

### 1.9 Componentes actuales que quedarían sin uso si se migra como la maqueta

Todos **[inferido]**: depende de las decisiones de §5.

**Candidatos fuertes**
- `Activities.tsx`: su rol de orquestador de estado interno desaparece si hay rutas. Los filtros por estado (`teacherViews`) también, si se adopta la lista de la maqueta.
- `ActivityGenerationForm.tsx` (sub-pasos 1 y 2: nivel del grupo, contexto y cantidades) y `GenerationSetup.tsx`.
- `ActivityGeneration.tsx`: su panel de historial y fuentes (`:52`, `:366-370`).
- `GradingAiReview.tsx` y `use-grading-ai-review.ts`, reemplazados por la tarjeta «Corregir con Foxy».
- `brujula-grading-rubric.tsx`: la entrada de 0 a 10 la reemplazan los tres niveles.
- `overall-feedback.ts`: los cuatro campos los reemplaza una sola devolución. **Ojo:** el formato serializado ya está guardado en `overallFeedback`. Si se retira la UI, el parser `parseFeedback` sigue haciendo falta para leer devoluciones viejas.
- `AttemptReceipt.tsx`: la maqueta no muestra comprobante.
- Estilos `brujula-grading.css`, `grading.module.css`, `ActivityAuthoring.module.css`, `classroom-activity-redesign.css`, `classroom-content-workspace.css`, `student-journey.css`, `Participation.module.css` y `activity-session.module.css`, si se rehace la UI.

**Se mantienen**, aunque la maqueta no los muestre:
- la transferencia de edición (`AttemptSession.tsx:98-108`);
- autorizar la primera entrega (`AttemptSession.tsx:146-171`);
- la rectificación publicada (`PublishedGradeCorrection.tsx`).

Son capacidades de la especificación §7 y §8: van a §5 como decisión, no a retiro.

---

## 2. Inventario de endpoints EXISTENTES del dominio

**Proxy común.** El navegador llama a `/api/v1/classrooms/...`. Lo atiende `apps/web/pages/api/v1/classrooms/[[...path]].ts:5-7` mediante `proxyClassroomRequest` (`apps/web/src/application/server/classroom-proxy.ts`). La regla de cada ruta figura en la columna «Proxy».

**Archivos.** Pasan por `apps/web/pages/api/v1/files/[[...path]].ts` [inferido por nombre; no abierto] hacia la API `/files` (`apps/api/src/modules/files/uploads/presentation/http.ts:94-136`).

**Registro HTTP en la API.** Los segmentos se registran en `apps/api/src/bootstrap/academic-http.ts:84-88`; la generación, en `:143`. Los servicios se componen en `academic-composition.ts:70-98`.

Base: `/classrooms/:c`.

### 2.1 Autoría (módulo `activities/authoring`)

| Método y ruta | API | Contrato | Proxy | Consumidores web |
|---|---|---|---|---|
| GET `/:c/activities` | `activities/authoring/presentation/academic-routes.ts:10-11` → `activity-authoring.ts:38-52` | `{revision, activities: ActivitySummary[]}` (`activities.ts:14-21`) | `classroom-proxy.ts:41` | `use-activity-list.ts:12`; `features/curriculum/plan/use-plan-workspace.ts:16`; `features/materials/api/materials-api.ts:21`; `foxy-workspace/FoxyWorkspaceSession.tsx:108`; `Activities.tsx:792` [leído por grep] |
| POST `/:c/activities` `{revision, operation}` con `operation.action ∈ create, save, publish, withdraw, metadata, deadline` | `academic-routes.ts:12-16` → `activity-authoring.ts:73-140`; forma en `activity-policy.ts:73-89`; carga útil en `:50-71` | `ActivityPayload` (`activity-policy.ts:11-16`) | `classroom-proxy.ts:41` | `features/activity-authoring/api.ts:21-33` (`createDraft` `:26`, `saveDraft` `:27`, `updateMetadata` `:28`, `publish` `:29`, `updateDeadline` `:30`); orquestado por `publication/authoring-persistence.ts:5-29` |
| POST `/:c/activities/deadline` `{local}` | `academic-routes.ts:17-18` → `activity-authoring.ts:65-71` | `DeadlineResolution` (`activities.ts:34-37`) | `classroom-proxy.ts:42` | `api.ts:31`; `AttemptHistory.tsx:212`; `AttemptSession.tsx:149` |
| GET `/:c/activities/:a` | `academic-routes.ts:19-20` → `activity-authoring.ts:54-63` | `ActivityData` (`activities.ts:32`) | `classroom-proxy.ts:43` | [inferido] lecturas del estudiante. No hay llamada directa por grep: el estudiante usa `/session` |
| GET `/:c/activities/:a/preview` | `academic-routes.ts:30-31` (orden 36) | `ActivityData` | `classroom-proxy.ts:43` | `Activities.tsx:209, 286, 301, 596` |

### 2.2 Generación con IA (módulo `activities/generation`, trabajo en segundo plano)

| Método y ruta | API | Contrato | Proxy | Consumidores web |
|---|---|---|---|---|
| GET `/:c/activity-generations/sources` | `generation/presentation/activity-ai/http.ts:9-10` | `GenerationSource` [inferido] | `classroom-proxy.ts:38` | `activity-authoring/api.ts:10` |
| GET `/:c/activity-generations` | `http.ts:11` | lista de trabajos [inferido] | `classroom-proxy.ts:37` | `api.ts:11` |
| POST `/:c/activity-generations` (202 o 200) | `http.ts:12-15` | `parseStartActivityGeneration` (`src/core/domain/activities/activity-generation-request.ts:17-41`) | `classroom-proxy.ts:37` | `api.ts:13` |
| GET `/:c/activity-generations/:g` | `http.ts:16` | vista del trabajo (estados QUEUED, RUNNING, READY, FAILED; `generation-feedback.ts:15`) | `classroom-proxy.ts:39` | `api.ts:12`; polling en `use-activity-generation.ts:47-50` |
| POST `/:c/activity-generations/:g/regenerate` | `http.ts:17-20` | `parseRegenerateActivityGeneration` (`activity-generation-request.ts:43-50`, `acknowledgePossibleCharge`) | `classroom-proxy.ts:40` | `api.ts:14-15` |
| POST `/:c/activity-generations/:g/apply` | `http.ts:21-22` | `parseApplyActivityGeneration` (`:51-55`); crea un borrador con `createActivityDraftInTransaction` (`generation/infrastructure/activity-draft.ts:9-27`) | `classroom-proxy.ts:40` | `api.ts:16-17` |

**Proceso en segundo plano.** El worker es `generation/infrastructure/activity-ai/worker.ts` (133 líneas) y la cola, `queue.ts`. El host es `bootstrap/academic-activity-ai-runtime.ts:10`, registrado en `academic-classrooms.module.ts:73-75` [leído el registro; el worker, inferido].

### 2.3 Participación (módulo `participation`)

| Método y ruta | API | Contrato | Proxy | Consumidores web |
|---|---|---|---|---|
| GET `/:c/activities/:a/session` | `participation/attempts/presentation/academic-routes.ts:42-43` | `AttemptSessionData` (`participation.ts:10-19`) | `classroom-proxy.ts:44` | `Activities.tsx:239, 608`; `AttemptHistory.tsx:521`; `AttemptSession.tsx:43`; `features/participation/model/open-activity-session.ts:8` |
| GET `/:c/activities/:a/eligibility` | `:44-45` | `ActivityEligibilityData` (`participation.ts:30-33`) | `classroom-proxy.ts:44` | `AttemptSession.tsx:146` |
| POST `/:c/activities/:a/start` `{}` | `:46-47` | intento y editor | `classroom-proxy.ts:45` | `open-activity-session.ts:12`; `AttemptSession.tsx:112` |
| POST `/:c/activities/:a/authorize-first` | `:48-49` | `{revision, studentId, deadline}` | `classroom-proxy.ts:46` | `AttemptSession.tsx:157` |
| POST `/:c/attempts/:t/transfer` | `:53-58` | `{revision}` | `classroom-proxy.ts:56` | `AttemptSession.tsx:105` |
| POST `/:c/attempts/:t/answer` (con encabezados de editor) | `:60-65` | `{revision, questionId, text, optionIds}`; respuesta `AnswerConfirmation` (`participation.ts:8`) | `classroom-proxy.ts:60` | `features/participation/api.ts:19` |
| POST `/:c/attempts/:t/submit-answers` | `:60-66` → `questionnaire-attempts.ts:52-72` | `{revision, confirm, confirmIncomplete}` | `classroom-proxy.ts:61` | `participation/api.ts:20` |
| POST `/:c/attempts/:t/practical-response` | `:68-72` → `practical-submissions.ts:37-47` | `{revision, text}` (≤5000) | `classroom-proxy.ts:59` | `participation/api.ts:27` |
| POST `/:c/attempts/:t/attachments-remove` | `:68-73` → `practical-submissions.ts:49-71` | `{revision, fileId}` | `classroom-proxy.ts:57` | `participation/api.ts:44` |
| POST `/:c/attempts/:t/submit-practical` | `:68-74` → `practical-submissions.ts:73-104` (hasta 5 adjuntos; exige adjunto si `attachments_required`, `:84`; encola la IA, `:99`) | `{revision, confirm}` | `classroom-proxy.ts:58` | `participation/api.ts:28` |
| POST `/files` y PUT `/files/:id/content` con `purpose:'attachment', targetId: attempt` | `files/uploads/presentation/http.ts:109-136` | intención de subida (`files/domain/policy.ts:35-52`) | `pages/api/v1/files/[[...path]].ts` [inferido] | `application/transport/classroom-client.ts:48-56`, vía `participation/api.ts:40` |
| GET `/:c/activities/:a/submissions` | `:76-79` → `practical-submissions.ts:106-114` | `{submissions}` | `classroom-proxy.ts:62` | **Sin consumidor web.** Busqué `/submissions` en `apps/web/src`: sólo aparece la regla del proxy. Lo usan `tests/p7-practical-http.test.mjs`, `p7-practical-integration.test.mjs`, `p7-practical-proxy.test.mjs`, `p9-large-files-integration.test.mjs` [leído por grep] |
| GET `/:c/attempts/:t/receipt` | `:81-84` → `practical-submissions.ts:116-124` | `AssignmentReceipt` (`participation.ts:25-28`) | `classroom-proxy.ts:63` | **Sin consumidor web** (misma búsqueda, `/receipt`). Lo usan las mismas pruebas p7 y p9 |
| GET `/:c/activities/:a/history` (estudiante) | `:14-15` → `participation/history/application/activity-history.ts:43` | `AttemptHistoryData` (`participation.ts:44-49`) | `classroom-proxy.ts:47` | `AttemptHistory.tsx:169` (rama del estudiante) |
| GET `/:c/activities/:a/history-submissions` (docente) | `:16-17` → `activity-history.ts:57-70` (`expectedStudentCount`, `waitingStudents`) | `AttemptHistoryData` | `classroom-proxy.ts:47` | `AttemptHistory.tsx:169` (rama del docente) |
| POST `/:c/activities/:a/reopen` | `:18-19` → `activity-history.ts:87-120` | `{revision, studentId, deadline, confirm}` | `classroom-proxy.ts:48` | `AttemptHistory.tsx:730` |
| GET `/:c/attempts/:t/history` | `:23-26` → `activity-history.ts:72-84` | `AttemptSessionData` | `classroom-proxy.ts:49` | `AttemptHistory.tsx:179` |

### 2.4 Calificación (módulo `grading`)

| Método y ruta | API | Contrato | Proxy | Consumidores web |
|---|---|---|---|---|
| GET `/:c/attempts/:t/grading` | `grading/review/presentation/academic-routes.ts:45-49` | `GradingData` (`src/core/domain/grading/grading-types.ts:22-26`) | `classroom-proxy.ts:50` | `features/grading/api.ts:11` |
| POST `/:c/attempts/:t/grading` | `:50-51` → `grading/review/application/grading.ts:82-107` | `privateGradingInput` (`src/core/domain/grading/grading.ts:5-20`): `overallGrade`, `overallFeedback`, `questions`, `rubricMarks`, `finalGradeOverride` | `classroom-proxy.ts:50` | `grading/api.ts:12` |
| POST `/:c/attempts/:t/publish-grade` | `:18-19` → `grading/publication/application/grade-publication.ts` (nota final no nula `:60-61`; avisa al estudiante `:68`) | `{revision, confirm}` (`grading.ts:27-31`) | `classroom-proxy.ts:53` | `grading/api.ts:17` |
| GET `/:c/attempts/:t/result` | `:16-17` | `PublishedResultData` (`grading-types.ts:31-38`) | `classroom-proxy.ts:55` | `grading/api.ts:36` |
| GET y POST `/:c/attempts/:t/grade-corrections` | `:23-31` → `grading/corrections/application/grade-corrections.ts` | `gradeCorrectionInput` (`grading.ts:21-26`, motivo obligatorio) | `classroom-proxy.ts:54` | `grading/api.ts:30-31` |
| GET `/:c/attempts/:t/grading-ai` | `:33-37` → `grading/assistance/application/grading-ai/service.ts:43-52` | `{id, state(QUEUED, RUNNING, READY, FAILED, STALE, APPLIED, DISCARDED), snapshotHash, proposal, error}` | `classroom-proxy.ts:51` | `grading/api.ts:22` |
| POST `/:c/attempts/:t/grading-ai/:job/apply` | `:38-39` → `service.ts:53-81` | `{requestId, revision, snapshotHash, proposal}`; `GradingAiProposal` (`grading-ai.ts:7-13`) | `classroom-proxy.ts:52` | `grading/api.ts:23` |
| POST `/:c/attempts/:t/grading-ai/:job/discard` | `:40-41` → `service.ts:82-98` | `{requestId, revision}` | `classroom-proxy.ts:52` | `grading/api.ts:24` |
| (interno) encolar al entregar | `grading-ai/enqueue.ts:10-25` (`origin='AUTO'` y sólo si `classrooms.ai_grading_enabled`) | — | — | Llamado desde `practical-submissions.ts:99` y `questionnaire-attempts.ts:66` |
| (proceso en segundo plano) `GradingAiRuntime` | `grading/assistance/infrastructure/grading-ai/runtime.ts`, `scheduler.ts`, `sql-queue.ts`, `provider.ts`; host en `bootstrap/academic-classrooms.module.ts:55-63` | — | — | — |
| PATCH `/:c/settings` con `aiGradingEnabled` (**dominio aula**) | `classrooms/catalog/presentation/academic-routes.ts:67` → `classrooms/settings/application/settings.ts:9-44` (sube `ai_grading_epoch` al apagar: `settings-repository.ts:6`) | `aiGradingEnabled?` (`src/core/contracts/classrooms.ts:41`) | `classroom-proxy.ts:67` | `features/classrooms/settings/ClassroomSettings.tsx:15,62,72,88-91,147-153` |

**Fuera de este dominio, pero del mismo módulo `grading`** [leído el registro]:
- GET `/progress` y `/members/:m/progress` (`review/presentation/academic-routes.ts:70-75`);
- GET `/members/:m/ai-summary` (`:64-68`);
- teacher-support (`progress/presentation/teacher-support-routes.ts`);
- teacher-writing (`student-analysis/presentation/teacher-writing-routes.ts`).

Interesan aquí porque `/progress` alimenta los conteos de entregas de la lista de actividades (`use-activity-list.ts:52-57`).

---

## 3. Contratos frente a la maqueta

### 3.1 (a) Crear actividad: campo por campo

| Campo o acción de la maqueta | Contrato actual | Estado | Detalle |
|---|---|---|---|
| Tipo TP / Cuestionario / Evaluación (`actividades.js:30`) | `type` en `create` (`activity-policy.ts:76`, `:86`) y en la generación (`activity-generation-values.ts:22-25`) | **SE MANTIENE** [leído] | Mapeo 1:1. El tipo es inmutable una vez creado el borrador: el selector se deshabilita si está persistido (`ActivityAuthoring.tsx:292`). |
| Unidades y temas (Foxy: obligatorio; a mano: opcional con «la unidad que están viendo») | `unitIds` y `topicIds` (`topic-selection.ts:6-15`); **publicar exige temas** (`:11`, `:24`) | Foxy: **SE MANTIENE**. A mano: **SE MODIFICA o decisión** [leído] | El valor por defecto «la unidad que están viendo» no existe en la API. Opciones: la web resuelve el tema actual del plan antes de publicar, o la API acepta «sin temas» y asigna. Ver §5 D-A6. |
| Materiales de la biblioteca, hasta 6 (Foxy) | `sourceIds` con prefijos `plan:` o `material:` (0 a 6, `activity-generation-request.ts:24-27`) | **SE MANTIENE** [leído] | Coincide el límite de 6. |
| «Sumá otro archivo · sólo para este pedido, no se publica» | No existe: `sourceIds` sólo acepta `plan:` o `material:` (`:25`) | **SE CREA** o decisión [leído] | Propuesta: subir con `purpose` nuevo (p. ej. `generation-source`) ligado al trabajo de generación, con limpieza a 24 h como los incompletos (especificación §5, `docs/foxmind-v1-functional-spec.md:81`). Toca `files/domain/policy.ts:3` (`FilePurpose`). Alternativa: subirlo como material privado no publicado. Ver §5 D-A3. |
| Instrucciones para Foxy (≥ 8 caracteres) | `teacherBrief` (≤ 1200, `activity-generation-request.ts:30`); debe haber fuentes, contexto o idea (`:33`) | **SE MANTIENE** [leído] | El mínimo de 8 es sólo de la UI. |
| «Ideas para empezar» | Ejemplos locales (`ActivityGenerationForm.tsx:7-11`) | **SE MANTIENE** (UI) [leído] | Cambian los textos. |
| Dificultad Inicial / Intermedia / Avanzada | `difficulty ∈ BASIC, INTERMEDIATE, ADVANCED` (`activity-generation-request.ts:34`) | **SE MANTIENE** [leído] | Etiquetas nuevas: «Básica» pasa a «Inicial». |
| Duración 20 / 40 / 80 / «Para hacer en casa» | `durationMinutes` entero de 5 a 240, obligatorio (`:39`) | 20, 40 y 80: **SE MANTIENE**. «Casa»: **SE MODIFICA o decisión** [leído] | «Para hacer en casa» no tiene minutos. Opciones: mapear a un valor (p. ej. 120) más una marca en el prompt, o agregar `durationMinutes: null` / `homework: true`. Ver §5 D-A4. |
| (no se pregunta) Objetivo, nivel del grupo, contexto «¿Qué trabajaron?» | `objective` (`:38`, opcional en la forma extendida); `groupLevel` (≤ 200) y `context` (≤ 5000), **obligatorios como claves** (`:7-8`, `:32`) | **SE MANTIENE** el contrato. La UI manda `''` | Nada que cambiar en la API: el cliente envía vacío. |
| (no se pregunta) Cantidad de consignas o preguntas | `counts` **obligatorio**: TP con 1 a 20 consignas; preguntas 1 a 30 (`:19-23`, `activity-generation-values.ts:38-42`) | **SE MANTIENE** con valor por defecto en la UI [leído] | Hoy el valor por defecto es TP 3 / 2 de desarrollo + 2 de selección única (`generation-form.ts:5-8`). La maqueta no da control: decidir si se conserva. Ver §5 D-A5. |
| «Cómo la vas a corregir» (en el pedido a Foxy, si es TP) | La generación propone `evaluationRubric` opcional (`activity-proposal.ts:45-48`); no hay campo de pedido para el modo | **SE MODIFICA** [leído] | Hace falta un dato para pedir o no la rúbrica (p. ej. `gradingMode` en el pedido de generación) o deducirlo en la UI. Ligado a D-C1. |
| «Generar con Foxy» y cargador | POST `activity-generations` (202) y polling GET | **SE MANTIENE** [leído] | Ver (f) en §3.6. |
| «Pedir otra versión» | POST `…/regenerate` con `acknowledgePossibleCharge` | **SE MANTIENE** [leído] | La maqueta no pide confirmar el cobro posible. La API exige el booleano: decidir el texto o la confirmación. |
| Contenido: título y objetivo opcional | `title` (≤ 200, obligatorio al publicar) y `objective` (≤ 1400) (`activity-policy.ts:59`, `:68`) | **SE MANTIENE** (API). **SE MODIFICA** la regla web que exige objetivo (`draft-rules.ts:44`) [leído] | La especificación §6 (`functional-spec.md:87`) dice que «el editor actual exige … objetivo». Relajarlo es un cambio de especificación de la UI, no de la API (`:91`). |
| Consigna TP: «Indicaciones generales» más consignas con título y detalle (y «Tiene que incluir» en lectura) | Un solo `instructions` de texto, ≤ 5000 (`activity-policy.ts:60`). La generación arma `instructions` y `assignmentPrompts` y los aplana en texto numerado (`activity-proposal.ts:57-58`) | **SE MODIFICA** o decisión [leído] | No hay estructura de consignas ni de «pide». Opciones: (i) serializar en texto con formato propio, como `overall-feedback.ts`; (ii) columna JSON nueva `instruction_items`. Ver §5 D-A7. |
| Preguntas V/F con respuesta correcta | `questions[]` con `type`, `prompt`, `points` (>0, obligatorio), `scoringRule` y `options` (`activity-policy.ts:33-49`) | **SE MODIFICA** (UI) o decisión [leído] | V/F se puede representar como `SINGLE_CHOICE` con dos opciones «Verdadero» y «Falso», `EXACT`, sin cambiar la API. Faltan los puntos, que la maqueta no muestra (valor por defecto). Los tipos de desarrollo y múltiple no aparecen en la maqueta: §5 D-A2, **no** SE ELIMINA. |
| «La actividad» escrita (a mano, TP) | `instructions` | **SE MANTIENE** [leído] | — |
| «Archivo de la actividad» (PDF, Word o PowerPoint, 20 MB) | `instructionFileIds`; la API sólo acepta **pdf o docx** listos (`activity-authoring.ts:149-156`); el archivo se sube con `purpose:'instructions'` y `targetId` = actividad (`file-use-cases.ts:16`) | **SE MODIFICA** (web: subida, SE CREA) y decisión sobre pptx [leído] | (1) Falta el cliente web que suba con `targetId`: `uploadClassroom` no lo envía (`classroom-client.ts:32-40`). Requiere que el borrador ya exista (`ensureDraft`, `authoring-persistence.ts:8-11`). (2) La maqueta promete PowerPoint; la API lo rechaza. (3) La generación nunca adjunta archivos de consigna (`activity-draft.ts:14-15`). |
| Validación TP a mano: «texto o archivo» | API: TP publicado con instrucciones o archivo (`activity-policy.ts:64`) | **SE MANTIENE** (API). **SE MODIFICA** la web (`draft-rules.ts:45-46` exige texto) [leído] | — |
| «Cómo se corrige»: con rúbrica / con nota y comentario / sin nota (`actividades.js:31`) | **No existe el campo.** Sólo `evaluationRubric` (vacía o con suma 100, `evaluation-rubric.ts:5-22`) y `aiGradingRubric` (texto, `activity-policy.ts:54`) | **SE CREA** [leído] | Propuesta: `gradingMode: 'RUBRIC' \| 'GRADE' \| 'UNGRADED'` en `ActivityPayload` y en la columna `activities.grading_mode` (migración). Reglas: `RUBRIC` ⇒ rúbrica no vacía; `UNGRADED` ⇒ publicar devolución sin nota (D-C2). Compatibilidad: las actividades existentes se infieren por `evaluation_rubric` vacía o no. Sólo TP según la maqueta; cuestionario y evaluación quedan «auto». |
| Rúbrica: criterio, peso en %, «Qué se espera ver»; «Repartir en partes iguales»; suma 100 | `EvaluationCriterion {name ≤ 120, description ≤ 1000, weight entero 1..100}`, hasta 12, nombres únicos, suma 100 (`evaluation-rubric.ts:2-22`) | **SE MANTIENE** [leído] | Mapeo `c→name`, `e→description`, `p→weight`. «Peso 0» ya es inválido en la API (`:17`). La maqueta no limita a 12 criterios: agregar el tope en la UI. |
| Entrega: «Cierra el» fecha y hora | `deadline` (hora local del aula y resolución DST, POST `activities/deadline`; `activity-time.ts`) | **SE MANTIENE** [leído] | La maqueta no muestra horas ambiguas ni «sin fecha». La API admite `deadline:null`. |
| «Después del cierre»: no se aceptan / se aceptan marcadas como tardías | `allowLate` (`activity-policy.ts:15`) | **SE MANTIENE** [leído] | — |
| «Cómo entregan»: con un archivo / escribiendo en la app / archivo o texto | `attachmentRequired: boolean` (`activity-policy.ts:14`); el texto (`practicalResponse`) siempre está permitido (`practical-submissions.ts:37-47`); sin adjunto obligatorio se puede entregar vacío (`:84`) | **SE MODIFICA** [leído] | «Sólo texto» (prohibir archivos) y «al menos uno de los dos» no se pueden expresar. Propuesta: `submissionMode: 'FILE' \| 'TEXT' \| 'EITHER'`, validado en `submit-practical`. Alternativa mínima: FILE = `attachmentRequired:true`; TEXT y EITHER = false, sin forzar. |
| «Ver cómo la va a ver tu grupo» | GET `…/preview` y la vista de revisión actual | **SE MANTIENE** [leído] | — |
| «Publicar actividad» | `action:'publish'` (`activity-authoring.ts:118-132`): revalida la carga útil, registra elegibilidad y emite el evento `ACTIVITY_PUBLISHED` | **SE MANTIENE** [leído] | La maqueta publica desde el último paso sin «Guardar borrador» explícito: la web debe hacer `create`, `save` y `publish` en secuencia. Ver (e). |
| «Deshacer» la publicación (vuelve a borrador) | `withdraw` pasa a `WITHDRAWN`, no a `DRAFT`, y sólo sin participación (`activity-authoring.ts:133-135`) | **Decisión** (§5 D-A8) [leído] | — |
| Agenda y aviso al estudiante al publicar | `activityEvent(... 'ACTIVITY_PUBLISHED')` (`activity-authoring.ts:132`) | **SE MANTIENE** [leído] [inferido: la proyección a agenda y avisos pertenece a otro dominio] | — |

### 3.2 (b) Tipos

| Maqueta | Producto | Estado |
|---|---|---|
| Trabajo práctico: «consigna con entrega de archivos o texto» | `ASSIGNMENT` (instrucciones, archivos, `practicalResponse`) | **SE MANTIENE** [leído] |
| Cuestionario: «preguntas para practicar, con corrección automática» | `QUESTIONNAIRE`. La corrección objetiva es determinista, pero **el estudiante ve el resultado sólo cuando el docente lo publica** (`questionnaire-attempts.ts:61`; especificación §8, `functional-spec.md:111-113`) | Tipo: **SE MANTIENE**. Resultado inmediato: §5 D-P2 [leído] |
| Evaluación: «preguntas con puntaje y devolución tuya» | `EVALUATION` | **SE MANTIENE** [leído]. En la maqueta, la vista del estudiante es igual a la del cuestionario, con resultado inmediato (`estudiante.js:73-74`): contradice su propia descripción (`actividades.js:87`). §5 D-P2 |
| Preguntas sólo V/F | `DEVELOPMENT`, `SINGLE_CHOICE`, `MULTIPLE_CHOICE` | §5 D-A2 (no SE ELIMINA) [leído] |

El registro de la maqueta afirma «Cuestionarios y evaluaciones se corrigen solos, como antes» (`docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:289`, `:548`). Eso no es lo que hace el producto: la nota objetiva se calcula, pero se publica a mano (`grade-publication.ts`).

### 3.3 Vista docente de la actividad y sus entregas

| Dato o acción | Contrato | Estado |
|---|---|---|
| Lista de actividades con «N publicadas · M en borrador» y «Corregir N entregas» | GET `/activities` con `pendingReviewCount` (`activity-authoring.ts:43-48`) | **SE MANTIENE** [leído] |
| «x de y entregaron» por fila de lista | Hoy se arma con `/progress` (`use-activity-list.ts:52-57`) | **SE MANTIENE** [leído] (o SE MODIFICA para agregar `deliveredCount` a `ActivitySummary` y ahorrar `/progress`: opcional) |
| Consigna, rúbrica corta y datos de entrega | GET `…/preview` | **SE MANTIENE** [leído]. Falta `gradingMode` y `submissionMode` (§3.1) |
| Semáforo: con nota publicada / esperan corrección / no entregaron | `history-submissions`: `attempts[].reviewState` (`pending`, `saved`, `published`), `expectedStudentCount`, `waitingStudents` (`participation.ts:35-49`; `activity-history.ts:57-70`) | **SE MANTIENE** [leído] |
| Fila con «Nota publicada: 8,5» | `AttemptHistoryRow` sólo trae `gradePublished: boolean` (`participation.ts:36`) | **SE MODIFICA** [leído]: agregar `publishedGrade: string \| null` (sólo docente) en `history-submissions`, o cruzar con `/progress` (`ProgressActivity.grade`, `grading.ts:11-19`) |
| «Tardía» | `submittedLate` | **SE MANTIENE** [leído] |
| «Escribirle» (estudiante pendiente) | No pertenece a este dominio (muro o mensajes) | §5 D-V3 [inferido] |
| «Editar» | `save` sólo antes de la participación (`activity-authoring.ts:100-102`); después, `metadata` y `deadline` | **SE MANTIENE** [leído]. La UI debe distinguir «editable» de «sólo título, temas y plazo» (`locked`, `activities.ts:20`) |
| «Habilitar otra entrega» | POST `…/reopen` (por estudiante, con plazo individual) | **SE MANTIENE** [leído]. La maqueta lo pone a nivel actividad, la API lo hace por estudiante: decidir dónde vive el botón |
| «Duplicar en otra aula» | No existe | **SE CREA** o decisión (§5 D-V2) [leído: sin coincidencias de `duplicate` ni `copy` en `activity-policy.ts:75-78`] |
| «Retirar la actividad» | `withdraw` (`WITHDRAWN`; CONFLICT con participación) | §5 D-A8 [leído] |

### 3.4 (c) Corrección

| Dato o acción de la maqueta | Contrato | Estado |
|---|---|---|
| Ir a `#/corregir/<act>/<estudiante>`; «Entrega i de n» | La API corrige por `attemptId` (`/attempts/:t/grading`); la lista sale de `history-submissions` | **SE MANTIENE** la API. La ruta web usa `attemptId` (§5 D-R1) [leído] |
| Vista del archivo y «Descargar» | `GradingData.attempt.attachments` y `fileUrl` (`grading-types.ts:24`; `grading/api.ts:13`) | **SE MANTIENE** [leído] |
| «Comentario de <estudiante>» | `GradingData.attempt.practicalResponse` (`grading-types.ts:24`) | **SE MANTIENE** [leído]. Semántica: hoy es la respuesta escrita, no un comentario. Ver D-P3 |
| Rúbrica de tres niveles por criterio (×1, ×0,65, ×0,3) | `rubricMarks[{criterionIndex, score}]` con puntaje de 0 a 10 y hasta 2 decimales; sugerida = Σ peso·puntaje/100 (`rubric-marks.ts:4-25`) | **SE MANTIENE** el contrato si la UI mapea Logrado = "10", En proceso = "6.5", Inicial = "3" [leído]. **Decisión** si se quiere guardar el nivel como dato (D-C3). Los puntajes viejos (p. ej. 7,25) no se pueden mostrar como niveles: la UI necesita un estado «puntaje sin nivel» |
| Nota calculada y «Ajustar la nota» (1 a 10, decimales) y «Usar la calculada» | `suggestedGrade`, `calculatedGrade` y `finalGradeOverride` (`grading-types.ts:18-21`; `grading.ts:96-101`) | **SE MANTIENE** [leído]. El rango 1–10 frente a 0–10 es §5 D-C4 |
| Devolución en un solo cuadro | `overallFeedback` (texto); hoy la web lo serializa en cuatro secciones (`overall-feedback.ts:36-41`) | **SE MANTIENE** la API [leído]. La UI vuelve a un texto libre; conserva `parseFeedback` para leer lo ya guardado |
| «Guardar sin publicar» | POST `/grading` | **SE MANTIENE** [leído] |
| «Publicar nota», «Aprobar y publicar», «Volver a publicar» | POST `/grading` y después POST `/publish-grade` `{revision, confirm:true}`. Ya publicada: no se puede guardar (`grading.ts:93`, CONFLICT); se rectifica con motivo (`grade-corrections`) | **SE MANTIENE** el contrato [leído]. «Volver a publicar» sin motivo contradice §8: D-C5 |
| «Deshacer» tras publicar | No hay despublicar | §5 D-C5 [leído] |
| «Corregir con Foxy» a pedido | Sólo hay GET, apply y discard (`review/presentation/academic-routes.ts:33-44`); el encolado es automático (`enqueue.ts`). La tabla admite `origin IN ('AUTO','MANUAL')` (`prisma/migrations/202610290001_grading_ai/migration.sql:25`), pero **nada inserta `MANUAL`** (busqué `MANUAL'` en `apps/api/src/modules/grading`: sólo aparece en `enqueue.ts:22` como `origin='AUTO'`) | **SE CREA** [leído]. Propuesta: `POST /classrooms/:c/attempts/:t/grading-ai` `{requestId, revision}`, sólo para el docente del aula; intento SUBMITTED; sin nota publicada; reserva de cuota (`ai-quota`); crea un trabajo `origin='MANUAL'`; respuesta 202 con la vista del trabajo; idempotente por `requestId`. «Pedir otra» = nuevo POST (el índice único sólo aplica a `AUTO`: `migration.sql:29`) |
| Foxy «propone niveles» | `GradingAiProposal` para TP: `overallGrade` y `overallFeedback`, `questions:[]` (`grading-ai.ts:52-53`); no hay marcas por criterio | **SE MODIFICA** [leído]: esquema `grading-proposal-v2` con `rubricMarks[{criterionIndex, level\|score}]`, validado contra la rúbrica del intento. `apply` las pasa a `privateGradingInput.rubricMarks` (`service.ts:73-75` hoy no lo hace) |
| Foxy «compara con la rúbrica» | El snapshot lleva `rubric_snapshot` = **texto** `activities.ai_grading_rubric` (`enqueue.ts:12`, `:24`; `snapshot-sql.ts:13`; `snapshot.ts:42`); la rúbrica por criterios `evaluation_rubric` no llega al proveedor (`provider.ts:51-56`) | **SE MODIFICA** [leído]: incluir `evaluation_rubric` en el snapshot y el prompt. Esto cambia el hash del snapshot (`snapshot.ts:54`) y las pruebas `tests/ai-grading-snapshots.test.mjs` y `grading-ai-snapshot.test.mjs` |
| Saldo agotado (`FM.sinSaldo`) | Cuota de IA: errores de presupuesto ya mapeados en `GradingAiReview.tsx:22` | **SE MANTIENE** [leído]. El dominio de saldo es otro |
| Interruptor de corrección con IA del aula | `classrooms.ai_grading_enabled` y `ai_grading_epoch` (`prisma/schema.prisma:266-267`); controla encolado, vigencia (`service.ts:48`, `:64`, `:94`) y runtime (`runtime.ts:55`; `sql-queue.ts:47`, `:59`, `:72`) | **SE ELIMINA** por decisión explícita de la maqueta (`design/foxmind-rediseno/README.md:57`: «No hay un interruptor de corrección con IA: se decide en cada entrega»; `odd/tasks/foxmind-rediseno-maqueta.md:28`; `js/varios.js:176`). **Pero** el contrato vigente `odd/tasks/grading-ai-issue-2.md:7` lo establece. Ver §5 D-C1 [leído] |

### 3.5 (d) Vista del estudiante

| Dato o acción | Contrato | Estado |
|---|---|---|
| Consigna, objetivo, rúbrica («Cómo te van a evaluar») y materiales | `AttemptSessionData.activity` (`participation.ts:11`), sin claves ni reglas privadas (`activity-authoring.ts:176-180`) | **SE MANTIENE** [leído]. Falta `gradingMode` para el texto «Sin nota…» |
| «Materiales que te sirven» de la unidad | `activity.materials` (vinculados a la actividad). La maqueta muestra **los de la unidad**, no los vinculados (`estudiante.js:41`) | Decisión menor [leído]: conservar vinculados (especificación §4, `functional-spec.md:61`) |
| Empezar o seguir | POST `start` y `session` | **SE MANTIENE** [leído] |
| Subir archivos (varios), quitar | `/files` con `purpose:'attachment'` y `attachments-remove`; hasta 5 por entrega (`practical-submissions.ts:84`); tipos pdf, doc, docx, ppt, pptx (20 MB) o xlsx, jpg, png, zip (50 MB) (`classroom-client.ts:48-50`) | **SE MANTIENE** [leído]. Textos: la maqueta dice «PDF, Word o imagen · hasta 20 MB» |
| «Comentario para tu docente · opcional» | `practical-response` (≤ 5000) | **SE MANTIENE** el contrato [leído]. D-P3: ¿es la respuesta escrita o un comentario? |
| «Entregar trabajo» (deshabilitado sin archivo) | `submit-practical` | **SE MANTIENE** [leído] |
| «Cambiar la entrega» hasta el cierre, y «Deshacer» | El intento confirmado queda bloqueado; reentrega sólo con `reopen` del docente (especificación §7, `functional-spec.md:99-101`) | §5 D-P1 [leído] |
| Cuestionario: autoguardado por pregunta | `answer` (`questionnaire-attempts.ts:40-49`) | **SE MANTIENE** [leído] |
| «Entregar cuestionario» deshabilitado con faltantes | `submit-answers` con `confirmIncomplete` (`:56-63`); especificación §7: «Preguntas vacías requieren advertencia … y confirmación» (`functional-spec.md:99`) | **SE MANTIENE** el contrato [leído]. La maqueta es más restrictiva: decidir (D-P4) |
| Resultado inmediato con correctas y porqué | No existe: sin publicación no hay resultado (`PublishedResultData.status:'pending'`, `grading-types.ts:31`) y no hay campo «porqué» en las preguntas | §5 D-P2 [leído]. Si se aprueba: **SE CREA** `explanation` por pregunta y publicación automática para `QUESTIONNAIRE` |
| «Ya tenés tu nota» y devolución | GET `/attempts/:t/result` | **SE MANTIENE** [leído] |
| Estados de lista: Con nota / Entregada / Borrador guardado / Sin entregar / Resuelto / «h de n respondidas» | `studentState` (`activities.ts:15`) | **SE MANTIENE** casi todo [leído]. «h de n respondidas» necesita un conteo (hay `unansweredCount` en la sesión, `participation.ts:13`) |
| Estados que el producto tiene y la maqueta no muestra: `CLOSED`, `RESUBMISSION`, `READ_ONLY`, aula archivada, transferencia de edición | — | §5 D-P5 (no SE ELIMINA) [leído] |

### 3.6 (e) Borradores y aviso de guardado · (f) autoría asistida

**(e) Borradores.**

| Tema | Hoy | Maqueta | Estado |
|---|---|---|---|
| Guardado | Botón explícito «Guardar borrador / Guardar actividad» (`ActivityAuthoring.tsx:695-698`). Sin autoguardado: busqué `setTimeout` y no hay temporizadores de guardado en `drafting/`. Aviso de salir con cambios (`:188`) | Autoguardado a 900 ms con el texto «Borrador guardado», que sólo aparece después del primer guardado (`actividades.js:105-108`; README `:50`) | **SE MODIFICA** [leído] |
| Riesgo de concurrencia | **Cada** `save` avanza la revisión **del aula entera** (`activity-authoring.ts:138` → `advanceRevision`; el control es `room.revision !== expected → CONFLICT`, `:78`). La revisión del aula también la mueven muro, plan, ajustes y calificación (`grading.ts:105`) | Autoguardado frecuente | **Riesgo**: un autoguardado cada 900 ms provoca CONFLICT con cualquier otra escritura del aula (otra pestaña, publicar nota, marcar tema). Opciones: guardado local más guardado remoto al cambiar de paso; o una revisión por actividad (SE MODIFICA el contrato). Ver §5 D-E1 |
| Creación del borrador remoto | `create` al primer guardado (`authoring-persistence.ts:8-11`). La subida del archivo de consigna necesita la actividad creada (`targetId`) | Borrador implícito | **SE MANTIENE** el contrato. La UI debe crear el borrador antes de la primera subida [leído] |
| Lista de borradores | Filtro «Borradores privados» (`Activities.tsx:27`) | Estado «Borrador» en la fila y «sin publicar» (`aula.js:23`) | **SE MANTIENE** el dato [leído] |
| `localActivityDraft` | Plantilla local sin id (`local-activity-draft.ts:5-12`) | Igual (estado `N` en memoria, `actividades.js:33`) | **SE MANTIENE** [leído] |

**(f) Qué de la autoría asistida sigue siendo necesario** [leído, salvo que se indique]

- **Trabajo persistido, cola y worker** (`activity_ai_*`, `ActivityAiRuntime`): **se mantienen**. La maqueta pide que «si salió de la pantalla, Foxy termina igual y avisa» (`actividades.js:112-114`). Eso exige trabajo durable, que existe, y recuperar el trabajo al volver con GET `activity-generations` (lista, `http.ts:11`), que existe.
  - El **aviso** fuera de la pantalla no existe: no hay notificación al terminar [inferido: no busqué en notifications]. Decisión D-A9.
- **Polling** (`use-activity-generation.ts:47-50`): **se mantiene**. La maqueta no usa SSE.
- **`apply`** (propuesta → borrador privado): **se mantiene**. La maqueta pasa directo al paso «Contenido» editable: `apply` y después el editor en Contenido, como hoy (`Activities.tsx:397-407`).
  - La maqueta no muestra la «revisión de evidencia y advertencias» antes de aplicar (`ActivityGenerationProposal.tsx`; `warnings`, `evidence` en `activity-proposal.ts:23-43`). Esa revisión es parte de la especificación §6 (`functional-spec.md:89`: «El docente revisa claves, puntajes y evidencia antes de asignar»). Decisión D-A10.
- **`regenerate`**: se mantiene («Pedir otra versión»).
- **`sources`**: se mantiene (lista de materiales con disponibilidad).
- **`acknowledgedWarnings`** (`DOCX_IMAGES_OMITTED`, `ActivityGenerationForm.tsx:60-61`): obligatorio para docx en la API. La maqueta no lo muestra: hay que decidir dónde se avisa.
- **`validateActivityGeneration`** al publicar (`activity-authoring.ts:129`): se mantiene.

---

## 4. Candidatos a retiro (si se migra como la maqueta)

Certeza: **A** = alta (la maqueta decide explícitamente); **M** = media (queda sin uso si se rehace la UI); **B** = baja (depende de una decisión de §5).

| Elemento | Tipo | Quién lo usa hoy | Certeza |
|---|---|---|---|
| Interruptor `aiGradingEnabled` en `features/classrooms/settings/ClassroomSettings.tsx:15,62,72,88-91,147-153`, `use-classroom-settings.ts:10,19`, `use-settings-reload.ts:5,20` | componente (dominio aula) | Pestaña Ajustes | **A** (README `:57`), pero coordinar con el dueño del dominio aula |
| `aiGradingEnabled` en la regla del proxy `classroom-proxy.ts:67`, en `settings.ts:9-44` y en el contrato `classrooms.ts:41`; `aiGradingAvailable` en `access/infrastructure/context.ts:99` | proxy, manejador, tipo | Ajustes | **A** con condición (D-C1) |
| `enqueue.ts` (encolado automático) y sus llamadas (`practical-submissions.ts:99`, `questionnaire-attempts.ts:66`) | manejador | Entregas | **B**: CI exige `tests/grading-ai-enqueue.test.mjs` si existe `enqueue.ts` (`scripts/ci-local.mjs:44`); el contrato `grading-ai-issue-2.md:7` lo describe |
| Pruebas del interruptor: `tests/grading-ai-settings.test.mjs`, `grading-ai-settings-http.test.mjs`, `expedition-settings.test.mjs` (en parte), `grading-ai-availability*.test.mjs`, `grading-ai-enqueue.test.mjs`, `grading-ai-before-count.test.mjs` | pruebas (están en `scripts/complete-suite-inventory.json`) | — | **B**: se adaptan, no se borran sin cambiar el contrato |
| `GradingAiReview.tsx`, `use-grading-ai-review.ts` | componente | `GradingEditor.tsx:7,120` | **M**. Ojo: `tests/issue2-ci-workflow.test.mjs` lo nombra (busqué `GradingAiReview` en `tests/`) |
| `brujula-grading-rubric.tsx` (entrada de 0 a 10 y `BrujulaPublishedRubric`) | componente | `GradingEditor.tsx`, `PublishedResult.tsx` | **M** (la parte publicada probablemente se reescribe con niveles) |
| `ui/overall-feedback.ts` (cuatro secciones) | modelo de UI | `GradingEditor.tsx:159-161` | **B**: `parseFeedback` se necesita para lo ya guardado; sólo se retira `serializeFeedback` |
| `generation/ActivityGenerationForm.tsx` (sub-pasos 1 y 2), `GenerationSetup.tsx`, panel de historial de `ActivityGeneration.tsx` | componente | `Activities.tsx:388`, `use-activity-editor-state.ts:5` | **M** |
| `ActivityGenerationProposal.tsx` | componente | `ActivityGeneration` | **B** (D-A10) |
| `participation/receipts/AttemptReceipt.tsx` | componente | `PracticalAttempt.tsx:10`, `QuestionnaireAttempt.tsx:11`, `AttemptHistory.tsx:645` | **B** |
| `Activities.tsx` (filtros `teacherViews`, `:25-29`) y el estado interno de navegación | flujo | `ClassroomWorkspace.tsx:17` | **M** (si se adoptan rutas) |
| GET `/activities/:a/submissions` y GET `/attempts/:t/receipt` (`participation/attempts/presentation/academic-routes.ts:76-85`) y las reglas `classroom-proxy.ts:62-63` | endpoint y proxy | **Ningún consumidor web**: busqué `/submissions` y `/receipt` en `apps/web/src` y sólo aparece el proxy. Pruebas: `p7-practical-http`, `p7-practical-integration`, `p7-practical-proxy`, `p9-large-files-integration` | **B**: ya huérfanos hoy, no por la maqueta. Nadie decidió retirarlos: queda como decisión aparte |
| CSS: `grading/styles/brujula-grading.css`, `grading/ui/grading.module.css`, `activity-authoring/drafting/ActivityAuthoring.module.css`, `activity-authoring/styles/classroom-activity-redesign.css`, `classroom-content-workspace.css`, `participation/styles/student-journey.css`, `participation/ui/Participation.module.css`, `workflows/activity-session/activity-session.module.css` | estilos | Componentes del dominio | **M** (se reemplazan por los estilos del rediseño) |
| Pruebas de UI que leen el código fuente de estos componentes (listadas en §6) | pruebas | — | **M**: se reescriben con el componente. Varias están en `complete-suite-inventory.json` |
| Documentación: `docs/engineering/activities/authoring.md` (describe tres etapas, `:5-15`), `participation.md`, `docs/engineering/grading/README.md`, `docs/engineering/ai/grading-assistance.md`, `activity-generation.md`, y la especificación §6-§8 | documentación | — | Se **actualizan**, no se retiran |
| `docs/design/current`: no hay capturas de actividad ni de corrección (busqué `activ`, `corre`, `entreg`, `cuestion` y `resolver` en los nombres de archivo) | — | — | n/a |

**Tablas y columnas de Prisma que dejarían de usarse.** Nunca se proponen para borrar; sólo se listan.

| Columna | Condición |
|---|---|
| `classrooms.ai_grading_enabled`, `classrooms.ai_grading_epoch` (`schema.prisma:266-267`) | Si se elimina el interruptor (D-C1) |
| `grading_ai_jobs.epoch` (`:1206`) | Pierde sentido sin el epoch del aula |
| `grading_ai_jobs.origin='AUTO'` | Si se pasa a pedido manual |
| `activities.ai_grading_rubric` (`:571`) | Si la IA pasa a usar `evaluation_rubric`. Ojo: Foxy lo llena al aplicar desde Foxy (`activity-draft.ts:22-23`): dominio Foxy |
| `ActivityAiGeneration`: `group_level`, `context` [inferido por el contrato; no abrí el modelo] | Si la UI deja de enviarlos (siguen con `''`) |

---

## 5. Decisiones abiertas

**Ruteo**
- **D-R1 · Rutas web.**
  - La maqueta usa `#/actividad-nueva/<aula>/(foxy|mano)/<u-t>`, `#/actividad/<id>[/entregas|/resolver|/devolucion]` y `#/corregir/<act>/<estudiante>` (`actividades.js:166`, `:177`, `:200`; `estudiante.js:71`).
  - La app tiene sólo `/mis-aulas?aula=<id>[&actividad=<id>]`, y `safeDestination` es una lista blanca (`destinations.ts:22-35`).
  - La API necesita `classroomId` y corrige por `attemptId`.
  - **Recomiendo** rutas con aula y attempt, p. ej. `/mis-aulas/[aula]/actividades/[actividad]`, `…/entregas` y `…/corregir/[attempt]`, ampliando `safeDestination` y los destinos de notificaciones e Inicio (otros dominios).
  - Alternativa: seguir con parámetros de consulta.

**Autoría**
- **D-A2 · Tipos de pregunta.** La maqueta sólo tiene V/F (`actividades.js:61`, `estudiante.js:61`). La especificación §6 dice que «los dos últimos admiten desarrollo, selección simple y múltiple» (`functional-spec.md:85`). No se retira: decidir si el editor nuevo ofrece los tres tipos más V/F como atajo de selección simple, y si se muestran los puntos.
- **D-A3 · Archivo extra sólo para el pedido** (`actividades.js:53`). Sin soporte (`activity-generation-request.ts:25`). Hace falta un propósito de archivo nuevo, o tratarlo como material no publicado.
- **D-A4 · «Para hacer en casa»** (`actividades.js:32`) frente a `durationMinutes` 5–240 obligatorio (`activity-generation-request.ts:39`).
- **D-A5 · Cantidades.** `counts` es obligatorio y la maqueta no lo pregunta. ¿Valor fijo, o lo decide Foxy?
- **D-A6 · Temas opcionales al crear a mano** frente a la publicación que exige temas (`topic-selection.ts:11`, `:24`; especificación §6 `:87`: «exige … temas»).
- **D-A7 · Consignas estructuradas** (título, detalle, «tiene que incluir»; `data.js:39-44`, `actividades.js:8`) frente a `instructions` texto plano ≤ 5000.
- **D-A8 · Retirar.**
  - La maqueta dice «Tu grupo deja de verla. Las entregas y las notas que ya publicaste se conservan»; la actividad vuelve a «Borrador», y «Deshacer» la republica (`actividades.js:191`, `:163`).
  - La API admite `withdraw` sólo sin participación, pasa a `WITHDRAWN` y no hay `unwithdraw` (`activity-authoring.ts:119`, `:133-135`).
  - Especificación §6 y `authoring.md`: «Antes de participar se puede editar/retirar según reglas».
- **D-A9 · Aviso cuando Foxy termina fuera de la pantalla** (`actividades.js:114`). No hay notificación de generación lista.
- **D-A10 · Revisión de evidencia y advertencias** de la propuesta antes de aplicar (especificación §6 `:89`) frente a la maqueta, que la omite.
- **D-A11 · PowerPoint como archivo de consigna.** La maqueta lo ofrece (`actividades.js:77`); la API sólo acepta pdf o docx (`activity-authoring.ts:155`).
- **D-A12 · Objetivo y rúbrica opcionales.** La maqueta los deja opcionales y permite «sin nota». La especificación §6 dice que el editor los exige (`functional-spec.md:87`), aunque la API los acepta vacíos (`:91`). Cambia la especificación.
- **D-A13 · Inicio.** La maqueta abre «Crear actividad» directo sobre el primer aula (`inicio.js:71`, `data-aula="${aula1}"`). La especificación §2 dice que abre un selector paginado de aulas activas propias y exige confirmar el destino (`functional-spec.md:31`). Es del dominio Inicio; lo anoto por la entrada.

**Corrección**
- **D-C1 · Interruptor de IA por aula y encolado automático frente a pedido por entrega.**
  - Maqueta: README `:57`, `odd/tasks/foxmind-rediseno-maqueta.md:28` y work-log `:284`.
  - Contrato: `odd/tasks/grading-ai-issue-2.md:7` («El docente activa/desactiva la capacidad por aula. Nuevas entregas confirmadas elegibles generan propuestas privadas»).
  - Ese archivo es un marcador de CI: `.github/workflows/issue2-ci.yml:90-95`, `scripts/ci-local.mjs:49`, `tests/issue2-ci-workflow.test.mjs:62,95`, `AGENTS.md:30`.
  - Implica **reescribir** su contenido con autorización explícita (no retirarlo ni renombrarlo), adaptar `docs/engineering/ai/grading-assistance.md` y la especificación §9 (`:127`), y decidir:
    - qué pasa con las propuestas automáticas ya existentes;
    - si se conserva el encolado automático como opción;
    - cómo se reemplaza la invalidación por `ai_grading_epoch`.
- **D-C2 · «Sin nota».** La maqueta registra la entrega y deja un comentario (`actividades.js:31`). La publicación exige nota (`grade-publication.ts:60-61`). La especificación §8 habla de «notas numéricas 0–10» y §8 `:119` de promedios. Hay que decidir:
  - si se publica una devolución sin nota;
  - cómo cuenta en cumplimiento, rendimiento y promedios (la especificación dice que lo pendiente o privado no es cero).
- **D-C3 · Niveles.** ¿Se guardan como nivel (`Logrado`, `En proceso`, `Inicial`) o como puntaje 10 / 6,5 / 3 en `rubricMarks`? ¿Son fijos los factores 1 / 0,65 / 0,3, o configurables? ¿Qué se muestra para puntajes viejos que no son nivel?
- **D-C4 · Rango de la nota.** La maqueta va de 1 a 10 (`actividades.js:213`, `:222`). La especificación §8 dice «Notas numéricas 0–10 … cero ganado o nota final cero válidos» (`functional-spec.md:115`), y la API acepta ≤ 10,00 (`grading.ts:8-9`).
- **D-C5 · Publicar nota.** La maqueta publica en un clic, ofrece «Deshacer» (vuelve a privada) y «Volver a publicar» (`actividades.js:218`, `:234`). La especificación §8 dice «Publicar requiere confirmar la versión guardada» y la rectificación publicada exige motivo y auditoría (`functional-spec.md:111`, `:117`). No hay despublicar.
- **D-C6 · Pedido a demanda.** ¿Cuenta contra la cuota mensual del docente? (La especificación §9 `:141` habla de cuota por cuenta; el saldo es de otro dominio.) ¿Cuántos «Pedir otra» por entrega?

**Participación**
- **D-P1 · «Cambiar la entrega» y «Deshacer» la entrega** (`estudiante.js:32-33`, `:81-82`) frente a «confirmar crea recepción y bloquea el intento … Reentrega requiere habilitación docente» (`functional-spec.md:99-101`).
- **D-P2 · Resultado inmediato del cuestionario** (y de la evaluación) con correctas y porqué (`estudiante.js:50-54`), frente a §8: «El estudiante sólo ve resultados propios publicados … No accede a … claves de selección» (`functional-spec.md:113`). Si se aprueba: publicación automática para `QUESTIONNAIRE`, explicación por pregunta (SE CREA) y diferencia entre cuestionario y evaluación.
- **D-P3 · «Comentario para tu docente» frente a la respuesta escrita.** La maqueta lo trata como comentario opcional (`estudiante.js:38`) y el docente lo ve como «Comentario de …» (`actividades.js:209`). Hoy `practicalResponse` es la respuesta escrita que se entrega (`PracticalAttempt.tsx:307`, `:375-376`). Con «Escribiendo en la app» (`actividades.js:91`) hace falta la respuesta escrita además del comentario. ¿Son dos campos?
- **D-P4 · Entregar con preguntas sin responder.** La maqueta lo prohíbe (`estudiante.js:59`); la especificación y la API lo permiten con confirmación (`functional-spec.md:99`).
- **D-P5 · Estados que la maqueta no muestra:** plazo cerrado, reentrega habilitada, sólo consulta, aula archivada, transferencia de edición entre pestañas, autorización de primera entrega para ausentes (`functional-spec.md:105-107`). No se retiran: hay que diseñarlos.

**Vista docente**
- **D-V2 · «Duplicar en otra aula».** No existe en el producto.
- **D-V3 · «Escribirle»** al estudiante pendiente. ¿Mensaje privado, consulta o muro? (Otro dominio.)
- **D-V4 · «Habilitar otra entrega».** En la maqueta es una acción de la actividad; en la API es por estudiante con plazo individual (`reopen`).

**Borradores**
- **D-E1 · Autoguardado frente a la revisión del aula** (§3.6). Autoguardar con el contrato actual genera conflictos.

---

## 6. Riesgos para el corte

### Componentes compartidos con otros dominios [leído por grep de imports]

| Elemento | Usado también por |
|---|---|
| `activityTypeLabels` | `classroom-workspace/ClassroomPlan.tsx:3` (Plan) |
| `EvaluationRubricEditor` | `foxy-workspace/FoxyActivityHandoffPanel.tsx:3` (Foxy: «convertir en actividad» o «rúbrica para actividad») |
| `selectedActivityTopics` | `ActivityCurriculum.tsx:3` |
| `grantActivityResponse` | `classroom-collection/ClassroomsApp.tsx:26` (Inicio y Aulas: destino «responder») |
| `StudentRecord`, `Progress`, `StudentAiSummary` y `createGradingProgressApi` / `createStudentSummaryApi` | `ClassroomDialogs.tsx:4-5`, `ClassroomWorkspace.tsx:18,26` (Progreso y Estudiantes, otro dominio, mismo módulo `features/grading`) |
| `GET /activities` | `plan/use-plan-workspace.ts:16`, `materials/api/materials-api.ts:21`, `FoxyWorkspaceSession.tsx:108` |
| `AcademicTarget` (`src/core/contracts/notifications.ts:5`) y `classroomHomeHref` / `safeDestination` (`destinations.ts`) | Notificaciones, Inicio y Agenda: cambiar rutas los afecta |
| Interruptor de IA | Dominio Aula (Ajustes) |

### Dependencias de orden

1. Decidir D-C1, D-C2, D-P1, D-P2 y D-C5: cambian contratos y especificación.
2. Migraciones (`grading_mode`, `submission_mode`, consignas estructuradas si se eligen) y contrato de autoría.
3. Rutas web (D-R1) y ampliación de `safeDestination`, coordinadas con Inicio y Notificaciones.
4. UI de creación (los dos caminos y el paso común).
5. Vista docente y Entregas.
6. Corrección. Necesita el POST nuevo de grading-ai, el esquema de propuesta v2 con niveles y la rúbrica en el snapshot. Antes, reescribir `odd/tasks/grading-ai-issue-2.md` con autorización.
7. Vista del estudiante.
8. Retiro del interruptor en Ajustes, junto con el dominio Aula.

### Tamaño estimado [leído: `wc -l`]

| Superficie | Tamaño actual | Qué cambia |
|---|---|---|
| Web, features del dominio | ≈ 5.900 líneas (`activity-authoring` ≈ 2.600, `grading` ≈ 1.900 de las que Progreso ≈ 820 queda fuera, `participation` ≈ 1.300) | Se reescribe gran parte de la UI de autoría (`ActivityAuthoring.tsx` 843, `ActivityGeneration.tsx` 450), corrección (`GradingEditor.tsx` 215 y rúbrica) y participación (`PracticalAttempt.tsx` 404, `QuestionnaireAttempt.tsx` 420) |
| `workflows/activity-session` | 2.259 líneas | `Activities.tsx` 810 y `AttemptHistory.tsx` 748 se reemplazan por páginas |
| API | ≈ 300–600 líneas nuevas o modificadas | POST de grading-ai, esquema v2, snapshot, `gradingMode` y `submissionMode`, migraciones |
| Conjunto | — | Excede de lejos el corte de ~400 líneas: hacen falta varios cortes (crear, ver y entregas, corregir, estudiante) |

### Pruebas que cubren el dominio [leído: listado y grep]

- **Leen el código de la UI** (se rompen al reescribir): `activity-ai-polling`, `activity-ai-ui`, `activity-curricular-context`, `activity-question-review`, `activity-unknown-start`, `brujula-authoring-complete`, `brujula-fidelity-navigation`, `brujula-grading-ui`, `brujula-integration`, `classroom-activities-exact`, `classroom-activity-redesign`, `classroom-activity-workflow`, `classroom-content-workspace`, `classroom-delivery-tones`, `classroom-interior-redesign`, `education-experience`, `foxmind-3d-flows`, `foxmind-3d-flows-attempt`, `foxmind-3d-flows-targets`, `frontend-authoring-cases`, `frontend-grading-cases`, `frontend-grading-discard`, `frontend-participation-cases`, `grading-ai-review-ui`, `grading-ai-ui`, `home-reference-dashboard`, `issue2-ci-workflow`, `p7-history-client`, `p7-practical-client`, `p7-questionnaire-autosave`, `p7-questionnaire-overview`, `p8-corrections-client`, `p8-grading-client`, `p8-publication-client`, `parity-authoring-entry`, `questionnaire-footer-clearance`, `student-feedback-journey`, `product-parity-activity-ui`.
- **Progreso** (otro dominio): `classroom-progress-exact`, `classroom-sections-redesign`, `entry-glass-client`, `p8-progress-client`, `parity-progress-fidelity`, `student-ai-references`, `teacher-support-shared-study`.
- **API, contratos y proxy** (deberían seguir verdes si el contrato se conserva):
  - `p7-authoring*`, `p7-participation*`, `p7-practical*`, `p7-questionnaire*`;
  - `p8-grading*`, `p8-progress*`;
  - `p9-practical-journey-integration`, `p9-questionnaire-journey-integration`;
  - `activity-ai-*` (adapter, budget, contracts, fixture, host, jobs, lifecycle, proxy, publication, reader, source-limits);
  - `activity-multitopic*`, `activity-parity-*`, `backend-authoring-repository`, `brujula-rubric*`, `classroom-attempt-*`, `grading-participation-modules`, `audit-activity-ai-lock`;
  - las pruebas de módulo en `apps/api/src/modules/{activities,grading,participation}/**/*.test.mjs`.
- **Corrección con IA:** 25 archivos `tests/grading-ai-*.test.mjs` más `ai-grading-snapshots.test.mjs`. CI exige `grading-ai-preflight`, `grading-ai-lifecycle`, `grading-ai-integration` y `grading-ai-files-integration` mientras exista `odd/tasks/grading-ai-issue-2.md` (`.github/workflows/issue2-ci.yml:90-95`). También pide `grading-ai-host` y `grading-ai-authorization` si `academic-classrooms.module.ts` registra `GradingAiRuntime` (`:83-88`).
- **Inventario.** Muchas de las pruebas de UI anteriores están en `scripts/complete-suite-inventory.json`: lo verifiqué para `activity-ai-ui`, `activity-question-review`, `brujula-authoring-complete`, `brujula-fidelity-navigation`, `brujula-grading-ui`, `classroom-activities-exact`, `classroom-activity-redesign`, `classroom-activity-workflow`, `classroom-delivery-tones`, `education-experience`, `expedition-settings`, `frontend-*-cases`, `grading-ai-review-ui`, `grading-ai-settings*`, `grading-ai-ui`, `p7-questionnaire-overview`, `parity-authoring-entry`, `product-parity-activity-ui` y `questionnaire-footer-clearance`. Retirar o renombrar una exige editar el inventario.

### Límites de este relevamiento

- No abrí completos:
  - `ActivityGeneration.tsx`, `use-activity-generation.ts` (salvo el polling), `PracticalAttempt.tsx`, `QuestionnaireAttempt.tsx` ni `PublishedResult.tsx` (sólo textos y estructura por grep);
  - `AttemptHistory.tsx` (por grep);
  - el worker de generación;
  - `grade-corrections.ts`;
  - el proxy de `/files` en la web;
  - los modelos Prisma de `ActivityAiGeneration` y `ActivityAiRequest`.
- No ejecuté pruebas ni levanté la app.
- No verifiqué en notificaciones si existe un aviso de generación lista.
