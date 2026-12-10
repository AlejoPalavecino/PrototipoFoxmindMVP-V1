# 2026-12-10 · Documentos con el rediseño

- **Alcance autorizado:** corte 10 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Seguí con el corte 10» el 2026-12-10. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-documentos.md](../../odd/tasks/rediseno-documentos.md).
- **Decisiones del usuario (2026-12-10):**
  - **DO-1:** pdf-lib en el navegador, ampliando la hoja FoxMind. La vista previa muestra el mismo PDF, con «Imprimir» y «Descargar PDF».
  - **DO-2:** el color de la materia, como D7.
  - **DO-8:** el plan de clase y la rúbrica pasan a la hoja nueva; entran el plan de repaso y la práctica y los ejercicios de Mi estudio. El quiz docente no se descarga.
  - **Recomendaciones del mapa:** DO-3 (Biblioteca queda como está), DO-4 (bloques sin partir, «Hoja n de N», notas al margen, justificado), DO-7 (dibujo adaptado sin restringir el modelo, «Ponete a prueba» por toque), DO-9 (se conserva la plantilla anterior para lo guardado) y DO-10 (no se migran las rutas de muestrario).
- **Por las reglas del mapa:** se conservan DO-5 (se imprime la revisión guardada) y DO-6 (Presentar paso a paso).
- **Partes previstas:**
  - 10.0: registro, tablero y decisiones;
  - 10a: la hoja de la maqueta;
  - 10b: vista previa;
  - 10c: plan de clase y rúbrica;
  - 10d: plan de repaso y práctica;
  - 10e: esquema en hoja;
  - 10f: interacción por tipo de esquema;
  - 10g: color de la materia en la hoja (pedida después).

## Parte 10.0 · Registro, tablero y decisiones

Rama `claude/rediseno-documentos-registro`, apilada sobre la 9g. Sin código.

### Qué se hizo

- `AGENTS.md`: la autorización y las decisiones del corte.
- Mapa de migración: la fila de decisiones del corte 10; DO-1 deja de figurar como abierta.
- Tablero y este registro.

### Primer paso pendiente

Parte 10a (TASK-001): la hoja FoxMind de la maqueta.

## Parte 10a · La hoja FoxMind de la maqueta

Rama `claude/rediseno-documentos-hoja`, apilada sobre la 10.0. Tarea TASK-001.

### Qué se hizo

- **Franja (DO-2):** la hoja 1 abre con la franja de 17 mm de la maqueta, con el color de la materia (pino si no hay). Lleva las curvas de nivel en blanco, la marca y el tipo con su número. Se retiran la banda tricolor de 8 pt, el logo repetido en cada hoja y las curvas de color sobre el papel (`foxmind-topo.ts`, que ya no usa nadie).
- **Hojas siguientes:** el tipo a la izquierda y el título en el color de la materia, como `hoja-cab2`.
- **Pie:** la marca, el título, «FoxMind» y «Hoja n de N».
- **Bloques sin partir (DO-4):** un bloque rotulado que entra en una hoja pasa entero a la siguiente. Uno más largo que una hoja sigue en la siguiente, con su rótulo y «sigue». El modelo limita cada bloque a 2400 caracteres, así que esto sólo pasa con Markdown guardado.
- **Notas al margen (DO-4):** van en una columna de 130 pt, a la altura del primer bloque que usa el término, o del primero de la sección. El texto de esa sección se angosta para no invadirla.
- **Se conservan** el justificado, la sangría y la división silábica (D7).
- **Traza:** `createFoxMindPdf` acepta una lista opcional donde registra cada texto con su hoja y su posición. Sirve a las pruebas, porque el texto del PDF va con tipografías en subconjunto y no se puede leer de vuelta.
- **Especificación y guía de Estudio:** la hoja nueva.

### Pruebas

- `tests/rediseno-documentos-hoja.test.mjs`, nueva, con 5 pruebas:
  - la franja, la cabecera de las hojas siguientes y el pie;
  - un bloque que pasa entero a la hoja siguiente;
  - un bloque más largo que una hoja, con «sigue»;
  - las notas al margen;
  - el color de la materia y el justificado.
- `tests/foxmind-document.test.mjs` sigue pasando sin cambios.
- Revisión visual: se compuso un documento de prueba de tres hojas y se miró como imagen.

### Resultados

- `tsc --noEmit` de apps/web: sin errores.
- `check-frontend-architecture`: primero falló por una línea de 208 caracteres en foxmind-pdf.ts; se partió y pasa.
- `run-complete-suite --check`: 848 pruebas inventariadas, sin diferencias.
- `run-complete-suite --group fast`: 3674 pasan, 0 fallan.
- No se corrieron las pruebas de navegador: la parte sólo cambia el dibujo del PDF, sin pantallas.

## Parte 10b · «Así queda el PDF»

- Rama `claude/rediseno-documentos-vista-previa`, sobre la 10a.
- `VistaPreviaPdf` (apps/shared-ui/rediseno/vista-previa-pdf.tsx) muestra el PDF en un marco dentro del diálogo del rediseño. Imprimir usa el marco y «Descargar PDF» descarga los mismos bytes; el archivo se arma una sola vez.
- `DocumentDownloads` cambia «Descargar PDF» por «Ver el PDF». Los documentos FoxMind usan `createFoxMindPdfBytes`; los anteriores conservan `createPrivateDocumentPdf` con la ilustración elegida.
- Como Mi estudio todavía no está migrado, el componente se envuelve en el ámbito `.fmr` por su cuenta.
- Las pruebas que buscaban «Descargar PDF» en el recurso de Foxy pasan a buscar «Ver el PDF». La de esquemas (tests/foxy-diagram-reader.test.mjs) queda para la 10e, porque esa descarga no pasa por `DocumentDownloads`.

### Resultados

- `tsc --noEmit` de apps/web: sin errores.
- `check-frontend-architecture`: pasa.
- `run-complete-suite --check`: sin diferencias.
- `run-complete-suite --group fast`: 3677 pasan, 0 fallan.
- Navegador (brujula-responsive-browser, brujula-browser, p9-home-integration, p5-integration, entry-glass-browser): todas con salida 0. La primera corrida falló porque el servicio de Docker se había caído con el reinicio del contenedor; se volvió a levantar y se repitió.

## Parte 10c · Plan de clase y rúbrica en la hoja

- Rama `claude/rediseno-documentos-plan-rubrica`, sobre la 10b.
- La hoja suma una tabla (`FoxMindSheetTable`): cabecera con el color de la materia, que se repite en cada hoja, y filas que no se parten. Vive sólo en el PDF; el esquema de la IA no cambia.
- Las secciones aceptan un dato junto al título (los minutos de un momento) y la fila de datos se puede reemplazar (duración y momentos, o criterios y niveles).
- Una sección sin título ya no toma número: en el plan, la introducción va sin número.
- `teacherPlanningSheet` (apps/web/src/features/foxy/resources/teacher-planning-sheet.ts) arma la hoja con los lectores que ya usa la pantalla: `readTeacherLessonTime`, `readTeacherLessonPhase` y `readTeacherRubric`. `FoxyResourceWorkspace` se la pasa a `DocumentDownloads`.
- La geometría de la hoja y sus tipos pasan a apps/shared-ui/foxmind-pdf-sheet.ts, para que foxmind-pdf.ts respete el tope de 500 líneas de la regla de tamaño.
- Revisión visual: se compusieron una rúbrica de tres criterios y un plan de tres momentos, y se miraron como imagen.

### Resultados

- `tsc --noEmit` de apps/web y `check-frontend-architecture`: pasan.
- `run-complete-suite --check`: sin diferencias.
- `run-complete-suite --group fast`, en la punta de la 10e: 3689 pasan, 0 fallan. En la punta de la 10f, que incluye esta parte: 3693 pasan, 0 fallan.
- Navegador, en la punta de la 10f con una compilación nueva: brujula-responsive-browser, brujula-browser, p9-home-integration, p5-integration y entry-glass-browser con salida 0.
- Revisión visual de la rúbrica y el plan compuestos como imagen.

## Parte 10d · Plan de repaso y práctica en hoja

- Rama `claude/rediseno-documentos-estudio`, sobre la 10c.
- El dibujo de la tabla pasa a apps/shared-ui/foxmind-pdf-sheet.ts (`drawSheetBlock`), junto con dos bloques nuevos: opciones con casilla (`choices`) y renglones (`lines`). La tabla puede llevar una casilla por fila. Una sección puede empezar en hoja nueva (`breakBefore`).
- `studyReviewSheet` y `studyPracticeSheet` (apps/web/src/features/study/model/study-sheets.ts) arman las hojas. `SheetPdfButton` en document-downloads.tsx abre la vista previa sin Word.
- La práctica muestra sólo las respuestas que el cliente ya tiene: si la corrección es al final y todavía no llegaron, no hay hoja de respuestas y los datos dicen «Al corregir en FoxMind».
- Pendiente fuera de esta parte: ninguna pantalla pasa todavía el color de la materia a la hoja (`subjectColor`), así que la franja usa pino.
- Revisión visual: se compusieron una práctica de cinco preguntas (tres hojas) y un plan de tres sesiones, y se miraron como imagen.

### Resultados

- `tsc --noEmit` de apps/web y `check-frontend-architecture`: pasan.
- `run-complete-suite --check`: sin diferencias.
- `run-complete-suite --group fast`, en la punta de la 10e: 3689 pasan, 0 fallan. En la punta de la 10f, que incluye esta parte: 3693 pasan, 0 fallan.
- Navegador, en la punta de la 10f con una compilación nueva: brujula-responsive-browser, brujula-browser, p9-home-integration, p5-integration y entry-glass-browser con salida 0.
- Pendiente: ninguna pantalla pasa todavía `subjectColor`, así que la franja usa pino (DO-2).

## Parte 10e · El esquema en la hoja

- Rama `claude/rediseno-documentos-esquema`, sobre la 10d.
- La hoja suma la figura (`FoxMindSheetFigure`): un PNG incrustado antes de dibujar, centrado y enmarcado, con la leyenda numerada debajo. No se parte entre hojas.
- `diagramSheet` (apps/shared-ui/diagram-sheet.ts) arma la hoja con la figura y el texto de `diagramMarkdown`. `createDiagramPdfBytes` reemplaza a `downloadDiagramPdf`, que pegaba la imagen en una hoja suelta y el texto con la plantilla anterior.
- El lector de esquemas abre la vista previa de la 10b con «Ver el PDF». tests/foxy-diagram-reader.test.mjs pasa a probar la vista previa.
- Revisión visual: se compuso el ciclo del agua de las muestras y se miró como imagen.

### Resultados

- `tsc --noEmit` de apps/web y `check-frontend-architecture`: pasan.
- `run-complete-suite --check`: sin diferencias.
- `run-complete-suite --group fast`, en la punta de la 10e: 3689 pasan, 0 fallan. En la punta de la 10f, que incluye esta parte: 3693 pasan, 0 fallan.
- Navegador, en la punta de la 10f con una compilación nueva: brujula-responsive-browser, brujula-browser, p9-home-integration, p5-integration y entry-glass-browser con salida 0.
- Revisión visual del ciclo del agua compuesto como imagen.

## Parte 10f · «Ponete a prueba» por toque

- Rama `claude/rediseno-documentos-esquemas`, sobre la 10e.
- Las listas desplegables por casillero se reemplazan por el banco de la maqueta (`esq-banco`): se toca un casillero y después la opción. El casillero oculto del dibujo, caja o celda del cuadro, pasa a ser un botón, igual que su par en la lista, que conserva el contexto (fecha o fila del cuadro) y, al comprobar, «Correcto» o «Era: …».
- `bankUses` cuenta cuántas veces puede usarse cada opción: tantas como casilleros la piden. El dominio (`diagramPractice`, `checkPractice`) no cambia.
- Lo elegido se ve en el dibujo antes de comprobar. Tras comprobar, el banco queda quieto hasta tocar un casillero u «Otra ronda».
- Sin cambios en el modelo del esquema ni en Presentar (DO-6, DO-7).

### Resultados

- `tsc --noEmit` de apps/web y `check-frontend-architecture`: pasan. La regla de tamaño marcó 11 `useState` en typed-diagram.tsx; lo elegido y el casillero activo pasaron a un mismo estado.
- Pruebas nuevas y la del lector de esquemas: 13 pasan, 0 fallan. La primera corrida falló porque el ayudante de la prueba tomaba el casillero ya lleno, con el mismo texto, en vez de la opción del banco.
- `run-complete-suite --check`: sin diferencias. `--group fast`: 3693 pasan, 0 fallan.
- Navegador, con una compilación nueva: brujula-responsive-browser, brujula-browser, p9-home-integration, p5-integration y entry-glass-browser con salida 0.
- No hay una prueba de navegador que abra el lector de esquemas; la interacción queda probada en las pruebas de componente.

## Parte 10g · El color de la materia en la hoja

- Rama `claude/rediseno-documentos-color`, sobre la 10f. La pidió el usuario el 2026-12-10: «Sí, conectá el color de la materia en una parte aparte».
- La tabla de colores por portada pasa de la cabecera del aula a apps/shared-ui/subject-color.ts (`COVER_COLORS`, `coverSubjectColor`); la cabecera la reexporta con su nombre de siempre. Sin portada conocida cae en General, como la cabecera.
- `sheetSubjectInk` oscurece el color, sin cambiar el tono, hasta 4,5:1 contra el blanco, porque la hoja escribe en blanco sobre la franja y usa el color para términos sobre el papel. Biología, Sociedad, Matemática y Arte se oscurecen; Literatura, Ciencia y General ya se leían. Pino sigue igual.
- Un contexto de React (`SubjectColorProvider`, apps/shared-ui/subject-color-context.tsx) lleva el color a las descargas sin pasar props por cada pantalla. Lo ponen Mi estudio (portada de la carpeta, `bannerKey`) y Foxy cuando la conversación tiene contexto de aula (portada del aula). Lo leen `DocumentDownloads`, `SheetPdfButton` y el PDF del esquema. Un `subjectColor` explícito del documento gana.
- El recuadro detrás de la materia en la ruta toma el color de la materia, suave, en lugar de pino; con pino sigue igual.
- La traza del PDF, que sólo usan las pruebas, registra también el color de cada texto.
- Revisión visual: se compuso un apunte con Biología y otro con Matemática y se miraron como imagen. La primera versión dejaba el recuadro de la ruta en verde pino detrás de un texto naranja; se corrigió.
- El Word no cambia: su plantilla no lee el color de la materia.

### Resultados

- `node scripts/run-complete-suite.mjs --check` y `--group fast` sobre 759412a: 3697 pasan, 0 fallan.
- Navegador (`brujula-responsive-browser`, `brujula-browser`, `p9-home-integration`, `p5-integration`, `entry-glass-browser`) con build nueva en 883403a: 5 de 5 salen con 0. La enmienda posterior (759412a) sólo cambió el tinte del chip del PDF y este registro, que esas pruebas no ejercitan.
- Revisión visual del PDF de una hoja de Matemática: franja y acento naranja oscurecido hasta 4,5:1, chip con el tinte de la materia.
- Sin publicar: queda en pull request contra `claude/rediseno-documentos-esquemas`.

## Cierre del corte 10

- Las siete tareas del tablero quedan DONE, cada una en su rama apilada y su pull request contra la anterior. Verificado localmente; integrado sólo en las ramas del corte; sin merge, sin push a `main` y sin despliegue.
- DO-2 quedó conectado en la parte 10g.

### Primer paso pendiente

Seguir con el siguiente corte del mapa cuando el usuario lo autorice.
