> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# E · Mi estudio y la carpeta de estudio (estudiante)

Relevamiento de sólo lectura sobre `claude/rediseno-migracion-mapa` (e93df133). Leí la maqueta, la app web, la API, los contratos y la documentación del dominio.

Marcas de evidencia:
- **[leído]**: abrí el código o el documento citado.
- **[inferido]**: me baso en nombres, firmas o listados.

Rutas abreviadas:

| Abreviatura | Ruta |
|---|---|
| `M/` | `design/foxmind-rediseno/` |
| `W/` | `apps/web/src/features/study/` |
| `A/` | `apps/api/src/modules/study/` |
| `C/` | `src/core/` |

## 0. Hallazgo principal

La app ya tiene casi la misma arquitectura que la maqueta:
- el chat está en el centro, con `FoxyChatLayout` compartido con Foxy docente;
- las **mismas ocho herramientas**, con los mismos nombres, ayudas y dos grupos («Para estudiar» y «Más herramientas»), en `W/tools/study-tool-catalog.ts:17-26` [leído];
- un asistente de 4 pasos con los mismos rótulos (`W/folders/wizard/study-folder-steps.ts`) [leído];
- borradores retomables, Mapa de temas, sugerencia de Foxy, práctica F1 con informe y estudio compartido D5.

El registro de la maqueta dice que sus nombres, grupos y campos salieron del código del producto. También fija que **«No se agregan ni se quitan herramientas»** (`docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:142`, `:446`) [leído].

La migración es sobre todo de **presentación y flujo**:
- la herramienta pasa del «dock» sobre el redactor a una **ventana emergente**;
- los temas pasan del **riel lateral fijo** a un **panel que se abre y se cierra**;
- el historial y las creaciones se **unifican** en «Historial»;
- la práctica se resuelve **en ventana** y deja el **informe como tarjeta en el chat**;
- la colección pasa de pestañas y filtros a **secciones**.

Casi ningún endpoint se retira. Las diferencias de contrato son puntuales y están en la sección 3.

---

## 1. Pantallas

### 1.1 `#/estudio`: lista de carpetas

**Maqueta** [leído] `M/js/estudio.js:12-19`:
- **Cabecera.** «Mi estudio», el subtítulo «Tus carpetas son privadas. Vos decidís si compartís el avance con tu docente.» y el botón «Crear carpeta».
- **Grilla de tarjetas.** Cada tarjeta muestra:
  - portada, materia y «· de tu aula»;
  - nombre;
  - barra «N de M temas practicados»;
  - la etiqueta «Compartida con tu docente» o «Sólo vos»;
  - la última actividad («Ayer», «Hace 5 días»).
  - Al final va la tarjeta «Crear carpeta: Desde un aula, un programa o a mano».
- **«Carpetas a medio crear».** Son los borradores, en la misma página. Cada fila muestra «Borrador · quedaste en el paso N, «rótulo» · guardado ayer» y ofrece «Retomar» y el menú «Retomar / Descartar borrador» con «Deshacer» (`M/js/asistente.js:19-31`).
- **«Aulas que todavía no estudiás acá».** Cada fila muestra portada, nombre y «N temas en el plan del aula», con el botón «Estudiar esta aula» (`data-aula`).
- **Estados.** La lista vacía de una cuenta nueva sale de `FM.carpetasMias` (`M/js/shell.js:29`). No hay estado de carga ni de error, porque es una maqueta.
- **Rol.** La ruta es sólo de estudiante (`'estudiante'`, `estudio.js:19`).

**Hoy** [leído]:
- La página `apps/web/pages/carpetas-de-estudio.tsx` reexporta `StudyScreen` (`apps/web/src/screens/study-screen.tsx`).
- `StudyScreen`:
  - verifica sesión, correo verificado y rol;
  - si el rol no es estudiante, muestra «Las carpetas de estudio son exclusivas de estudiantes.» (`study-screen.tsx:59`);
  - muestra `StudyCollectionView` (`W/folders/study-folder-collection.tsx`).
- La colección tiene:
  - el banner «Mi estudio» con «Crear carpeta»;
  - el bloque «Seguí donde quedaste» (`:82`) con el próximo repaso y el tema más flojo;
  - un selector segmentado **Activas / Borradores / Archivadas** (`:100`);
  - búsqueda, filtro por año y filtro por vínculo con aula;
  - tarjetas con portada, la etiqueta «Privada» o «Archivada» (`:202`), materia y año, aula vinculada o «Materiales propios» (`:212`), sendero de progreso y chip de próximo repaso;
  - borradores como tarjetas con «Retomar creación» (`:180`) y eliminación confirmada.
- Ruteo:
  - `?crear=1&aula=<id>` abre el asistente con el aula elegida (`study-screen.tsx:36-43`);
  - abrir un borrador navega a `/carpetas-de-estudio/<id>` y, si su estado es DRAFT, abre el asistente (`:64`).

**Qué cambia:**
- Las pestañas y filtros se reemplazan por secciones.
- Desaparecen «Seguí donde quedaste» y el chip de próximo repaso. La maqueta pone «Seguí donde dejaste» en Inicio, que es otro dominio.
- Aparecen la etiqueta compartida/privada, la última actividad y la sección «Aulas que todavía no estudiás acá».
- El borrador indica en qué paso quedó y cuándo se guardó.
- **No hay lugar para carpetas archivadas.** Ver la sección 5.

### 1.2 Asistente «Crear una carpeta» (4 pasos)

**Maqueta** [leído] `M/js/asistente.js`:
- Es el mismo asistente que crear aula: riel de pasos, vista previa y «Tu borrador es sólo tuyo».
- **Paso 1:**
  - nombre (máximo 60 caracteres);
  - materia en un **desplegable fijo** de 9 opciones (`:7`);
  - año en un desplegable 2026/2027 (`:42`);
  - portada entre 7 opciones; la materia sugiere una portada (`:89`).
- **Paso 2.** Origen «Del plan de un aula» (desplegable con «N unidades»), «De mi programa o apunte» (arrastre, «Analizar con Foxy», carga «Foxy está armando tu recorrido», falla «Foxy no encontró unidades» con «Armarlo a mano») o «A mano».
- **Paso 3.** Editor de unidades y temas: plegar, Enter crea el tema siguiente, Retroceso borra el tema vacío, menú subir/bajar/quitar y «Deshacer».
- **Paso 4.** Resumen con «Editar» y «Cambiar» por fila. **«Permisos»**, sólo si el origen es un aula:
  - interruptor «Compartir mi estudio con {docente}», **activado por defecto** (`compartir: true`, `:24`);
  - «Tu docente ve / Queda privado»;
  - «Tengo 13 años o más», que es obligatorio si se comparte (`:125`).
- **«Guardar y salir»** guarda el borrador si tiene nombre y avisa «te espera en Mi estudio» (`:100-103`).
- **«Estudiar esta aula»** abre directamente en el **paso 4**, con nombre, materia, portada y plan copiados del aula (`:28-29`).

**Hoy** [leído] `W/folders/study-folder-wizard.tsx` (473 líneas) y `W/folders/wizard/*`:
- Paso 1:
  - nombre (máximo 120 caracteres);
  - **materia como texto libre**;
  - **año como número**;
  - portada (`study-folder-identity.tsx`).
- Paso 2. Orígenes «Del aula», «De mi programa» y «A mano» (`study-folder-program.tsx`), con `WizardPlanSource` y `WizardCurriculum` compartidos de `apps/shared-ui/academic-plan.tsx`.
- Paso 4 con `StudyFolderSharing` (`study-folder-sharing.tsx`): **desmarcado por defecto** (`study-folder-wizard.tsx:60`), con edad y textos de `C/domain/study/progress-sharing.ts`.
- El borrador persiste en la API con `status:'DRAFT'` y `wizardStep`.
- «Estudiar esta aula» **preselecciona el aula pero empieza en el paso 0** (`:34`, `:40-44`).
- Si hay una sola aula abierta, el asistente la vincula de entrada (`:44`).

**Qué cambia:**
- Materia y año pasan a desplegables.
- La entrada desde el aula salta al resumen.
- Cambia el valor por defecto de compartir. Es una contradicción: ver la sección 5.
- Cambia el texto de los permisos.
- El riel permite volver a los pasos ya vistos. La app ya lo hace con `steps` [inferido por `study-folder-sidebar.tsx`].

### 1.3 `#/carpeta/<id>`: carpeta por dentro

**Maqueta** [leído] `M/js/estudio.js:36-44` y `M/js/chat.js:44-57`:
- **Cabecera:**
  - «Volver a Mi estudio»;
  - título;
  - etiqueta-botón «Compartida» o «Sólo vos»;
  - chip «Contexto» con el texto de los temas elegidos, que abre el panel de temas.
- **Botones:**
  - «Temas N/M»;
  - «Herramientas», un menú con los dos grupos;
  - «Historial»;
  - «Nueva conversación»;
  - «⋯» con: «Qué ve tu docente / Compartir con tu docente», «Editar temas de la carpeta» (`pronto`), «Cambiar portada» (`pronto`) y «Eliminar carpeta» (`:158`).
- **Bienvenida:**
  - «¿Qué hacemos hoy?»;
  - recomendación «Te conviene seguir por / La última vez te costó» con «Practicar este tema»;
  - las ocho herramientas;
  - sugerencias de mensaje.
- **Redactor:**
  - botón «Materiales · N», que abre un panel con la lista, descarga y arrastre para sumar (`:151-154`);
  - saldo de IA en porcentaje (`chat.js:47`);
  - Enviar.
- **Mensajes:**
  - la línea de herramienta;
  - «Foxy trabajó en N pasos» (`chat.js:19`, `:27-39`);
  - «Se apoyó en» con citas y extracto (`chat.js:16-18`);
  - «Copiar» y «Otra versión».
- **Sin saldo:** aviso «Usaste todo tu saldo de IA de este mes» (`chat.js:41-42`).
- **No encontrada:** «No encontramos esa carpeta» (`estudio.js:37`).

**Hoy** [leído]:
- `apps/web/pages/carpetas-de-estudio/[id].tsx` reexporta `StudyScreen`, que muestra `StudyWorkspace` (`W/ui/study-workspace.tsx`, 750 líneas).
- `FoxyChatLayout` (`apps/shared-ui/FoxyChatLayout.tsx:103`) aporta Historial, Herramientas y **Creaciones** como bandejas, con un `aside` plegable.
- `aside` es **`StudyRail`** (`W/workspace/study-rail.tsx`):
  - identidad;
  - «Qué me está costando»;
  - unidades y temas con medidor de 3 niveles y estado en palabras;
  - Materiales con «Agregar material» (`:134`);
  - «Próximo repaso» (`:138`).
- `asideMini` muestra los accesos Temas, Repaso y Material.
- El contexto es el lanzador «Contexto de tu carpeta / Carpeta + aula vinculada», que abre `StudyContextDialog` (cambiar el vínculo de aula). Sigue «Opciones», que abre `StudyFolderOptions`: compartir estrategia, compartir estudio, archivar o reactivar (`:34-39`) y eliminar.
- Hay más piezas:
  - `StudyLibraryDialog` (materiales y plan);
  - `StudySourcesDialog` (fuentes citadas);
  - `StudyRenameDialog`;
  - adjuntos por conversación (`useChatAttachments`, `:176-177`);
  - vista parcial en vivo (`chat-previews`, `:45-50`);
  - «Detener» (`study-chat-progress.tsx:58`).
- Rutas reales:
  - `?chat=<id>` elige la conversación (`study-screen.tsx:160`);
  - `?tab=repaso&exam=<id>` abre el plan de repaso (`:170`), y lo usa `apps/web/src/shared/study-review-link.ts:2`.

**Qué cambia:**
- El riel fijo pasa a un panel.
- «Creaciones» se integra al Historial.
- «Opciones» pierde archivar y compartir estrategia.
- El contexto deja de permitir cambiar el aula.
- El menú suma «Editar temas» y «Cambiar portada».
- El redactor pierde el adjunto por conversación (el clip) y suma el botón Materiales y el saldo.

### 1.4 Ventanas de herramienta frente a los parámetros actuales (punto a)

La maqueta abre cada herramienta en una **ventana** con campos (`FM.herramienta`, `M/js/chat.js:79-116`). La app la **acopla sobre el redactor** (`W/tools/study-tool-dock.tsx`), con un **texto libre** compartido (el *brief*) que, si queda vacío, usa un ejemplo (`study-workspace.tsx:328`).

Parámetros reales de `GENERATE`: `conversationId`, `kind`, `message`, `topicIds`, `sourceIds`, `questionCount` (1–30), `difficulty`, `questionTypes`, `correctionMode`, `diagramType` y `review` (`A/domain/command-policy.ts:9`; `A/generation/application/study-generation.ts:39-41`) [leído].

| Maqueta (`M/js/estudio.js:86-118`) | Pide en la ventana | Hoy (`kind`) y qué pide | Brecha |
|---|---|---|---|
| Entender un tema | Tema (obligatorio); «Cómo te lo explico»: ejemplo / paso a paso / analogía | `EXPLANATION`: temas + texto libre | **No hay campo de modo**. La propuesta lo anticipaba («Explicámelo de otra forma», `docs/product/foxy-estudio-herramientas-propuesta.md:33`). Va por `message` o por un campo nuevo. |
| Practicar | Temas (opcional = toda la carpeta), cantidad 5/10/15/20, corrección al momento/al final, dificultad (4), tipos (5; al menos uno, 3 marcados por defecto) | `QUIZ`: cantidad (`study-practice-options.ts:25`), dificultad (`:13`), tipos (`:5`, **ninguno = Foxy elige**), corrección (`:20`), texto | Opciones iguales. Difieren el valor por defecto de los tipos y la regla de temas: la app **exige al menos un tema** para QUIZ, EXERCISE y MOCK_EXAM (`W/model/study-transitions.ts:54-57`). |
| Preparar una evaluación | Temas (opcional), cantidad, dificultad, tipos | `MOCK_EXAM`: igual, con corrección siempre al final (`study-practice-options.ts:34`) | La regla de temas y los valores por defecto. |
| Organizar mi repaso | 3 etapas. Fecha: ¿para qué?, desde, hasta. Temas. Horarios: 15/25/40 min, 2–5 sesiones, **mañana/tarde/noche** | `PLAN` → `REVIEW_PLAN`: `StudyExamPlanner` con los mismos 3 pasos (`study-exam-setup.tsx:5`), 15/25/40 (`:106`), 2–5 (`:122`) y **hora exacta** (`type="time"`, `:130`) | La franja horaria pasa a una hora fija (9, 17 o 20 h). Después del setup, la app agrega una revisión de sesiones, edición, avisos y la elección de qué sesiones van a Agenda; la maqueta pone «Sumar a mi agenda» todas juntas. |
| Preparar un apunte | Tema; «Algo que quieras que tenga» (opcional) | `NOTE`: temas + texto | Equivale al texto libre. |
| Conectar ideas | Tema; tipo de esquema (auto + 6) | `OUTLINE`: temas + `diagramType` (`study-tool-dock.tsx:111`) | Equivalente. El detalle de los esquemas lo releva otra persona. |
| Crear ejercicios | Temas (opcional), cantidad, dificultad, tipos; **sin corrección** («se corrigen al final») | `EXERCISE`: cantidad, dificultad, tipos y **corrección elegible** (`study-tool-dock.tsx:105`) | La maqueta saca el selector de corrección. |
| Crear una imagen | Descripción (obligatoria); «Tema al que pertenece» | `IMAGE`: sólo la descripción, sin temas (`study-transitions.ts:33`); sólo si `imageGenerationAvailable` (`study-tool-catalog.ts:33`) | La maqueta agrega un tema y siempre muestra la herramienta. |

Otra diferencia de regla: la app **bloquea todas las herramientas salvo imagen y plan si no hay materiales legibles** (`study-workspace.tsx:344`; `docs/engineering/study/README.md:175`). La maqueta las deja usar sin materiales: «Revisando los temas de la carpeta…» (`M/js/estudio.js:85`), y la carpeta de Biología no tiene aula. Ver la sección 5.

### 1.5 Temas: panel frente a Mapa de temas (punto c)

**Maqueta** (`M/js/estudio.js:142-150`):
- el panel «Temas de la carpeta», con la línea «N de M practicados»;
- la recomendación con «Usar este tema»;
- unidades con «N de M firmes»;
- casillas por tema con **3 estados** (Sin practicar, En camino, Firme);
- leyenda;
- «Toda la carpeta» y «Listo».

Sin marcas, Foxy usa toda la carpeta. Según el README de la maqueta, el panel se abre al costado y se cierra (`M/README.md:46`). `.panel` mide 480 px y se desliza (`M/css/ui.css:147`).

**Hoy:**
- `StudyRail` (riel fijo y plegable) y la mini barra.
- El mismo riel se ve dentro de `StudyContextDialog` (`overview={rail()}`, `study-workspace.tsx:671`).
- Mapa de temas con **5 estados**: Sin practicar, En camino, Lo tenés, Para repasar, Te está costando (`C/domain/study/topic-map.ts:10-15`).
- Medidor de dominio de 3 niveles.
- «Qué me está costando», con hasta 3 temas, las preguntas que lo muestran y el circuito de 4 pasos: Explicar de otra forma, Practicar sólo este punto, Comprobar, Agendar (`W/workspace/study-struggles.tsx:6-12`).
- El recordatorio de compartir.
- El próximo repaso.

**Qué cambia:**
- El riel fijo pasa a un panel.
- Los 3 estados no alcanzan para representar los 5 del producto.
- «Qué me está costando» y el próximo repaso no aparecen en la maqueta. Ver la sección 5.

### 1.6 Historial (punto d)

**Maqueta** (`M/js/estudio.js:122-123`, `:155-157`):
- panel «Historial: Lo que estudiaste en esta carpeta y tus creaciones»;
- entradas **agrupadas por día** con ícono, título («Práctica · Tema»), detalle («4 de 5 bien · 9 min») y etiqueta Firme o Para repasar;
- al tocar una entrada se abre «lo que hiciste ese día» (en la maqueta, un texto genérico);
- «Guardar» remite a «Historial, en «Mis creaciones»» (`:137`).

El README admite que las filas anteriores son de ejemplo (`M/README.md:73`). El tablero exige que **«lo que se practica queda en el historial»** (REQ-011, `odd/tasks/foxmind-rediseno-maqueta.md:23`).

**Qué existe hoy** [leído]:
- **Conversaciones** por carpeta: varias, con búsqueda y renombre (`W/conversations/presentation/study-history-panel.tsx:25`, `:62`; comandos `NEW_CONVERSATION` y `RENAME_CONVERSATION`). Se eligen con `?chat=`.
- **Creaciones**: «Mis creaciones» (`study-creations-panel.tsx:58`) con apuntes, esquemas e imágenes, prácticas con intento N y planes. Tienen búsqueda, filtro por tipo (`:80`) y «Volver a preparar».
- **Prácticas** con `finalizedAt` y resultado (`A/domain/state.ts:94`).
- **Faltan fechas en conversaciones, turnos y creaciones.** Los tipos guardados (`A/domain/state.ts`, alrededor de las líneas 100-104 para `StoredStudyTurn`, `StoredStudyConversation` y `StoredStudyCreation`) no tienen `createdAt`. Sólo la práctica tiene `finalizedAt` y la carpeta tiene `createdAt`/`updatedAt` (`:58`, `:136`). Agrupar por día exige agregar fechas (sección 3).

### 1.7 Recomendación de Foxy (punto e)

**Maqueta.** `recom()` elige el tema recomendado si todavía no se practicó; si no, el primero sin practicar, y si no, uno «en camino» (`M/js/estudio.js:26-27`). «Practicar este tema» deja **sólo ese tema** como contexto y abre la ventana Practicar (`:131`). El texto puede citar una evaluación del aula («entra en la evaluación del 17 de diciembre», `:34`).

**Hoy.**
- `studySuggestedTopic` sólo sugiere temas STRUGGLING o TO_REVIEW (`C/domain/study/topic-map.ts:220-226`), según D2: «sugerir temas débiles» (`docs/product/foxy-estudio-herramientas-propuesta.md:225`).
- La bienvenida muestra «La última vez te costó X. ¿Arrancamos por ahí?» con «Sí, arranquemos / Ahora no» (`W/conversations/presentation/study-chat-welcome.tsx:9-29`).
- Al aceptar, se llama a `onRecover` (`study-conversation.tsx:90-98`):
  - STRUGGLING abre **Entender un tema**;
  - TO_REVIEW abre **Practicar** (QUIZ);
  - en los dos casos con el tema seleccionado (`W/practice/study-practice-next-steps.ts:48-53`).

La app ya practica el tema que nombra. La diferencia es que la maqueta **también recomienda temas sin practicar**, **siempre abre Practicar**, no tiene «Ahora no» y menciona una evaluación del aula, dato que el dominio de estudio no tiene.

### 1.8 Práctica (punto g)

**Maqueta** (`M/js/chat.js:139-196`; `M/js/estudio.js:72-76`, `:124-127`):
- **Tarjeta de sesión** en el chat: «Ya está lista», los tipos, «Empezar la práctica», PDF y Word.
- **Ventana** con una pregunta por vez y barra de avance.
- **Botón «No estoy seguro»**, que pasa la pregunta sin responder.
- **Corrección al momento**, con devolución antes de seguir, o «Entregar».
- **Niveles** en el desarrollo extenso: Logrado, Parcial, Para revisar; en el corto, Logrado y Para revisar.
- **Informe como tarjeta en el chat**:
  - «N de M bien»;
  - barras «Por tema»;
  - «Qué pasó en los errores»;
  - «Ver las N preguntas para repasar»;
  - acciones «Practicar sólo lo que fallé», «Repasar este tema», «Agendar un repaso», PDF y Word.
- **Efecto sobre el progreso**: el dominio y el contador N/M suben (`:61-62`).

**Hoy:**
- `StudyPracticePreview` arma la tarjeta previa.
- `StudyPracticeView` (`W/practice/presentation/StudyPracticeView.tsx`) se abre **dentro del chat sólo para QUIZ** y en **pantalla de foco** para ejercicios y simulacro (`study-workspace.tsx:346`; `docs/engineering/study/README.md:143`).
- Los 5 tipos son iguales.
- Tiene **justificación en Verdadero o falso** y la casilla «No estoy seguro» junto a la respuesta (`study-practice-question.tsx:60-68`).
- Usa `CONFIRM_PRACTICE_ANSWER` para la corrección al momento.
- Tiene paso **«Revisar» antes de finalizar** (`study-practice-footer.tsx:45`).
- Maneja **intentos** (`NEW_ATTEMPT`, `onSelectAttempt`).
- El informe va **dentro de la vista de práctica** (`study-practice-report-view.tsx`):
  - «Lograste X de N», con parciales y para revisar;
  - resultado por tema con «Repasar este tema»;
  - «Errores por tipo»: Concepto, Procedimiento, Lectura de la consigna, Vocabulario, Incompleta (`study-practice-options.ts:51-54`);
  - «Marcaste «no estoy seguro»»;
  - descargas;
  - «¿Y ahora?» con «Practicar sólo lo que fallé» y «Agendar un repaso».

El contenido es equivalente. Cambian el lugar (ventana e informe en el chat), la semántica de «No estoy seguro», la justificación en Verdadero o falso, los intentos y la revisión previa a entregar.

### 1.9 Compartir, estrategias, agendar e imágenes (punto f)

| Capacidad | ¿La maqueta la muestra? | Evidencia |
|---|---|---|
| Estudio compartido con el docente (D5) | **Sí**: paso 4 del asistente, etiqueta en la cabecera, diálogo «Compartir tu estudio» y lado docente en la ficha | `asistente.js:71-73`, `estudio.js:159-167`, `M/js/aula.js:201-212` |
| Estrategias compartidas | **Sólo de forma indirecta**: el asistente dice «La estrategia de estudio que elijas mostrar» y el docente ve un texto. **No hay UI para escribirla, publicarla ni retirarla** | `asistente.js:72`, `aula.js:212`; hoy `W/workspace/StudySharedStrategyDialog.tsx` |
| Agendar un repaso | **Sí**: «Agendar un repaso» desde el informe (aviso simulado) y «Sumar a mi agenda» del plan | `estudio.js:84`, `:135-136` |
| Imágenes privadas | **Sí**: «Crear una imagen» con «Descargar imagen» y «Guardar en la carpeta» | `estudio.js:113-117` |

---

## 2. Inventario de endpoints existentes

Todos se montan en `apps/api/src/bootstrap/application.ts:160-163` [leído], en este orden:
1. `installChatAttachmentTransport`;
2. `installStudyUploads`;
3. `installStudyReminders`;
4. `installStudyTransport` (`bootstrap/study-transport.ts:14-21`, que filtra `/study-folders`).

Admisión: `role: 'student'` (`study-transport.ts:16`).

Todos pasan por un único proxy web, `proxyStudyRequest` (`apps/web/src/application/server/study-proxy.ts`), que montan:
- `apps/web/pages/api/v1/study-folders/[[...path]].ts`;
- `apps/web/pages/api/v1/chat-attachments/[...path].ts`.

| # | Método y ruta | Registro en la API | Contrato | Proxy (whitelist) | Consumidor web |
|---|---|---|---|---|---|
| 1 | GET `/study-folders` | `A/folders/presentation/http.ts:73` (`service.list`; `service.ts:151-159`) | `W/model/study-contracts.ts` (`StudyCollection`, `StudyFolderSummary`); `A/domain/state.ts:56-58` | `study-proxy.ts:51` | `W/api/study-http.ts:63`, vía `useStudyFolders` |
| 2 | POST `/study-folders` | `http.ts:75` | `StudyFolderInput` (`W/model/study-commands.ts:10-25`) | `:51` | `study-http.ts:77`; asistente (`study-folder-persistence.ts:9`) |
| 3 | GET `/study-folders/:id` | `http.ts:81` | `StudyDetail` | `:42`, `:51` | `study-http.ts:76`; `study-folder-operations` |
| 4 | PATCH `/study-folders/:id` | `http.ts:83` (`service.ts:233-235`: nombre, materia, año, portada, vínculo, unidades, plan, paso, estado) | `StudyFolderInput` | `:51` | `study-http.ts:81`; asistente; `ui/study-context.tsx:63` (vínculo) |
| 5 | POST `/study-folders/:id/commands` | `http.ts:85`, `service.ts:236-237` | Acciones en `A/domain/command-policy.ts:5-14`; tipos web en `W/model/study-commands.ts:26-110` | `:42`, `:51` | `study-http.ts:95` (`command`) y `:85` (`CANCEL_GENERATION`) |
| 6 | GET `/study-folders/:id/images/:creationId[?mode=download]` | `http.ts:58-70` | Binario privado | `:46`, `:52` | `W/creations/study-image-preview.tsx:14`; `study-workspace.tsx:374` |
| 7 | GET `/study-folders/:id/docx-preview/:sourceId` | `http.ts:79` | `{text}` | `:46` | `study-folder-persistence.ts:23`, `ui/study-docx-preview.tsx:14` |
| 8 | GET `/study-folders/:id/chat-previews/:requestId` | `http.ts:77` | `{markdown}` | `:46` | `study-workspace.tsx:45-50` |
| 9 | GET/PUT/DELETE `/study-folders/:id/progress-sharing` | `http.ts:26-30` | `C/contracts/study-progress-sharing.ts`, `C/domain/study/progress-sharing.ts:30-38` (PUT sólo `classroomId`, `consentVersion`, `ageConfirmed`) | `study-proxy.ts:30-34` | `study-http.ts:70-75`; `StudyProgressSharingDialog.tsx:27,45-46`; `study-sharing-reminder.tsx:24`; asistente (`study-folder-persistence.ts:15`) |
| 10 | GET/PUT `/study-folders/:id/shared-strategy`; DELETE `/…/shared-strategy/:strategyId` | `http.ts:32-35` | `C/contracts/study-shared-strategy.ts`, `C/domain/study/shared-strategy.ts` (texto de hasta 1000 caracteres) | `study-proxy.ts:36-40` | `study-http.ts:64-69`; `StudySharedStrategyDialog.tsx:38,68-69` |
| 11 | POST `/study-folders/:id/uploads`; GET/PUT `/…/uploads/:uid`; GET `/…/uploads/:uid/file?mode=preview\|download` | `A/folders/presentation/uploads/http.ts:55-68` | `StudyUploadStatus` (`W/api/study-upload-client.ts:2`) | `study-proxy.ts:43-44,51` | `study-upload-client.ts:4`; `study-folder-wizard.tsx:20`; `ui/study-upload.tsx:7`; biblioteca |
| 12 | GET `/study-folders/reminders`; POST `/study-folders/reminders/:id/read` | `A/folders/presentation/reminders/http.ts:4-13`; `A/reviews/infrastructure/runtime.ts:37-55` | `{items, unreadCount}`; `href:/carpetas-de-estudio/<id>` (`runtime.ts:47`) | `study-proxy.ts:48,51` | **Sin consumidor web encontrado**: `grep -rn "reminders" apps/web/src apps/web/pages apps/shared-ui` sólo da el proxy y etiquetas de agenda. Notificaciones lee `study_review_sessions` directo en la API (`modules/home/notifications/infrastructure/notification-page.ts`, `notification-projections.ts`). Lo prueba `tests/api-error-characterization.test.mjs` |
| 13 | GET/PUT/DELETE `/chat-attachments/student/:folderId/:conversationId[/:id]` | `bootstrap/chat-attachment-transport.ts:12`, `:55-77` | `C/contracts/chat-attachments.ts` | `study-proxy.ts:16-26` (sin binario para estudiante) | `apps/web/src/shared/chat-attachments.ts:10`, `shared/use-chat-attachments.ts`; `study-workspace.tsx:176-177,245` |

**Comandos de `/commands`** (`A/domain/command-policy.ts:5-14`) [leído]:
- `IMPORT_CLASSROOM_PLAN`, `CONFIRM_FOLDER`, `ARCHIVE`, `REACTIVATE`, `DELETE`;
- `ADD_MATERIAL`, `REMOVE_MATERIAL`, `EDIT_MATERIAL`;
- `NEW_CONVERSATION`, `RENAME_CONVERSATION`, `CHAT`;
- `GENERATE` (EXPLANATION, NOTE, OUTLINE, IMAGE, QUIZ, EXERCISE, MOCK_EXAM, REVIEW_PLAN, PLAN);
- `EDIT_CREATION`;
- `SAVE_ANSWERS`, `CONFIRM_PRACTICE_ANSWER`, `FINALIZE_PRACTICE`, `RETRY_FEEDBACK`, `NEW_ATTEMPT`;
- `PLAN_EXAM`, `EDIT_EXAM`, `CONFIRM_AGENDA`;
- `CANCEL_GENERATION` (`service.ts:236`).

**Comandos sin consumidor web:**
- `PLAN_EXAM` sólo figura en el tipo `W/model/study-commands.ts:101`. La documentación lo llama «legado» (`docs/engineering/study/README.md:203`). Lo prueban `A/folders/infrastructure/tests/service.test.ts` y `A/reviews/infrastructure/tests/exact-review-plan.test.ts`.
- `CONFIRM_FOLDER` sólo figura en el tipo (`study-commands.ts:79`). El asistente activa con PATCH `status:'ACTIVE'` [leído en `study-folder-wizard.tsx`, alrededor de las líneas 212-226].

**Segundo plano** [inferido por nombre o leído en parte]:
- limpieza de bytes de carpetas borradas (`A/sources/infrastructure/cleanup-loop.ts`, `uploads/deleted-folder-cleanup.ts`, arrancados en `bootstrap/study-runtime.ts:22-23`);
- barrido de avisos de repaso cada 30 s (`A/reviews/infrastructure/runtime.ts`; `docs/engineering/study/README.md:205`);
- integración con Agenda (`A/reviews/infrastructure/agenda-integration.ts`).

**Lado docente** (otro dominio):
- `sharedStudyProgress` se calcula en `bootstrap/study-composition.ts` [inferido por grep];
- pruebas: `tests/teacher-support-shared-study.test.mjs`, `tests/teacher-support-sharing-flow.test.mjs`.

---

## 3. Contratos frente a la maqueta

| Dato o acción de la maqueta | Endpoint, contrato o módulo | Estado | Detalle |
|---|---|---|---|
| Lista: nombre, materia, portada, N/M practicados | #1, `projectFolderSummary` (`state.ts:56-58`, `progress.practicedTopics/topics`) | SE MANTIENE | [leído] |
| Etiqueta «Compartida con tu docente / Sólo vos» en cada tarjeta | #1 | **SE MODIFICA** | El resumen no trae el estado de D5. Agregar `progressShared: boolean`, leyendo `study_progress_shares` en la misma consulta. Hoy haría falta un GET #9 por carpeta. |
| «· de tu aula» | #1 (`linkedClassroomId`) | SE MANTIENE | |
| Última actividad («Ayer») | #1 (`updatedAt`, `state.ts:58`) | SE MANTIENE (sólo cálculo relativo en la web) | Ojo: `updated_at` cambia con cualquier escritura, no sólo al estudiar. |
| Borradores con paso y «guardado ayer» | #1 (`status`, `wizardStep`, `updatedAt`) | SE MANTIENE | Descartar usa `DELETE` con `confirmed` (`study-folder-persistence.ts:13`). El «Deshacer» del aviso **no existe** (borrado lógico sin restauración): decisión abierta. |
| «Aulas que todavía no estudiás acá» con portada y «N temas en el plan» | #1 `classrooms[]` = `{id,name,academicYear,archived}` (`study-contracts.ts:180-186`) | **SE MODIFICA** | Agregar `subject`, `bannerKey` y `topicCount` (o el plan) por aula, con permiso de inscripción vigente igual que `linkedClassrooms`. La pertenencia «sin carpeta» se calcula en la web con `items[].linkedClassroomId`. |
| «Estudiar esta aula» abre en el resumen con plan, nombre, materia y portada | Hoy: POST #2 + `IMPORT_CLASSROOM_PLAN` (#5) sobre un borrador existente (`study-folder-persistence.ts:10-11`) | **SE MODIFICA** (flujo) o **SE CREA** (lectura) | Opción A: al tocar, crear el borrador e importar antes de mostrar el resumen (dos llamadas existentes; queda un borrador aunque se cancele). Opción B: `GET /study-folders/classroom-plans/:classroomId` de sólo lectura (dueño estudiante con inscripción vigente) que devuelve unidades, temas, materia y portada, y crear todo al confirmar. Decisión abierta. |
| Asistente: materia en desplegable, año 2026/2027 | #2 y #4 (`subject` texto, `academicYear` número) | SE MANTIENE | Sólo cambia la UI. Si la materia pasa a lista cerrada, los datos actuales con texto libre siguen válidos. |
| Origen «De mi programa» y «Analizar con Foxy» | Uploads #11 + `GENERATE {kind:'PLAN'}` (`study-folder-persistence.ts:12`) | SE MANTIENE | «Podés guardar y salir: te avisamos cuando termine» (`asistente.js:111`) supone un análisis en segundo plano con aviso, que **no existe**. Decisión abierta. |
| Compartir en el paso 4 | PUT #9 después de activar (`study-folder-wizard.tsx`, función `created`) | SE MANTIENE (contrato) | Cambia el valor por defecto: ver la sección 5. |
| Temas del panel con estado | #3 (`practices`) + `C/domain/study/topic-map.ts` en el cliente | SE MANTIENE | El mapa de 5 estados a 3 visuales es decisión. |
| Contexto «Toda la carpeta» para practicar | #5 `GENERATE` (`selectTopics`, `study-generation.ts:66`) y la web (`study-transitions.ts:54-57`) | **SE MODIFICA** (si se adopta) | La web exige temas para QUIZ, EXERCISE y MOCK_EXAM. Habría que verificar si la API acepta `topicIds` vacío ([inferido]: `selectTopics` no lo leí entero). |
| Entender: «Cómo te lo explico» | #5 `GENERATE` | **SE MODIFICA** o se resuelve en la web | Opción A: campo `explanationStyle: 'EXAMPLE'\|'STEPS'\|'ANALOGY'` en `command-policy.ts:9`, en la generación y en el prompt. Opción B: la web lo agrega al `message`. |
| Imagen: «Tema al que pertenece» | #5 `GENERATE IMAGE` (sin temas, `study-transitions.ts:33`) | **SE MODIFICA** (si se adopta) | Agregar `topicIds` a IMAGE sólo como metadato. |
| Ejercicios sin selector de corrección | `studyEffectiveCorrectionMode` (`study-practice-options.ts:34`) | SE MANTIENE (API) | Sólo la web fija END. |
| Repaso: franja mañana/tarde/noche | `GENERATE REVIEW_PLAN` con `review.availability[{start,minutes}]` | SE MANTIENE | La web traduce la franja a hora. |
| «Sumar a mi agenda» (todas las sesiones) | #5 `CONFIRM_AGENDA {examId, sessionIds}` | SE MANTIENE | Se envían todos los ids. La edición por sesión (`EDIT_EXAM`) queda sin pantalla: decisión. |
| «Agendar un repaso» desde el informe | Hoy abre el planificador con los temas (`study-practice-next-steps.ts:41-45`) | SE MANTIENE | La maqueta muestra un aviso directo «Martes 8… 17:00», que es simulado. No hay comando de agendado inmediato; abrir el planificador es lo correcto. |
| Historial por día con resultado | #3 | **SE MODIFICA** | Agregar `createdAt` a creaciones y turnos (y `startedAt` a prácticas) en el estado v1 (`A/domain/state.ts`) y en `publicState` (`A/folders/application/commands.ts:29-41`). Los registros históricos sin fecha necesitan una regla de respaldo («Antes»). No hace falta migración de tablas: el estado es JSON (`prisma/schema.prisma:1552-1572`, `state Json`). |
| Tocar una entrada del historial y ver lo que hice | #3 (`creations`, `practices`, `exams`, `conversations`) | SE MANTIENE | Abrir una creación o práctica ya existe. |
| «Guardar en la carpeta» y «Guardar como apunte» | No aplica: la creación **ya se guarda sola** al generarse | SE MANTIENE (sin endpoint) | El botón no tiene efecto real, o se quita. «Guardar como apunte» sobre una explicación (texto en un turno, no una creación) **no existe**: SE CREA un comando `SAVE_TURN_AS_NOTE {conversationId, turnId}` o se resuelve como `GENERATE NOTE` (consume IA). Decisión abierta. |
| Apunte con Leer/Editar en la tarjeta | #5 `EDIT_CREATION` | SE MANTIENE | |
| «Otra versión» | #5 `GENERATE` o `CHAT` con el mismo pedido | SE MANTIENE (otro `requestId`) | Consume IA. Hoy existe «Volver a preparar» en Creaciones. |
| «Se apoyó en» con página y extracto textual | `sourceRefs {id,version}` en los turnos | **SE MODIFICA** | Hoy no hay página ni cita por turno; `sourceQuote` existe sólo en las evaluaciones de desarrollo (`study-practice-options.ts:61`). Agregar `{locator, quote}` exige cambios en el esquema de respuesta (`A/generation/infrastructure/providers/study-response-schema.ts`) [inferido]. |
| «Foxy trabajó en N pasos» | Ninguno | **No corresponde crear** | Contradice la especificación (sección 5). |
| Saldo de IA en porcentaje mensual en el redactor | `ai-quota` (otro dominio) | — | Ver `M/js/varios.js:209`: «en la app real falta implementarlo». |
| Materiales: lista, descarga y sumar | #3 `sources`, #11 uploads, `ADD_MATERIAL` | SE MANTIENE | |
| Compartir: interruptor y 3 casillas (temas, resultados, **conversaciones**) | #9 PUT/DELETE | **No se modifica** sin decisión | El contrato no admite granularidad y la política prohíbe compartir chats. |
| «Editar temas de la carpeta» (pronto) | #4 PATCH `units` sobre carpeta activa (`service.ts:233`) | SE MANTIENE (endpoint), SE CREA (UI) | Riesgo: renombrar o quitar temas deja evidencia de prácticas con `topicId` huérfano. Hoy `StudyPlanEditor` se exporta (`W/index.ts:3`) pero no encontré uso dentro de la carpeta activa [inferido]. |
| «Cambiar portada» (pronto) | #4 PATCH `bannerKey` | SE MANTIENE (endpoint), SE CREA (UI) | |
| Eliminar carpeta | #5 `DELETE {confirmed:true}` | SE MANTIENE | |
| Nueva conversación | #5 `NEW_CONVERSATION` | SE MANTIENE | |
| Mensaje libre | #5 `CHAT` + #8 vista parcial | SE MANTIENE | |

**SE ELIMINA:** ninguna fila. Ni la maqueta ni su registro deciden retirar endpoints del dominio. El registro fija que no se agregan ni quitan herramientas (`docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:142`). Lo que la maqueta no muestra va a la sección 5. Dos endpoints o comandos no tienen consumidor web hoy, **independientemente de la maqueta**:
- #12 avisos;
- `PLAN_EXAM` y `CONFIRM_FOLDER`.

Los dejo anotados como observación, no como retiro.

---

## 4. Candidatos a retiro si se migra como la maqueta

La certeza depende de cómo se resuelvan las decisiones de la sección 5. Ninguno es seguro mientras esas decisiones estén abiertas.

| Elemento | Motivo | Usos hoy | Certeza |
|---|---|---|---|
| `W/tools/study-tool-dock.tsx` (128 líneas) | La herramienta pasa del dock a una ventana | `study-workspace.tsx:2`; `tests/study-ui-audit-regressions.test.mjs`, `tests/foxy-diagram-catalog.test.mjs`; estilos en `W/styles/expedition-desk.css` | Media: su lógica (opciones, tipos) se reutiliza en la ventana |
| `W/workspace/study-rail.tsx` (`StudyRail`, `StudyRailMini`, 148 líneas) | El riel fijo pasa a un panel | `study-workspace.tsx:14`; `study-context-dialog.tsx`; `tests/foxy-chat-layout-tools-rail.test.mjs`, `tests/study-topic-map.test.mjs`, `tests/study-workbench-ui.test.mjs` | Media: el contenido (unidades, estados) migra al panel |
| `W/workspace/study-context-dialog.tsx` y `W/ui/study-context.tsx` (224 líneas, cambio de vínculo) | La maqueta no tiene «Contexto de tu carpeta» con aula | `study-workspace.tsx:11,659-673` | Baja: cambiar el vínculo es una capacidad del producto (spec:173). Ver la sección 5 |
| `W/creations/presentation/study-creations-panel.tsx` y `W/creations/use-study-creations.ts` | Las creaciones se integran al Historial | `study-workspace.tsx:5,20`; `tests/study-ui-audit-regressions.test.mjs` | Media |
| `W/conversations/presentation/study-history-panel.tsx` | El Historial por día no lista conversaciones | `study-workspace.tsx:7` | Baja: depende de la decisión sobre conversaciones |
| `W/conversations/presentation/study-chat-welcome.tsx` (sugerencia con «Ahora no») | La bienvenida pasa a `cp-sigue` | `study-conversation.tsx`; `tests/study-topic-map.test.mjs` | Se reescribe, no se retira |
| `W/workspace/study-folder-options.tsx` | Pasa al menú «⋯» | `study-workspace.tsx:13` | Media |
| `W/folders/study-folder-collection.tsx`: pestañas, filtros, «Seguí donde quedaste» | Secciones de la maqueta | `W/ui/study-wizard.tsx:3`; `tests/study-ui-audit-regressions.test.mjs`, `tests/study-workbench-ui.test.mjs`, `tests/study-collection-progress.test.mjs` | Reescritura parcial |
| `apps/shared-ui/FoxyChatLayout.tsx`: `aside`, `asideMini`, bandeja `creations` | Si Foxy docente también deja de usarlos | 10+ consumidores (Foxy y Estudio; ver la sección 6) | Baja: compartido |
| `W/styles/parity-study-exact.css` (424 líneas), `expedition-desk.css` (117), `expedition-collection.css` (55), `expedition-practice.css` (87), `ui/study.module.css` (184) | Estilos de riel, dock y colección | Globales por `apps/web/src/application/shell/styles/product.css`; `tests/expedition-desk.test.mjs`; prefijos `parity-ai-*` y `parity-foxy-*` compartidos con Foxy (`parity-ai-fidelity.css` cita a `study-workspace`) | Baja: hay que medir regla por regla |
| `docs/design/current/vigente-{mi-estudio,chat-estudio,crear-carpeta,origen-carpeta,herramientas,practica,resultado-practica,repaso}-estudiante-*.png` y sus entradas en `catalog.json` | Capturas del diseño vigente | `docs/design/current/catalog.json` tiene parser y prueba activos (AGENTS.md) | Se reemplazan, no se borran sin actualizar el catálogo |
| `docs/engineering/study/README.md:167-180` (dock, riel, «Contexto de tu carpeta») | Describe la UI actual | — | Se actualiza |
| Pruebas `tests/study-*` de texto de fuente (`study-ui-audit-regressions`, `study-workbench-ui`, `study-tool-drafts-ui`, `study-exact-generation-ui`, `study-exact-persistence-ui`, `frontend-study-cases`, `ux-chat-polish`) | Afirman sobre el código de los componentes | `scripts/complete-suite-inventory.json` (todas listadas) | Se reescriben, no quedan huérfanas |
| Imágenes de `apps/web/public` | No encontré imágenes exclusivas del dominio (`public/folders/*` es de las pestañas de carpeta del shell, `application/shell/styles/folders-tabs.css`) | — | — |

**Tablas de Prisma que dejarían de usarse:** ninguna. Todas siguen en uso con la maqueta:
- `study_folders` (con `linked_classroom_id`);
- `study_progress_shares`;
- `study_shared_strategies`, que la maqueta muestra del lado docente;
- `study_image_assets`;
- `study_folder_uploads`;
- `study_review_sessions`;
- `study_ai_dispatches`;
- `study_plan_versions`, que pertenece al aula.

Referencias: `prisma/schema.prisma:432-446` y `:1552-1687`. Ninguna se propone para borrar.

---

## 5. Decisiones abiertas

### 5.1 Contradicciones con reglas aprobadas (criticidad: privacidad de menores)

1. **Compartir activado por defecto.**
   - Maqueta: `compartir: true` (`M/js/asistente.js:24`).
   - Propuesta aprobada: «**Por defecto no se comparte.** El estudiante tiene que activarlo» (`docs/product/foxy-estudio-herramientas-propuesta.md:253`); también `docs/engineering/study/README.md:115` y el código (`study-folder-wizard.tsx:60`).
   - Mi recomendación: conservar el desactivado, que es la regla aprobada.
2. **«Mis conversaciones con Foxy» como opción para compartir.**
   - Maqueta: casilla en el diálogo (`M/js/estudio.js:162`).
   - Propuesta: «No se comparte nunca: chats; respuestas escritas…» (`propuesta.md:244-248`). Consentimiento: «Tus chats… no se comparten nunca» (`C/domain/study/progress-sharing.ts:21`).
   - La maqueta también se contradice a sí misma: `asistente.js:72` pone los chats en «Queda privado».
3. **Granularidad de lo compartido.**
   - Maqueta: tres casillas (temas, resultados de prácticas y simulacros, conversaciones).
   - Producto: un solo consentimiento versionado (`study-sharing-v1`) que comparte estados, tipos de error y cantidad y fecha de prácticas. PUT sin otros campos (`progress-sharing.ts:30-38`). «Resultados de mis prácticas» no coincide con lo que se comparte: el producto comparte estados, no notas.
   - Cambiar el texto obliga a subir la versión del consentimiento.
4. **El diálogo «Compartir tu estudio» de la carpeta no pide «Tengo 13 años o más».**
   - Maqueta: `estudio.js:161-167`.
   - Producto: la API exige `ageConfirmed:true` (`docs/engineering/study/README.md:131`) y D5.2a (`propuesta.md:289`).
   - El «Deshacer» del aviso (`estudio.js:167`) reactivaría el permiso sin consentimiento explícito.
5. **«Foxy trabajó en N pasos / Ver cómo lo pensó».**
   - Maqueta: pasos inventados (`M/js/chat.js:19`, `:27-39`; `estudio.js:85-117`).
   - Especificación: «Las tarjetas no exponen claves de corrección ni inventan respuestas o etapas de procesamiento» (`docs/foxmind-v1-functional-spec.md:177`).
   - Hoy la app distingue envío, cola y procesamiento reales (spec:139).
6. **Herramientas sin materiales.**
   - Maqueta: funcionan sin materiales (`estudio.js:85`).
   - Producto: «Las herramientas que se fundamentan en materiales (todas salvo imagen, plan y repaso) no se envían si la carpeta y la conversación no tienen fuentes legibles» (`docs/engineering/study/README.md:175`; `study-workspace.tsx:344`).
7. **Recomendación de temas sin practicar y mención de una evaluación del aula.**
   - Maqueta: `estudio.js:26-34`.
   - D2: «Foxy puede sugerir temas **débiles**» (`propuesta.md:225`, `:195`).
   - Recomendar «el próximo sin practicar» amplía D2. La fecha de evaluación del aula no está en el dominio de estudio.
8. **Practicar «toda la carpeta» sin temas.**
   - Maqueta: `estudio.js:66`, `:146`.
   - Web: «Elegí al menos un tema… para practicar» (`W/model/study-transitions.ts:54-57`).
   - No confirmé si la API lo rechaza.

### 5.2 Lo que el producto hace y la maqueta no muestra (no se retira sin decisión)

- **Archivar y reactivar**, y la pestaña Archivadas. Hoy: `study-folder-options.tsx:37-39`, comandos `ARCHIVE` y `REACTIVATE`, y la consulta de carpetas archivadas (spec:173). La maqueta no tiene archivo ni lugar para listarlas.
- **Búsqueda y filtros** de la colección (`study-folder-collection.tsx`).
- **Varias conversaciones** con búsqueda y renombre (spec:175, renombrar). La maqueta sólo ofrece «Nueva conversación», que vacía el hilo, y un Historial de actividades.
- **«Volver a preparar»** desde Creaciones (spec:135).
- **Adjuntos por conversación** con «Guardar también en esta carpeta» (spec:73). La maqueta no tiene clip en el redactor.
- **Detener** una generación y la **vista parcial** en vivo (spec:139). No están en la maqueta.
- **Cambiar el aula vinculada** de una carpeta activa (`StudyContext`; spec:173, «Cambiar el vínculo conserva…»).
- **Biblioteca completa**: pestaña Plan de estudio con el documento, vista previa DOCX, edición de título y temas de un material, «Quitar material» con confirmación (spec:77, :179). El panel de la maqueta sólo lista, descarga y suma.
- **«Qué me está costando»** y el circuito de recuperación de 4 pasos (F2). No están en la maqueta.
- **Los 5 estados del Mapa de temas** frente a los 3 de la maqueta. Las etiquetas «Lo tenés», «Para repasar» y «Te está costando» son además las que ve el docente (`progress-sharing.ts:17`, `:43`).
- **Próximo repaso** en el riel y en las tarjetas.
- **Estrategia compartida**: escribir, publicar y retirar (`StudySharedStrategyDialog`; features-by-role:28). La maqueta la nombra en el asistente y la muestra del lado docente, pero no ofrece dónde escribirla.
- **Práctica**: justificación en Verdadero o falso, «No estoy seguro» como marca sobre una respuesta (no como saltear), intentos, revisión antes de entregar, QUIZ dentro del chat y simulacro en pantalla de foco (docs/engineering/study/README.md:143).
- **Plan de repaso**: editar actividades, avisos por sesión (sin aviso, al comenzar, 15 min, 1 h o 1 día), elegir qué sesiones van a Agenda, coincidencias con la Agenda (spec:145). La maqueta suma todo de una vez.
- **«Crear una imagen» oculta** si el proveedor no está habilitado (`study-tool-catalog.ts:33`; features-by-role:10, «cuando el proveedor está habilitado»).

### 5.3 Lo que la maqueta muestra y el producto no puede dar hoy

- El interruptor y la etiqueta de compartido **en la lista**. Hace falta el campo de la sección 3.
- Historial agrupado por día: faltan fechas en el estado (sección 3).
- «Cómo te lo explico» en Entender.
- Tema en Imagen.
- Citas con página y extracto.
- «Guardar como apunte» desde una explicación.
- «Deshacer» al descartar un borrador.
- Análisis del programa en segundo plano con aviso.
- «Editar temas» y «Cambiar portada»: la API lo admite con PATCH, falta la UI, y hay riesgo de evidencia huérfana al quitar temas.
- Saldo mensual en porcentaje (dominio de cuota).
- Ventana de práctica para QUIZ, EXERCISE y MOCK_EXAM e informe como tarjeta del chat: es sólo trabajo de UI.

### 5.4 Lugares con más de una forma razonable

- **«Estudiar esta aula» en el resumen.** Opción A: crear el borrador e importar al tocar. Opción B: lectura previa del plan del aula (sección 3).
- **Historial.** Opción A: una lista única por día (maqueta) que incluya las conversaciones como entradas. Opción B: Historial por día más conversaciones como subsección.
- **Entrada «Estudiar esta aula».** Hoy está en la pestaña Plan del aula (`apps/web/src/features/curriculum/plan/Plan.tsx:40`). La maqueta la mueve a la cabecera del aula (`M/js/aula.js:33`), que es el dominio Aula, además de la lista en Mi estudio.
- **URL.** La maqueta usa `#/estudio` y `#/carpeta/<id>`. La app usa `/carpetas-de-estudio[/<id>]`, que figura en la API (`runtime.ts:47`), en los enlaces de Agenda (`shared/study-review-link.ts:2`) y en la navegación (`account-navbar.tsx:54`, `destinations.ts:25`, `ClassroomsApp.tsx:207`, `Home.tsx:239`). Recomiendo conservar las rutas actuales.

---

## 6. Riesgos para el corte

**Componentes compartidos con otros dominios** [leído por grep]:
- `apps/shared-ui/FoxyChatLayout.tsx`, que exporta `FoxyChatLayout`, `ChatByline` y `FoxyDialog`. Lo usan:
  - Foxy docente (`features/foxy/*`, `application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx`);
  - `ClassroomWizard.tsx`, `ActivityGeneration.tsx` y `PlanExtraction.tsx`.
- `apps/shared-ui/academic-plan.tsx` (`WizardPlanSource`, `WizardCurriculum`): lo comparten el asistente de aula y el de carpeta. El «asistente único» de la maqueta (REQ-002) obliga a unificar `ClassroomWizard` y `StudyWizard`, o su presentación. Es una dependencia de orden con el dominio Aulas.
- `apps/shared-ui/ChatAttachmentControls`, `use-chat-follow`, `creation-presentation`, `markdown`, `document-downloads`, y `apps/web/src/shared/{chat-attachments,use-chat-attachments,chat-timing}`.
- `C/domain/foxy/diagram-catalog.ts`, que usa el dock (`study-tool-dock.tsx:6`): esquemas.
- `C/domain/study/progress-sharing.ts`, que alimenta el semáforo y la ficha docente (dominio Progreso y Aula).

**Duplicación del chat con `features/foxy` (punto h):**

| Estudio | Foxy | Estado |
|---|---|---|
| `study-rename-dialog.tsx` (53 líneas) | `foxy-rename-dialog.tsx` (33) | **Duplicado [leído]** (diff): mismo propósito, APIs distintas (`Dialog` frente a `FoxyDialog`; controlado frente a `onSave` asíncrono) |
| `study-chat-composer.tsx` (129) | `foxy-composer.tsx` (91, `renderFoxyComposer`) | Paralelos [leído por firma]: los dos usan `ChatAttachmentButton` y un modo herramienta |
| `study-message-list.tsx` (128) | `foxy-transcript.tsx` (112) | Paralelos [leído por firma e imports] |
| `study-chat-progress.tsx` (114) | `foxy-wait.tsx` (40) | Paralelos [inferido]: espera, Detener, parcial |
| `study-chat-welcome.tsx` (70) | `foxy-welcome.tsx` (49) | Paralelos [leído por firma] |
| `study-history-panel.tsx` (76) | Historial de `foxy-workspace.tsx` | [inferido] |
| `study-tools-panel.tsx` y `study-tool-dock.tsx` | `foxy-tool-dialog.tsx` (ventana) y `foxy-tool-groups.ts` | La maqueta usa **un solo motor de ventanas** para los dos (`M/js/chat.js:74-116`; work-log:448). Conviene unificar en una ventana compartida |
| `study-sources-dialog.tsx` (31) | `foxy-source-report.tsx` (35) | [inferido] |
| `study-creations-panel.tsx` | `foxy-creation-panel.tsx` y `foxy-collection-panel.tsx` | [inferido] |

Ya están compartidos: `FoxyChatLayout`, `ChatByline`, `FoxyDialog`, adjuntos, seguimiento de mensajes, `creation-presentation`.

**Dependencias de orden:**
1. Decidir la sección 5.1. Los temas de privacidad bloquean el texto del asistente y del diálogo de compartir.
2. Una **ventana de herramienta compartida** con Foxy docente (otro relevador): antes o junto con la carpeta.
3. Campos de API (compartido en la lista, aulas con portada y temas, fechas del historial). Pueden ir antes que la UI y son compatibles hacia atrás.
4. La colección y el asistente dependen del asistente único con Aulas.
5. La carpeta por dentro (panel de temas, Historial, práctica en ventana e informe en el chat).

**Tamaño estimado** [inferido]:

| Superficie | Tamaño hoy | Alcance probable del cambio |
|---|---|---|
| `W/` | 101 archivos, unas 9.460 líneas | Se tocan unas 3.000–4.000 líneas: `study-workspace.tsx` (750), riel, dock, opciones, contexto, colección (253), asistente (473 + `wizard/*`, unas 520), bienvenida, panel de creaciones e historial, vista de práctica y su informe (unas 900), y los estilos de estudio (unas 870) |
| `A/` | 86 archivos, unas 5.500 líneas | Cambios chicos: resumen de la lista (`state.ts`, `service.ts:151-159`, `linkedClassrooms`), fechas en el estado v1 y `publicState`, y campos opcionales de `GENERATE` si se aprueban |

Por la regla de unas 400 líneas por corte, hace falta repartir el trabajo en **6 a 9 cortes**.

**Pruebas que cubren el dominio** (todas en `scripts/complete-suite-inventory.json`):
- **Web y UI:**
  - `tests/study-ui-audit-regressions.test.mjs`, `study-workbench-ui`, `study-tool-drafts-ui`;
  - `study-exact-generation-ui`, `study-exact-generation-hook`, `study-exact-generation-model`;
  - `study-exact-persistence-ui`, `study-exact-persistence`, `study-exact-creation-entry`;
  - `study-exact-practice`, `study-exact-repaso`, `study-practice-report`, `study-topic-map`;
  - `study-collection-progress`, `study-folder-progress`, `study-folder-sharing-wizard`;
  - `frontend-study-cases`, `frontend-study-context`, `frontend-study-step-views`, `frontend-study-workspace-views`;
  - `study-feature`, `ux-chat-polish`, `foxy-chat-layout-tools-rail`, `expedition-desk`, `foxy-diagram-catalog`, `foxy-study-demand-panels`;
  - en `W/`: `api/study-client.test.mjs`, `model/study-{discovery,file-policy,payload,sequence}.test.mjs`, `practice/presentation/study-practice-results.test.mjs`.
- **API y base:**
  - `tests/study-runtime`, `study-ai-execution`, `study-chat-preview`;
  - `study-image-database`, `study-linked-classroom-database`, `study-progress-sharing`;
  - `study-shared-strategy-db`, `study-shared-strategy-policy`, `study-source-concurrency-database`;
  - `study-upload-deadline`, `study-proxy-upload-streaming`;
  - `ai-study-profile-database`, `ai-study-reservation-database`, `account-erasure-database`;
  - `teacher-support-shared-study`, `teacher-support-sharing-flow`, `api-error-characterization`.
- **Pruebas propias de `A/`:**
  - `folders/infrastructure/tests/*` (8 archivos);
  - `folders/presentation/uploads/upload-ordering`;
  - `generation/application/{engine.test.ts, tests/*}`;
  - `generation/infrastructure/providers/study-response-schema`;
  - `reviews/infrastructure/tests/*` (3);
  - `sources/infrastructure/uploads/upload-policy`.

Muchas pruebas de UI afirman sobre el texto del código fuente: el corte las reescribe junto con los componentes.

**Límites de este relevamiento:**
- No abrí en detalle los servicios internos de la API: `generation/*` salvo `study-generation.ts`, `practices/*`, `reviews/*`, `sharing/*`, `strategies/*` y `sources/*`. Las reglas que les atribuyo sin cita de línea son [inferido].
- No verifiqué si la API acepta `topicIds` vacío en QUIZ.
- No releí `esquemas.js` ni `docs.js`, que son de otro relevador.
- No levanté la app.
- `M/css/flujos.css` sólo lo recorrí por clases `.cp-*` y `@media`: tiene media queries de 420 a 1080 px.
