> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# F · Documentos (hojas PDF) y esquemas interactivos — relevamiento para el mapa de migración

Repo: rama `claude/rediseno-migracion-mapa`, commit e93df133. Sólo lectura. Rutas relativas a la raíz del repo.
Convención: **[leído]** = abrí el código y lo vi; **[inferido]** = deducido por nombre, búsqueda o lectura parcial.
Este dominio no es una pantalla de la app: es un **formato de salida** (hoja A4 / PDF) y un **componente** (visor de esquemas) que consumen Foxy AI (docente) y Mi Estudio (estudiante). Los endpoints que generan el contenido pertenecen a los dominios Foxy y Mi Estudio; acá se listan sólo los que llevan carga de documento o de esquema.

---

## 0. Respuestas directas a los puntos obligatorios

### (a) Cómo se genera HOY un PDF real

- **Las descargas del usuario se componen en el navegador con `pdf-lib` 1.17.1 + `@pdf-lib/fontkit` 1.1.1** (package.json:64, :73) [leído]. No hay navegador sin cabeza en producción (Playwright 1.64.1 sólo como dependencia de pruebas, package.json:98) [leído].
- **La API sí genera un PDF, pero sólo al publicar en Biblioteca**: `renderFoxyTextPdf` (apps/api/src/modules/foxy/publications/infrastructure/resource-pdf.ts:63-90) arma un PDF **etiquetado** (accesible, `StructTreeRoot`, idioma «es») con **Helvetica estándar**, desde el Markdown del recurso (resource-pdf-tagged.ts:1-30), con versión de renderizador reproducible `foxy-pdf-v2` (publications/domain/pdf-renderer-version.ts:1-3) y digest SHA-256. Lo invoca el worker de publicación (publication-worker.ts:5,13; pdf-worker-entry.ts:2) y se sirve por GET `/api/v1/foxy-ai/publications/:id/file` (http-routes.ts:197). Es lo que ve el estudiante en el aula; **no usa la plantilla FoxMind** (ni Nunito ni Literata) [leído]. Búsqueda: `PDFDocument\.create|\.addPage\(|pdf\.save\(` en apps/api/src y src/core sin pruebas → sólo esos dos archivos. El resto de `pdf-lib` en la API es para *validar/cargar* PDF subidos (files/custody/infrastructure/content-worker.ts:4,110,139; activity-document-worker.ts:9-10) [leído]. `modules/files` no convierte documentos a PDF; además ofrece una vista previa de texto de DOCX en Mi Estudio (`/study-folders/:id/docx-preview/:x`, study/folders/presentation/http.ts:44) [inferido].
- Del lado cliente hay **tres generadores** distintos [leído]:
  1. `apps/shared-ui/foxmind-pdf.ts` → `createFoxMindPdf(document, meta, assets)` (:44). Plantilla FoxMind (F0). Lo llama `foxmind-document-files.ts:33-42` (`downloadFoxMindPdf`), que baja las fuentes de `/foxmind/*.woff` y el logo/marca de agua. Se usa sólo si el Markdown guardado es canónico FoxMind (`isFoxMindMarkdown`, document-downloads.tsx:21,31-34).
  2. `apps/shared-ui/document-pdf.ts` → `createPrivateDocumentPdf` (:39). Plantilla **anterior**: sólo Nunito, logo + «FoxMind» en cabecera, número de página arriba/abajo, Markdown libre, ilustraciones opcionales. Es el camino para todo Markdown no canónico (plan de clase, rúbrica, explicación, apuntes viejos) en document-downloads.tsx:36-42, y para las hojas de texto del PDF de esquema (diagram-export.ts:49).
  3. `apps/shared-ui/diagram-export.ts` → `downloadDiagramPdf` (:38-52): hoja 1 = PNG del esquema (rasterizado en el navegador desde el SVG de `diagram-svg.ts`), apaisada si es ancho; después **copia las páginas de `createPrivateDocumentPdf`** con `diagramMarkdown(diagram)` (diagram-text.ts:10). O sea, el PDF de esquema NO usa la plantilla FoxMind.
- Word: `createFoxMindDocx` (src/core/domain/documents/foxmind-docx.ts:67) para canónicos y `createResourceDocument` (text-document.ts) para el resto (document-downloads.tsx:49-61) [leído].
- **No hay vista previa** antes de descargar: los botones «Descargar PDF» / «Descargar Word» generan y bajan directamente (document-downloads.tsx:70-73; typed-diagram.tsx:153-172) [leído]. Ver (e).

#### Tabla campo por campo: hoja de la maqueta vs PDF FoxMind actual (`foxmind-pdf.ts`)

| Elemento de la hoja | Maqueta (design/foxmind-rediseno) | Hoy en `foxmind-pdf.ts` | Estado | Fuente |
|---|---|---|---|---|
| Tamaño | A4 210×297 mm | A4 595,28×841,89 pt | igual | docs.css:93; foxmind-pdf.ts:29-30 [leído] |
| Franja de marca | Banda de 17 mm del color de acento, curvas de nivel blancas, wordmark crema a la izquierda y «Clase · N.º 04» a la derecha (sólo hoja 1) | Banda fina de 8 pt tricolor (color de materia 74 % + sol + naranja) sólo en hoja 1; logo + texto «FoxMind» en lago y tipo en mayúsculas a la derecha **en cada hoja**; curvas de nivel en color de materia arriba a la derecha | distinto. Ojo: la banda tricolor de 8 px es la del prototipo anterior aprobado con D7 (design/documentos-foxmind/index.html:53), así que la diferencia es entre dos referencias aprobadas | docs.js:62-65; docs.css:97-99; foxmind-pdf.ts:148-164, 211-213 [leído] |
| Cabecera de hojas 2…N | `hoja-cab2`: «Clase · N.º» + título en acento | Misma cabecera de marca que la hoja 1 (logo + tipo), sin título | distinto | docs.js:68; foxmind-pdf.ts:153-164 [leído] |
| Ruta (materia › unidad) | `hoja-ruta` con «›» en acento | `meta.trail` con primer paso en píldora pino y «›» | casi igual | docs.js:66; foxmind-pdf.ts:214-225 [leído] |
| Título con subrayado | Nunito 900 21 pt + barra naranja 18×1,3 mm | Nunito heavy 24 pt + barra naranja 40×4 pt | igual en concepto | docs.css:101; foxmind-pdf.ts:226-230 [leído] |
| Bajada | Literata itálica 11 pt | Literata itálica 12,5 pt (`dek`) | igual | docs.css:102; foxmind-pdf.ts:231-235 [leído] |
| Fila de datos | `[quien, nombre]`, Fecha y datos por familia (Formato, Lectura, Duración, Trabajo, Para, Criterios, Preguntas, Sesiones, Tipo, Partes…) | Fijos: Preparado para, Fecha, Nivel, Lectura; enmarcada con líneas | distinto (campos) | docs.js:22-23,25-58; foxmind-pdf.ts:236-254 [leído]. Ojo: la web nunca llena `preparedFor`, `level`, `serial` ni `subjectColor` (búsqueda `preparedFor|subjectColor|serial:|level:` en apps/web/src sin resultados relevantes); Foxy pasa sólo `kindLabel` (FoxyResourceWorkspace.tsx:273, y **ningún `meta` a las descargas**, :673-678) y Mi Estudio sólo `trail` (study-workspace.tsx:366) [leído]. En la práctica el PDF real muestra sólo **Fecha** (puesta por document-downloads.tsx:25) y **Lectura** |
| «Tu ruta» | bloque `d-ruta` con `ul` | «TU RUTA» + «Al terminar vas a poder:» + objetivos numerados en círculos naranja | igual en contenido | docs.js:28; foxmind-pdf.ts:256-276 [leído] |
| Bloques rotulados | idea, def, ej, ojo, con, comp, fuente (rótulo + ícono a la izquierda, fondo de color) | key, definition, example, warning, connection, check, source (rótulo en mayúsculas arriba, fondo + filete) | mismo conjunto, distinto dibujo | docs.js:9,13; foxmind-pdf.ts:327-374; foxmind-document.ts:11,58-61 [leído] |
| Glosario al margen | Nota absoluta en columna derecha de 41 mm **al lado** del bloque que la usa (`con-margen`, cuerpo con padding-right 46 mm) | Notas de la sección dibujadas **antes** de los bloques, alineadas a la derecha (ancho 190 pt) pero apiladas en vertical, el texto sigue a ancho completo | distinto (el prototipo anterior sí tenía columna de margen real: design/documentos-foxmind/index.html:55-59) | docs.js:29,72; docs.css:107-108; foxmind-pdf.ts:288-297 [leído] |
| Marca de agua | Trazo del zorro (`foxmind-trazo.webp`), una vez por hoja, abajo a la derecha, 6 % | `foxmind-trazo-marca.png` repetido en vertical sobre el margen derecho (opacidad en el PNG) | casi igual | docs.js:64; docs.css:95; foxmind-pdf.ts:144-147; foxmind-document-files.ts:38 [leído] |
| Pie | Zorro + título + «FoxMind» + **«Hoja n de N»** | Filete + logo + tema (último paso de la ruta o título) + **«Página n de N»** | distinto texto | docs.js:70,82; foxmind-pdf.ts:412-423 [leído] |
| Tipografías | Nunito (títulos y rótulos) + Literata (lectura) | Nunito regular/extrabold + Literata regular/semibold/itálica embebidas por subconjunto | igual | docs.css:2-4,110; foxmind-pdf.ts:51-57; foxmind-document-files.ts:35-37 [leído] |
| Justificado y división silábica | No (alineado a la izquierda) | Sí: justificado + guiones con `spanishHyphenationPoints`, sangría de primera línea | producto más rico (D7 lo pide) | foxmind-pdf.ts:85-135, 300-308; propuesta D7 :230 [leído] |
| Acento por familia | brasa (apunte, esquema), lago (plan), pino (rúbrica, repaso), corteza (quiz, práctica) | Un único color: el de la materia (`subjectColor`) o pino | distinto concepto | docs.js:8; docs.css:94; foxmind-pdf.ts:61 [leído]. La propuesta dice ambos: franja «con el color de la materia» (:127) y «el mismo esqueleto cambia de acento según el tipo» (:143); el registro de la maqueta dice que el acento por familia es «detalle propio de la maqueta» (work-log 2026-12-05:765) → sección 5 |
| Ningún bloque partido entre hojas | Sí: paginador por átomos; un título nunca queda solo; modo «prieto» si la última hoja queda casi vacía | **No**: un bloque largo se pinta en tramos por página (`segments`), y los párrafos parten por líneas; sólo se evita el título huérfano (`ensure(... + 60)`) | distinto | docs.js:73-87; foxmind-pdf.ts:177-180, 283, 355-366 [leído] |
| Para comprobar / Fuentes | Bloque «Para comprobar» y bloque «Fuente» | Sección final «Para comprobar» con respuestas + «FUENTES» numeradas | equivalente | foxmind-pdf.ts:376-410 [leído] |
| Esquema inserto | `figure.d-fig` con dibujo estático numerado + leyenda | No soportado dentro del documento FoxMind | falta | docs.js:53-57 [leído]; propuesta §6 :139 lo pide [leído] |
| Preguntas con renglones / casillas, hoja de respuestas aparte | Sí (quiz, práctica) | No existe en ningún generador | falta | docs.js:14-15,45-47 [leído] |

#### Opciones razonables para el PDF real

| Opción | Qué es | A favor | Costos / riesgos |
|---|---|---|---|
| A. Ampliar `foxmind-pdf.ts` (pdf-lib en el navegador) | Agregar familias (plan, rúbrica, quiz, repaso, práctica, esquema), acento por familia, notas al margen reales, paginador atómico, pie «Hoja n de N», figura de esquema | Ya existe, probado (tests/foxmind-document.test.mjs:160-185), sin servidor ni costo de infraestructura; ya justifica y divide sílabas (D7); funciona offline una vez cargado | Todo el dibujo es a mano (coordenadas en pt): cada familia nueva es mucho código; la vista previa HTML y el PDF serían **dos renderizadores que hay que mantener iguales**; el esquema tendría que embeberse como PNG/SVG rasterizado (hoy ya se hace en diagram-export.ts) |
| B. Imprimir HTML (lo que hace la maqueta) | Componer las hojas A4 en React con CSS de impresión y usar `window.print()` («Guardar como PDF») | Un solo renderizador para vista previa e impresión (igual que la maqueta, docs.js:90-104); CSS comparte tokens con la app; el esquema reutiliza el mismo componente SVG | «Descargar PDF» deja de ser una descarga directa: depende del diálogo del navegador (márgenes, encabezados del navegador, colores de fondo si el usuario no los activa; la maqueta no llegó a mirar los colores impresos, work-log :812); sin división silábica controlada (sólo `hyphens: auto`); los resultados varían entre navegadores; el paginador por medición del DOM requiere fuentes cargadas (docs.js:88) |
| C. Generar en servidor | Endpoint que devuelve el PDF (HTML+navegador sin cabeza, o pdf-lib en Node) | Archivo idéntico en todos los clientes; **ya existe un antecedente**: el PDF etiquetado de publicación (`resource-pdf.ts`, worker + versión reproducible); unificarlo daría la misma hoja en la descarga del docente y en la Biblioteca del aula | Nuevo endpoint con permisos, CPU/memoria, cola; hoy no hay navegador sin cabeza en producción; pdf-lib en Node no resuelve los dos renderizadores (vista previa HTML + PDF); cambiar el PDF de publicación exige versión nueva de renderizador (`foxy-pdf-v3`) y conservar la reproducción de v1/v2 (pdf-renderer-version.ts:1-3) |
| A+B híbrido | Vista previa HTML paginada (como la maqueta) + «Descargar PDF» con pdf-lib + «Imprimir» con `window.print()` | Cumple la maqueta (vista previa, imprimir, descargar) | Paridad visual entre dos motores; doble prueba |

### (b) Tipos de esquema y campos del nodo

#### Tipo por tipo

| Maqueta (`FM.ESQUEMAS`, esquemas.js:7) | Tipo en `visual.ts:14` | Interacción maqueta | Interacción hoy (typed-diagram.tsx + diagram-layout.ts) | Estado |
|---|---|---|---|---|
| `mapa` Mapa conceptual | `CONCEPT_MAP` (también v1/v2 sin tipo) | Tocar idea → atenúa lo no vecino y muestra «Se relaciona con»; tocar relación → texto completo (esquemas.js:78-84,109,112) | Seleccionar caja o rótulo de flecha → detalle; sin atenuación (typed-diagram-canvas.tsx:62-100) | SE MODIFICA (interacción) [leído] |
| `arbol` Árbol desplegable | `TREE` (≤4 niveles, catalog :52, :144-149) | Ramas abren/cierran, «Abrir todo / Cerrar todo», resumen «n partes adentro» (esquemas.js:86-87,123,143,148) | Árbol dibujado completo, sin plegado (diagram-layout.ts:188; canvas sin `aria-expanded`) | SE MODIFICA [leído] |
| `proceso` Proceso o ciclo (con «vuelta»: «si no coincide, se vuelve al paso 1») | `PROCESS` y `CYCLE` (dos tipos; ciclo = flecha del último al primero) | Paso a paso con Anterior/Siguiente y flechas; pasos futuros «Todavía no llegaste» (esquemas.js:89-92,121,146,156-158) | Dibujo completo; Explorar no tiene paso a paso (sólo Presentar) | SE MODIFICA; el «vuelta» de la maqueta ≈ CYCLE o un texto aparte → sección 5 [leído] |
| `tiempo` Línea de tiempo | `TIMELINE` (`when` obligatorio, sin flechas) | Hitos alternados arriba/abajo, Empezar/Anterior/Siguiente, flechas | Eje con cajas; selección libre (diagram-layout.ts:191; canvas :69,85) | SE MODIFICA [leído] |
| `cuadro` Cuadro comparativo | `COMPARISON` (2-4 nodos = columnas; `criteria` 2-8 filas) | Tocar columna/criterio resalta; «Resaltar diferencias» marca filas iguales/distintas | Encabezados de fila y columna seleccionables; detalle con valores por columna; sin «Resaltar diferencias» (typed-diagram.tsx:60-69; canvas :101-117) | SE MODIFICA [leído] |
| `causa` Causa y consecuencia | `CAUSE_EFFECT` (DAG sin ciclos) | Tres cadenas fijas de 3 eslabones con cabecera «Lo que hacés / Qué provoca / Cómo termina»; tocar resalta la cadena | Grafo por capas genérico (`layered`, diagram-layout.ts:193); sin resaltado de cadena | SE MODIFICA; la maqueta impone forma 3×3 que el modelo no exige → sección 5 [leído] |

#### Campo por campo del nodo

| Campo (maqueta) | Modelo (`visual.ts`) | Prompt / validación API (v3) | Persistido | Lector actual | Estado |
|---|---|---|---|---|---|
| Rótulo `l` | `label` (:15) | requerido, ≤120 (diagram-catalog.ts:84-91, :188-190) | Sí | Sí | SE MANTIENE [leído] |
| Explicación `exp` | `explanation?` (:15) | requerido en v3 (catalog :89, schema :189); el prompt pide «una o dos frases» (:66) | Sí | Sí (typed-diagram.tsx:42) | SE MANTIENE [leído] |
| Ejemplo `ej` | `example?` | opcional ≤600; prompt: «Si ayuda, agregá example…» (:67) | Sí | Sí (:43) | SE MANTIENE [leído] |
| Fuente `f` | `source?` (texto libre) | opcional ≤200; «nombre del material del que sale; no inventes fuentes» (:67) | Sí | Sí (:44) | SE MANTIENE; la maqueta muestra ««03 - Ecuaciones…», sección 2» (esquemas.js:8): el modelo no vincula a un material/página real → sección 5 [leído] |
| Fecha del hito `cuando` | `when?` (sólo TIMELINE) | ≤80; regla por tipo (:150, :155) | Sí | Sí (:40) | SE MANTIENE [leído] |
| Relaciones (rótulo + explicación) | `edges[{from,to,label,explanation?}]` | requerido label+explanation en v3 (:93-96) | Sí | Sí (detalle de relación, :50-58) | SE MANTIENE [leído] |
| «Se relaciona con» (vecinos) | derivable de `edges` | — | — | No se muestra | SE MODIFICA (sólo UI) [leído] |
| Valores por columna del cuadro | `criteria[{label, values[], explanation?}]` | (:97-101) | Sí | Sí | SE MANTIENE [leído] |
| Ayuda contextual por tipo (`ayuda`) | No en el modelo (texto fijo de UI) | — | — | No | SE CREA (texto de UI, no de datos) [leído] |
| Pregunta de repaso | `challenge?{question,answer}` | opcional (:191-192) | Sí | Sí, debajo (typed-diagram.tsx:13-35) | La maqueta no la muestra → sección 5 [leído] |
| `description` accesible | requerido | requerido ≤5000 | Sí | Portada (`VisualCreationCover`) y PDF | La maqueta no la muestra → sección 5 [leído] |

Persistencia [leído]: esquemas del docente en `FoxyVisualAsset.diagram Json?` (prisma/schema.prisma:1439, modelo que empieza antes de la línea 1425); esquemas del estudiante dentro de `StudyFolder.state Json` (schema.prisma:1552-1567), en `StoredStudyCreation.diagram` (apps/api/src/modules/study/domain/state.ts:103). Validación de lectura: `parseFoxyDiagram` (visual-validation.ts:35) deriva v3 a `parseDiagramV3` (diagram-catalog.ts:162) y conserva v1/v2.

### (c) Modos y acciones: qué existe hoy (F4 integrado)

| Acción | Maqueta | Hoy | Estado |
|---|---|---|---|
| Explorar | Pestaña «Explorar» (esquemas.js:128) con detalle por tipo | Radio «Explorar» (typed-diagram.tsx:199-202) con `DiagramDetail` | SE MODIFICA (interacción por tipo) [leído] |
| Ponete a prueba | Casilleros «¿?» en el dibujo; tocar casillero + tocar opción del banco (botones); «Comprobar» → «Acertaste n de N»; «Otra ronda» (esquemas.js:68-69,125-126,150-153). Huecos elegidos a mano por tipo (`huecos`, 3-5) | Casilleros numerados en el dibujo + **formulario con un `select` por casillero** debajo; Comprobar / Otra ronda; corrección por texto; huecos deterministas ≈ 1/3 de nodos (1-4) o 1/4 de celdas (1-6) (typed-diagram.tsx:82-117; diagram-practice.ts:22-43) | SE MODIFICA (forma de elegir) [leído] |
| Presentar | Sólo docente (foxy.js:106,149; README :83). Abre un diálogo grande con **el mismo esquema interactivo** (Explorar/Ponete a prueba), letra más grande | Sólo docente (typed-diagram.tsx:205); `DiagramPresentation` a pantalla completa **paso a paso**, con flechas/Re Pág/Av Pág/Inicio/Fin, «Mostrar todo», «Pantalla completa» (:119-150). La spec lo pide así: «el docente además lo presenta paso a paso en pantalla completa» (spec :133) | Diferencia → sección 5 [leído] |
| Ver en grande | Botón en **toda** tarjeta de resultado (chat.js:61) → diálogo `muy` con el mismo cuerpo (chat.js:68) | No hay botón equivalente (búsqueda `Ver en grande|Ampliar|requestFullscreen|window\.print|@media print` en apps/web/src y apps/shared-ui: sólo «Pantalla completa» de Presentar, typed-diagram.tsx:145, y un `@media print` en foxmind-document.module.css:108). Lo más cercano: `VisualFocusPage` (interactive-diagram.tsx:10-33) cuando el lector se abre `inline` (reemplaza el chat, «Volver al chat») y los diálogos `Dialog` de los lectores | SE CREA (UI) [leído] |
| Exportar imagen | «Imagen» (docente y estudiante) → en la maqueta sólo aviso (chat.js:69) | «Descargar imagen» PNG en el navegador (typed-diagram.tsx:169; diagram-export.ts:33-35); el docente además tiene «Descargar archivo visual» = PNG del servidor (foxy-visual-reader.tsx:74) | SE MANTIENE [leído] |
| Exportar PDF | «PDF» → vista previa con hoja FoxMind: dibujo estático numerado + leyenda «Qué dice cada parte» + «Cómo se relacionan» + bloque Fuente (docs.js:53-57) | «Descargar PDF» directo: hoja 1 con PNG + páginas de `document-pdf.ts` con el texto (diagram-export.ts:38-52) | SE MODIFICA [leído] |
| v1/v2 (históricos) | No existen en la maqueta | `ClassicDiagram` (interactive-diagram.tsx:70-167): sin Ponete a prueba ni exportación; «Proyectar» para docente | Sección 5 (spec :131 «Los lectores conservan una presentación legible para creaciones históricas») [leído] |

### (d) Tipos de documento con hoja en la maqueta vs modelo actual

| Familia en la maqueta (docs.js:8,20) | Quién la descarga en la maqueta | Hoy en el producto | Generador hoy | Estado |
|---|---|---|---|---|
| `apunte` con formatos Apunte / Material teórico por secciones / Guía de lectura / Ficha (chat.js:121) | Docente: «Preparar un apunte» (foxy.js:92-97, PDF+Word); estudiante: «Preparar un apunte» sin elegir formato (estudio.js:102-105) | Docente: `teacherMaterialFormats` = apunte, guia-teorica, guia-lectura, ficha (foxy-material.ts:7,12) en formato FoxMind. Estudiante: NOTE en formato FoxMind (`applyFoxMindDocument`, study-engine.ts:170-179), etiqueta siempre «Apunte» (study-creation-editor.tsx:45) | `foxmind-pdf.ts` | SE MANTIENE (modelo); SE MODIFICA (hoja) [leído] |
| — | — | `resumen` y `glosario` existen en `foxMindDocumentFormats` (foxmind-document.ts:29,63-66) pero **ninguna herramienta los ofrece** (búsqueda `foxMindDocumentFormats|foxMindFormatLabels|'glosario'|'resumen'` en apps y src/core: sólo el modelo y foxy-material.ts:1,15) | — | Sección 5 [leído] |
| `plan` Plan de clase (momentos, barra de tiempos, «Cómo explicarlo», notas con renglones) | Docente (foxy.js:46) | Markdown libre con secciones y minutos (`TeacherPlanningReader`, teacher-planning.tsx:8-37; `TeacherLessonTimeBar`, FoxyResourceWorkspace.tsx:783) | `document-pdf.ts` (plantilla anterior) [inferido: el Markdown de plan no es canónico FoxMind, así que cae en document-downloads.tsx:36; no leí su prompt] | SE MODIFICA [leído] |
| `rubrica` Rúbrica (tabla criterios × niveles, pesos, devolución) | Docente (foxy.js:58) | Markdown con estructura de rúbrica (`readTeacherRubric`, teacher-planning.tsx:9-22) | `document-pdf.ts` [inferido, idem plan] | SE MODIFICA [leído] |
| `quiz` Quiz (hoja para entregar + hoja de respuestas aparte) | Docente (foxy.js:61, PDF+Word) | `FoxyQuiz` con opciones `{text, correct, feedback}` y criterios de desarrollo (foxy-quiz.ts:7-21,66) — alcanza para la hoja de respuestas. **Sin descarga**: el pie oculta `DocumentDownloads` si es quiz (FoxyResourceWorkspace.tsx:659 `!quiz`) | ninguno | SE CREA (descarga) [leído] |
| `esquema` (seis tipos) | Docente (foxy.js:106) y estudiante (estudio.js:109) | `FoxyDiagram` v3 | `diagram-export.ts` (PNG + `document-pdf.ts`) | SE MODIFICA [leído] |
| `repaso` Plan de repaso (sesiones con casillas) | Estudiante (estudio.js:84, sólo PDF) | REVIEW_PLAN existe como acción (src/core/domain/study/engine.ts:15) pero sin descarga: `DocumentDownloads` tiene sólo 3 consumidores (FoxyResourceWorkspace.tsx:673, study-creation-editor.tsx:138, study-practice-report-view.tsx:44) | ninguno | SE CREA [leído] |
| `practica` Hoja de práctica (preguntas con casillas/renglones + respuestas aparte) | Estudiante: el pie compartido de Practicar / Preparar una evaluación / Crear ejercicios lleva PDF+Word (estudio.js:76, función `sesion` llamada en :92 Práctica, :95 Simulacro y :112 Ejercicios) y `docDe` mapea `.ses` a `practica` (docs.js:20,45-47); el registro reporta «ejercicios 3 hojas» (work-log 2026-12-05:791). **Contradicción**: README:83 dice que «Practicar» y «Preparar una evaluación» no tienen hoja PDF | Práctica/simulacro/ejercicios sin descarga | ninguno | SE CREA (al menos ejercicios); alcance → sección 5 [leído] |
| Informe de práctica | La tarjeta `FM.informe` tiene PDF+Word (estudio.js:127) pero `docDe` no lo reconoce → muestra el aviso «Descargamos el PDF» (docs.js:20-21,94) | Existe: `practiceReportDocument` → Markdown canónico FoxMind (study-practice-report.ts:7,148) con descarga (study-practice-report-view.tsx:44) | `foxmind-pdf.ts` | Sección 5 (la maqueta no lo diseña) [leído] |
| Explicación («Entender un tema») | Sin descarga en la maqueta (no figura en `bajar`) [inferido por grep de `...bajar`] | `EXPLANATION` usa `DocumentReader` con «Ponete a prueba» y descarga PDF/Word (study-creation-editor.tsx:45-46,125,138) | `document-pdf.ts` | Sección 5 [leído] |

### (e) Vista previa antes de descargar

**No existe** [leído]. `DocumentDownloads` genera y descarga al tocar (document-downloads.tsx:27-48, 70-73); el PDF de esquema también (typed-diagram.tsx:156-172). Tampoco hay botón «Imprimir» (no hay `window.print` en apps/web/src ni apps/shared-ui); sólo existe un `@media print` para el lector FoxMind (foxmind-document.module.css:108), que permitiría imprimirlo con Ctrl+P [inferido sobre su efecto]. Lo más parecido a una vista de hoja es el lector `FoxMindDocumentReader` (foxmind-document-reader.tsx:52-100), que dibuja una «hoja» continua (sin paginar, sin «Hoja n de N») dentro del lector, con las respuestas plegadas en `<details>`. La maqueta pide: diálogo «Así queda el PDF», hojas A4 escaladas, «Imprimir» y «Descargar PDF», y la ruta suelta `#/hoja/<id>` (docs.js:94-97, 115-117).

### (f) Literata en apps/web/public

**Sí** [leído]. `apps/web/public/foxmind/` contiene `literata-regular.woff`, `literata-semibold.woff`, `literata-italic.woff` (para pdf-lib), `literata-variable.woff2`, `literata-italic-variable.woff2` (para CSS) y `OFL-Literata.txt`. Se declaran como `@font-face` en `apps/web/src/application/shell/styles/parity-foundation.css:3-4` (pesos 400-600) y se usan en `apps/shared-ui/foxmind-document.module.css:8`. La maqueta trae su propia copia en `design/foxmind-rediseno/assets/fonts/` (docs.css:2-3, pesos 200-900). Nunito también está (`nunito-regular.woff`, `nunito-extrabold.woff`, `nunito.ttf`). No está en `apps/web/public/fonts/` (sólo Fredoka) [leído].

### (g) `interactive-diagram` vs `typed-diagram`

**No son dos lectores rivales: es un despachador y una implementación** [leído].
- `apps/shared-ui/interactive-diagram.tsx` exporta: `VisualFocusPage` (:10), `VisualCreationCover` (:35), `InteractiveDiagram` (:54, despacha: v3 → `TypedReader` → `TypedDiagram`; v1/v2 → `ClassicDiagram`) y `ClassicDiagram` (:70, lector histórico de v1/v2). Lo importan: `features/foxy/visuals/foxy-visual-reader.tsx:6` (docente), `features/study/creations/study-diagram-reader.tsx:5` (estudiante) y `features/study/creations/study-image-preview.tsx:4` (sólo `VisualCreationCover`).
- `apps/shared-ui/typed-diagram.tsx` (lector v3: modos, práctica, presentación, exportación) sólo lo importa `interactive-diagram.tsx:6` y las pruebas (tests/foxy-diagram-reader.test.mjs:11,217). `typed-diagram-canvas.tsx` sólo lo importa `typed-diagram.tsx:7`.
- CSS: `interactive-diagram.module.css` lo usan además `foxy-visual-reader-dialog.tsx:6`, `foxy-visual-reader.tsx:7`, `study-diagram-reader.tsx:6` y **`study/ui/study-referenced-materials-dialog.tsx:3`** (fuera del dominio). `typed-diagram.module.css` sólo los dos componentes typed.
- Duplicación real: `ClassicDiagram` (v1/v2) y `TypedDiagram` (v3) resuelven lo mismo con dos dibujos. El vivo para todo lo nuevo es `TypedDiagram`; `ClassicDiagram` sólo sirve a creaciones históricas (v1/v2 todavía aceptados por el validador y, en Mi Estudio, «sin tipo pedido, un v2 todavía se acepta», work-log F4 :44).

---

## 1. «Pantallas» del dominio

| Ruta maqueta | Qué muestra | Acciones | Equivalente hoy | Qué cambia |
|---|---|---|---|---|
| Vista previa «Así queda el PDF» (diálogo desde «PDF» de cualquier tarjeta: docs.js:94-97; disparada por `fx-bajar` con `data-f="pdf"`, chat.js:69) | Hojas A4 paginadas y escaladas al ancho (`--z`), subtítulo «Clase · n hojas A4», estado «Armando las hojas…», aviso «Tamaño A4. Lo que cambiaste en pantalla ya está en la hoja.» | Imprimir (`window.print()`), Descargar PDF, Cerrar | No existe. Descarga directa desde `DocumentDownloads` y `ExportButtons` | Nueva vista previa, paginador, impresión [leído] |
| `#/documentos` muestrario (docs.js:110-113) | Tarjetas por grupo: Para la clase (plan, rúbrica, quiz), Para leer y estudiar (apuntes en 4 formatos), Esquemas (6) | Abrir vista previa | No existe | Es herramienta de la maqueta (botón «Documentos PDF» en la barra de la maqueta, work-log :777). [inferido] que no se migra como pantalla de producto → sección 5 |
| `#/hoja/<id>` hoja suelta (docs.js:115-117) | Una hoja sin ventana, para imprimir directo; «Volver a Documentos en PDF»; error «No encontramos ese documento.» | Imprimir del navegador | No existe | Idem [inferido] |
| Visor de esquema dentro de la tarjeta del chat (esquemas.js:119-131, `FM.esquemaHtml`) | Selector Explorar / Ponete a prueba, barra por tipo, lienzo, detalle o banco + pie | ver (c) | `InteractiveDiagram` dentro de `FoxyVisualReader` (panel, inline o diálogo: foxy-visual-reader.tsx:80-85) y de `StudyDiagramReader` (study-diagram-reader.tsx:34-35) | Interacción por tipo; tarjeta con pie de acciones; «Ver en grande» [leído] |
| «Ver en grande» (chat.js:61,68) | Diálogo grande con el cuerpo de la tarjeta | Cerrar | `VisualFocusPage` (inline) | ver (c) |
| «Presentar» (foxy.js:149) | Diálogo grande, título = tema, «Terminar la presentación» | — | `DiagramPresentation` paso a paso | ver (c) |

Las filas «Ver en grande» y «Presentar» son [leído] (citas en la sección 0 (c)).

Estados: la maqueta sólo modela «Armando las hojas…» y el aviso de descarga; no modela error de generación ni sin saldo para el PDF (correcto: descargar no consume IA, spec :135). Hoy existen «Preparando PDF…» y errores «No pudimos descargar el PDF. Volvé a intentarlo.» / «…el Word…» (document-downloads.tsx:44,59,71) y «No pudimos descargar la imagen…» (typed-diagram.tsx:163) [leído]. Roles: Presentar sólo docente en ambos lados; firmas de la hoja «Preparado por» (docente, foxy.js:64) y «De» (estudiante, estudio.js:36) [leído].

Componentes actuales que quedarían sin uso si se migra como la maqueta: ver sección 4.

---

## 2. Inventario de endpoints que llevan documento o esquema

No hay endpoint que devuelva el PDF/Word de una descarga personal: eso es cliente. El único PDF del servidor es el de publicación (fila final de la tabla). Los documentos viajan como Markdown canónico dentro de recursos/creaciones; los esquemas como JSON `FoxyDiagram`. El inventario completo de Foxy y de Mi Estudio corresponde a esos dominios; acá van sólo los que cargan este formato.

| Método y ruta | Registro API | Contrato / dominio | Proxy web | Consumidor web |
|---|---|---|---|---|
| POST `/api/v1/foxy-ai/conversations/:id/visuals` (pedir esquema/imagen) | apps/api/src/modules/foxy/presentation/http-routes.ts:116-129; prefijo en apps/api/src/bootstrap/foxy-host.ts:20 y http-routes.ts:262 | `StartFoxyVisual` (visual.ts:5-12), `parseStartFoxyVisual` (visual-validation.ts:27); el tipo pedido viaja en la 1.ª línea del prompt (`diagramRequestLine`, diagram-catalog.ts:37) | apps/web/pages/api/v1/foxy-ai/[[...path]].ts + apps/web/src/application/server/foxy-proxy.ts:11 | features/foxy/api/foxy-client.ts:273; foxy-visual-workspace.tsx:46,187 [leído] |
| GET `…/conversations/:id/visuals` y `…/visuals/:jobId` | http-routes.ts:130-136 | `FoxyVisualJob` [inferido] | foxy-proxy.ts:11-12 | foxy-client.ts:280,288 [leído] |
| POST `…/visuals/:jobId/cancel` | http-routes.ts:107-114 | — | foxy-proxy.ts [inferido] | foxy-client.ts:286 [leído] |
| GET `/api/v1/foxy-ai/assets/:id` (inspección con `payload.diagram`) | http-routes.ts:77-86 | `FoxyPrivateAssetInspection` (src/core/domain/foxy/asset.ts) [inferido]; lectura valida con `parseFoxyDiagram` (private-asset-read-repository.ts:29) | foxy-proxy.ts:13 | foxy-client.ts:290; foxy-visual-reader.tsx:38-44 [leído] |
| GET `/api/v1/foxy-ai/assets/:id/file?mode=preview|download` (PNG del servidor) | http-routes.ts:87-90 | PNG de `diagram-renderer-layout.ts:50` (`createTypedDiagramSvg`) rasterizado con sharp (diagram-renderer-entry.ts:9) | foxy-proxy.ts:15 | foxy-client.ts:312; foxy-visual-reader.tsx:50-52,72 [leído] |
| PATCH `/api/v1/foxy-ai/assets/:id/editorial` (título y descripción) | http-routes.ts:69-76 | — | foxy-proxy.ts:14 | foxy-client.ts:295 [leído] |
| POST `/api/v1/foxy-ai/conversations/:id/turns/:turnId/resource` (crea recurso de texto: material FoxMind, plan, rúbrica, quiz) | http-routes.ts:147-151 | Material: `foxyMaterialResponseSchema` (foxy-prompt.ts:97-99) → `materialMarkdown` (foxy-response.ts:37-42) | foxy-ai proxy | [inferido] cliente de recursos en foxy-client.ts |
| POST `/api/v1/study-folders/:id/commands` (GENERATE `kind` NOTE / OUTLINE con `diagramType`; edición de creaciones) | apps/api/src/modules/study/folders/presentation/http.ts:44; bootstrap apps/api/src/bootstrap/study-transport.ts [inferido]; campos en study/domain/command-policy.ts:9 | `StudyAction` (src/core/domain/study/engine.ts:15); esquema de salida study-response-schema.ts:52,60; motor study-engine.ts:73-76,167-177 | apps/web/pages/api/v1/study-folders/[[...path]].ts | features/study/api/study-http.ts:91,106 [leído] |
| GET `/api/v1/foxy-ai/publications/:id/file?mode=…` (PDF etiquetado de un texto publicado en Biblioteca) | http-routes.ts:197; generado por el worker de publicación con `renderFoxyTextPdf` (publications/infrastructure/resource-pdf.ts:63; publication-worker.ts:5,13; pdf-worker-entry.ts:2) | Versión `foxy-pdf-v2`, reproducibles v1/v2 (publications/domain/pdf-renderer-version.ts:1-3) | foxy-ai proxy [inferido] | foxy-client.ts:357; FoxyResourceWorkspace.tsx:147 [leído] |

Trabajos en segundo plano [leído]: worker de visuales `apps/api/src/modules/foxy/visuals/infrastructure/visual-worker.ts:105` (valida el diagrama) y renderizador `diagram-renderer.ts:32`; proveedor `providers/foxy-diagram-adapter.ts:34,62` (perfil v4 pide v3 con `diagramGuidance`/`diagramSchemaV3`).
Scripts que tocan visuales: `scripts/foxy-browser-live.mjs:41`, `scripts/foxy-provider-journey.mjs:44` [inferido: generan PNG sintético].

---

## 3. Contratos frente a la maqueta

Salvo marca en contrario, cada fila es **[leído]** (sustentada en las citas de las secciones 0 y 2).

| Dato / acción de la maqueta | Pieza involucrada | Estado | Detalle |
|---|---|---|---|
| Bloques idea/def/ej/ojo/con/comp/fuente, «Tu ruta», bajada, notas | `FoxMindDocument` (foxmind-document.ts:11-41) | SE MANTIENE | Mismo conjunto [leído] |
| Datos de la cabecera por familia (Duración, Trabajo, Para, Criterios, Preguntas, Formato, Sesiones, Horario, Evaluación, Tipo, Partes) | `FoxMindDocumentMeta` (:44-56) | SE MODIFICA | Agregar `facts: [label, value][]` (o equivalentes) y `family`/`accent`; hoy fijos (Preparado para, Fecha, Nivel, Lectura) [leído] |
| «Preparado por / De» + nombre | `meta.preparedFor` | SE MODIFICA | Hoy la etiqueta es «Preparado para» (foxmind-pdf.ts:238) y la web nunca lo llena [leído] |
| Número de documento «N.º 04» | `meta.serial` | Decisión | En la maqueta es de adorno (README :82) → sección 5 |
| Plan de clase como documento estructurado | Markdown libre (teacher-planning-model) | SE MODIFICA o SE CREA | Para la hoja de la maqueta (momentos con minutos, barra, idea, «mirá») hace falta leer la estructura del Markdown (ya parcial: `readTeacherLessonPhase`, teacher-planning.tsx:28) o un tipo de documento nuevo [leído] |
| Rúbrica como tabla | `readTeacherRubric` (teacher-planning.tsx:10) | SE MANTIENE (dato) / SE MODIFICA (salida) | El dato estructurado ya existe del lado web [leído] |
| Quiz con hoja de respuestas | `FoxyQuiz` (foxy-quiz.ts:7-21) | SE MANTIENE (dato); SE CREA descarga | Quitar el `!quiz` del pie o agregar una descarga propia [leído] |
| Plan de repaso / práctica en papel | Estado de Mi Estudio (REVIEW_PLAN, prácticas) | SE CREA (sólo cliente) | Sin endpoint nuevo si se compone en el navegador [inferido] |
| Esquema en la hoja: dibujo estático numerado + leyenda | `FoxyDiagram` + `diagram-svg.ts` | SE MODIFICA (cliente) | Los datos alcanzan (partes, relaciones, ejemplo, fuente, `when`); falta numerar y componer en hoja FoxMind [leído] |
| Seis tipos | `FoxyDiagramType` (visual.ts:14) | SE MANTIENE | Más `CYCLE` como variante [leído] |
| Interacción por tipo (plegar, paso a paso, resaltar, cadenas) | `typed-diagram*.tsx` | SE MODIFICA (UI) | Ningún contrato nuevo [leído] |
| Ponete a prueba por toque | `diagram-practice.ts` | SE MANTIENE (dominio) / SE MODIFICA (UI) | El banco y la corrección ya existen [leído] |
| Vista previa, imprimir | — | SE CREA (cliente) | ver (a) |
| Descargar PDF de cualquier tarjeta | `DocumentDownloads`, `diagram-export.ts` | SE MODIFICA | Unificar en la plantilla FoxMind |
| Generación del documento/esquema por IA | foxy-prompt.ts, study-response-schema.ts, diagram-catalog.ts | SE MANTIENE | Salvo que se pidan familias nuevas al proveedor (plan/rúbrica estructurados) → sección 5 |
| Endpoints de la sección 2 | — | SE MANTIENE | Ninguno queda sin consumidor por la maqueta [leído] |
| PDF publicado en Biblioteca con la hoja FoxMind | `renderFoxyTextPdf` (Helvetica, Markdown) | SE MODIFICA (si se decide) | La maqueta no lo muestra; hoy el alumno recibe un PDF sin plantilla FoxMind → sección 5 [leído] |

**SE ELIMINA: ninguno.** Ni la maqueta, ni su README, ni su registro, ni su tablero deciden retirar un endpoint, un tipo o un componente de este dominio. El registro sólo dice que en la maqueta «se quitó el código viejo de esquemas» de la propia maqueta (work-log 2026-12-05:776, :778) [leído].

---

## 4. Candidatos a retiro (si se migra como la maqueta)

| Pieza | Por qué quedaría huérfana | Consumidores hoy | Certeza |
|---|---|---|---|
| `apps/shared-ui/document-pdf.ts` (`createPrivateDocumentPdf`) | Si toda descarga pasa a la hoja FoxMind | document-downloads.tsx:36; diagram-export.ts:5,49; `DocumentIllustration` (tipo) en FoxyResourceWorkspace.tsx:8, study-creation-editor.tsx:7, document-downloads.tsx:4, document-reader.tsx:6 | Media: Markdown viejo/no canónico sigue necesitando salida, y el selector de ilustración (document-downloads.tsx:63-69) no existe en la maqueta → sección 5 |
| Selector «Ilustración para el PDF» (document-downloads.tsx:63-69) | La maqueta no lo tiene | FoxyResourceWorkspace.tsx:677, study-creation-editor.tsx:139 | Baja (decisión) |
| `ClassicDiagram` y lo v1/v2 de `interactive-diagram.module.css` | La maqueta sólo tiene seis tipos | `InteractiveDiagram` (:58-59) | Baja: la spec :131 concede lectores históricos |
| `interactive-diagram.ts` (domain, `interactiveDiagramSchema`/`Guidance`) | Perfil v2 del proveedor | providers/foxy-diagram-adapter.ts:7,62 (cuando `interactive` y no `typed`) | Baja: perfil histórico [leído] |
| `VisualFocusPage` | Si «Ver en grande» reemplaza la página inline | foxy-visual-reader.tsx:82, study-diagram-reader.tsx:34 | Baja [inferido] |
| `FoxMindDocumentReader` hoja continua | Si el lector pasa a ser la tarjeta + vista previa paginada | document-reader.tsx:19 | Baja: la maqueta también muestra el apunte en la tarjeta del chat [inferido] |
| `design/documentos-foxmind/` (prototipo anterior) | Superado por design/foxmind-rediseno | Citado en foxmind-document.module.css:1, foxmind-document-reader.tsx:11, propuesta :212, :230 | Media: es la referencia de D7 citada por documentos aprobados |
| Documentación | Describirían el formato/lector actual | docs/engineering/ai/foxy.md y docs/engineering/study/README.md citan `documentos-foxmind`, `foxmind-pdf`, `typed-diagram` o `interactive-diagram` (búsqueda en docs/*.md); docs/design/current/README.md y catalog.json mencionan documentos/PDF/esquema [inferido, no abiertos] | Se **actualizan**, no se retiran [inferido] |
| Pruebas | — | tests/foxmind-document.test.mjs (PDF :160-185, lector :187), tests/foxy-diagram-reader.test.mjs (práctica, presentación, exportación :213), tests/foxy-diagram-catalog.test.mjs, tests/foxy-exact-visual-reader.test.mjs, tests/foxy-visual-editor-ui.test.mjs, tests/study-practice-report.test.mjs, tests/study-ui-audit-regressions.test.mjs, tests/foxy-exact-resource.test.mjs; cada una con 1 entrada en scripts/complete-suite-inventory.json (contado con grep -c, incluida foxy-diagram-catalog) [leído] | Se **modifican**, no se retiran |
| Imágenes de apps/web/public | `foxmind-trazo-marca.png`, `logo.webp`, fuentes de `/foxmind` siguen en uso | — | Nada para retirar [leído] |

Tablas/columnas Prisma (sólo listado, nunca borrar): ninguna queda sin uso. `FoxyVisualAsset.diagram` (schema.prisma:1439), `FoxyResource.markdown` (:1310), `FoxyPublication.snapshot_markdown` (:1348), `StudyFolder.state` (:1552-1567) siguen siendo la fuente [leído].

---

## 5. Decisiones abiertas

1. **Motor del PDF real**: ampliar pdf-lib, imprimir HTML, servidor o híbrido (ver (a)). Con el híbrido hay dos renderizadores que mantener iguales.
2. **Acento y franja**: por familia (maqueta, docs.js:8) o por materia (producto, foxmind-pdf.ts:61). La propuesta dice las dos cosas (:127 materia en la franja; :143 acento por tipo) y el registro de la maqueta llama al acento por familia «detalle propio de la maqueta» (work-log :765). La franja gruesa de la maqueta (docs.css:97) difiere de la banda tricolor de 8 px del prototipo aprobado con D7 (design/documentos-foxmind/index.html:53), que es la que implementa el producto.
2b. **PDF publicado en Biblioteca**: el estudiante recibe hoy un PDF Helvetica etiquetado generado en el servidor (resource-pdf.ts), no la hoja FoxMind. ¿Se unifica con la hoja nueva (requiere `foxy-pdf-v3` y conservar v1/v2 reproducibles) o queda como está? La maqueta no lo trata.
3. **Bloques partidos**: la maqueta promete que ningún bloque se parte (docs.js:73); el PDF actual sí los parte (foxmind-pdf.ts:355-366). Un bloque más largo que una hoja necesita una regla.
4. **«Hoja n de N» vs «Página n de N»** (docs.js:82; foxmind-pdf.ts:420) y pie con título vs tema.
5. **Justificado y división silábica**: D7 los exige en la hoja A4 (propuesta :230); la maqueta no justifica. Si se imprime HTML, se pierde el control fino.
6. **Notas al margen**: en la maqueta van al lado del bloque (docs.css:107-108); el PDF actual las apila antes de la sección. La propuesta §6 :138 pide «junto al párrafo que las usa» y el prototipo anterior tenía columna de margen (design/documentos-foxmind/index.html:55-59).
7. **Lo editado en pantalla vs la revisión guardada**: la maqueta imprime «lo que cambiaste en pantalla» (docs.js:96); la spec dice «PDF y Word con la revisión guardada» (spec :135); hoy se usa lo guardado (document-downloads.tsx recibe `savedBody`, study-creation-editor.tsx:138).
8. **Presentar**: en la maqueta es el mismo esquema agrandado (foxy.js:149); el producto y la spec (:133) lo hacen paso a paso a pantalla completa. Conservar el paso a paso parece obligado por la spec.
9. **«Ponete a prueba»**: tocar casillero + banco de botones (maqueta) vs `select` por casillero (hoy). Cantidad de huecos: la maqueta fija 3-5 por tipo; el dominio calcula ≈1/3.
10. **Proceso vs ciclo**: la maqueta muestra un solo «Proceso o ciclo» con el texto de «vuelta» (esquemas.js:41); el modelo distingue `PROCESS` y `CYCLE` y no tiene un texto de vuelta.
11. **Causa y consecuencia**: la maqueta dibuja tres cadenas de tres con cabecera fija (esquemas.js:56-60,101-103); el modelo admite cualquier DAG. ¿Se restringe la forma o se adapta el dibujo?
12. **Árbol con plegado** y **línea de tiempo paso a paso**: no existen hoy; ¿se suman al lector o sólo a Presentar?
13. **Pregunta de repaso (`challenge`) y `description`**: el producto los muestra; la maqueta no.
14. **Fuente del nodo**: la maqueta muestra un material y sección concretos; el modelo guarda texto libre ≤200 y el prompt pide «el nombre del material». ¿Se vincula a material real (sourceRefs)?
15. **Quiz, plan de repaso y práctica/ejercicios en papel**: la maqueta los descarga; el producto no. Contradicción interna de la maqueta sobre Practicar y Preparar una evaluación (README:83 vs estudio.js:76 + docs.js:20 + work-log :791).
16. **Informe de práctica y Explicación**: el producto los descarga (study-practice-report-view.tsx:44; study-creation-editor.tsx:138); la maqueta no les diseña hoja (el informe cae en el aviso, docs.js:94).
17. **Word**: la maqueta ofrece «Word» junto a «PDF» en apunte, plan, rúbrica, quiz y práctica (foxy.js:25; estudio.js:70), pero no lo diseña. Hoy hay Word FoxMind y Word anterior.
18. **`resumen` y `glosario`**: están en el modelo y ninguna herramienta los ofrece; la maqueta tampoco.
19. **Formato del apunte del estudiante**: la maqueta no le da a elegir formato (estudio.js:102-103); hoy la etiqueta es siempre «Apunte».
20. **Esquemas v1/v2 históricos** (ClassicDiagram): conservar por la spec (:131) o migrar los datos.
21. **Muestrario `#/documentos` y `#/hoja/<id>`**: herramientas de la maqueta o rutas reales (por ejemplo, para imprimir un documento guardado).
22. **Esquema publicado en Biblioteca**: hoy es el PNG del servidor (work-log F4 :107); la propuesta pide que el estudiante lo explore (propuesta :119). Fuera de la maqueta.
23. **Imagen de ejemplo**: la maqueta la muestra en la misma tarjeta (chat.js:136); hoy usa `VisualCreationCover` + figura. Pertenece al dominio Foxy/Mi Estudio.

---

## 6. Riesgos para el corte

- **Componentes compartidos con otros dominios** [leído]:
  - `document-editor.tsx` (editor de Markdown) lo usan Foxy (FoxyResourceWorkspace.tsx:314), plan/rúbrica (teacher-planning.tsx:54,56) y Mi Estudio (study-creation-editor.tsx:102). `document-editor.module.css` lo comparten también document-reader y document-downloads.
  - `text-document.ts` (`createTextDocument`) lo usan la publicación de materiales (features/materials/publishing/MaterialPublishing.tsx:10,15) y **la API de Biblioteca para el digest** (apps/api/src/modules/materials/library/application/library.ts:9,157, desde src/core/domain/documents/text-document.ts). Cambiar el Word anterior puede romper la coincidencia del digest entre cliente y servidor [inferido; verificar antes de tocar].
  - `interactive-diagram.module.css` lo usa `study-referenced-materials-dialog.tsx:3` (fuentes de Mi Estudio).
  - `diagram-svg.ts` y `diagram-layout.ts` los usan a la vez el navegador y el servidor (PNG publicado: diagram-renderer-layout.ts:2,50). Cambiar la geometría cambia el PNG de Biblioteca; el productor sigue llamándose `foxy-diagram-png-v1` porque la base lo restringe por nombre (work-log F4 :106).
- **PDF de publicación**: si se decide unificarlo, toca el worker de publicación de Foxy y la reproducibilidad por versión (resource-pdf.ts, pdf-renderer-version.ts); es otro dominio (Biblioteca/publicaciones) y conviene un corte aparte [leído].
- **Orden**: (1) decidir motor y acento; (2) hoja FoxMind ampliada con familias + vista previa; (3) migrar descargas (apunte, informe) sin cambiar contratos; (4) plan/rúbrica/quiz (requiere estructura); (5) esquema en hoja (requiere la figura estática numerada); (6) interacción por tipo y «Ver en grande». Los cortes de Foxy y Mi Estudio que cambian la tarjeta del chat dependen de que exista el componente de tarjeta + vista previa.
- **Tamaño estimado** [inferido]: hoja + paginador + vista previa ≈ 600-900 líneas nuevas (la maqueta ocupa docs.js 118 líneas muy largas + ~75 de CSS de hoja); ampliar `foxmind-pdf.ts` (425 líneas hoy) por familia ≈ 150-250 líneas cada una; interacción por tipo en `typed-diagram*.tsx` (341 líneas hoy) ≈ 300-500. Excede un corte de 400 líneas: conviene separar «hoja + vista previa» de «esquemas interactivos».
- **Pruebas que cubren el dominio** [leído]: tests/foxmind-document.test.mjs, tests/foxy-diagram-catalog.test.mjs, tests/foxy-diagram-reader.test.mjs, tests/foxy-exact-visual-reader.test.mjs, tests/foxy-exact-visual-topics.test.mjs [inferido por nombre], tests/foxy-visual-editor-ui.test.mjs, tests/study-practice-report.test.mjs, tests/study-ui-audit-regressions.test.mjs, tests/foxy-exact-resource.test.mjs, tests/brujula-authoring-complete.test.mjs, tests/p6-library.test.mjs, tests/parity-library-revision-independent.test.mjs, tests/office-document-parity.test.mjs [inferido]; del lado API: apps/api/src/modules/foxy/visuals/infrastructure/tests/foxy-diagram-renderer.test.mjs, src/core/domain/foxy/tests/foxy-ai-visual.test.mjs, apps/api/src/modules/study/generation/application/engine.test.ts. Ninguna prueba cubre vista previa ni impresión (no existen).
- **Riesgo de datos**: cambiar el Markdown canónico (`foxMindDocumentToMarkdown` / `markdownToFoxMindDocument`) afecta todo lo ya guardado en `FoxyResource.markdown` y en `StudyFolder.state`; cualquier familia nueva debería ser aditiva y conservar la lectura de lo viejo.
