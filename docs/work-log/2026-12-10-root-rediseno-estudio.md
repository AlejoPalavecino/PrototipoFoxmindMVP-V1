# 2026-12-10 · Mi estudio con el rediseño

- **Alcance autorizado:** corte 11 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Seguí con el corte 11» el 2026-12-10. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-estudio.md](../../odd/tasks/rediseno-estudio.md).
- **Decisiones del usuario (2026-12-10):**
  - **ES-11:** vista previa de sólo lectura del plan del aula; la carpeta se crea al confirmar.
  - **ES-9:** «Cómo te lo explico» y el tema en Imagen, como campo nuevo de `GENERATE`.
  - **ES-10:** entran «Guardar como apunte» (`SAVE_TURN_AS_NOTE`), «Deshacer» al descartar y el análisis del programa en segundo plano.
  - **Contratos:** `progressShared`; `subject`, `bannerKey` y `topicCount` en las aulas del listado; `createdAt` en turnos y creaciones; `locator` y `quote` en las fuentes.
- **Por las reglas del mapa:** se conservan ES-1 a ES-4 (compartir y consentimiento), ES-5 (etapas reales), ES-6 (fuentes), ES-7 (capacidades que la maqueta no muestra) y ES-8 (temas débiles; practicar exige temas).
- **Partes previstas:**
  - 11.0: registro, tablero y decisiones;
  - 11a a 11c: contratos de la colección (`progressShared`, aulas del listado, vista previa del plan);
  - 11d: colección;
  - 11e: asistente y análisis en segundo plano;
  - 11f: `createdAt` en turnos y creaciones;
  - 11g: la carpeta con el chat común;
  - 11h: campo de `GENERATE`;
  - 11i: herramientas en ventana;
  - 11j: práctica en ventana e informe;
  - 11k: página y extracto en las fuentes;
  - 11l: `SAVE_TURN_AS_NOTE`;
  - 11m: «Se apoyó en», «Guardar como apunte» y «Deshacer»;
  - 11n: retiro.

## Parte 11.0 · Registro, tablero y decisiones

Rama `claude/rediseno-estudio-registro`, apilada sobre la 10g. Sin código.

### Qué se hizo

- `AGENTS.md`: la autorización y las decisiones del corte, y la nota de la parte 10g.
- Mapa de migración: la fila de decisiones del corte 11.
- Tablero y este registro.

### Primer paso pendiente

Parte 11a (TASK-001): `progressShared` en el resumen de la carpeta.

## Parte 11a · `progressShared` en el listado

- Rama `claude/rediseno-estudio-compartida`, sobre la 11.0. Contrato: sólo suma un campo.
- El módulo de compartir expone `sharedFolderIds(tx, owner)` con la misma condición que usa para el docente (`visibleShares`: carpeta activa y vinculada, aula sin archivar, membresía vigente). La regla no se copia: el listado la pide por un puerto opcional, como ya hace con la Agenda.
- `GET /study-folders` agrega `progressShared` a cada carpeta, con una sola consulta para toda la colección; sin carpetas no consulta.
- La web declara el campo opcional: una respuesta anterior sin él se lee como «Sólo vos».
- La consulta nueva es SQL fijo: la prueba de `PREPARE` contra la base migrada la cubre.

### Resultados

- `tests/rediseno-estudio-compartida.test.mjs` (4), con `study-progress-sharing` y `study-collection-progress`: 11 pasan.
- `tests/sql-prepare-database.test.mjs` contra la base migrada: 3 pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 61f6a76: 3701 pasan, 0 fallan.
- Web `tsc --noEmit` sin errores; API sin errores nuevos (31, los del cliente Prisma no generado).

## Parte 11b · Materia, portada y temas en las aulas del listado

- Rama `claude/rediseno-estudio-aulas-listado`, sobre la 11a. Contrato: sólo suma campos.
- `linkedClassrooms` suma `c.subject`, `c.cover_key AS "bannerKey"` y una subconsulta `count(*)::int` sobre `topics` del aula. Sigue limitada a las membresías vigentes del estudiante.
- El puerto y el contrato web declaran los tres campos opcionales; el servicio los pasa sin tocarlos.
- `topicCount` cuenta todos los temas del plan: la vista previa del plan (11c) decide qué se importa.

### Resultados

- `tests/rediseno-estudio-aulas-listado.test.mjs` (3), con `rediseno-estudio-compartida`: 7 pasan.
- `tests/sql-prepare-database.test.mjs` contra la base migrada: 3 pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 299b0c8: 3704 pasan, 0 fallan.
- Web `tsc --noEmit` sin errores; API sin errores nuevos (31, los del cliente Prisma no generado).

## Parte 11c · Vista previa del plan de un aula

- Rama `claude/rediseno-estudio-plan-aula`, sobre la 11b. Contrato: una consulta nueva, de sólo lectura (ES-11).
- `GET /study-folders/classroom-plans/<aulaId>` devuelve el aula y sus unidades con temas. Corre en una transacción de lectura y sin `FOR SHARE`: mirar el plan no bloquea el aula del docente.
- El importador y la vista previa comparten la consulta del aula (con la misma condición de membresía vigente) y la lectura de unidades y temas, con los mismos topes; sólo el importador agrega el bloqueo.
- La carpeta se sigue creando al confirmar, con `IMPORT_CLASSROOM_PLAN`, sin cambios.
- El proxy web acepta la ruta sólo con `GET`; el cliente suma `readStudyClassroomPlan` y el contrato `StudyClassroomPlanPreview`. La pantalla lo usa en 11e.
- SQL fijo: la prueba de `PREPARE` contra la base migrada pasa.
- Con la ruta nueva, el manejador de Mi estudio pasaba el tope de complejidad (41 contra 38 congelado). La imagen de una creación pasa a su propia función, `imageRoute`; el manejador queda en 34 y la línea base baja a ese valor.

### Resultados

- `tests/rediseno-estudio-plan-aula.test.mjs` (4), con `import-classroom-plan`, `draft-plan-replacement` y `PREPARE` contra la base migrada: 9 pasan.
- `study-image-database` y `complexity-guard` tras separar `imageRoute`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 7248396: 3708 pasan, 0 fallan. La primera corrida se detuvo en `complexity-guard` (el manejador en 41); se corrigió antes de publicar.
- Web `tsc --noEmit` sin errores; API sin errores nuevos (31, los del cliente Prisma no generado).

## Parte 11d · Colección con el diseño nuevo

- Rama `claude/rediseno-estudio-coleccion`, sobre la 11c. Sin cambios de contrato: usa `progressShared` (11a), los datos de aulas (11b), la vista previa (11c) y `updatedAt`, que la API ya enviaba y la web ahora declara.
- `study-folder-collection.tsx` se reescribe con los componentes del rediseño. Las reglas puras (fecha relativa, paso del borrador, secciones, aulas sin carpeta, avance) van en `coleccion-estudio.ts`; la vista previa del plan, en `vista-plan-aula.tsx`.
- Secciones: activas con la tarjeta «Crear carpeta», «Carpetas a medio crear», «Aulas que todavía no estudiás acá» y archivadas, plegadas al final (ES-7). La búsqueda recorre las tres secciones de carpetas y despliega las archivadas.
- Se retiran las pestañas, los filtros por año y vínculo, «Seguí donde quedaste» (vive en Inicio desde el corte 4) y el chip de próximo repaso de la tarjeta, como indica el mapa.
- «Estudiar esta aula» no crea nada: lee el plan y, al confirmar, abre el asistente con el aula elegida, que importa el plan como hasta ahora (ES-11). Con `FORBIDDEN` explica que el aula ya no está disponible.
- `/carpetas-de-estudio` entra en las rutas del rediseño con `ArmazonRediseno`. El asistente y los estados de carga o error se dibujan en una isla `#foxmind-product` del tema anterior; `/carpetas-de-estudio/[id]` sigue sin migrar hasta 11g.
- Las pruebas de la colección anterior (`study-workbench-ui`, `study-ui-audit-regressions`) se reescriben con el comportamiento nuevo, y la línea base de tamaño de la colección se retira porque ya cumple el tope.
- Revisión visual con el componente dibujado en Chromium a 1280 y 390 px. En el celular, el texto de los renglones quedaba debajo de la portada: se le dio una base de 160 px. En columna, la búsqueda tomaba 260 px de alto: se fijó `flex: none`.

### Resultados

- `tests/rediseno-estudio-coleccion.test.mjs` (5) y las pruebas de Mi estudio que tocan la colección: pasan.
- `rediseno-estudio-coleccion-browser` sobre 0c3f378 en Chromium: pasa. Una corrida anterior del mismo archivo, sobre la parte siguiente, falló por su aserción vieja del borrador y se corrigió antes de publicar.
- `rediseno-aulas-coleccion-browser`, `brujula-browser`, `brujula-responsive-browser`, `p9-home-integration`, `p5-integration` y `entry-glass-browser`: pasan. `teacher-support-sharing-flow` falló al principio porque `initdb` no corre como root en este contenedor; con un envoltorio que lo corre con otro usuario, pasa.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 0c3f378: 3713 pasan, 0 fallan.
- Web `tsc --noEmit` sin errores.

## Parte 11e.1 · Asistente de carpetas con el diseño nuevo

- Rama `claude/rediseno-estudio-asistente`, sobre la 11d. Sin cambios de contrato.
- `RielAsistente` pasa de `features/classrooms/creation/` a `apps/shared-ui/rediseno/riel-asistente.tsx`, con sus textos como parámetro; los del aula son los de siempre (`TEXTOS_RIEL_AULA`). El asistente de aulas lo importa desde ahí y su línea base de tamaño baja una línea.
- La cáscara, el riel, el pie y los pasos del asistente de carpetas usan las clases `fmr-asist` del asistente de aulas (5h), con los botones del rediseño. Se conservan las clases anteriores que usan las pruebas. Lo propio de la carpeta (aviso de salida, aulas con su portada y materia, la elección de compartir) va en `study/styles/rediseno/asistente-estudio.css`. La carga del programa usa la del asistente de aulas.
- La pantalla dibuja el asistente dentro de un `.fmr`: sobre la colección, en el menú del rediseño, y al retomar un borrador en `/carpetas-de-estudio/[id]`, que sigue en el tema anterior hasta 11g.
- «Crear mi carpeta con este plan» abre el asistente con `fromPreview`: crea el borrador con el nombre, la materia, la portada y el año del aula, copia el plan (`IMPORT_CLASSROOM_PLAN`) y abre en la revisión. La carpeta se activa al confirmar la revisión, como siempre. Si el aula no tiene materia, empieza por el primer paso. La entrada desde el aula (`?crear=1&aula=`) no cambia.
- Se conservan las reglas (ES-1 a ES-8): materia libre, año numérico, compartir apagado por defecto y declaración de edad.

## Parte 11e.2 · Análisis del programa en segundo plano

- Rama `claude/rediseno-estudio-analisis`, sobre la 11e.1. Sin cambios de contrato (ES-10).
- `analisis-en-curso.ts` sigue el análisis de Foxy de cada borrador mientras la página está abierta: `analizando`, `listo` o `fallo`. No es una cola del servidor. El `GENERATE` del plan es el de siempre; al terminar, el asistente guarda `wizardStep: 2` para que el borrador se retome en El recorrido.
- Mientras analiza, el asistente ofrece «Seguir en Mi estudio», que cierra sin cortar la petición ni preguntar por cambios sin guardar. En la colección, el borrador muestra «Foxy está organizando tu programa…» con «Retomar» desactivado; al terminar, «Tu recorrido está listo para revisar» o el aviso de falla, y la pantalla recarga la colección.
- `study-exact-creation-entry` sustituye el índice de Mi estudio: suma `useAnalisisEnCurso` a su sustituto.

### Resultados (11e.1 y 11e.2)

- `tests/rediseno-estudio-asistente.test.mjs` y `tests/rediseno-estudio-analisis.test.mjs`: pasan.
- `rediseno-estudio-coleccion-browser` sobre a0086bb en Chromium: pasa.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 84e4867 (las dos partes juntas, antes de rebasarlas sobre la evidencia de 11d, que sólo cambia documentos): 3720 pasan, 0 fallan. Dos corridas anteriores fallaron y se corrigieron antes de publicar: `study-sequence` buscaba el aviso de error del asistente con la clase vieja (ahora es `data-tipo="error"`), y `rediseno-foundation` encontró una clase sin prefijo `fmr` en `asistente-estudio.css` (ahora `fmr-asist-origen`).
- Web `tsc --noEmit` sin errores; arquitectura del frontend y documentación sin observaciones.
- El primer CI de #130 y #131 falló en `verify` (`lint:boundaries`), que no se había corrido entero: el asistente de carpetas importaba la carga del programa desde la funcionalidad `curriculum`, y el efecto que recargaba la colección llamaba a `setState` dentro de `useEffect`. La carga pasa a `apps/shared-ui/rediseno/fuente-programa.tsx` (`FuentePrograma`, que `curriculum` reexporta con su nombre de siempre) y la pantalla se suscribe con `alTerminarAnalisis`. `npm run lint:boundaries` pasa en las dos partes. La segunda corrida falló en `frontend-study-step-views` y `brujula-wizard-parity`, que buscaban el componente por su nombre anterior; se actualizaron a `FuentePrograma`. Con todo el apilado (11e a 11h), `lint:boundaries`, `--check` y `--group fast` pasan: 3732, 0 fallan.

## Parte 11f · `createdAt` en turnos y creaciones

- Rama `claude/rediseno-estudio-fechas`, sobre la 11e.2. Contrato aditivo: turnos y creaciones suman `createdAt` opcional.
- La fecha se guarda en el estado JSON de la carpeta, sin migración. `studyStamp` (en `domain/state.ts`) da el ISO del reloj del servidor, como el resto del módulo. Fechan el mensaje del chat y su respuesta, el turno que reserva una generación, sus tarjetas (creación, práctica o examen), las creaciones y las imágenes.
- `publicState` copia los campos de cada turno y creación, así que la respuesta los incluye sin otro cambio. La web los declara opcionales: lo guardado antes del corte 11 no los tiene y se sigue leyendo.
- La prueba nueva va en `conversation-generation.test.ts`, que ya arma el servicio con su base simulada.

### Resultados

- `conversation-generation.test.ts`, con la prueba nueva de las fechas: pasa.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre ab38b69 (11f, 11g y 11h juntas): 3732 pasan, 0 fallan.
- `npm run lint:boundaries` pasa sobre la 11g, que la contiene, después de rebasarla sobre la corrección de 11e.

## Parte 11g · La carpeta con el chat común

- Rama `claude/rediseno-estudio-carpeta-chat`, sobre la 11f. Sin cambios de contrato.
- `/carpetas-de-estudio/[id]` entra en las rutas del rediseño. La pantalla monta la carpeta dentro de `ArmazonRediseno`, en una isla `#foxmind-product` que ocupa la pantalla, como Foxy docente. El menú anterior (`AccountNavbar`) deja de dibujarse en Mi estudio.
- `StudyWorkspace` cambia `FoxyChatLayout` por la cáscara del chat común. En la cabecera van «Volver a Mi estudio», el nombre, «Compartida» o «Sólo vos» y los temas como contexto. La barra lleva «Temas n/m», Herramientas, Historial, Nueva conversación y «⋯». El redactor muestra el saldo, la biblioteca y adjuntar.
- El riel ya no ocupa una columna: el contexto y «Temas» abren `StudyContextDialog`, que ya lo mostraba. «Temas» cuenta los temas con respuestas corregidas con `studyTopicMastery`, igual que la tarjeta de la colección. Así la carpeta y su tarjeta dicen el mismo número; el mapa de temas (D2) sigue en el riel y en la sugerencia de la bienvenida.
- El Historial usa `PanelHistorial` y suma las prácticas y los planes de repaso como creaciones, con filtro por tipo, renombrar y «Volver a preparar». Abrir una creación la lleva a su lugar: el lector, la vista previa de la práctica o el plan.
- La herramienta abierta conserva su formulario y el pedido con los temas, arriba del redactor, hasta 11i. Con un pedido en curso la herramienta se abre igual y su envío queda bloqueado, como antes. El aviso «Agregar material» sale en los dos modos.
- `RedactorChat` pasa a `fuentes.onAbrir` el botón que la abrió, para devolverle el foco al cerrar; Foxy no lo usa y no cambia.
- El ayudante de pruebas expande `BarraChat` y `StudyHilo` como hace con la cáscara. Las pruebas que buscaban `FoxyChatLayout`, sus pestañas o el compositor anterior se reescriben con la barra, el Historial y el panel al costado.

### Resultados

- `tests/rediseno-estudio-carpeta.test.mjs` (6) y las pruebas de Mi estudio y de Foxy que tocan la carpeta: pasan.
- Chromium sobre 0808e62: `rediseno-estudio-coleccion-browser`, `teacher-support-sharing-flow` (con el envoltorio de `initdb`) y `brujula-responsive-browser` pasan.
- Revisión visual a 1280 y 390 px: la cabecera, la barra, la bienvenida y el redactor se ven como en la maqueta.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre ab38b69 (11f, 11g y 11h juntas): 3732 pasan, 0 fallan. Una corrida anterior se cortó porque la línea base de `study-workspace.tsx` decía 704 líneas y el archivo tiene 705; se corrigió la línea base.
- `npm run lint:boundaries` pasa; web `tsc --noEmit` sin errores.

## Parte 11h · «Cómo te lo explico» y tema en Imagen

- Rama `claude/rediseno-estudio-generar`, sobre la 11g. Cambio de contrato aditivo (ES-9), sin migración: los campos viven en el estado de la carpeta.
- `GENERATE` con `kind: EXPLANATION` acepta `explanationStyle` (`EXAMPLE`, `STEPS` o `ANALOGY`). Se valida antes de reservar, queda en `generation.explanationStyle` y `pedagogy.ts` suma una oración por estilo a la indicación al modelo. Sin estilo, la indicación no cambia.
- `GENERATE` con `kind: IMAGE` acepta `topicIds` con un tema de la carpeta como máximo (antes sólo `[]`). Queda en `generation.topicIds` y el título del tema llega al proveedor de imágenes, que lo suma al pedido del dibujo.
- El cliente los manda desde `studyGenerationData` (`explanationStyle`, `imageTopicId`) y `studyGenerationRetryData` repite el estilo. Los controles se dibujan en la ventana de herramienta (11i).
- Prueba nueva `tests/rediseno-estudio-generar.test.mjs` (5), registrada en el inventario y las rutas de la suite.

### Resultados

- `tests/rediseno-estudio-generar.test.mjs` (5), `foxy-diagram-catalog`, `choice-order`, `study-runtime`, `study-exact-generation-model` y `complexity-guard`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre ab38b69: 3732 pasan, 0 fallan.
- `npm run lint:boundaries` pasa; web `tsc --noEmit` sin errores; la API conserva sus 31 errores de tipos anteriores, sin errores nuevos.

## Parte 11i · Herramientas en ventana

- Rama `claude/rediseno-estudio-herramientas`, sobre la 11h. Sin cambios de contrato.
- `tools/study-tool-window.tsx`: `ventanaEstudio` arma la ventana de cada herramienta con los campos de la maqueta (`design/foxmind-rediseno/js/estudio.js`), `generacionDesdeVentana` la convierte en los argumentos de `studyGenerationData` y `validaEstudio` suma las reglas propias. La carpeta abre `StudyToolWindow` desde Herramientas, la bienvenida, el resultado de una práctica y el Historial; «Organizar mi repaso» sigue en su planificador.
- Se conservan las reglas: practicar exige temas (ES-8), sin materiales no se envía (ES-6), el simulacro se corrige al final, la dificultad adaptativa es sólo de las prácticas. La imagen admite un tema, que llega como `imageTopicId` (11h). Lo último elegido se recuerda en la pantalla, como antes.
- El redactor queda siempre como `RedactorChat`; el panel acoplado (`StudyToolDock`) y el modo herramienta del redactor anterior quedan sin uso hasta su retiro en 11n.
- Revisión visual a 1280 y 390 px: en el celular, la ventana se salía de la pantalla porque la columna de `.fmr-capa-caja` tomaba el ancho mínimo del contenido. Se fija `grid-template-columns: minmax(0, 1fr)` en el diálogo común.
- Pruebas: `rediseno-estudio-herramientas` (5) nueva; `study-tool-drafts-ui`, `study-exact-generation-ui` y `study-workbench-ui` pasan a leer la ventana en lugar del panel.

### Resultados

- `tests/rediseno-estudio-herramientas.test.mjs` (5), `study-tool-drafts-ui`, `study-exact-generation-ui` y `study-workbench-ui`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre b077a95: 3737 pasan, 0 fallan.
- `npm run lint:boundaries` pasa. Web `tsc --noEmit` sin errores. Pasan `check-documentation` y `complexity-guard`.
- Revisión visual a 1280 y 390 px. A 390 px la ventana se desbordaba; se corrigió con la columna mínima de `.fmr-capa-caja`.

## Parte 11j · Práctica en ventana e informe en el chat

- Rama `claude/rediseno-estudio-practica`, sobre la 11i. Sin cambios de contrato.
- `practice/presentation/study-practice-card.tsx` es nuevo, tomado de `FM.practicar` y `FM.informe` de `design/foxmind-rediseno/js/chat.js`. `TarjetaPractica` dibuja la práctica en el hilo con `TarjetaResultado` y sigue al último intento de la familia.
  - **Antes de terminar:** muestra la cantidad, la dificultad, la corrección y los tipos, con «Empezar» o «Seguir».
  - **Al terminar:** muestra el informe de `buildPracticeReport`, con cuántas salieron bien, el avance por tema, los errores y dudas, y las preguntas para repasar. Sus acciones son las de `studyPracticeNextSteps` más «Ver tus respuestas».
- `StudyMessageList` y `StudyHilo` reciben `practiceCard`. Las demás creaciones conservan su botón hasta 11m.
- La práctica se abre en un `Dialogo` ancho, con el título y «Sólo para vos · Sin nota académica». `StudyPracticeView` suma `enVentana` para no repetir su cabecera, y cerrar con respuestas sin guardar sigue pidiendo confirmación.
- Se retiran la vista previa «Tu creación» (`StudyPracticePreview`) y la práctica al costado. El costado queda para los esquemas.
- Las fuentes de la práctica («Ver apunte») se calculan para todo tipo de práctica, no sólo para la práctica rápida.
- Pruebas:
  - `rediseno-estudio-practica` (4) es nueva.
  - `study-workbench-ui` y `frontend-study-cases` pasan a leer la ventana.
  - `descendants` recorre también el `pie` de `TarjetaResultado`.

### Resultados

- `tests/rediseno-estudio-practica.test.mjs` (4), `study-workbench-ui`, `frontend-study-cases`, `frontend-study-workspace-views`, `study-exact-generation-ui`, `rediseno-foundation` y `complexity-guard`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre d62f72e: 3741 pasan, 0 fallan.
- `npm run lint:boundaries` pasa. Web `tsc --noEmit` sin errores. Pasa `check-documentation`. `study-workspace.tsx` baja a 678 líneas en la línea base de tamaño.
- **Revisión visual de las dos tarjetas a 1280 y 390 px:** se leen bien y el informe pasa a una columna en el teléfono. Los íconos no cargan en la captura estática, que abre el sprite desde un archivo local.
- **Lo que queda sin revisar:** la ventana de la práctica no se revisó en el navegador con la aplicación levantada. Dentro de la ventana se dibuja la misma vista que antes iba al costado.
- **Ajuste:** `rediseno-foundation` rechazó un selector de la capa nueva sobre una clase anterior. La ventana usa su propia clase, `fmr-practica-ventana`.

## Parte 11k · Página y extracto en las fuentes

- Rama `claude/rediseno-estudio-fuentes`, sobre la 11j. Es un cambio de contrato, sólo aditivo y sin migración.
- **Contrato:** `CitedSourceRef` (`src/core/domain/study/engine.ts`) suma `locator` y `quote`, ambos opcionales, a las fuentes de `StudyResult`.
- **Esquema y pedido:** en CHAT, EXPLANATION, NOTE y OUTLINE, `studySchemaFor` exige los dos campos, con un máximo de 80 y 300 caracteres, y vacíos si no se conocen. La instrucción `studyCitationGuidance` los pide y prohíbe inventarlos. La práctica, el plan y la devolución no cambian.
- **Validación (`study-citations.ts`):** sigue las reglas del extracto de Foxy (9e). Se descarta un dato vacío, demasiado largo o con caracteres de control. El pasaje de un material de texto debe aparecer en lo que Foxy leyó; el de un PDF se guarda como llegó.
- **Guardado:** los campos se guardan en el turno de Foxy y en la creación. El mensaje del estudiante conserva sólo `id` y `version`, y el historial que vuelve al modelo también.
- **Web:** `StudyTurn.sourceRefs` suma los dos campos y «Fuentes consultadas» los muestra. «Se apoyó en», con `FuentesChat`, llega en 11m.
- **Pruebas:** `rediseno-estudio-fuentes` (4) es nueva. La primera versión de «Fuentes consultadas» cambió la forma de cada fuente y rompió `foxy-study-demand-panels` y `frontend-study-workspace-views`, que leen el nombre como texto. Ahora una fuente sin página ni pasaje se dibuja como antes.

### Resultados

- `tests/rediseno-estudio-fuentes.test.mjs` (4), `foxy-study-demand-panels` y `frontend-study-workspace-views`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre fc530ec: 3745 pasan, 0 fallan.
- `npm run lint:boundaries` pasa. Compilación de la API sin errores. Web `tsc --noEmit` sin errores. Pasa `check-documentation`.
- **Fallo en el camino:** dos corridas anteriores de la suite se cortaron en las pruebas que leen «Fuentes consultadas». Se corrigió el componente, no las pruebas.
- **Sin probar con Gemini real:** las pruebas usan proveedores sintéticos. No se comprobó con un modelo real que el proveedor devuelva la página y el pasaje.
- **Fuera de 11k:** en CI, el verify de #135 falló una vez en el PNG de esquemas del servidor (`foxy-diagram-catalog`, `SERVICE_UNAVAILABLE`). Ese código no se tocó en este corte, y al relanzar el trabajo pasó.

## Parte 11l · Guardar como apunte (`SAVE_TURN_AS_NOTE`)

- Rama `claude/rediseno-estudio-guardar-apunte`, sobre la 11k. Es un cambio de contrato (ES-10): un comando nuevo, sin migración.
- **Comando:** `SAVE_TURN_AS_NOTE {conversationId, turnId}` en `conversations/application/commands.ts`. `command-policy` acepta sólo esos campos y el despachador de comandos lo envía a conversaciones.
- **Qué se guarda:** `conversations/domain/turn-note.ts` decide qué turno se puede guardar y con qué título.
  - Una respuesta de Foxy con texto se guarda con la primera línea como título.
  - Una explicación se guarda con su título.
  - Las prácticas, los planes y el mensaje del estudiante no se guardan.
- **El apunte:** es una creación `NOTE` con las fuentes copiadas, incluso la página y el pasaje de 11k, y queda unida a la conversación. La respuesta guarda `noteId`, y repetir el comando devuelve el mismo apunte.
- **Web:** `StudyTurn.noteId` y el tipo del comando. El botón llega en 11m.
- **Pruebas:** `rediseno-estudio-guardar-apunte` (4) es nueva.

### Resultados

- `tests/rediseno-estudio-guardar-apunte.test.mjs` (4): pasa.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre b3438b8: 3749 pasan, 0 fallan.
- `npm run lint:boundaries` pasa. Compilación de la API sin errores. Pasa `check-documentation`.
- **Sin IA:** el comando no llama a ningún proveedor; no gasta saldo.
- **Fuera de 11l:** en CI de #137 (11k), `integration-owned` falló una vez en `p7-authoring-integration` (ARQ-07, enlace de actividad) con `Failed to fetch` en mitad de una navegación. Ese código no se tocó en este corte; se relanzó el trabajo.

## Parte 11m · «Se apoyó en», «Guardar como apunte» y «Deshacer»

- Rama `claude/rediseno-estudio-acciones`, sobre la 11l. Sin cambios de contrato.
- **Fuentes:** `AccionesTurno` y `citasTurno` (`conversations/presentation/study-turn-actions.tsx`) muestran «Se apoyó en» con `FuentesChat` del corte 8 cuando cada fuente trae su pasaje. Si falta alguno, la respuesta anterior conserva «Fuentes consultadas».
- **Guardar como apunte:** en las respuestas de texto y en las explicaciones. Envía `SAVE_TURN_AS_NOTE`, y con `noteId` dice «Guardado como apunte». En una carpeta archivada no aparece.
- **Deshacer:** el anexo E §5.3 y la maqueta (`asistente.js`, «Descartar borrador») lo ubican al descartar un borrador de la colección.
  - Restaurar una carpeta eliminada no existe en la API, y la limpieza de archivos de carpetas eliminadas la vuelve irreversible. Por eso no se agregó un contrato: el `DELETE` se demora.
  - El borrador sale de la lista con el aviso «Descartamos «…»» y «Deshacer». El pedido sale cuando el aviso se cierra sin deshacer o al salir de Mi estudio. Si falla, el borrador vuelve con un aviso de error.
  - Los avisos del rediseño suman `alCerrar`, que corre una sola vez y nunca después de usar la acción, y `useAvisosSiHay`.
  - Se reemplaza la ventana «¿Eliminar este borrador?», que queda sólo sin proveedor de avisos. La prueba de navegador de la colección se actualizó al flujo nuevo.
- **Tamaño:** `study-workspace.tsx` baja de 678 a 674 líneas: el envío va en `guardarApunte` y el diálogo de fuentes se compactó.
- **Pruebas:** `rediseno-estudio-acciones` (7) es nueva. Se actualizaron `rediseno-estudio-coleccion-browser` y la lista de componentes que expande `descendants`.

### Resultados

- `tests/rediseno-estudio-acciones.test.mjs` (7), `frontend-study-workspace-views`, `foxy-study-demand-panels`, `rediseno-foxy-resultado` y `rediseno-estudio-coleccion`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre ab4ef5c (antes de pasarla sobre los resultados de 11l): 3756 pasan, 0 fallan.
- `tests/rediseno-estudio-coleccion-browser.test.mjs` sobre c9ef492, con Chromium y los servicios propios: pasa. Comprueba que «Deshacer» devuelve el borrador sin enviar nada y que, al cerrar el aviso, se elimina.
- `npm run lint:boundaries` pasa. Compilación de la API sin errores. Web `tsc --noEmit` sin errores. Pasa `check-documentation`.
- **Fallo en el camino:** expandir `AccionesMensaje` en el ayudante `descendants` rompió `rediseno-foxy-resultado`, que lo busca por sus props. Se quitó de la lista.
- **Límite:** si el aviso se descarta porque llegan más de tres, el `DELETE` sale recién al salir de Mi estudio.

## Parte 11n · Retiro de lo anterior

- Rama `claude/rediseno-estudio-retiro`, sobre la 11m. Sin cambios de contrato ni de comportamiento.
- **Se borraron** siete archivos que la aplicación ya no importaba desde 11g a 11m:
  - `study-tool-dock.tsx` y `study-tools-panel.tsx`;
  - `study-conversation.tsx` y `study-chat-composer.tsx`;
  - `study-history-panel.tsx` y `study-creations-panel.tsx`;
  - `study-chat-welcome.tsx`.

  También se borró `StudyRailMini` de `study-rail.tsx`. El tipo de la sugerencia de D2 pasó a `study-carpeta.tsx`.
- **Se conservan** `StudyRail`, que arma el panel de temas, y `StudyFolderOptions`, que lleva archivar, reactivar y eliminar (ES-7). Las dos siguen en uso.
- **Estilos:** se quitaron o recortaron 118 reglas con clases que sólo usaban esos componentes, en `expedition-desk.css`, `expedition-practice.css`, `parity-study-exact.css` y `parity-ai-fidelity.css`.
  - Una regla con varios selectores conserva los que siguen vivos.
  - `study.module.css` queda como está, con reglas del chat anterior (`.chat`, `.composer`, `.messages`). Mezcla reglas compactas, `studySurface` la exporta, y podarla pide revisarla aparte.
- **Pruebas:** `rediseno-estudio-retiro` (3) es nueva.
  - Se quitaron las pruebas de los componentes retirados: el redactor, la conversación, el dock, los paneles y los chips de temas del redactor.
  - Lo vigente ya estaba cubierto en las pruebas de la ventana (11i) y de la tarjeta de práctica (11j).
  - La prueba de la sugerencia de D2 pasó a `SugerenciaEstudio`.
  - En `expedition-desk`, el mínimo de reglas de la hoja bajó de 40 a 25 por el retiro.

### Resultados

- `tests/rediseno-estudio-retiro.test.mjs` (3), `expedition-desk`, `rediseno-foxy-retiro`, `rediseno-foundation`, `study-topic-map`, `study-ui-audit-regressions`, `frontend-study-workspace-views`, `study-workbench-ui` y `foxy-diagram-catalog`: pasan.
- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 5c228c0: 3756 pasan, 0 fallan.
- `npm run lint:boundaries` pasa. Compilación de la API sin errores. Web `tsc --noEmit` sin errores. Pasa `check-documentation`.
- **Fallo en el camino:** la primera poda dejó `.parity-chat-key-hint` dentro de una regla `@media` compacta de `parity-ai-fidelity.css`. La prueba nueva lo detectó y se quitó.
- **Pendiente:** podar `study.module.css` (reglas del chat anterior), aparte.

### Cierre del corte 11

Las partes 11.0 a 11n están en pull requests apiladas, sin merge ni despliegue. Primer paso pendiente: revisión humana de las PR del corte; el corte siguiente necesita su propia autorización.
