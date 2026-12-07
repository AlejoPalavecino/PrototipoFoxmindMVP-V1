> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# Dominio D · Foxy AI (docente) y chat común

Relevamiento de sólo lectura sobre `claude/rediseno-migracion-mapa` (e93df133). Rutas relativas a la raíz del repo.
Convención: **[leído]** = abrí el código citado; **[inferido]** = por nombre/estructura, sin confirmar en código.
No se corrió nada, no se levantó la app; todo lo que dice "hoy" es lectura de código, no comportamiento observado.

---

## 0. Respuestas directas a los puntos obligatorios

### (a) Herramientas: producto hoy frente a las seis de la maqueta

Las seis están en ambos lados con el mismo nombre y agrupación («Para tu clase» / «Para explicar»):
maqueta `design/foxmind-rediseno/js/foxy.js:73-74`; producto `apps/web/src/features/foxy/tools/foxy-tool-groups.ts:9-21` **[leído]**.
«Imágenes y esquemas» sólo aparece hoy si la capacidad visual está activa (`foxy-tool-groups.ts:19`, `foxy-workspace.tsx:385-387`) **[leído]**.

Lo que envía cada herramienta hoy: **un único texto libre** (`text` ≤ 5000) + `purpose` + `selection {topicIds, sourceIds, mode?}`.
Contrato: `src/core/domain/foxy/foxy-ai.ts:2-12`, validación `src/core/domain/foxy/validation.ts:59-62` **[leído]**. No hay campos estructurados: lo que la ventana "pregunta" se convierte en líneas de texto antepuestas al pedido.

| Herramienta | Maqueta pregunta (foxy.js) | Producto pregunta hoy (`features/foxy/tools/foxy-tool-dialog.tsx`) | `purpose` enviado (`foxy-tool-options.ts:5-11`) | Brecha |
|---|---|---|---|---|
| Planificar una clase | Temas (obligatorio), **Duración 40/60/80**, **Cómo trabaja el grupo: individual/parejas/grupos**, **Qué querés que traiga el plan: Actividades / Cómo explicarlo / Dinámica (multi, ≥1)**, Nota opcional (`foxy.js:76-82`) | Texto libre «¿Qué te gustaría preparar?» (≤1500) + temas por checkbox + botón «Usar una idea para empezar» con un ejemplo que *menciona* 40 min y parejas (`foxy-tool-dialog.tsx:43,55-60,90`) | `LESSON_PLAN` | **No pregunta duración, modo ni qué incluir** [leído]. La API no tiene campos para eso; habría que (1) codificarlo en líneas del texto como hacen quiz/material, o (2) agregar campos al contrato. La tarjeta de la maqueta (barra de tiempos por momento, secciones condicionadas a `incluye`) depende de esos datos (`foxy.js:35-46`). El perfil `foxy-chat-v8` sí pide "tiempos que suman la duración prevista" (`docs/engineering/ai/foxy.md:77`) [leído]. Hoy existe `TeacherLessonTimeBar` que extrae tiempos del markdown (`FoxyResourceWorkspace.tsx:783`) [leído]. |
| Crear una actividad | **No abre ventana**: navega a `#/actividad-nueva/<aula>/foxy` (pide aula si es contexto general) (`foxy.js:108`) | Ventana con texto libre + temas; agrega instrucción fija de consignas/entrega/criterios (`foxy-tool-dialog.tsx:16,48`) y genera en el chat | `ACTIVITY_IDEAS` | Cambio de flujo: sale de Foxy al dominio Actividades (relevador de Actividades). El resultado "actividad" en el chat dejaría de producirse desde el menú. |
| Crear un quiz | Temas, **Formato: Mixto (4 formatos) / Opción única / Selección múltiple / V o F / Desarrollo**, Cantidad 1-10 (`foxy.js:83-87`) | Formato (Opción única, Selección múltiple, V o F, Desarrollo con criterios, Mixto), cantidad 1-10, texto libre, temas (`foxy-tool-dialog.tsx:8-14,65-80`) | `ACTIVITY_IDEAS` con primera línea «Prepará un quiz interactivo de N preguntas.» + «Formato: …» (`src/core/domain/foxy/foxy-quiz.ts:42-45`) | Casi igual. Diferencia: "Mixto" hoy = «opción múltiple y verdadero o falso» (`foxy-quiz.ts:35`); en la maqueta "Mixto" combina los **cuatro** formatos (`foxy.js:84`). Maqueta no pide texto libre; el producto lo exige (`foxy-tool-dialog.tsx:43`). |
| Pensar una rúbrica | Temas, **Qué vas a evaluar: TP / Evaluación escrita / Exposición oral**, **Niveles 3/4**, **Criterios 3-5** (`foxy.js:88-91`) | Texto libre + temas; el pedido base dice "criterios, niveles de logro y pesos que sumen 100" (`foxy-tool-options.ts:10`) | `RUBRIC` | No pregunta destino, niveles ni cantidad de criterios. Misma opción de codificar en texto o ampliar contrato. |
| Preparar un apunte | Temas, Formato: Apunte / Material teórico / Guía de lectura / Ficha, Nota opcional (`foxy.js:92-97`) | Formato (mismos cuatro: `apunte`, `guia-teorica`, `guia-lectura`, `ficha`) + texto libre obligatorio + temas (`foxy-tool-dialog.tsx:81-89`, `src/core/domain/foxy/foxy-material.ts:7-13`) | `STUDY_MATERIAL` con línea «Formato del material: …» (`foxy-material.ts:20-22`) | Alcanza; en la maqueta la nota es opcional, hoy el texto es obligatorio (`foxy-tool-dialog.tsx:43`). |
| Imágenes y esquemas | Temas, **¿Cómo?: Esquema / Imagen de ejemplo**; si esquema: tipo (Elegilo vos + 6 tipos); si imagen: descripción opcional (`foxy.js:98-106`) | Otro flujo: `onOpenVisual` abre el espacio visual (`foxy-workspace.tsx:398-401`); elige DIAGRAM/IMAGE y tipo (`features/foxy/visuals/foxy-visual-workspace.tsx:44,165-173`) | Endpoint aparte `POST /conversations/:id/visuals` con `{kind, prompt, selection, aspectRatio}` (`src/core/domain/foxy/visual-validation.ts:26-34`) | Los 6 tipos coinciden: `mapa/arbol/proceso/tiempo/cuadro/causa` (maqueta `js/esquemas.js`, `FM.ESQUEMAS`) = `CONCEPT_MAP/TREE/PROCESS/TIMELINE/COMPARISON/CAUSE_EFFECT` + `AUTO` (`src/core/domain/foxy/diagram-catalog.ts:5-6`) [leído]. La API **exige `aspectRatio`** (1:1, 4:3, 3:4, 16:9) que la maqueta no pregunta. |

### (b) «Explicar» y «Resumir»
- En la maqueta **no son herramientas**: son dos sugerencias de mensaje en la bienvenida («¿Cómo explico…?», «Resumime el material…», `foxy.js:114`) que mandan texto libre (`foxy.js:130,134`). El README lo dice explícitamente: «"Explicar" y "resumir" quedaron como sugerencias de mensaje, fuera del menú» (`design/foxmind-rediseno/README.md:79`) [leído].
- En el producto hoy **tampoco son herramientas del menú** (no están en `foxy-tool-groups.ts`). Hay *purposes* `REVIEW` y `SUMMARY` en el dominio y en la API (`src/core/domain/foxy/foxy-ai.ts:2`, `validation.ts:41-44`, `apps/api/src/modules/foxy/domain/provider-input.ts:68`, `.../providers/foxy-adapter.ts:21`; `REVIEW` se cataloga como NOTE en `apps/api/src/modules/foxy/resources/infrastructure/creation-repository.ts:15`), pero **ningún código web los envía** (búsqueda `'SUMMARY'|'REVIEW'` en `apps/web/src`: sólo aparecen en study-practice con otro sentido) [leído]. Un mensaje escrito va con `purpose: 'CHAT'` (`foxy-workspace.tsx:199-202`).
- La bienvenida del producto ya tiene dos sugerencias («Busquemos otra forma de explicarlo», «Ayudame a pensar una clase») pero **sólo se muestran cuando no hay grupos de herramientas** (`features/foxy/conversations/foxy-welcome.tsx:36-39`), es decir, nunca en Foxy docente con el menú cargado [leído]. Son "rellenar el cuadro" (`chooseExample`, `foxy-workspace.tsx:132-135`), no envío directo como en la maqueta.
- El registro de la 3.ª ronda dice que antes "Explicar" y "Resumir" sólo rellenaban el cuadro (`docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:147`).

### (c) Contexto general o por aula
- **Existe** [leído]: `FoxyContext = {kind:'GENERAL'} | {kind:'CLASSROOM', classroomId}` (`foxy-ai.ts:1`), se fija al crear la conversación (`POST /conversations`, `validation.ts:6-15,46-58`). Selector: `features/foxy/context/foxy-context-picker.tsx` abierto desde el botón «Trabajando con …» (`foxy-workspace.tsx:603-630`).
- Cambiar de contexto con mensajes **crea otra conversación**, arrastrando adjuntos (`carryAttachments`) (`foxy-workspace.tsx:682-725`); la maqueta dice lo mismo: «cambiar de contexto abre otro chat. Este queda en el historial» (`foxy.js:137-140`). Coinciden.
- Diferencias: rótulo hoy «Ideas generales · tu biblioteca» / «Aula · aula completa | temas» (`foxy-workspace.tsx:309-316`) vs. maqueta «Contexto general · tu biblioteca» / «Aula · grupo» (`foxy.js:17`).
- **Contradicción importante**: en la maqueta, en contexto general el panel «Fuentes de Foxy» lista materiales **de todas tus aulas** y se pueden marcar (`foxy.js:13,153-155`). Hoy en GENERAL la API rechaza `topicIds`/`sourceIds` no vacíos (`validation.ts:34`) y el catálogo de fuentes devuelve `items: never[]` (`apps/api/src/modules/foxy/application/read-ports.ts:24-29`) [leído]. Es decir: "tu biblioteca" en contexto general hoy son sólo los adjuntos del chat.

### (d) Historial, nueva conversación, borradas
- **Historial** [leído]: bandeja «Tu historial» de `apps/shared-ui/FoxyChatLayout.tsx:132,163-169` con `FoxyConversationPanel` (búsqueda `q`, filtro `context`, paginación, renombrar, nueva) (`foxy-workspace.tsx:494-525`; componente en `features/foxy/collections/foxy-collection-panel.tsx:125`). Endpoint `GET /api/v1/foxy-ai/conversations?limit&after&q&context` (`http-routes.ts:28-31`).
- **Creaciones** es hoy un botón aparte con contador (`FoxyChatLayout.tsx:136-137`) con filtros contexto/tipo/estado (`GET /creations`, `http-routes.ts:97-105`). En la maqueta no hay botón «Creaciones»: el panel «Historial» tiene dos secciones, «Conversaciones» y «Creaciones» (`foxy.js:151-152`), y la bienvenida ofrece «Retomá <última conversación>» (`foxy.js:113`). Hoy «Retomá» lista **las 3 últimas creaciones**, no conversaciones (`foxy-welcome.tsx:40-47`, `foxy-workspace.tsx:483`).
- **Nueva conversación** [leído]: botón en la cabecera del layout (`onNew`, `foxy-workspace.tsx:631-632`); conserva el contexto actual (`foxy-workspace.tsx:321-338`). Igual en la maqueta (`foxy.js:141`). La conversación se crea perezosamente al primer envío o al primer adjunto (`foxy-workspace.tsx:178-198,349-359`).
- **Renombrar**: existe en producto (`PATCH /conversations/:id`, `FoxyRenameDialog`); la maqueta no lo muestra.
- **Borrar**: `DELETE /conversations/:id` existe en API (`http-routes.ts:38`, cuerpo `{revision, confirm:true}`, `http-input.ts:48-52`) y en el cliente (`features/foxy/api/foxy-client.ts:382-383`), pero **ninguna UI lo usa**: único consumidor `foxy-client.test.mjs:26` (búsqueda `removeConversation` en `apps/web` y `tests/`) [leído]. La maqueta tampoco ofrece borrar.
- **Retención (no tocar, sólo señalar)**: purga a 30 días de conversaciones borradas, salvo las que tienen publicaciones, visuales, turnos activos o adjuntos sin limpiar (`apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts:3-15` comentario, `:16` 30 días, `:19-30` consulta), cubierta por `tests/foxy-conversation-retention-database.test.mjs` (en `scripts/ci-suites.mjs:181`). Si la migración agrega "borrar conversación" en el historial, esa política aplica sin cambios.

### (e) Adjuntos en el chat
- **La maqueta sí los muestra**, dentro del panel «Fuentes de Foxy», sección «Sólo para esta conversación» con zona de arrastre (`foxy.js:156-157,159-160`). No hay botón de clip en el redactor; el único botón es «Fuentes · N» (`foxy.js:119`). Límite combinado en la maqueta: 6 entre materiales + adjuntos (`foxy.js:158`).
- **Producto hoy** [leído]: clip en el redactor (`ChatAttachmentButton`, `features/foxy/conversations/foxy-composer.tsx:77`) **y** lista/subida dentro de «Biblioteca de contexto» (`foxy-workspace.tsx:845-905`, `FoxyLibraryPanel`). Endpoints `/api/v1/chat-attachments/teacher/:conversationId[/:attachmentId[/file]]` (GET lista, PUT subir `?name&copy`, DELETE, GET file `?mode`) (`apps/api/src/bootstrap/chat-attachment-transport.ts:11,32-34,44-65`). Límites de spec: hasta 6 adjuntos PDF/DOC/DOCX/PPT/PPTX, 20 MB por archivo y acumulado (`docs/foxmind-v1-functional-spec.md:73`); materiales del aula: hasta 6 no-actividad por pedido (`validation.ts:33`). **Los dos topes son independientes hoy**; la maqueta los suma en «N de 6».

### (f) Acciones al pie del resultado → qué las atiende hoy

| Acción maqueta | Dónde (maqueta) | Hoy | Endpoint/módulo | Estado |
|---|---|---|---|---|
| Ver en grande | toda tarjeta (`chat.js:61,68`) | Panel lateral/diálogo `FoxyResourceWorkspace` (inline o `<dialog>`, `FoxyResourceWorkspace.tsx:715-829`); visual: `FoxyVisualReaderDialog` | Lectura: `POST /conversations/:id/turns/:turnId/resource` (crea/abre recurso) + `GET /resources/:id` (`http-routes.ts:147-154,215-223`) | SE MODIFICA (UI) |
| Guardar en el aula / Llevar a Biblioteca / Preparar para Biblioteca | plan, rúbrica, apunte, visuales (`foxy.js:46,58,97,105-106,146`) | «Llevar a Biblioteca» (`FoxyResourceWorkspace.tsx:698-710`) → preparar + revisar PDF + confirmar | `POST /resources/:id/publications` → `GET /publications/:id` → `POST /publications/:id/confirm` (+ `/management`, `/retry`, `/discard`, `/file`) (`http-routes.ts:162-214`); visuales: `POST /assets/:id/publications` (`http-routes.ts:172-184`) | SE MANTIENE contrato; la maqueta lo resuelve en un clic con toast «Deshacer» → decisión abierta (sección 5) |
| Compartir en varias aulas | apunte (`foxy.js:97,147-148`) | `FoxyMultiSharePanel` (límite 20 aulas, `features/foxy/publication/foxy-multi-share.ts:28`) | Repite prepare/confirm por aula [inferido de `prepareShareRows`, `foxy-multi-share.ts:53-60`] | SE MANTIENE |
| Sumar a la agenda | plan (`foxy.js:46,145`) | **No existe** (búsqueda `agenda` en `features/foxy` y `workflows/foxy-workspace`: sólo `agendaId` como validador de UUID) [leído] | Agenda tiene su propio proxy `apps/web/pages/api/v1/agenda/` (otro dominio) | SE CREA (cruce con Agenda) |
| Convertir en actividad | plan y respuesta libre «explicar» (`foxy.js:7,46,142`) | «Preparar en Actividades» sólo para `ACTIVITY_IDEAS` y «Usar rúbrica en una actividad» para `RUBRIC` en la tarjeta del chat (`features/foxy/conversations/foxy-transcript.tsx:56-57`); en el panel se muestra para cualquier recurso con `handoffRuntime` (`FoxyResourceWorkspace.tsx:682-697`) | `POST /resources/:id/activity-draft` (`http-routes.ts:155-161`) | SE MODIFICA: en la maqueta navega a la pantalla de crear actividad con Foxy (`#/actividad-nueva/<aula>/foxy`), no crea un borrador desde el recurso. Desde una respuesta CHAT hoy no hay recurso → no hay handoff. |
| Usar rúbrica en una actividad | rúbrica (`foxy.js:58,144`) | Existe (`foxy-transcript.tsx:56`) | `activity-draft` | SE MODIFICA (destino: `#/actividad-nueva/<aula>/mano`) |
| Preparar en Actividades (quiz) | quiz (`foxy.js:61,143`) | Existe (`foxy-transcript.tsx:57`, panel) | `activity-draft` | SE MODIFICA (navega) |
| PDF / Word | plan, rúbrica, quiz, apunte (`foxy.js:25`) | `DocumentDownloads` («Descargar PDF», «Descargar Word»), **en el cliente** (`apps/shared-ui/document-downloads.tsx:49-73`), no en quiz (`FoxyResourceWorkspace.tsx:659-681`) | Ninguno (generación local) | SE MANTIENE; agregar en quiz = decisión |
| Presentar / Imagen PNG / PDF (esquema) | (`foxy.js:106,149`) | `interactive-diagram`, `typed-diagram`, `diagram-export.ts` en `apps/shared-ui` [inferido por nombre; «Presentar» aparece en `document-reader.tsx`, `interactive-diagram.tsx`, `typed-diagram*.tsx`] | `GET /assets/:id/file` para la imagen (`http-routes.ts:77-92`) | SE MANTIENE (relevador de esquemas) |
| Pregunta para el aula | esquema e imagen (`foxy.js:105-106,150`) | `diagram.challenge` con rótulo «Pregunta para el aula» para docente (`apps/shared-ui/interactive-diagram.tsx:150-155`) [leído]. Para **imagen** no hay challenge [inferido: `parseFoxyDiagram` sólo en diagramas] | Viene dentro del JSON del diagrama | SE MANTIENE (esquema) / decisión (imagen) |
| Copiar / Otra versión | respuesta de texto (`chat.js:20,66-67`) | **No existen** (búsqueda `Copiar|Otra versión` en foxy web: 0) | — | SE CREA (Copiar = cliente; Otra versión = reenvío de turno, nuevo consumo de IA) |
| Fuentes numeradas «Se apoyó en» + extracto | (`chat.js:16-18`) | Botón «Plan de estudio · N fuentes / Materiales de esta respuesta» que abre `renderFoxySourceReport` (`foxy-transcript.tsx:69-70`) | `GET /conversations/:id/turns/:turnId/citations` y `/citations/cN/file` (`http-routes.ts:224-236`) | SE MODIFICA: `FoxyCitation` trae `sourceTitle`, `documentTitle`, `page`, `availability`, `href` **pero no el fragmento citado** (`features/foxy/api/foxy-client.ts:106-114`) [leído]. El extracto entre comillas de la maqueta (`chat.js:17-18`) requiere agregar `excerpt` a la cita o mostrar sólo documento y página. |
| Editar (Leer/Editar) del apunte | (`chat.js:70,134`) | Existe Leer/Editar en el panel (`FoxyResourceWorkspace.tsx:759-781`) | `PATCH /resources/:id` | SE MANTIENE |
| Vista docente/estudiante del quiz | (`chat.js:71,161`) | `FoxyQuizReview`/`foxy-quiz-preview.tsx` en `workflows/foxy-workspace` [inferido por nombre] | — | verificar |

### (g) Estados: cargando con pasos, error, sin saldo

| Estado | Maqueta | Hoy | Comentario |
|---|---|---|---|
| Cargando | Lista de pasos narrados que avanzan («Leyendo «X»…», «Repartiendo los tiempos…») y al final «Foxy trabajó en N pasos · Ver cómo lo pensó» plegable (`chat.js:19,27-39`; pasos por herramienta `foxy.js:81,87,91,96,103`) | `FoxyWait`: tres etapas **que el servidor prueba** (Pedido recibido, En cola, Preparando la propuesta), contador de tiempo, "Detener", sin porcentaje, y texto parcial en streaming para CHAT (`features/foxy/conversations/foxy-wait.tsx:16-39`) | La maqueta narra pasos que el servidor no reporta. El comentario del producto dice explícitamente «lists only stages the server state proves» (`foxy-wait.tsx:13`), y la spec: «La carga distingue envío, cola y procesamiento» (`docs/foxmind-v1-functional-spec.md:139`). Decisión abierta (sección 5). |
| Error | No modela fallo de generación; sólo toasts («Foxy todavía está respondiendo») | Mensajes por código: STALE, presupuesto mensual/diario/global, AI_INPUT_LIMIT, AI_RATE_LIMITED, genérico; «Retomar mensaje», «Reintentar envío», «Volver a consultar» (`foxy-transcript.tsx:18-27,60-61,88-95`; `foxy-workspace.tsx:822-831`) | La maqueta no dibuja estos estados: conservarlos. |
| Sin saldo | Bloqueo **antes** de enviar o abrir herramienta: diálogo «Usaste todo tu saldo de IA de este mes… vuelve el <fecha>» con «Ver en qué lo usé» (`chat.js:41-42`); barra «Saldo de IA N %» en el redactor (`chat.js:47,52`) | Rechazo **después** del envío (`AI_MONTHLY_BUDGET_EXCEEDED` → «Revisá tu cuota en la cabecera», `foxy-chat-controller.ts:119-121`); indicador de cuota en la barra de navegación (`apps/web/src/application/navigation/ai-quota-indicator.tsx`, único consumidor de `application/clients/ai-quota-client.ts`) | Para el bloqueo previo y la barra en el redactor alcanza `GET /api/v1/ai-quota` y `/events` (`src/core/contracts/ai-quota.ts:1-2`, `apps/api/src/bootstrap/ai-quota-http.ts:21-45`). `AiQuotaSnapshot` trae `renewsAt`, `remainingMicrousd` y `tools[]` (`capability`, consumido, operaciones) (`src/core/contracts/ai-quota.ts:25-45`) [leído]: alcanza para «vuelve el <fecha>», la barra % y «Ver en qué lo usé» → SE MANTIENE. |
| Ocupado | Toast «Foxy todavía está respondiendo» (`foxy.js:133`, `chat.js:80`) | Controles deshabilitados (`toolsLocked`, `foxy-workspace.tsx:388`) | Equivalente. |
| Capacidad apagada | — | «La generación de texto/esquemas no está disponible» (`foxy-transcript.tsx:110`) vía `GET /capabilities` | La maqueta no lo muestra: conservar. |
| Aula archivada | — | Deshabilita envío/adjuntos (`foxy-workspace.tsx:217,817`) | Conservar. |

### (h) Componentes de chat: compartidos y duplicados Foxy / Mi Estudio

Compartidos hoy (búsqueda por nombre de import en `apps/web/src`, `apps/shared-ui`, `tests/`) [leído]:

| Pieza | Foxy | Estudio | Otros |
|---|---|---|---|
| `apps/shared-ui/FoxyChatLayout.tsx` (layout, `FoxyDialog`, `ChatByline`, menú Herramientas) | sí (10 archivos) | `study-chat-progress`, `study-conversation`, `study-message-list`, `ui/study-workspace`, `study-context-dialog`, `study-library-dialog` | tests (ver §6) |
| `ChatAttachmentControls.tsx` | `foxy-composer`, `foxy-library-panel` | `study-chat-composer`, `study-library-dialog` | — |
| `use-chat-follow.ts` / `chat-follow.ts` | `foxy-transcript`, `foxy-workspace` | `study-conversation`, `study-workspace` | — |
| `markdown.tsx` (`FoxyMarkdown`) | `foxy-transcript`, `teacher-planning` | `study-chat-progress`, `study-message-list`, práctica | — |
| `apps/web/src/shared/use-chat-attachments.ts`, `chat-attachments.ts`, `chat-timing.ts` | sí | sí | `chat-timing` también en práctica |
| `document-downloads.tsx` | `FoxyResourceWorkspace` | `study-creation-editor`, `study-practice-report-view` | — |
| `creation-presentation.ts` | transcript, tool-dialog, visual-workspace | `study-message-list`, `study-creations-panel` | — |
| `FoxyToolPicker.tsx` | sólo `foxy-workspace` | no | `tests/agenda-ui-helpers.test.mjs` |
| `AiProgress.tsx` | **no** | sólo asistente de carpeta (`study-folder-wizard`, `study-folder-shell`) | `tests/education-experience.test.mjs` |

Duplicados (misma función, dos implementaciones) [leído por existencia de archivos; equivalencia funcional **inferida**]:

| Función | Foxy (`apps/web/src/features/foxy/…`) | Estudio (`apps/web/src/features/study/…`) |
|---|---|---|
| Redactor | `conversations/foxy-composer.tsx` (91) | `conversations/presentation/study-chat-composer.tsx` (129) |
| Espera/progreso | `conversations/foxy-wait.tsx` (40) | `conversations/presentation/study-chat-progress.tsx` (114) |
| Bienvenida | `conversations/foxy-welcome.tsx` (49) | `conversations/presentation/study-chat-welcome.tsx` (70) |
| Hilo | `conversations/foxy-transcript.tsx` (112) | `conversations/presentation/study-message-list.tsx` (128) + `study-conversation.tsx` (178) |
| Renombrar | `conversations/foxy-rename-dialog.tsx` (33) | `conversations/presentation/study-rename-dialog.tsx` (53) |
| Historial | `FoxyConversationPanel` en `collections/foxy-collection-panel.tsx:125` (393) | `conversations/presentation/study-history-panel.tsx` (76) |
| Contexto | `context/foxy-context-picker.tsx` (266) | `workspace/study-context-dialog.tsx` (67) |
| Fuentes/biblioteca | `context/foxy-library-panel.tsx` (267), `foxy-source-report.tsx` (35) | `workspace/study-library-dialog.tsx` (68), `conversations/presentation/study-sources-dialog.tsx` (31) |
| Menú/ventana de herramienta | `tools/foxy-tool-dialog.tsx` (110), `foxy-tool-groups.ts` | `tools/study-tool-dock.tsx` (128), `study-tools-panel.tsx` (52), `study-tool-catalog.ts` |
| Controlador del chat | `conversations/foxy-chat-controller.ts` (340) | `conversations/use-study-chat.ts` (158) |

La maqueta unifica todo en una cáscara (`FM.chatVista`, `chatCtx`, `chatBotones`, `chatInicio`, `msgHtml`, `responder`, `herramienta`, `resultado`, `pie`, `chat.js:22-116`) que reciben Foxy y la carpeta. Los resultados compartidos con el estudiante (apunte, esquema, imagen, preguntas, práctica, informe) también están en `chat.js:119-196`.

---

## 1. Pantallas

### 1.1 `#/foxy` y `#/foxy/<id>` (maqueta) — docente

| Bloque maqueta | Fuente | Hoy | Fuente hoy |
|---|---|---|---|
| Cabecera: marca Foxy, título («Foxy AI» o el de la conversación), «Volver» si hay id, chip «Contexto · <txt>» | `chat.js:45,48-49`; `foxy.js:115-116` | Botón «Trabajando con <contexto>» dentro de `FoxyChatLayout` | `foxy-workspace.tsx:603-630` [leído] |
| Botones: «Herramientas» (menú agrupado), «Historial», «Nueva conversación» | `chat.js:46,58`; `foxy.js:117,135` | «Historial», «Herramientas» (menú `ToolsMenu`), **«Creaciones (N)»**, Nueva | `FoxyChatLayout.tsx:81-85,132-137` [leído] |
| Bienvenida: Foxy pizarrón, «¿Qué preparamos hoy?», sub con contexto y N materiales, «Retomá <conversación>», grupos de herramientas, «O preguntale directo:» con 2 sugerencias | `foxy.js:112-114`, `chat.js:55-57` | «¿Qué preparamos hoy?», grupos, «Retomá» con 3 creaciones; sugerencias ocultas | `foxy-welcome.tsx:26-47` [leído] |
| Hilo: mensaje del docente; si es herramienta, una línea «icono + nombre + resumen de lo elegido» | `chat.js:22-23`; `linea()` de cada DEF | Mensaje completo; quiz/material muestran rótulo + texto del docente | `features/foxy/conversations/foxy-request-display.ts:5-12` [leído] |
| Respuesta: pasos plegables, texto, **tarjeta ancha** con cabecera (tipo, título, meta), cuerpo y pie de acciones, fuentes numeradas, acciones Copiar/Otra versión | `chat.js:19-24,61` | Texto markdown para CHAT; para no-CHAT, **tarjeta compacta** «<tipo> · <título> · se abre al lado» que abre el recurso en panel lateral | `foxy-transcript.tsx:49-58` [leído] |
| Redactor: textarea autoajustable, «Fuentes · N», saldo de IA, enviar; nota «Foxy puede equivocarse…» | `chat.js:51-53`; `foxy.js:119` | Textarea, «Biblioteca N», clip de adjunto, pista Enter/Shift+Enter, Enviar; nota debajo | `foxy-composer.tsx:39-89`, `foxy-workspace.tsx:821` [leído] |
| Diálogo «¿Con qué contexto trabajamos?» (radios: general + aulas con portada) | `foxy.js:136-140` | `FoxyContextPicker` con vista previa del aula (`previewContext`) | `foxy-context-picker.tsx` [inferido detalle] |
| Panel «Fuentes de Foxy» (materiales del aula o de todas, máx. 6; adjuntos sólo de esta conversación) | `foxy.js:153-160` | «Biblioteca de contexto» + «Alcance» (`FoxyScopeDialog`: aula completa / temas / fuentes) | `foxy-workspace.tsx:845-919` [leído] |
| Panel «Historial» (Conversaciones + Creaciones) | `foxy.js:151-152` | Bandeja historial + bandeja creaciones separadas | §0(d) |
| Ventana de herramienta (modal ancho, campos tipados, pie con contexto y N fuentes, «Cancelar»/«Armar el plan|Preparar propuesta») | `chat.js:79-116` | `FoxyToolDialog` modal **o tarjeta embebida sobre el redactor** si hay ancho (`inline`) | `foxy-tool-dialog.tsx:98-109`, `foxy-workspace.tsx:390-418` [leído] |
| Elegir aula en contexto general para acciones que van a un aula | `foxy.js:20-22` | Publicación pide aula en su propio flujo [inferido] | — |

**Ruteo hoy** [leído]: `apps/web/pages/foxy-ai.tsx` → `src/screens/foxy-screen.tsx` (verifica sesión, rol docente y correo; `foxy-screen.tsx:40-49`) → `application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx` → `features/foxy/workspace/foxy-workspace.tsx`. La conversación abierta va en `?chat=<id>` vía `history.replaceState` (`FoxyWorkspaceSession.tsx:30-32`, `foxy-navigation-bridge.ts:24`). Herramienta abierta, panel de recurso, historial y contexto son **estado interno** (no URL). La maqueta usa `#/foxy/<id>` para conversaciones (`foxy.js:120`).

**Variantes por rol**: sólo docente (maqueta `FM.ruta(..., 'docente')`, `foxy.js:121`; producto `foxy-screen.tsx:47`; API `role: 'teacher'` en `apps/api/src/bootstrap/foxy-host.ts:13,17`). Coinciden.

**Qué cambia (resumen)**: (1) resultado inline en tarjeta ancha en vez de tarjeta compacta + panel lateral; (2) Creaciones entra al Historial; (3) ventanas con campos tipados para plan/rúbrica/visual; (4) «Crear una actividad» sale a Actividades; (5) pasos narrados; (6) saldo en el redactor y bloqueo previo; (7) un único botón «Fuentes» que incluye adjuntos (sin clip); (8) sugerencias de mensaje visibles con envío directo; (9) contexto general con materiales de todas las aulas (choca con la API).

**Componentes que quedarían sin uso si se migra tal cual** (ver §4 para certeza): botón «Creaciones» y su bandeja en `FoxyChatLayout`, la tarjeta compacta `parity-foxy-creationCard`, el modo `inline` de `FoxyToolDialog`, `ChatAttachmentButton` en el redactor de Foxy, la ruta "ACTIVITY" de `FoxyToolDialog`, posiblemente el modo panel lateral de `FoxyResourceWorkspace`.

### 1.2 Chat común (carpeta de estudio) — sólo dónde lo invoca
`chat.js` provee la cáscara, `FM.herramienta`, `FM.resultado`, `FM.apunteHtml`, `FM.imagenHtml`, `FM.banco`, `FM.quizHtml`, `FM.practicar`, `FM.informe` (`chat.js:45-196`). La carpeta (`js/estudio.js`) es del relevador de Estudio. Esquemas: el chat llama `FM.esquemaHtml` y `FM.ESQUEMAS` (`foxy.js:70,100,106,149`; definidos en `js/esquemas.js`). Documentos: `FM.pdf` (`chat.js:69`), `FM.docCtx` y `FM.muestras` (`foxy.js:64-70`; definidos/consumidos en `js/docs.js`).

---

## 2. Inventario de endpoints existentes

Registro API: `apps/api/src/bootstrap/application.ts` instala `installFoxyTransport` (`foxy-host.ts:15-24`, rol docente, `X-Request-Id`), `installChatAttachmentTransport` (`application.ts:160`) e `installAiQuotaTransport` (`application.ts:34`). Rutas Foxy en orden fijo (`apps/api/src/modules/foxy/presentation/http-routes.ts:255-257`, pinned por `tests/foxy-route-dispatch.test.mjs`); errores→HTTP en `presentation/http.ts:5-9`; tope 16 concurrentes y 30 s (`http.ts:27,31`).
Proxy web: todo `/api/v1/foxy-ai/*` pasa por `apps/web/pages/api/v1/foxy-ai/[[...path]].ts` → `apps/web/src/application/server/foxy-proxy.ts` (lista blanca de rutas/métodos/query en `foxy-proxy.ts:34-63`). Cliente: `apps/web/src/features/foxy/api/foxy-client.ts`. Todos [leído] salvo indicación.

| Método | Ruta (`/api/v1/foxy-ai` + …) | API (http-routes.ts) | Contrato/tipos | Cliente web (foxy-client.ts) |
|---|---|---|---|---|
| GET | `/capabilities` | 93-96 | — | `capabilities` 359 |
| GET | `/creations?limit,after,q,context,type,status` | 97-105 | `FoxyCreation` (cliente) | `listCreations` 360-370 |
| GET | `/conversations?limit,after,q,context` | 28-31 | `src/core/domain/foxy/foxy-ai.ts` | `listConversations` 371-375 |
| POST | `/conversations` | 24-27 | `CreateFoxyConversation` (`validation.ts:46-58`) | `createConversation` 376 |
| GET | `/conversations/:id` | 36 | — | `getConversation` 378 |
| PATCH | `/conversations/:id` | 37 (`http-input.ts:43-47`) | `{revision,title}` | `renameConversation` 380 |
| DELETE | `/conversations/:id` | 38 (`http-input.ts:48-52`) | `{revision,confirm:true}` | `removeConversation` 382 (**sin UI**) |
| GET | `/conversations/:id/curriculum` | 244-246 | `FoxyCatalogQueries.curriculum` (`application/read-ports.ts:23`) | `curriculum` 384 |
| GET | `/conversations/:id/sources?kind,limit,after` | 247-251 | `parseFoxySourceQuery` (`src/core/domain/foxy/source-query.ts`) | `sources` 386-395 |
| GET | `/conversations/:id/turns?afterSequence,limit` | 47-52 | — | `listTurns` 399 |
| POST | `/conversations/:id/turns` | 43-46 | `SendFoxyMessage` (`validation.ts:59-62`) | `sendMessage` 397 |
| GET | `/conversations/:id/turns/:turnId` | 42 | `FoxyTurn` | `getTurn` 403 |
| POST | `/conversations/:id/turns/:turnId/cancel` | 139-146 | — | `cancelTurn` 401 |
| POST | `/conversations/:id/turns/:turnId/resource` | 147-154 | `FoxyResource` (`src/core/domain/foxy/resource.ts`) | `resourceFromTurn` 316 |
| GET | `/conversations/:id/turns/:turnId/citations` | 224-230 | `FoxyCitation` | `citations` 405 |
| GET | `/conversations/:id/turns/:turnId/citations/cN/file?mode` | 231-235 | binario | `citationUrl` 407 |
| GET/POST | `/conversations/:id/visuals[?limit,afterId]` | 116-138 | `StartFoxyVisual` (`visual-validation.ts:26-34`), `visual.ts` | `startVisual` 271, `listVisuals` 278 |
| GET | `/conversations/:id/visuals/:jobId` | 116-138 (rama `visuals[2]`) | `FoxyVisualJob` | `getVisual` 287 |
| POST | `/conversations/:id/visuals/:jobId/cancel` | 107-115 | — | `cancelVisual` 285 |
| GET | `/assets/:id` | 77-92 | `FoxyPrivateAssetInspection` | `inspectAsset` 289 |
| GET | `/assets/:id/file?mode` | 77-92 | binario (png/jpeg/pdf) | `assetFileUrl` 310 |
| PATCH | `/assets/:id/editorial` | 69-76 | (`asset-validation.ts`) | `updateVisualEditorial` 291-295 |
| GET/POST | `/assets/:id/publications` | 172-184 | `parsePrepareFoxyVisualPublication` (`resource-validation.ts:41`) | `prepareVisualPublication` 296, `listVisualPublications` 303 |
| GET/PATCH | `/resources/:id` | 215-223 | `parseEditFoxyResource` (`resource-validation.ts:29`) | `getResource` 318, `editResource` 319 |
| POST | `/resources/:id/activity-draft` | 155-161 | `FoxyActivityDraftInput` (`foxy-activity-draft.ts:22`) | `prepareActivity` 314 |
| GET/POST | `/resources/:id/publications` | 162-171 | `parsePrepareFoxyPublication` `{requestId,resourceRevision,classroomId,title,unitId,topicId}` (`resource-validation.ts:34-35`) | `preparePublication` 321, `listPublications` 328 |
| GET | `/publications/:id` | 210 | — | `inspectPublication` 335 |
| POST | `/publications/:id/confirm` | 211 | `parseConfirmFoxyPublication` (`resource-validation.ts:51`) | `confirmPublication` 337 |
| GET | `/publications/:id/management` | 190 | — | `inspectPublicationManagement` 339 |
| POST | `/publications/:id/retry` / `/discard` | 191-192 | `resource-validation.ts:58,62` | `retryPublication` 341, `discardPublication` 348 |
| GET | `/publications/:id/file?mode` | 196-204 | binario | `publicationFileUrl` 355 |

Otros del dominio:

| Método | Ruta | API | Contrato | Proxy | Consumidor web |
|---|---|---|---|---|---|
| GET | `/api/v1/chat-attachments/teacher/:convId` | `bootstrap/chat-attachment-transport.ts:11,34,63` | `src/core/contracts/chat-attachments.ts` | `apps/web/pages/api/v1/chat-attachments/[...path].ts` → `application/server/study-proxy.ts` | `apps/web/src/shared/chat-attachments.ts:7` + `use-chat-attachments.ts` |
| PUT | `…/teacher/:convId/:attId?name&copy` | `chat-attachment-transport.ts:34,44-49` | idem | idem | idem |
| DELETE | `…/teacher/:convId/:attId` | `chat-attachment-transport.ts:65` | idem | idem | `foxy-workspace.tsx:876` |
| GET | `…/teacher/:convId/:attId/file?mode` | `chat-attachment-transport.ts:44-52` | idem | idem | `teacherAttachmentFilePath`, `chat-attachments.ts:8-9` |
| (rama estudiante) | `…/student/:folderId/:convId[/:attId]` | `chat-attachment-transport.ts:12` | idem | idem | dominio Estudio |
| GET | `/api/v1/ai-quota`, `/api/v1/ai-quota/events` (SSE) | `bootstrap/ai-quota-http.ts:21-45` | `src/core/contracts/ai-quota.ts:1-2,33` | `pages/api/v1/ai-quota/[[...path]].ts` → `application/server/ai-quota-proxy.ts` | `application/clients/ai-quota-client.ts` → `navigation/ai-quota-indicator.tsx` |

Segundo plano [inferido salvo retención]: generación de turnos y visuales encolada (estados QUEUED/RUNNING, `foxy-transcript.tsx:69-71`); cola de publicaciones (`publications/infrastructure/publication-queue.ts`); retención de conversaciones borradas [leído, `conversation-retention.ts`]; borrado de cuenta (`conversations/infrastructure/account-erasure.ts`). Contratos transversales `src/core/contracts/ai-execution.ts`, `ai-error.ts` no los abrí.

---

## 3. Contratos frente a la maqueta

| Dato/acción de la maqueta | Endpoint / contrato / proxy | Estado | Detalle |
|---|---|---|---|
| Lista de herramientas | ninguno (catálogo en cliente `foxy-tool-groups.ts`) | SE MANTIENE | mismos 6 nombres |
| Plan: duración, modo de trabajo, qué incluir, nota | `POST /conversations/:id/turns` (`SendFoxyMessage`) | **SE MODIFICA** (o sólo cliente) | Opción A (sin tocar contrato): codificar como hace `foxy-quiz.ts`/`foxy-material.ts` una línea parseable («Duración: 80 min. Trabajo: en parejas. Incluir: …») + helper en `src/core/domain/foxy/` y su lectura en `foxy-request-display.ts`. Opción B: agregar `options` tipado a `SendFoxyMessage` (valida en `validation.ts`, viaja al perfil). Requiere decisión (§5). |
| Rúbrica: qué se evalúa, niveles, criterios | idem | **SE MODIFICA** (idem) | idem |
| Quiz «Mixto = 4 formatos» | idem + `foxy-quiz.ts:33` | SE MODIFICA | hoy mixto = opción + V/F |
| Imagen/esquema: tipo, descripción | `POST /conversations/:id/visuals` | SE MANTIENE (tipo en 1.ª línea, `diagramRequestLine`) | La maqueta no pide `aspectRatio`: fijar un valor por defecto en el cliente |
| Contexto general/aula | `POST /conversations` `context` | SE MANTIENE | |
| Fuentes en contexto general (materiales de todas las aulas) | `GET …/sources`, `SendFoxyMessage.selection` | **SE MODIFICA o se descarta** | Hoy GENERAL rechaza `sourceIds` (`validation.ts:34`) y no lista fuentes (`read-ports.ts:24-29`). Habilitarlo cambia permisos/lectura cruzada de aulas → decisión (§5). |
| Fuentes en aula (máx. 6) | `selection.sourceIds` (≤6 no-actividad, `validation.ts:33`) | SE MANTIENE | El tope combinado con adjuntos es de la maqueta |
| Temas de la herramienta | `selection.topicIds` + `GET …/curriculum` | SE MANTIENE | |
| Adjuntos en «Fuentes» | `/chat-attachments/teacher/*` | SE MANTIENE | sólo cambia el lugar en UI |
| Historial con conversaciones y creaciones | `GET /conversations`, `GET /creations` | SE MANTIENE | se fusionan en UI |
| «Retomá» última conversación | `GET /conversations?limit=1` | SE MANTIENE | |
| Renombrar conversación | `PATCH /conversations/:id` | SE MANTIENE | la maqueta no lo muestra (§5) |
| Borrar conversación | `DELETE /conversations/:id` | SE MANTIENE (sin UI hoy) | no es SE ELIMINA: ni maqueta ni registro lo deciden; único consumidor `apps/web/src/features/foxy/api/foxy-client.test.mjs:26`; búsqueda: `grep -rn removeConversation apps/web tests` |
| Envío de mensaje libre y sugerencias | `POST …/turns` `purpose:'CHAT'` | SE MANTIENE | |
| Pasos narrados | `GET …/turns/:id` (estado) | **SE CREA o se descarta** | No hay eventos de progreso por paso. Opción: pasos sólo cosméticos (contradice la regla de `foxy-wait.tsx:12-13`) o agregar `progress` al turno. |
| Resultado inline en tarjeta | `POST …/turns/:id/resource` + `GET /resources/:id` | SE MANTIENE | hoy el recurso se crea al abrirlo; para la tarjeta inline habría que crearlo/leerlo al terminar el turno (o renderizar `turn.answer.markdown` y crear el recurso al primer acción) |
| Guardar en el aula / Llevar a Biblioteca | `/resources/:id/publications` + `/publications/:id/confirm` | SE MANTIENE contrato; flujo UI a decidir | maqueta: un clic + «Deshacer» → ¿descartar = `POST /publications/:id/discard`? |
| Compartir en varias aulas | mismos | SE MANTIENE | |
| Sumar a la agenda | — | **SE CREA** | Propuesta: reutilizar el alta de eventos de Agenda desde el cliente (proxy `pages/api/v1/agenda/`) con título y fecha elegidos; o `POST /api/v1/foxy-ai/resources/:id/agenda-event` si debe quedar vínculo. Permiso: dueño del recurso, docente del aula. A definir con el relevador de Agenda. |
| Convertir en actividad / Preparar en Actividades / Usar rúbrica | `POST /resources/:id/activity-draft` | SE MODIFICA (flujo) | la maqueta navega a `#/actividad-nueva/<aula>/foxy|mano`; habría que pasar el recurso de origen a esa pantalla (dominio Actividades) |
| Crear una actividad (herramienta) | `POST …/turns` con `ACTIVITY_IDEAS` | SE MODIFICA (deja de usarse desde el menú) | ACTIVITY_IDEAS sigue necesario para el quiz y para creaciones existentes (`creation-repository.ts:16,26`) |
| PDF / Word | cliente (`document-downloads.tsx`) | SE MANTIENE | |
| Copiar | cliente | SE CREA (sólo UI) | |
| Otra versión | `POST …/turns` (nuevo turno con mismo texto) | SE CREA (UI) / sin contrato nuevo | consume saldo |
| Fuentes numeradas con extracto | `GET …/citations` | **SE MODIFICA** | `FoxyCitation` no trae fragmento (`foxy-client.ts:106-114`); agregar `excerpt` o mostrar documento + página |
| Saldo en el redactor y bloqueo previo | `GET /api/v1/ai-quota` (+events) | SE MANTIENE (consumo nuevo en Foxy) | `renewsAt`, `tools[]` disponibles (`ai-quota.ts:33-45`) |
| Capabilities | `GET /capabilities` | SE MANTIENE | |

SE ELIMINA: ninguno. Ni la maqueta ni su registro deciden retirar endpoints de este dominio (búsquedas en `design/foxmind-rediseno/README.md`, `docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md`, `odd/tasks/foxmind-rediseno-maqueta.md` por "foxy|chat|retir|elimin": sólo describen la pantalla).

---

## 4. Candidatos a retiro (si se migra como la maqueta)

| Candidato | Tipo | Por qué quedaría huérfano | Certeza |
|---|---|---|---|
| Bandeja y botón «Creaciones» en `apps/shared-ui/FoxyChatLayout.tsx:136-137,163-169` (prop `creations`, `creationsCount`, `ChatView 'creations'`) | componente | Creaciones pasa al Historial | baja: **Estudio también pasa `creations`** (`features/study/ui/study-workspace.tsx:468`), sólo se retira si la carpeta también lo pierde |
| `features/foxy/collections/foxy-collection-panel.tsx` (393; `FoxyConversationPanel` en :125) | componente | se reorganiza en el panel Historial | baja: se reutiliza su lógica |
| Modo `inline` de `features/foxy/tools/foxy-tool-dialog.tsx:98-108` y `roomForInlineTool` (`foxy-workspace.tsx:390-393`) | componente | la maqueta abre siempre una ventana | alta |
| Rama ACTIVITY (no quiz) de `foxy-tool-dialog.tsx` (`assignmentInstructions`, ejemplos) | código | la herramienta navega a Actividades | media |
| `parity-foxy-creationCard` en `foxy-transcript.tsx:49-58` | componente | resultado inline | alta |
| Panel lateral de `FoxyResourceWorkspace` (rama `inline`, `FoxyCreationPanelFrame`) | componente | «Ver en grande» es un diálogo | media |
| `ChatAttachmentButton` en `foxy-composer.tsx:77` | uso | adjuntos sólo dentro de «Fuentes» | media (el componente sigue en Estudio) |
| Sugerencias ocultas de `foxy-welcome.tsx:36-39` | código | reemplazadas por sugerencias con envío | alta |
| `features/foxy/workspace/foxy-workspace.module.css` (480) y `features/foxy/styles/expedition-foxy.css` (75), clases `parity-foxy-*`/`parity-ai-*` | estilos | nuevo sistema visual | media (comparten clases con Estudio [inferido por prefijo `parity-ai-`]) |
| `apps/shared-ui/foxy-chat-layout.module.css` (136) | estilos | idem | media |
| `features/foxy/resources/teacher-planning.tsx` + `.module.css` + `teacher-planning-model.ts` | componente | la tarjeta de plan de la maqueta reemplaza la barra de tiempos | baja (puede reutilizarse) |
| `FoxyToolPicker.tsx` | componente | menú/bienvenida nuevos | media (también en `tests/agenda-ui-helpers.test.mjs`) |
| Imágenes `apps/web/public/foxmind/foxy*.webp`, `public/brujula/foxy-logotipo-redondo.webp` | imágenes | la maqueta usa `foxy-pizarron.webp`, `foxy-mark-128.webp` | baja (usadas en otros lados [no verificado]) |
| `docs/design/current/vigente-foxy-docente-{1440,390}.png`, `vigente-chat-estudio-estudiante-*.png` | docs | capturas de la UI anterior | alta (al terminar la migración) |
| `docs/engineering/ai/foxy.md` (secciones de UI), `docs/verification/flows.md`, `docs/verification/2026-11-12-foxy-study-e2e.md` | docs | describen «Biblioteca de contexto», «Creaciones», etc. | media (actualizar, no borrar) |
| Pruebas UI que fijan textos/estructura actuales: `tests/foxy-chat-layout-tools-rail.test.mjs`, `foxy-workbench.test.mjs`, `foxy-exact-tools.test.mjs`, `foxy-exact-attachments-ui.test.mjs`, `foxy-exact-context.test.mjs`, `foxy-study-demand-panels.test.mjs`, `frontend-foxy-cases.test.mjs`, `expedition-desk.test.mjs`, y los `.test.mjs` de `features/foxy/workspace/` | pruebas | cambian textos («Creaciones», «Biblioteca de contexto», «Ideas generales») | media: se reescriben, no se borran |
| Entradas de `scripts/complete-suite-inventory.json` | inventario | 186 líneas mencionan "foxy"; sólo se tocan las de pruebas reescritas/renombradas | — |

Tablas prisma que dejarían de usarse: **ninguna** identificada. Todas las capacidades (conversaciones, turnos, recursos, publicaciones, visuales, adjuntos, cuota) siguen en uso. Las tablas citadas en la retención (`foxy_conversations`, `foxy_turns`, `foxy_resources`, `foxy_publications`, `foxy_visual_assets`, `foxy_visual_jobs`, `foxy_chat_attachment_links`, `chat_attachments`, `conversation-retention.ts:19-30`) se mantienen.

---

## 5. Decisiones abiertas

1. **Parámetros del plan de clase** (duración, individual/parejas/grupos, qué incluir). Maqueta `foxy.js:76-82` y README `:48,79` vs. producto sin esos campos (`foxy-tool-dialog.tsx`). ¿Línea parseable en el texto (patrón de quiz/material, sin migración) o campo tipado en `SendFoxyMessage`? Recomiendo la línea parseable: misma vía que F3, no toca contrato ni perfiles guardados.
2. **Rúbrica tipada** (qué se evalúa, 3/4 niveles, 3-5 criterios, `foxy.js:88-91`) — mismo dilema. Hoy la rúbrica "admite el formato que indique el docente" (`docs/engineering/ai/foxy.md:77`).
3. **Texto libre obligatorio**: la maqueta no lo pide en plan/quiz/rúbrica (sólo nota opcional); hoy es obligatorio (`foxy-tool-dialog.tsx:44`). Sin texto, el pedido queda sólo con temas + parámetros: ¿alcanza para el proveedor?
4. **«Mixto» en quiz**: 4 formatos (maqueta `foxy.js:84`) vs. opción + V/F (`foxy-quiz.ts:35`).
5. **«Crear una actividad» sale de Foxy** (`foxy.js:108`, README `:47`) vs. spec: «Crear una actividad admite un trabajo práctico o un cuestionario… Llevarlo al aula crea un borrador privado» dentro de Foxy (`docs/foxmind-v1-functional-spec.md:129`). ¿Se retira ACTIVITY_IDEAS como herramienta del chat? ¿Qué pasa con las creaciones ACTIVITY existentes en Historial? Depende del relevador de Actividades.
6. **Contexto general con materiales de todas las aulas** (`foxy.js:13,153-155`) vs. API que lo prohíbe (`validation.ts:34`, `read-ports.ts:24-29`) y spec, que sólo concede acotar temas y fuentes «en un aula propia» (`docs/foxmind-v1-functional-spec.md:139`) y lista «contexto general o aula completa» (`docs/product/features-by-role.md:15`). Habilitarlo implica leer materiales de varias aulas en una conversación sin aula: permiso y grounding nuevos. Alternativa: en general, «Fuentes» muestra sólo adjuntos.
7. **Tope de fuentes**: maqueta 6 combinado (materiales + adjuntos, `foxy.js:158`); producto 6 materiales + 6 adjuntos independientes (`validation.ts:33`; spec `docs/foxmind-v1-functional-spec.md:73` fija sólo el de adjuntos y `:139` dice «Si excede las cuotas, solicita una selección menor»).
8. **Pasos narrados** (`chat.js:27-39`) vs. regla de mostrar sólo etapas que el servidor prueba (`foxy-wait.tsx:13`) y spec «La carga distingue envío, cola y procesamiento» (`docs/foxmind-v1-functional-spec.md:139`). ¿Pasos cosméticos, etapas reales, o agregar progreso al turno?
9. **Resultado inline vs. panel lateral**: hoy el recurso editable se crea al abrir (`POST …/resource`). ¿Se crea al terminar el turno? ¿«Editar» inline o en «Ver en grande»?
10. **Guardar en el aula en un clic con «Deshacer»** (`foxy.js:146`) **contradice la spec**: «Texto/imagen/esquema necesitan destino, preparación, revisión y confirmación para Biblioteca», y compartir en varias aulas va «con unidad y tema por aula y una revisión final» (`docs/foxmind-v1-functional-spec.md:129`); también «publicar un recurso sigue siendo una acción separada» (`:139`). El producto implementa eso (`FoxyResourceWorkspace.tsx`, contrato `resource-validation.ts:34-35` con `unitId`/`topicId`). La maqueta no pide unidad/tema ni muestra revisión. Cambiarlo exige decisión humana explícita sobre la spec.
11. **Sumar a la agenda** desde el plan: no existe; ¿con qué fecha/hora? (la maqueta inventa «miércoles 9 de diciembre, 8:00», `foxy.js:145`).
12. **Convertir el plan (o una respuesta CHAT) en actividad**: hoy no hay recurso para CHAT. Para el plan, la API de `activity-draft` no filtra por propósito: sólo valida cuerpo, aula y coherencia quiz/no-quiz (`apps/api/src/modules/foxy/resources/infrastructure/activity-handoff.ts:16,21,30`) [leído]; la spec sólo menciona que una actividad puede crearse como borrador en varias aulas (`docs/foxmind-v1-functional-spec.md:129`). En la maqueta la acción navega a la pantalla de Actividades, no crea borrador.
13. **Copiar / Otra versión** en respuestas: no existen; «Otra versión» consume saldo.
14. **Renombrar y borrar conversaciones**: el producto renombra (la maqueta no lo muestra); borrar existe en API sin UI. ¿Se agrega «Borrar» al Historial? (aplica retención de 30 días, sin tocar).
15. **«Creaciones» y «Biblioteca» como botones** de la barra: la spec dice «Foxy docente y el espacio de estudio comparten una barra compacta de contexto, historial, herramientas, creaciones, biblioteca y Nuevo chat» (`docs/foxmind-v1-functional-spec.md:139`); la maqueta deja Herramientas, Historial y Nueva (`chat.js:46`), con Creaciones dentro del Historial y Fuentes en el redactor. Además Creaciones hoy tiene filtros (contexto, tipo, estado, búsqueda) que la lista de la maqueta no tiene (`foxy.js:152`).
16. **«Retomá»**: última conversación (maqueta) vs. últimas 3 creaciones (producto).
17. **Aspect ratio de visuales**: obligatorio en API, ausente en maqueta.
18. **Pregunta para el aula en imágenes** (`foxy.js:105`): hoy sólo existe en diagramas.
19. **Saldo en el redactor** (`chat.js:47`) duplica el indicador de la navegación (`ai-quota-indicator.tsx`). ¿Ambos?
20. **PDF/Word del quiz** (`foxy.js:61`): hoy el quiz no ofrece descargas (`FoxyResourceWorkspace.tsx:659`).
21. **Pasos y estados que la maqueta no dibuja** (STALE, cancelado, en cola, error de consulta, capacidad apagada, aula archivada, «Detener»): conservarlos y darles diseño.

---

## 6. Riesgos para el corte

**Compartidos con otros dominios**
- `apps/shared-ui/FoxyChatLayout.tsx`: Estudio lo usa en 6 archivos (§0 h). Cambiarlo (sacar «Creaciones», mover botones) rompe Mi Estudio si no se migra a la vez. Orden sugerido: extraer la cáscara común primero (como `chat.js`), migrar Foxy y Estudio sobre ella.
- `ChatAttachmentControls`, `use-chat-attachments`, `chat-attachments`, `chat-timing`, `markdown`, `use-chat-follow`, `document-downloads`, `creation-presentation`: compartidos con Estudio (§0 h).
- `study-proxy.ts` atiende los adjuntos del docente (`pages/api/v1/chat-attachments/[...path].ts`): cualquier cambio de proxy afecta a ambos roles.
- Actividades: «Crear una actividad», «Convertir en actividad», «Preparar en Actividades», «Usar rúbrica» pasan a navegar a `#/actividad-nueva/...`; hoy dependen de `FoxyActivityHandoffPanel.tsx` (328) y `activity-draft`. Cruce con el relevador de Actividades y con `tests/brujula-foxy-handoff*.test.mjs`.
- Agenda: «Sumar a la agenda» (nuevo).
- Esquemas/documentos (otro relevador): `interactive-diagram`, `typed-diagram*`, `diagram-export`, `document-reader`, `foxmind-document-*`.
- Navegación: `account-navbar.tsx:56`, `destinations.ts:24`, `foxy-navigation-bridge.ts`, `Home.tsx:226` enlazan `/foxy-ai`; la maqueta usa `#/foxy/<id>` → decidir si pasa a `/foxy-ai/<id>` o se queda `?chat=`.

**Orden de dependencias**
1. Decisiones §5 (1-3, 6, 8, 10) antes de tocar ventanas y resultados.
2. Cáscara común + componentes de resultado (`FM.resultado`, `FM.pie`) compartidos con Estudio.
3. Ventanas de herramienta tipadas (+ helpers de dominio si se elige línea parseable, con pruebas en `src/core/domain/foxy/tests/`).
4. Resultado inline y acciones al pie.
5. Historial unificado.
6. Retiro de lo huérfano.

**Tamaño estimado** [inferido]: web foxy ≈ 10 000 líneas en 79 archivos (`find apps/web/src/features/foxy | wc -l` = 10 011) + `workflows/foxy-workspace` ≈ 2 100 líneas (`FoxyResourceWorkspace.tsx` 831, `FoxyWorkspaceSession.tsx` 359, `FoxyActivityHandoffPanel.tsx` 328) + shared-ui de chat ≈ 500. La UI cambia en buena parte de `foxy-workspace.tsx` (935), `foxy-transcript.tsx`, `foxy-tool-dialog.tsx`, `foxy-welcome.tsx`, `foxy-composer.tsx`, `FoxyChatLayout.tsx` y CSS (≈ 700 líneas). API: sin cambios si se elige la línea parseable; un cambio acotado en `validation.ts`/`foxy-ai.ts`/perfil si se tipa. Muy por encima de 400 líneas: requiere varios cortes.

**Pruebas que cubren el dominio** (`tests/`, 34 archivos): `ai-foxy-execution-snapshot`, `ai-foxy-preflight-budget`, `ai-quota-completion-race`, `ai-quota-simulation`, `brujula-foxy-handoff{,-database,-proxy,-ui}`, `foxy-chat-layout-tools-rail`, `foxy-conversation-retention-database`, `foxy-diagram-catalog`, `foxy-diagram-reader`, `foxy-exact-attachment-transport`, `foxy-exact-attachments-ui`, `foxy-exact-context`, `foxy-exact-resource`, `foxy-exact-tools`, `foxy-exact-visual-reader`, `foxy-exact-visual-topics`, `foxy-feature`, `foxy-multi-share`, `foxy-quiz-format`, `foxy-quiz-types`, `foxy-route-dispatch`, `foxy-study-demand-panels`, `foxy-teacher-material`, `foxy-visual-editor-ui`, `foxy-workbench`, `frontend-foxy-cases`, `grading-ai-attachment-reader`, `monthly-ai-quota-{client,database,errors,transport}` (todos `.test.mjs`). Además pruebas colocadas: `apps/web/src/features/foxy/**/*.test.mjs` (≈ 25), `apps/web/src/application/workflows/foxy-workspace/*.test.mjs` (6), `apps/web/src/application/server/foxy-proxy.test.mjs`, `apps/shared-ui/chat-follow.test.mjs`, `src/core/domain/foxy/tests/`. Textos de UI fijados en pruebas (búsqueda «Planificar una clase|Herramientas|Creaciones|Ideas generales|Biblioteca de contexto»): `expedition-desk`, `foxy-chat-layout-tools-rail`, `foxy-multi-share`, `foxy-study-demand-panels`, `foxy-teacher-material`, `foxy-workbench`, `study-exact-generation-ui`, `study-tool-drafts-ui`, `study-workbench-ui`.

**Límites de este relevamiento**: `js/data.js` y `css/flujos.css` sólo se consultaron por búsqueda (cuota, clases `fx-*`), no se leyeron enteros; no abrí `foxy-context-picker.tsx`, `foxy-collection-panel.tsx`, `FoxyWorkspaceSession.tsx` completo, `ai-execution.ts`, `ai-error.ts`; no revisé la propuesta D1-D8 entera (sólo búsquedas); no corrí pruebas ni la app. Los números de línea se cotejaron con `grep -n`; los rangos de bloques son aproximados a ±2 líneas.
