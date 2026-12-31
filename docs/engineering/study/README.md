# Estudio privado del estudiante

El [diagrama de estudio privado](../../diagramas/estudio.html) sigue las fuentes autorizadas, el trabajo en la carpeta y la confirmación del repaso en Agenda.

Mi Estudio ofrece carpetas privadas para estudiantes verificados. El [diseño inicial](../../product/study-folders-proposal.md) y su [recibo](../../verification/study-folders.json) documentan el primer corte. La [especificación vigente](../../foxmind-v1-functional-spec.md) y esta guía incluyen las ampliaciones posteriores.

## Crear y estudiar

Preparar un apunte usa las fuentes de la carpeta para organizar la relación entre conceptos, conservar vocabulario, unidades y excepciones y, si se pidió repasar, proponer una consigna breve de recuperación. Al resumir distingue hechos e interpretaciones de la fuente y escribe las expresiones matemáticas en texto simple. Desde un apunte privado se pueden editar título y contenido, guardar los cambios y descargar la revisión guardada.

Desde `study-v6`, el apunte sigue el formato FoxMind (F0 de la [propuesta de herramientas](../../product/foxy-estudio-herramientas-propuesta.md)). El modelo devuelve en `document` una estructura de bloques tipados: párrafo, idea clave, definición, ejemplo, atención, conexión, comprobación, fuente y lista. Cada sección tiene título, bloques y notas al margen; el documento suma objetivos («Tu ruta»), preguntas para comprobar y fuentes. `parseFoxMindDocument` (`src/core/domain/documents/foxmind-document.ts`) valida la estructura: rechaza HTML, sintaxis Markdown de bloque dentro de los campos, caracteres de control y bloques desconocidos, y aplica límites de longitud. La API la guarda como Markdown canónico, con citas rotuladas como `> **Idea clave.** …`, así que el editor y el almacenamiento no cambian y no hay migración. La guía de redacción (`src/core/domain/documents/writing-guide.ts`) se aplica a ese documento. Un saludo, un anuncio, un cierre de relleno, un emoji, un título-rótulo, más de un término en negrita por párrafo, rayas encadenadas o una autorreferencia como IA rechazan la respuesta con `INVALID_STUDY_OUTPUT`, sin reintento automático. Una respuesta de NOTE sin `document` conserva el contrato Markdown anterior. Las explicaciones (EXPLANATION) siguen en Markdown.

**Conectar ideas** pide a Gemini un esquema estructurado con conceptos, flechas etiquetadas y la explicación particular de cada elemento. Desde el chat o Creaciones, **Explorar esquema** abre el recurso guardado. Al elegir un concepto o una flecha, el lector muestra su explicación. Si la generación incluye una consigna de repaso, la respuesta se revela a pedido. Las fuentes de carpeta referenciadas y vigentes se abren por los mismos accesos de Biblioteca. Los esquemas guardados con anterioridad conservan su lector textual.

Desde F4 (3 de diciembre de 2026), Conectar ideas ofrece **Tipo de esquema**: «Elegilo vos», mapa conceptual, árbol desplegable, proceso o ciclo, línea de tiempo, cuadro comparativo y causa y consecuencia. El comando `GENERATE` lleva `diagramType` sólo para `OUTLINE`; un tipo inválido se rechaza antes de reservar cuota. El pedido queda en la conversación, así que un reintento usa el mismo tipo. La respuesta es `foxy-diagram-v3` del tipo pedido, con las reglas del [catálogo de Foxy](../ai/foxy.md). Sin tipo pedido, un esquema v2 todavía se acepta. El lector dibuja el tipo y suma Explorar, «Ponete a prueba» y las descargas como imagen y PDF, como en Foxy; Presentar queda para el docente.

El chat adapta la intervención al pedido. Una duda conceptual recibe una explicación directa. Ante un intento, Foxy puede dar una pista gradual y retomar el razonamiento del alumno. Los ejercicios y quizzes piden aplicar el tema a un caso respaldado por las fuentes; el simulacro se prepara para resolución autónoma. La devolución de desarrollo parte de la respuesta entregada y sugiere una revisión concreta. Las instrucciones aprovechan únicamente la evidencia disponible en la carpeta.

La ejecución nueva usa instrucciones `study-v9` y respuesta `study-v1`. Desde `study-v9` se pide citar cada material una sola vez; si el modelo repite uno autorizado, queda la primera cita con pasaje comprobado. El chat puede usar un modelo distinto del de las creaciones ([perfiles](../ai/README.md#modelo-de-cada-tarea)). Analizar un programa conserva la jerarquía y el orden presentes en el archivo. El repaso usa su propio planificador determinista. Al iniciar, la política actualiza el perfil activo y conserva el histórico. Si una solicitud preparada con V8 recibe un perfil anterior en admisión, falla antes de contactar al proveedor.

### Práctica con tipos de pregunta y corrección por niveles (F1)

Desde `study-v7`, QUIZ, EXERCISE y MOCK_EXAM aceptan en `GENERATE` tres campos de configuración:

- `questionTypes`: uno o más de `SINGLE`, `MULTIPLE`, `TRUE_FALSE`, `DEVELOPMENT_SHORT` y `DEVELOPMENT_LONG`. El modelo usa sólo esos tipos y una respuesta con otro tipo se rechaza.
- `correctionMode`: `IMMEDIATE` corrige pregunta por pregunta con `CONFIRM_PRACTICE_ANSWER` y `END` corrige al finalizar. QUIZ corrige al momento por defecto, y el simulacro corrige siempre al final.
- `difficulty`: además de las anteriores admite `ADAPTIVE`, que ajusta la dificultad de cada tema según la evidencia de la carpeta. Sólo vale para prácticas.

La carpeta recuerda los tipos y el modo como preferencias. Cada práctica guarda su `settings`, que heredan los intentos nuevos. Las prácticas anteriores conservan la regla por tipo: sólo QUIZ confirma al momento.

Reglas de los tipos:

- Verdadero o falso usa siempre las opciones `true` (Verdadero) y `false` (Falso), en ese orden.
- El desarrollo trae `length` (`SHORT` o `LONG`) y `criteria` de corrección. Los criterios se muestran recién al finalizar el intento.
- En `SAVE_ANSWERS`, cada respuesta puede sumar `justification` (sólo en verdadero o falso, hasta 5000 caracteres) y `unsure: true` («no estoy seguro»). Se guardan como `justifications` y `unsureQuestionIds` y no cambian el puntaje.

La devolución de desarrollo (`study_feedback`) recibe cada pregunta con su identificador, extensión y criterios. También recibe las justificaciones de verdadero o falso. Devuelve `evaluations`, una por pregunta, con estos campos:

- `level`: `ACHIEVED` (Logrado), `PARTIAL` (Parcial) o `REVIEW` (Para revisar). Nunca es una nota (D4).
- `errorType`: `CONCEPT`, `PROCEDURE`, `PROMPT_READING`, `VOCABULARY` o `INCOMPLETE`. Vale null sólo si el nivel es Logrado.
- `strengths` (qué estuvo bien), `missing` (qué faltó) y `nextTime` (cómo encararlo la próxima vez).
- `sourceRef` y `sourceQuote`: una fuente de esa misma pregunta y el pasaje breve que lo resuelve.

Una devolución sin `evaluations` conserva el texto de siempre. No hace falta migración: todo vive en `study_folders.state`.

`SAVE_ANSWERS` también acepta las marcas en el primer nivel, junto a respuestas en forma de objeto: `justifications` (identificador → texto) y `unsureQuestionIds`. La web usa esa forma.

En la interfaz, la ventana de la herramienta elige tipos, dificultad (Según cómo te va, Inicial, Intermedia o Desafiante), cantidad (5, 10, 15 o 20) y corrección (después de cada una o al terminar). Hace falta al menos un tipo. Al resolver, verdadero o falso pide justificar y cada pregunta ofrece «No estoy seguro». El informe muestra, por pregunta de desarrollo, el nivel, el tipo de error, lo que estuvo bien, lo que faltó, la cita de la fuente y cómo encararlo la próxima vez.

Al finalizar, la pantalla muestra el **informe de la práctica**. Se arma en la web, sin llamar a la IA, con el resultado de las preguntas cerradas, los niveles de la devolución y las marcas de duda. Incluye:

- el resultado por tema;
- los errores agrupados por tipo;
- las preguntas para volver a mirar, con su explicación;
- dónde el estudiante acertó o falló marcando «no estoy seguro».

Un desarrollo sin devolución cuenta como «sin devolución», no como logrado ni como fallado. El informe se descarga en PDF o Word con la plantilla FoxMind.

El informe ofrece tres acciones, y ninguna genera por sí sola:

- **Repasar este tema** abre *Entender un tema* con ese tema.
- **Practicar lo que falló** abre *Practicar* con los temas fallados, incluidos los desarrollos parciales o para revisar, y con la misma configuración.
- **Organizar mi repaso** abre el plan de repaso con esos temas.

Los temas que ya no están en la carpeta se descartan.

### Mapa de temas y «Qué me está costando» (F2)

El riel muestra, junto al medidor de dominio, el estado de cada tema. El estado se calcula en `src/core/domain/study/topic-map.ts`, sin IA, con la evidencia de la propia carpeta:

- los resultados de las prácticas finalizadas;
- los niveles de la devolución de desarrollo (Logrado 1, Parcial 0,5, Para revisar 0);
- las marcas «no estoy seguro»: un acierto con duda vale 0,75;
- la fecha de cierre de cada práctica.

No compara con otros estudiantes. Un desarrollo sin devolución no cuenta.

| Estado | Regla |
|---|---|
| Sin practicar | Ninguna pregunta del tema tiene resultado. |
| Te está costando | Dos o más prácticas con promedio del tema menor a 0,5, y la última sigue por debajo de 0,8. |
| Lo tenés | Al menos tres preguntas en total, promedio de 0,8 o más en las dos últimas prácticas y la última hace 21 días o menos. |
| Para repasar | Cumple lo anterior, pero la última práctica es de hace más de 21 días o no tiene fecha. |
| En camino | Cualquier otro caso con evidencia. |

«Qué me está costando» muestra hasta tres temas en «Te está costando». Primero van los que tienen más prácticas flojas y, entre iguales, el de peor última práctica. Cada uno trae:

- el patrón en palabras: en cuántas prácticas se repitió, el tipo de pregunta más frecuente y el tipo de error que más se repite;
- las tres preguntas más recientes que lo muestran.

El circuito de recuperación abre *Entender un tema*, *Crear ejercicios*, *Practicar* o el plan de repaso con ese tema, sin generar hasta que el estudiante confirma. Un tema que vuelve a «Lo tenés» desde «Te está costando» se celebra durante siete días.

El mapa también calcula, para cada tema que cuesta, desde cuándo sigue así y si persiste siete días o más. Esos dos datos los usa la regla del semáforo de D5.1.

Al abrir la carpeta, la bienvenida del chat puede mostrar una sugerencia de Foxy (D2) en una banda, con el tema como título. Se arma sin IA con `studySuggestedTopic`:

- Si hay un tema que cuesta: «La última vez te costó», el tema y una frase que termina en «¿Arrancamos por ahí?». Aceptarla abre *Entender un tema* con ese tema.
- Si no, el tema para repasar que lleva más tiempo sin práctica: «Te conviene seguir por», el tema y «Hace un tiempo que no lo repasás. ¿Lo comprobamos con unas preguntas?». Aceptarla abre *Practicar*.

**Ahora no** la oculta hasta que se vuelve a abrir la carpeta.

**Repaso priorizado.** `PLAN_EXAM` y la generación de `REVIEW_PLAN` reparten las sesiones en este orden, y entre temas del mismo estado conservan el orden del plan:

1. los temas que cuestan;
2. los que hay que repasar;
3. los que van en camino;
4. los que no se practicaron;
5. al final, los logrados.

Con más temas que sesiones, quedan afuera los logrados.

### Compartir el estudio con el docente (D5)

Al crear una carpeta vinculada a un aula sin archivar, el paso **Todo listo** pregunta si quiere compartir su estudio con el docente:
- explica qué se comparte y qué queda privado;
- la opción viene desmarcada;
- al marcarla, pide «Tengo 13 años o más».

Sin esa declaración no se crea la carpeta. El permiso se guarda después de activar la carpeta. Si ese pedido falla, el asistente queda abierto con el aviso. Al reintentar, sólo se repite el permiso, o se puede desmarcar la opción y terminar.

Después, en una carpeta activa vinculada a un aula, **Opciones → Compartir mi estudio con el docente** abre el consentimiento:
- qué se comparte: el estado de cada tema, los tipos de error por tema, cuántas prácticas y cuándo fue la última;
- qué queda privado: chats, respuestas, archivos, imágenes y creaciones;
- con quién, para qué y cómo puede cambiar el semáforo;
- la casilla «Tengo 13 años o más».

Por defecto no se comparte. Cuando ya se comparte, el diálogo muestra desde cuándo y ofrece **Dejar de compartir**, con confirmación.

«Qué me está costando» lo recuerda una vez, si la carpeta todavía no comparte. El aviso queda descartado en ese dispositivo (`localStorage`).

- **API.** `GET`, `PUT` y `DELETE /study-folders/{id}/progress-sharing`. `PUT` exige `ageConfirmed: true`, la versión vigente del texto (`study-sharing-v1`) y el aula vinculada, sin otros campos.
- **Listado.** Cada carpeta de `GET /study-folders` trae `progressShared`: verdadero cuando el permiso vale hoy, con la misma regla que usa el docente (carpeta activa y vinculada, aula sin archivar y membresía vigente). La colección lo muestra como «Compartida con tu docente» o «Sólo vos». Se calcula con una sola consulta para toda la colección.
- **Aulas del listado.** Cada aula de `classrooms[]` en `GET /study-folders` trae `subject`, `bannerKey` (la portada del aula) y `topicCount` (temas del plan, cuente o no su estado). La colección los usa en «Aulas que todavía no estudiás acá». Son opcionales en la web: una respuesta anterior sin ellos se muestra sin materia ni cantidad.
- **Vista previa del plan de un aula (ES-11).** `GET /study-folders/classroom-plans/<aulaId>` devuelve el aula (`id`, `name`, `subject`, `bannerKey`) y sus unidades con temas, en el orden del plan. Sólo lee: no crea la carpeta ni bloquea el aula, y la carpeta se crea recién al confirmar con el importador de siempre (`IMPORT_CLASSROOM_PLAN`, que sí bloquea para leer una revisión estable). Fuera de una membresía vigente responde `FORBIDDEN`; un identificador que no es UUID, `INVALID_INPUT`. El proxy web sólo deja pasar `GET`.
- **Asistente con el rediseño (11e).** El asistente de carpetas usa las clases `fmr-asist` del asistente de aulas y el riel compartido `RielAsistente` de `apps/shared-ui/rediseno/`, con los textos de la carpeta. La pantalla lo dibuja dentro de un `.fmr`, sobre la colección y al retomar un borrador. Con `fromPreview`, al abrir crea el borrador con los datos del aula, corre `IMPORT_CLASSROOM_PLAN` y salta a la revisión; sin materia en el aula no salta. La entrada desde el aula (`?crear=1&aula=`) no cambia.
- **Análisis en segundo plano (11e.2, ES-10).** `folders/analisis-en-curso.ts` sigue, mientras la página está abierta, el `GENERATE` del plan de cada borrador (`analizando`, `listo`, `fallo`). Al terminar, el asistente guarda `wizardStep: 2`. «Seguir en Mi estudio» cierra el asistente sin cortar la petición; la colección muestra el estado en el renglón del borrador y desactiva «Retomar» mientras analiza, y la pantalla recarga la colección cuando termina. No es una cola del servidor: si se cierra la pestaña, el servidor termina igual y el borrador queda en el paso guardado.
- **Fechas de turnos y creaciones (11f).** Cada turno y cada creación nuevos guardan `createdAt` (ISO, del reloj del servidor con `studyStamp`) dentro del estado de la carpeta, sin migrar tablas. `GET /study-folders/<id>` los devuelve tal cual; los anteriores al corte 11 no lo tienen y la web lo declara opcional.
- **La carpeta con el chat común (11g).** `/carpetas-de-estudio/[id]` entra al menú del rediseño. `StudyWorkspace` usa `ChatCascara`, `ContextoChat`, `BarraChat` y `RedactorChat` de `apps/shared-ui/rediseno/`. Las piezas propias van en `workspace/study-carpeta.tsx` (grupos de herramientas, «Compartida o Sólo vos», «Temas n/m» y la sugerencia de D2), `workspace/study-historial.tsx` (Historial con `PanelHistorial`) y `conversations/presentation/study-hilo.tsx` (bienvenida y mensajes). «Temas» cuenta los temas con respuestas corregidas con `studyTopicMastery`, la misma regla de la tarjeta de la colección. El riel deja de ocupar una columna: se abre desde el contexto, dentro de `StudyContextDialog`. el formulario de una herramienta pasó a la ventana en 11i. La pantalla lee el saldo con `useSaldoCompartido` y le pasa `compartida` desde el `progressShared` del listado.
- **«Cómo te lo explico» y tema en Imagen (11h, ES-9).** Contrato de `GENERATE`: `explanationStyle` para EXPLANATION y un tema opcional para IMAGE (detalle en la sección de imágenes). El cliente los manda desde `studyGenerationData` (`explanationStyle`, `imageTopicId`); los controles se suman en la ventana de herramienta (11i).
- **Herramientas con el diseño de Foxy (29 de diciembre de 2026).** Reemplaza la ventana de 11i. Las piezas comunes con Foxy docente (marco, partes, campos, dibujos, hoja, menú y bienvenida) están en `apps/shared-ui/rediseno/herramientas/`; lo propio, en `tools/`:
  - `study-ventanas.ts` define las siete ventanas: sus partes y campos, con qué empiezan, qué falta (`faltasEstudio`) y cómo sale el pedido (`pedidoEstudio`, sobre `studyGenerationData`). «Organizar mi repaso» conserva su planificador.
  - `study-fuentes.ts` elige los materiales: los del tema, los de toda la carpeta y los adjuntos de la conversación, con lo que se sumó o se sacó a mano. Los elegidos viajan en `sourceIds`, con el tope de 20 de la API.
  - `src/core/domain/study/study-tool-lines.ts` escribe y lee la última línea del pedido («Cómo tiene que quedar: …»), donde van las opciones que el contrato no guarda aparte: cómo viene con el tema, el largo y el contenido del apunte, y el estilo de la imagen. `studyRequestBrief` la saca de lo que se muestra y del nombre de la conversación y de la imagen, también en la API. No hay campos nuevos ni migración, y un pedido anterior usa las opciones de siempre.
  - `use-study-ventana.ts` recuerda lo de cada herramienta mientras la carpeta está abierta. Un pedido que falla conserva lo escrito en su herramienta; uno que sale bien vacía la nota.
  - `study-ajustes.ts` arma los ajustes rápidos: el mismo pedido, con sus temas y materiales, y un solo cambio.
- **Íconos, temas y campos (22 de diciembre de 2026).** Cada herramienta muestra su ícono y su color en el menú y en la bienvenida. Los temas se eligen con `ListaTemas`, agrupados por unidad (`tools/temas-carpeta.ts`), también en «Organizar mi repaso». Los campos de varias líneas crecen con lo escrito (`field-sizing: content`); un navegador que no lo admite conserva la manija.
- **Resolver y ver el informe (11j; rediseñado el 29 de diciembre de 2026).** Todo está en `practice/presentation/`:
  - `TarjetaPractica` sigue al último intento de la familia (`practiceAttemptFamily`). Antes de terminar muestra la hoja (`HojaDePractica`) con «Empezar» o «Seguir»; al terminar, el informe.
  - `StudyPracticeView` ocupa la pantalla con la capa de las herramientas: una pregunta por vez y la misma hoja al lado, que se llena y sirve para moverse. Conserva `SAVE_ANSWERS`, `CONFIRM_PRACTICE_ANSWER`, `FINALIZE_PRACTICE` y `RETRY_FEEDBACK`, en ese orden. No deja terminar con preguntas sin responder, así que `FINALIZE_PRACTICE` va siempre con `confirmedEmpty: false`.
  - `InformePractica` arma el informe sin IA con `buildPracticeReport`. «Cómo quedó cada tema» compara el estado de la carpeta antes y después de ese intento (`cambiosDeTemas`). No habla de nota (D2).
  - Sus acciones son «Practicar lo que falló», «Repasar este tema», «Organizar mi repaso» y «Volver a responder», además de la descarga. Las tres primeras usan `studyPracticeNextSteps`.
- **Página y extracto en las fuentes (11k).** Contrato: en las respuestas del chat, la explicación, el apunte y el esquema, cada fuente de `sourceRefs` puede sumar `locator` (página o sección, hasta 80 caracteres) y `quote` (pasaje exacto, hasta 300). Funciona así:
  - El esquema (`studySchemaFor`) los pide sólo en esas acciones. Las fuentes de cada pregunta y las prácticas no cambian. La instrucción `studyCitationGuidance` pide dejarlos vacíos antes que inventarlos.
  - `citedReferences` (`generation/application/study-citations.ts`) valida como el extracto de Foxy (9e): el pasaje de un material de texto se conserva sólo si aparece en lo que Foxy leyó, sin distinguir mayúsculas ni espacios. El de un PDF se guarda como llegó. Un dato inválido se descarta sin rechazar la respuesta.
  - Se guardan en el turno de Foxy y en la creación. El mensaje del estudiante conserva sólo qué fuentes se usaron. El historial que vuelve al modelo lleva sólo `id` y `version`.
  - No hay migración: los turnos anteriores siguen sin estos campos.
  - La ventana «Fuentes consultadas» muestra la página y el pasaje; «Se apoyó en» llega en 11m.
- **Guardar como apunte (11l, ES-10).** Es el comando nuevo `SAVE_TURN_AS_NOTE {conversationId, turnId}`, en `conversations/application/commands.ts`, y no usa IA. Funciona así:
  - Se puede guardar una respuesta de Foxy con texto (el chat) o el turno de una explicación (`EXPLANATION`). Pasa a ser una creación `NOTE` editable, con las fuentes copiadas, incluso la página y el pasaje de 11k.
  - El título es el de la explicación. En el chat, es la primera línea con texto de la respuesta, sin marcas y de hasta 80 caracteres (`conversations/domain/turn-note.ts`).
  - La respuesta guarda `noteId`. Guardarla otra vez devuelve el mismo apunte, mientras exista.
  - Se rechazan con `INVALID_INPUT` el mensaje del estudiante, las prácticas y los planes. Un turno o una conversación ajenos se rechazan con `FORBIDDEN`. Con 500 creaciones y prácticas en la carpeta, el rechazo es `QUOTA_EXCEEDED`.
  - En una carpeta archivada o en borrador, se rechaza como el resto de los comandos.
  - El botón «Guardar como apunte» llega en 11m.
- **Acciones en el hilo y «Deshacer» (11m).** Sin cambiar el contrato:
  - `AccionesTurno` (`conversations/presentation/study-turn-actions.tsx`) va debajo de cada respuesta de Foxy. Si todas sus fuentes traen pasaje (11k), `citasTurno` las arma para `FuentesChat` del corte 8 («Se apoyó en», con el nombre exacto por versión y la página). Si falta alguno, queda el botón «Fuentes consultadas» con su diálogo.
  - «Guardar como apunte» se ofrece en las respuestas de texto y en las explicaciones (`turnoGuardable`, la misma regla que la API) y envía `SAVE_TURN_AS_NOTE` con la conversación actual. Con `noteId`, dice «Guardado como apunte». En una carpeta archivada no se ofrece.
  - Descartar un borrador en la colección ya no abre la confirmación: el borrador sale de la lista y `useAvisosSiHay` muestra «Descartamos «…»» con «Deshacer». El `DELETE` se envía cuando el aviso se cierra sin deshacer (`alCerrar`, nuevo en los avisos del rediseño) o al salir de Mi estudio. Si falla, el borrador vuelve con un aviso de error. Sin proveedor de avisos, la colección conserva la confirmación anterior.
- **Retiro de lo anterior (11n).** Se borraron el dock de herramientas (`study-tool-dock.tsx`), el panel de herramientas (`study-tools-panel.tsx`), la conversación y el redactor anteriores (`study-conversation.tsx`, `study-chat-composer.tsx`), los paneles de historial y de creaciones, la bienvenida anterior (`study-chat-welcome.tsx`) y el riel plegado (`StudyRailMini`), con sus estilos en las hojas globales. Funciona así:
  - El tipo de la sugerencia de D2 pasó a `study-carpeta.tsx`, junto a `SugerenciaEstudio`.
  - Se conservan `StudyRail`, que arma el panel de temas, y `StudyFolderOptions`, que lleva archivar, reactivar y eliminar (ES-7).
  - Las pruebas de lo retirado se quitaron. Lo que seguía vigente quedó en las pruebas de las piezas nuevas: la ventana, la tarjeta de práctica (11j) y la sugerencia de D2.
  - `study.module.css` conservaba reglas del chat anterior. Ya no la importaba nadie y se retiró en el corte 10 de la [revisión de fidelidad](../../verification/2026-12-18-rediseno-fidelidad.md).
- **Base.** `study_progress_shares` guarda una fila por carpeta, atada al período de inscripción vigente. Los disparadores la borran al salir del aula, al archivarla, o cuando la carpeta deja de estar activa o cambia de vínculo.
- **Lo que recibe el docente.** Se calcula en el momento con `sharedStudyProgress`, desde la carpeta y sólo con prácticas finalizadas. Ver [Progreso y semáforo](../grading/progress.md#semáforo-de-acompañamiento-docente) y la [política de privacidad](../../product/politica-de-privacidad.md).

El chat puede usar los resultados objetivos de las prácticas de la carpeta para orientar el apoyo. Desde `study-v8` (D2), cada tema de la evidencia trae su estado del Mapa de temas. Si un tema «te está costando» o «conviene repasarlo», Foxy puede sugerir retomarlo sin que el estudiante pregunte. Lo hace en una oración, una sola vez por conversación y como propuesta que se puede ignorar, nunca como nota, porcentaje, dominio ni diagnóstico. Antes de D2, el desempeño se mencionaba sólo si el estudiante lo preguntaba. Las prácticas usan esa evidencia para ajustar el foco. Los apuntes, esquemas y extracción del programa se preparan sin ese contexto de desempeño.

Foxy responde dudas puntuales y consejos con un párrafo corto o unas pocas viñetas por defecto. Podés pedir que amplíe una respuesta en el mismo chat. Los materiales, planes y consignas conservan el desarrollo que requiera el pedido. En las prácticas, la devolución orientativa prioriza aciertos, mejoras concretas y un próximo paso.

Rutas `/carpetas-de-estudio` y `/carpetas-de-estudio/[id]`, exclusivas de estudiantes verificados y del dueño. La colección (11d, `study-folder-collection.tsx` con `coleccion-estudio.ts`) se ordena en secciones: activas, «Carpetas a medio crear», «Aulas que todavía no estudiás acá» (aulas vigentes sin carpeta activa ni borrador vinculado) y archivadas, plegadas. La búsqueda por nombre o materia recorre las tres secciones de carpetas. Ya no hay filtros por año ni por vínculo. «Estudiar esta aula» abre `VistaPlanAula`, que lee `GET /study-folders/classroom-plans/<aulaId>` y, al confirmar, abre el asistente con esa aula. La colección vive en el menú del rediseño (`ArmazonRediseno`); el asistente y la carpeta siguen en una isla del tema anterior hasta 11e y 11g. Crear reúne nombre, materia, año, portada, fuente del plan, unidades, temas y revisión. Desde la pestaña Plan de un aula en la que el estudiante participa, **Crear carpeta de estudio** abre el asistente con esa aula seleccionada si sigue disponible en Mi estudio. La copia editable conserva su procedencia e IDs propios y permite activar la carpeta sin otro archivo. El borrador admite campos incompletos. Subir archivos deja el análisis como una acción explícita.

En un borrador, `IMPORT_CLASSROOM_PLAN` admite `classroomId` opcional como destino explícito. Cambiar de aula A a B por ese comando reemplaza en una sola transacción el vínculo, la procedencia y las unidades/temas con IDs privados nuevos. Revalida el acceso a B; si falla, conserva A completa y no avanza la revisión. Importar de nuevo el mismo origen con una solicitud nueva se rechaza para proteger las ediciones; repetir el requestId confirmado devuelve su recibo. Sin destino explícito usa el aula ya vinculada. No permite reemplazar un plan de carpeta activa/archivada ni modifica el comportamiento de PATCH genérico de vínculo. [Pruebas de reemplazo](../../../apps/api/src/modules/study/folders/infrastructure/tests/draft-plan-replacement.test.ts).

Chat, conversaciones, Herramientas/Creaciones y Materiales/Plan conservan el estilo Foxy. Los apuntes y esquemas textuales históricos conservan edición. El quiz abre dentro del chat de la carpeta con un acceso para volver a la conversación. Los ejercicios y simulacros abren en pantalla de foco. FoxMind corrige selección con la clave guardada y Gemini orienta las respuestas de desarrollo. Al confirmar una consigna de selección en un quiz, se fija esa respuesta y se abre su devolución. En simulacros y ejercicios, las claves se abren una vez finalizado el intento. Un fallo de la devolución de desarrollo permite reintentar.

En una carpeta activa, **Herramientas → Crear una imagen** envía la descripción de hasta 1.500 caracteres a Foxy cuando la generación de imágenes está habilitada. El chat conserva la solicitud y abre la imagen guardada. **Creaciones → Imágenes** permite buscar, abrir y descargar la misma imagen, incluso desde una carpeta archivada. La vista y la descarga verifican la sesión y el dueño de la carpeta. La descripción es la entrada principal; desde 11h se puede sumar un tema de la carpeta (ver abajo). Abrir y descargar recuperan el archivo guardado sin consumir IA.

Desde Creaciones se pueden leer apuntes y explicaciones y descargar su versión guardada en PDF o Word. El editor visual permite editar el título, los subtítulos, los párrafos, la negrita y el color. El PDF incluye la tipografía Nunito y permite sumar una ilustración generada en la carpeta. Un apunte en formato FoxMind (`isFoxMindMarkdown`) se lee con la hoja FoxMind: cabecera con materia y carpeta, ruta, secciones numeradas con notas al margen, bloques con ícono, color y etiqueta al costado, preguntas con «Ver respuesta» y fuentes (`apps/shared-ui/rediseno/lector-apunte.tsx`). Su PDF (`apps/shared-ui/foxmind-pdf.ts`) sigue la hoja de la maqueta del rediseño: franja con el color de la materia (`sheetSubjectInk` en `apps/shared-ui/subject-color.ts`: la portada del aula o de la carpeta, oscurecida hasta 4,5:1 contra el blanco; lo pone `SubjectColorProvider`), tipo y título en las hojas siguientes, pie con «Hoja n de N», bloques con la etiqueta al costado que no se parten entre hojas (opción `sideLabels`, sólo de la descarga del navegador: `foxy-pdf-v3` la dibuja arriba y no cambia; uno más largo que una hoja sigue con «sigue») y notas al margen junto al bloque que usa el término. Compone el texto con Nunito y Literata incrustadas, justificado, con sangría y división silábica en español. Su Word (`src/core/domain/documents/foxmind-docx.ts`) usa estilos propios, división automática, encabezado, pie con número de página y la marca de agua detrás del texto. En ese formato el selector de ilustración no se ofrece. Los apuntes anteriores conservan el lector y las descargas de siempre. Las explicaciones que incluyen una comprobación muestran la respuesta al elegir Ver respuesta. La búsqueda y los filtros por tipo permiten retomar cada recurso. Las tarjetas de práctica muestran tipo, número de intento y estado. El lector permite responder, revisar la devolución y alternar entre intentos completados de la misma práctica. Al reintentar se conservan las preguntas y los resultados previos.

Word conserva títulos, encabezados y listas editables. TXT presenta el contenido en texto legible. El lector y ambas descargas presentan expresiones matemáticas básicas con símbolos legibles. La edición conserva el contenido original y las expresiones complejas siguen disponibles como texto.

**Opciones de la carpeta** permite archivar, reactivar o eliminar una carpeta. Se puede abrir una carpeta archivada desde la colección para consultar su contenido o reactivarla. Quitar un material propio y eliminar una carpeta piden confirmación. Cancelar o Escape conserva la vista y el contenido. [Capturas de Estudio](../../design/current/README.md#foxy-mi-estudio-y-agenda) · [Pruebas de confirmación](../../work-log/2026-11-12-root-study-confirmations.md)

La devolución envía consignas y respuestas de desarrollo completas como datos separados del mensaje de chat y de las fuentes académicas. Conserva el máximo de 20.000 caracteres por respuesta y el chat mantiene su límite de 5.000 puntos de código. El contenido completo, incluidas las respuestas y las fuentes, cuenta dentro del presupuesto contextual de 350.000 caracteres serializados. Si lo excede, el servidor rechaza la solicitud antes del proveedor y conserva las respuestas completas. La devolución revalida fuentes y salida. Si Foxy sigue ocupado, vence el plazo o el proveedor limita solicitudes, se muestra el motivo junto a **Reintentar devolución**. La práctica sigue finalizada y conserva las respuestas.

Para el próximo paso, Foxy recibe una instrucción de variar la incógnita, la condición o la representación del ejercicio y dejar la resolución al estudiante. Para evitar ejemplos repetidos, la devolución puede usar hasta cuatro mensajes recientes del chat vinculado, con hasta 800 puntos de código por mensaje y sólo cuando siguen disponibles sus fuentes y adjuntos. Las prácticas sin chat vinculado generan la orientación a partir de las consignas, respuestas y fuentes. La interfaz corrige saltos serializados y asteriscos sobrantes en las etiquetas conocidas de las devoluciones antiguas al mostrarlas.

La adaptación usa evidencia de preguntas practicadas/errores por tema de esta carpeta, sin diagnósticos ni mezcla entre alumnos/carpetas. El motor valida referencias exactas, entrada e historial. Insuficiencia de fuentes no produce una creación completa. Se guarda la conversación, pero se contextualizan sólo turnos recientes con procedencia autorizada.

Practicar, Crear ejercicios y Preparar una evaluación permiten elegir temas, cantidad de preguntas y dificultad. La carpeta conserva estas preferencias y la última herramienta tras una generación completa. Finalizar una práctica conserva esas preferencias al actualizar la evidencia. Pedir una práctica sin temas se bloquea en UI, comando y motor antes de reservar o gastar IA.

`CONFIRM_PRACTICE_ANSWER` guarda selección y confirmación en una misma operación revisada. La proyección devuelve la clave y devolución de la pregunta confirmada. Si una versión anterior carece de devolución por opción, muestra la explicación de la consigna. Volver a leer el intento y confirmar una opción no consumen cuota de IA.

El adaptador de generación exige una devolución por cada opción de un quiz nuevo. Asocia las devoluciones con los IDs de las opciones y rechaza las que faltan o se repiten. Las preguntas de desarrollo del quiz usan una lista vacía. Ejercicios y simulacros conservan la explicación general por pregunta, y los reintentos vuelven a usar lo que se guardó para esa práctica.

En el lector del quiz, **Ver apunte** o **Ver fuentes** abre los materiales citados cuya revisión coincide con la fuente disponible de la carpeta. La descarga o vista previa vuelve a verificar el acceso.

## Experiencia de chat, herramientas y plan

La presentación comparte con Foxy docente las tarjetas de herramientas y el seguimiento de mensajes. El envío pendiente se muestra de inmediato, bloquea duplicados y conserva el texto ante fallo. Al enviar, la vista deja arriba el mensaje propio y no se mueve mientras llega la respuesta; quien lee la historia conserva su lugar y el indicador de mensajes nuevos permite volver explícitamente. La colección usa el mismo selector de estados que Aulas. El asistente comparte diálogo, pasos y portadas; distingue subida, análisis y guardado, bloquea navegación durante upload y resume el plan por unidades desplegables. [Evidencia del pulido UX](../../verification/foxy-study-ux-polish.json).

La bienvenida cede lugar al primer envío. Enter envía; Shift + Enter agrega una línea y la composición IME se conserva. Mientras espera una respuesta de chat, la vista consulta cada medio segundo `GET /api/v1/study-folders/:folderId/chat-previews/:requestId` y muestra el texto que Foxy va escribiendo. El parcial vive sólo en memoria del proceso que genera la respuesta, se identifica por cuenta, carpeta y `requestId`, se revalida con la carpeta propia en cada lectura y desaparece al terminar; la respuesta definitiva se valida completa antes de guardarse. El chat pide a Gemini 3 razonamiento bajo para adelantar la respuesta. Cambiar el alto del chat acompaña el final sólo si se lo estaba siguiendo. Las fuentes se abren desde un desplegable secundario, sin UUIDs de versión en el texto principal.

En móvil, herramientas/creaciones/conversaciones se mantienen en una fila y el campo con Enviar queda visible en el viewport de 390×844 comprobado. Crear carpeta comparte con Crear aula el diálogo con scroll interno, los pasos, la carga por selección o arrastre, las tarjetas de método, el editor y el resumen. Si elegís un plan propio, El programa exige un documento aprobado. **Guardar y salir** conserva datos y archivo asociado, y **Borradores** permite retomar en el paso guardado. El método IA sólo se ejecuta al solicitarlo, permite revisar unidades y, si falla, reintentar o seguir manualmente. La colección queda detrás del diálogo para devolver el foco al disparador.

Cada herramienta conserva su propio borrador: un pedido que falla no aparece al abrir otra herramienta. Las herramientas que se fundamentan en materiales (todas salvo imagen, plan y repaso) no se envían si la carpeta y la conversación no tienen fuentes legibles; el diálogo ofrece **Agregar material**. Un pedido rechazado por falta de materiales ofrece la misma acción, y un pedido anterior que ya fue superado por otro deja de ofrecer reintentar. Las prácticas generadas guardan las opciones reordenadas de forma reproducible, para que la posición no revele la respuesta.

Agregar sesiones a Agenda, quitar un material y eliminar una carpeta abren el diálogo de confirmación de FoxMind. La acción se envía al confirmar. Cancelar y Escape dejan abierta la vista anterior y devuelven el foco al control que abrió el diálogo. Una solicitud en curso bloquea otro envío. [Comprobación en navegador](../../work-log/2026-11-12-root-study-confirmations.md).

[Galería de Foxy y Mi Estudio](../../design/current/README.md#foxy-mi-estudio-y-agenda).

## Materiales y autoridad

**Biblioteca** separa Materiales y Plan de estudio. En Materiales podés filtrar por título y procedencia, ver si Foxy puede consultar cada archivo y editar el título o los temas de materiales propios. Agregar material usa la subida privada existente y permite reintentar la asociación del archivo aprobado a la carpeta. En Plan de estudio podés descargar el original aprobado, abrirlo si es PDF o DOCX y elegir **Estudiar** para preparar el borrador de chat con un tema. El vínculo de aula se cambia en **Contexto de tu carpeta**.

Adjuntar en el chat incorpora PDF, DOC, DOCX, PPT y PPTX aprobados sólo a esa conversación. El estudiante puede elegir «Guardar también en esta carpeta», inicialmente desmarcado; ese material pasa a la colección privada y se puede usar en otros chats de la carpeta. Ambas referencias comparten los bytes aprobados y Foxy evita duplicar el mismo documento en el contexto. Quitar del chat conserva el material guardado. Sin esa elección, el archivo no aparece en Materiales. Adjuntar no publica en el aula ni modifica el plan.

PDF, DOC, DOCX, PPT y PPTX nuevos se aceptan hasta 20.000.000 bytes. Los demás formatos de materiales propios (XLSX, JPG, JPEG, PNG y ZIP) conservan el límite de 50.000.000 bytes. El chat conserva seis archivos y 20.000.000 bytes acumulados. PDF e imágenes compatibles se abren en el navegador. En Materiales y Plan, abrir un DOCX propio o de un aula vinculada muestra una vista previa de texto dentro de FoxMind. El original descargado conserva el formato y las imágenes. Desde la carpeta se llega a cada acción en tres pasos, abriendo el panel, la fila o pestaña del plan y la acción. Otros formatos mantienen la descarga como alternativa.

Abrir y descargar revalidan el acceso. La vista previa DOCX comprueba el tamaño y digest del archivo aprobado y la disponibilidad de la fuente antes y después de la extracción. Lee sólo el XML principal en un worker acotado y muestra el texto sin interpretar marcado ni resolver recursos externos. El límite de la vista previa es de 200.000 puntos de código. Transferencia, validación y escaneo deben corresponder al mismo digest. La extracción IA usa los formatos de documento aprobados y los cuerpos escritos de Biblioteca. Los materiales sin lectura compatible se pueden descargar.

El estudiante edita título/temas o quita sus materiales; no administra Biblioteca docente. Una carpeta puede vincular una sola aula con pertenencia vigente. Biblioteca aporta referencias vivas a las versiones disponibles, y mantiene los bytes en el aula. La copia curricular explícita conserva sólo títulos, unidades, temas y orden. La lista se consulta nuevamente y se revalida antes de enviar contenido al proveedor y al aplicar el resultado. Aula archivada mantiene consulta autorizada; salir/remover/desvincular revoca contexto.

El contexto admite hasta veinte fuentes candidatas legibles y los límites de documentos/tokens del motor. Superar ese presupuesto informa AI_INPUT_LIMIT antes de generar; no trunca silenciosamente la Biblioteca ni promete selección individual de fuentes o recuperación semántica que esta versión no expone.

Fuentes retiradas no se descargan ni alimentan nuevas respuestas mediante historia/caché. Creaciones anteriores permanecen privadas con aviso. Revisar material no reescribe intentos previos. Quitar materiales no promete liberar bytes de custodia automáticamente; las cuotas también cuentan archivos conservados.

## Examen, Agenda y avisos

**Organizar mi repaso** prepara un itinerario con Gemini desde la conversación de la carpeta. Cada sesión incluye temas, un título y una actividad concreta. Gemini recibe la duración de cada sesión y los temas autorizados. FoxMind valida las fechas y conserva la hora acordada. El chat y Creaciones abren el mismo plan. Podés editar las actividades y revisar las sesiones elegidas antes de agregarlas a Agenda. Las confirmadas muestran **En agenda** y enlazan al evento privado, cuya descripción conserva la actividad. Si una sesión guardada carece de actividad, el lector usa la sugerencia de repaso espaciado.

El formulario propone empezar mañana cuando la hora habitual de las 17:00 ya pasó en la zona local. Si ingresás manualmente un inicio vencido, indica cómo elegir otra fecha u hora antes de enviar el plan.

Fecha, zona horaria, temas y disponibilidad producen sesiones editables con advertencias de tiempo insuficiente, solapamiento entre sesiones y coincidencias con ocurrencias propias de Agenda. El evento enlaza al plan de repaso exacto mientras la carpeta y su vínculo con la sesión estén vigentes. El estudiante confirma qué incorporar a Agenda. La zona elegida gobierna la conversión; horas inexistentes/ambiguas se rechazan. Confirmar es idempotente por sesión. Editar desde Agenda invalida el aviso anterior y no permite sobrescribir esa revisión silenciosamente.

`GENERATE` con `kind: REVIEW_PLAN` acepta `review` con fecha de evaluación, zona horaria y entre 2 y 5 ventanas. La entrada exige temas válidos y ventanas ordenables, vigentes y sin solapamientos que terminen antes de la evaluación. La salida debe cubrir los temas y devolver una actividad por ventana. Generar guarda el plan y su vínculo con el chat. La incorporación a Agenda es una acción posterior y explícita. El comando legado `PLAN_EXAM` conserva su algoritmo y sus parámetros. [Pruebas de generación y confirmación](../../../apps/api/src/modules/study/reviews/infrastructure/tests/exact-review-plan.test.ts).

En **Editar** de cada sesión se configura el aviso privado dentro de FoxMind. Podés elegir sin aviso, al comenzar, 15 minutos, 1 hora o 1 día antes. Después de revisar y confirmar las sesiones, **Abrir Agenda** lleva al calendario. El aviso se procesa cada 30 segundos para todos y, al consultar Notificaciones con sesión, sólo para las sesiones de ese estudiante (las que el barrido tiene tomadas quedan para él); una consulta sin sesión no escribe. Cada aviso se emite una sola vez, con evento y revisión vigentes, carpeta activa y sesión sin terminar. Con app cerrada queda disponible al volver. Archivar o eliminar la carpeta cancela avisos y conserva eventos ya confirmados. La eliminación es una baja lógica.

## Contratos y operación

El [ejecutor compartido](../ai/README.md#ejecución-con-sdk-oficiales) gestiona el transporte neutral de Estudio. `study-adapter.ts` construye la solicitud y conserva el entry point existente; `study-ai-execution.ts` conserva admisión y presupuesto SQL. Cada despacho guarda el perfil `study` en `execution_profile` y usa su proveedor/modelo, versiones, límites y tarifas hasta terminar; las revisiones y permisos de la carpeta siguen revalidándose. Gemini es el default. Claude requiere selección explícita del perfil y habilitación/clave de backend; las pruebas sintéticas no acreditan generación real ni calidad pedagógica.

La reserva se drena antes de liquidar aun si vence el plazo, con transacciones acotadas; no se inicia generación después del vencimiento. El consumo incluye tokens de razonamiento cuando el proveedor los informa y las métricas locales excluyen contenido privado. Los snapshots no contienen claves ni contenido del estudiante. Los despachos legacy NULL deben terminar con la versión/configuración anterior antes del primer arranque de la nueva política; cambiar perfiles no permite reconstruir su identidad. [Configuración y transición](../local-development/README.md#perfiles-ia-y-transición-de-pendientes).

API `/api/v1/study-folders`: colección/creación, detalle/edición con revisión, `commands`, `uploads`/descarga privada, `reminders`/lectura. `GET /:folderId/docx-preview/:sourceId` devuelve el texto del DOCX asociado y disponible. UUIDs y comandos cerrados; sesión/propiedad revalidadas en transacción; escrituras con Origin/CSRF/admisión. Respuestas privadas `no-store`, proxy con rutas/métodos/tamaños/formatos limitados.

Crear/editar admite `subject` (materia, texto recortado de espacios exteriores, hasta 100 puntos de código) y `wizardStep` (entero base cero de 0 a 3). Ambos son opcionales: omitirlos en PATCH conserva el valor existente. La materia vacía sigue siendo válida para compatibilidad con carpetas anteriores; una lectura antigua devuelve `subject: ''`. El paso sólo pertenece al borrador: un borrador antiguo devuelve `wizardStep: 0`, activar lo limpia y las respuestas de carpetas activas/archivadas lo omiten. Activar conserva la materia y el contenido previo. Los campos se guardan en `state.fields` del JSONB existente, sin migración ni reescritura masiva.

`RENAME_CONVERSATION` recibe `revision`, `requestId`, `conversationId` y `title`. Valida título no vacío de hasta 120 puntos de código, dueño de carpeta y conversación de esa carpeta; comparte revisión e idempotencia con `NEW_CONVERSATION` y rechaza borradores/archivadas. Cambia sólo el título, conserva mensajes y responde `result.conversation: { id, title }`, sin duplicar el historial en el recibo. Reintentar la misma solicitud devuelve el recibo; reutilizarla con otro contenido o usar una revisión desactualizada rechaza la escritura. [Pruebas de metadatos y comandos](../../../apps/api/src/modules/study/folders/infrastructure/tests/exact-metadata.test.ts) · [Compatibilidad de proyecciones](../../../tests/study-exact-persistence.test.mjs).

`GENERATE` admite `conversationId` opcional para NOTE, OUTLINE, QUIZ, EXERCISE y MOCK_EXAM en carpetas activas. Con conversación exige `message` real no vacío de hasta 5.000 puntos de código; valida pertenencia a la carpeta y reserva capacidad para solicitud y tarjeta antes del proveedor. El contrato sin conversación y la extracción PLAN se conservan; PLAN no admite ese vínculo. Al reservar guarda un turno `user` con el texto enviado y `generation: { requestId, kind, topicIds, sourceIds?, questionCount, difficulty }`. Los parámetros guardados permiten preparar un reintento explícito. GET deriva `generation.status` del recibo: PENDING, COMPLETE, FAILED, CANCELLED o INSUFFICIENT; este último incluye los faltantes reales en `missingInformation`. Una reserva de más de diez minutos se proyecta FAILED con `reason: 'INTERRUPTED'`, sin escribir durante la lectura.

Al completar se guarda en la misma transacción el recurso y un turno `assistant` estructurado con `generationRequestId` y exactamente `creationId` o `practiceId`, sin texto de asistente inventado ni copia del cuerpo o las soluciones. La tarjeta se abre resolviendo ese ID en las creaciones/prácticas del detalle. La respuesta del comando conserva `result.creation` o `result.practice`. Cancelación, fallo e insuficiencia conservan la solicitud y no agregan tarjeta ni recurso. Repetir el mismo requestId devuelve su recibo sin duplicar; un reintento terminal usa una solicitud nueva y vuelve a validar permisos/fuentes. Tras recargar, GET permite consultar el pendiente y CANCEL_GENERATION usa el requestId persistido.

La revisión global de la carpeta sigue invalidando entradas pendientes cuando se reserva otra generación. Esa reserva consolida los recibos pendientes anteriores como FAILED en la misma escritura, con INTERRUPTED cuando ya vencieron. Una salida tardía no vuelve a escribir esos recibos terminales ni invalida la nueva reserva. No se promete generación paralela independiente por conversación. El límite de 200 turnos reserva espacio para solicitud y resultado; después de una solicitud cancelada/fallida que dejó un único turno, CHAT comprueba sus dos turnos antes de reservar o llamar al proveedor.

Los turnos de generación son registros de la operación, quedan fuera del historial enviado al motor y no cambian la entrada capturada al persistir PENDING. Los demás mensajes conservan su ventana contextual. El contexto de una generación vinculada incluye sólo los adjuntos autorizados de esa conversación; el recurso conserva `conversationId` para revalidar esas fuentes al iniciar otro intento o reintentar devolución. Revocar el adjunto impide esos usos y marca la creación/tarjeta anterior como fuente no disponible. [Pruebas de generación durable](../../../apps/api/src/modules/study/generation/application/tests/conversation-generation.test.ts).

PostgreSQL conserva estado versionado, recibos idempotentes, cargas privadas, sesiones de Agenda y admisión IA. Generación reserva duraderamente, sale de la transacción, revalida antes de contar tokens/generar y antes de aplicar. Detener registra la cancelación en el recibo del dueño. Una salida tardía se descarta. Tras diez minutos, un pendiente interrumpido se presenta fallido y requiere un nuevo intento explícito.

El estado serializado de una carpeta tiene un presupuesto operacional de 3.000.000 bytes UTF-8 incluidos los recibos. Excederlo rechaza la mutación con QUOTA_EXCEEDED y conserva el estado legible; no trunca creaciones. La colección devuelve resúmenes y el detalle se obtiene al abrir. La ventana contextual puede omitir o recortar explícitamente turnos extensos; el historial guardado permanece íntegro. Estos controles protegen el contrato HTTP y no definen una cuota comercial.

Gemini usa configuración backend autorizada. El preflight de Developer API cuenta las instrucciones como contenido adicional: el SDK no admite `config.systemInstruction` en `countTokens`; la generación conserva su instrucción de sistema. La prueba de integración ejecuta el serializador del SDK instalado con transporte sintético para cubrir esta compatibilidad. `STUDY_STORAGE_QUOTA_BYTES` configura espacio por estudiante; default local de implementación 250.000.000 bytes, sin cuota productiva aprobada. La guarda operativa diaria comparte `ai_usage_daily` con otras familias. Un resultado incierto conserva la reserva mensual hasta 24 horas y después libera el saldo del estudiante. Las tarifas y la clave se administran en backend.

Si el tope diario global de solicitudes o gasto rechaza la reserva, Estudio devuelve HTTP 429 con `AI_GLOBAL_DAILY_BUDGET_EXCEEDED`, y el aviso indica que se renueva a la medianoche, hora de Buenos Aires. No hay cupo diario personal (AR-7). Una reserva rechazada sin un motivo más preciso devuelve `AI_BUDGET_EXCEEDED`, con el aviso «No se pudo reservar saldo de IA para esta generación». La cuota mensual de USD 3 por cuenta estudiante, compartida con todas sus herramientas de IA, devuelve HTTP 429 con `AI_MONTHLY_BUDGET_EXCEEDED`. El aviso detalla cuánto saldo queda y cuánto requiere la generación. El chat conserva el pedido y un nuevo intento usa otra identidad. Los límites de recursos de la carpeta conservan HTTP 409 con `QUOTA_EXCEEDED`.

`GENERATE` con `kind: IMAGE` requiere una conversación de la carpeta activa y una descripción. Reserva ambos presupuestos antes del proveedor, con identidad derivada del dueño, la carpeta y la solicitud del recibo. El consumo conocido liquida por modalidad de salida, incluso si el archivo se descarta en la validación. Con uso desconocido, la reserva mensual sigue la política de conciliación. El resultado aprobado como PNG o JPEG pasa inspección y escáner y queda en `study_image_assets` en la misma transacción que la creación y el turno de respuesta. El límite operativo de imágenes por cuenta usa `STUDY_STORAGE_QUOTA_BYTES` cuando está configurado, o el tope privado de recursos visuales. `GET /api/v1/study-folders/:folderId/images/:creationId` sirve contenido privado con `no-store` y acepta `?mode=download` para la descarga directa. La baja lógica de la carpeta impide acceder a su imagen. [Prueba PostgreSQL y HTTP](../../../tests/study-image-database.test.mjs).

Desde 11h (ES-9), `GENERATE` con `kind: IMAGE` acepta `topicIds` con un tema como máximo, que tiene que ser de la carpeta; más de uno, uno ajeno o `sourceIds` se rechazan con `INVALID_INPUT` antes de reservar. El turno guarda el tema en `generation.topicIds` y el proveedor recibe su título, que se suma al pedido del dibujo como contexto. `GENERATE` con `kind: EXPLANATION` acepta `explanationStyle`: `EXAMPLE`, `STEPS` o `ANALOGY`. En otro tipo o con otro valor se rechaza con `INVALID_INPUT`. El estilo queda en `generation.explanationStyle`, el reintento lo repite y la indicación al modelo suma una oración por estilo (`pedagogy.ts`). [Pruebas](../../../tests/rediseno-estudio-generar.test.mjs).

Fuentes: [servicio](../../../apps/api/src/modules/study/folders/application/service.ts), [reglas del motor](../../../src/core/domain/study/engine.ts), [motor con prompt y proveedor](../../../apps/api/src/modules/study/generation/application/study-engine.ts), [archivos](../../../apps/api/src/bootstrap/study-file-integration.ts), [Agenda](../../../apps/api/src/modules/study/reviews/infrastructure/agenda-integration.ts), [avisos](../../../apps/api/src/modules/study/reviews/infrastructure/runtime.ts), [UI](../../../apps/web/src/screens/study-screen.tsx). `npm run test:study` construye y ejecuta las suites admitidas; el recibo distingue proveedor sintético y real.


## Capacidades del backend

`folders` posee ciclo de vida, revisiones, recibos, UoW, persistencia y el ingreso HTTP con sus rutas de uploads/avisos. Los comandos se distribuyen en familias: `sources` administra materiales y contexto autorizado, `conversations` crea/renombra conversaciones, `generation` integra motor/proveedores y produce recursos, `practices` gobierna intentos/respuestas/devolución, `reviews` planifica repasos y recordatorios. El router valida forma/estado común y deriva a APIs nombradas.

`study/domain/state.ts` describe los registros v1 conocidos (conversaciones, turnos, creaciones, prácticas y exámenes), sin cambiar serialización ni rechazar extensiones históricas de JSON. `study/application` conserva contratos compartidos exclusivamente de tipos. Generación usa `StudyInput` y `StudyResult`; la devolución tiene entrada/salida propia. Los parsers de entrada y JSON externos mantienen `unknown` hasta validarlos. Los DTO que lee la web están en `src/core/contracts/study.ts`, y la API comprueba en compilación que su proyección de carpeta y de resumen los cumple (P5).

El motor entrega `StudySchemaContext` separado del prompt: temas, referencias/versiones y cantidad del snapshot autorizado. El schema usa ese contexto estructurado. Las invocaciones directas del proveedor que omiten contexto conservan el vocabulario estricto básico sin IDs contextuales; no se reconstruye autorización parseando el prompt.

La generación usa un plan discriminado para contenido o devolución. `prepareStudyOperation` arma el snapshot autorizado sin proveedor, IDs ni mutaciones. `reserveStudyOperation` agrega sólo la intención del usuario; la carpeta confirma esa intención y su recibo PENDING en la misma transacción. `validatePreparedStudyOperation` vuelve a consultar permisos y fuentes y compara el hash del input, sin ejecutar comandos. `executePreparedStudyOperation` llama al proveedor fuera de la UoW, con autorización renovable. `applyPreparedStudyOperation` aplica la salida; el servicio comprueba revisión/cancelación y guarda recurso más recibo terminal en su transacción original. Los errores cierran sólo el recibo aún pendiente y conservan la identidad del fallo.

`generation/application/study-generation.ts` conserva las reglas de Chat, herramientas y Plan; `practices/application/feedback.ts` conserva la devolución y sus respuestas. El dispatcher común atiende únicamente comandos ordinarios; no se usa para capturar o reproducir generación mediante excepciones. La lectura de fuentes previa a aplicar conserva la revalidación posterior al I/O. Cancelación, salida tardía, replay y reemplazo de solicitudes mantienen sus recibos y revisiones.

La aceptación integrada, PostgreSQL y el montaje completo se verifican por separado. Las pruebas propias del protocolo acreditan preparación sin efectos y la secuencia de UoW con puertos sintéticos; no sustituyen integración SQL.

### Lectura de documentos y devolución concurrente

La recepción de un archivo (`PUT /study-folders/:folderId/uploads/:uploadId`) autentica y autoriza antes de leer el cuerpo: `authorizeReceive` valida sesión, propiedad y estado de la subida y devuelve el tamaño declarado en `begin`. Si falta `Content-Length`, hay `Transfer-Encoding`, o el largo no coincide con ese tamaño (máximo 50 MB), la solicitud se rechaza con `INVALID_UPLOAD` y `Connection: close`, sin consumir el cuerpo. `readStudyBody` corta un cliente que deja de enviar durante 5 s o que supera el plazo total (`REQUEST_TIMEOUT`, 408). En archivos y adjuntos de chat también lo corta si, pasados 10 s, manda por debajo de 100 kB/s promedio, y el plazo total sigue el tamaño declarado con `uploadDeadlineMs` (100 kB/s promedio, mínimo 10 s; ver [archivos](../files/README.md)); en los cuerpos JSON, 15 s. El proxy de estudio suma ese plazo, más 5 s, a su ventana de 65 s. Un cliente sin sesión ya no puede hacer que la API almacene hasta 50 MB. La creación de la subida (`POST /study-folders/:folderId/uploads`) responde 400 `INVALID_INPUT` ante un JSON mal formado. [Prueba](../../../apps/api/src/modules/study/folders/presentation/uploads/upload-ordering.test.mjs).

La preparación de una generación, una devolución o una vista previa DOCX verifica dueño, vínculo, versión y custodia en la base. Descarga y analiza los bytes fuera de la transacción. Cada operación conserva sólo su propia lectura y vuelve a comprobar la autorización y la versión antes de usar el resultado. Así se puede consultar la carpeta, detener el pedido o revocar una fuente durante una lectura lenta.

Si una generación del alumno ocupa el cupo, la devolución automática espera dentro de su plazo y revalida el acceso antes de reservar o enviar a Gemini. Si la espera llega al vencimiento, responde ocupación sin revalidar ni volver a pedir cupo, aunque el timer vuelva un instante antes de que el reloj marque el plazo. Los errores distinguen ocupación, vencimiento y límite del proveedor. El resultado de la práctica y sus respuestas quedan guardados. [Pruebas de concurrencia y revocación](../../work-log/2026-11-17-ciclo-estudio-concurrencia.md) · [Devolución simultánea con Gemini](../../work-log/2026-11-17-contratos-estudio-admision-feedback.md).

## Estrategias para el aula

Desde una carpeta vinculada, el estudiante revisa el texto de una estrategia y confirma con qué aula compartirlo. El docente puede leer ese texto en la ficha del estudiante. El retiro corta su disponibilidad para lecturas posteriores. La carpeta, sus conversaciones y sus archivos continúan siendo privados. [Criterios de acompañamiento](../../product/acompanamiento-docente-propuesta.md).
