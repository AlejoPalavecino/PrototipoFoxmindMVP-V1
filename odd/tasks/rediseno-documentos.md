# Feature: Documentos con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 10 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Seguí con el corte 10»). Va un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-documentos.md). La hoja es la de la [maqueta](../../design/foxmind-rediseno/), con las reglas vigentes de la [especificación](../../docs/foxmind-v1-functional-spec.md) y del prototipo de documentos aprobado con D7.

## Especificacion

- **REQ-001:** La hoja FoxMind sigue la maqueta con las reglas vigentes (DO-2, DO-4):
  - la franja de la primera hoja lleva el color de la materia (pino si no hay), con las curvas de nivel y la marca;
  - las hojas siguientes repiten el tipo y el título;
  - el pie dice el título, FoxMind y «Hoja n de N»;
  - ningún bloque rotulado se parte entre hojas; uno más largo que una hoja sigue en la siguiente, rotulado «sigue»;
  - las notas del glosario van al margen, junto al bloque que usa el término;
  - el texto corrido conserva el justificado y la división silábica (D7).
- **REQ-002:** Antes de descargar, «Así queda el PDF» muestra el mismo PDF que se descarga, con «Imprimir» y «Descargar PDF» (DO-1). Se imprime y descarga la revisión guardada (DO-5).
- **REQ-003:** El plan de clase y la rúbrica se descargan en la hoja FoxMind: el plan con sus momentos y tiempos, la rúbrica con su tabla de criterios y niveles (DO-8). Lo guardado en otros formatos conserva la plantilla anterior (DO-9).
- **REQ-004:** Mi estudio descarga en hoja el plan de repaso (sesiones con casillas, sólo PDF) y la práctica y los ejercicios (preguntas con casillas o renglones y las respuestas aparte) (DO-8).
- **REQ-005:** El PDF de un esquema usa la hoja FoxMind: la figura numerada con su leyenda y el texto del esquema.
- **REQ-007:** La franja y el acento de la hoja llevan el color de la materia (DO-2): el de la portada del aula, en lo que se prepara en Foxy con ese contexto, y el de la portada de la carpeta en Mi estudio, con la misma equivalencia que la cabecera del aula. En la hoja se oscurece sin cambiar el tono hasta leerse sobre blanco (4,5:1). Sin aula ni carpeta, pino. No cambia ningún contrato.
- **REQ-006:** El lector de esquemas adapta su dibujo a la maqueta sin restringir el modelo (DO-7): proceso y ciclo, causa y consecuencia y los demás tipos conservan sus datos. «Ponete a prueba» se responde tocando el casillero y eligiendo del banco de opciones. «Presentar» sigue paso a paso a pantalla completa (DO-6).

## Diseno tecnico

- **Motor (DO-1):** `apps/shared-ui/foxmind-pdf.ts` compone el PDF con pdf-lib y es puro: recibe tipografías e imágenes como bytes. La vista previa no tiene un segundo dibujo: genera los mismos bytes y los muestra en un diálogo.
- **Datos:** ningún cambio en el Markdown canónico ni en los contratos. Las familias nuevas leen lo que ya se guarda (plan, rúbrica, plan de repaso, práctica) y la lectura de lo viejo se conserva.
- **Retiro:** la plantilla anterior (`document-pdf.ts`) y su selector de ilustración siguen para lo guardado que no es FoxMind (DO-9). El PDF de Biblioteca no cambia (DO-3).

Las partes se detallan al abrirlas.

## Tasks

### TASK-001 — La hoja FoxMind de la maqueta
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-documentos-hoja.test.mjs
- **Acceptance:** Parte 10a, en `apps/shared-ui/foxmind-pdf.ts`:
  - la hoja 1 lleva la franja de 17 mm con el color de la materia (pino si no hay), las curvas de nivel en blanco, la marca y el tipo con su número; se retira la banda tricolor y las curvas sobre el papel;
  - las hojas siguientes muestran el tipo a la izquierda y el título en el color de la materia;
  - el pie lleva la marca, el título, «FoxMind» y «Hoja n de N»;
  - un bloque rotulado que entra en una hoja no se parte: pasa entero a la siguiente; uno más largo sigue en la siguiente con su rótulo y «sigue»;
  - las notas del glosario van en una columna al margen, a la altura del primer bloque que usa el término; el texto de esa sección se angosta;
  - se conservan el justificado, la sangría y la división silábica;
  - una traza opcional registra qué se escribió en cada hoja, para las pruebas; no cambia el PDF.
- **Scope:** ["apps/shared-ui/foxmind-pdf.ts", "tests/rediseno-documentos-hoja.test.mjs", "docs/foxmind-v1-functional-spec.md", "docs/engineering/study/README.md"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; node --test tests/rediseno-documentos-hoja.test.mjs", "result": "3674 pasan, 0 fallan; hoja 5/5", "candidate": "sha256:5213628db778533e7a8db2698b622d97865e423205c65f523a8fea1abc4bf3b5"}
- **Blocker:** none

### TASK-002 — Vista previa con Imprimir y Descargar
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-documentos-vista-previa.test.mjs
- **Acceptance:** Parte 10b. En las descargas, «Ver el PDF» reemplaza a «Descargar PDF» y abre «Así queda el PDF» (`VistaPreviaPdf` en apps/shared-ui/rediseno/). El PDF se arma una sola vez al abrir, con la versión guardada (DO-5), y la vista previa, Imprimir y «Descargar PDF» usan esos mismos bytes (DO-1): no hay un segundo dibujo en HTML. Mientras se prepara, Imprimir y Descargar quedan deshabilitados; un error se avisa sin vista previa. Al cerrar se libera la dirección del archivo. Si el navegador no deja imprimir desde la vista previa, se avisa que se descargue. Word sigue igual.
- **Scope:** ["apps/shared-ui/rediseno/vista-previa-pdf.tsx", "apps/shared-ui/rediseno/index.ts", "apps/shared-ui/rediseno/componentes.css", "apps/shared-ui/document-downloads.tsx", "apps/shared-ui/foxmind-document-files.ts", "tests/rediseno-documentos-vista-previa.test.mjs", "tests/foxy-workbench.test.mjs", "apps/web/src/application/workflows/foxy-workspace/foxy-resource-workspace.test.mjs"]
- **Evidence:** {"command": "run-complete-suite --group fast; browser: brujula-responsive-browser brujula-browser p9-home-integration p5-integration entry-glass-browser", "result": "fast 3677 pasan, 0 fallan; navegador 5/5 salida 0", "candidate": "sha256:d8fb7b2f3462c4a932ae76dfe0a6d79e17df8411c1508c6bef2bd2645655b8f6"}
- **Blocker:** none

### TASK-003 — Plan de clase y rúbrica en la hoja
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-documentos-plan-rubrica.test.mjs
- **Acceptance:** Parte 10c. El PDF del plan de clase y de la rúbrica de Foxy usa la hoja FoxMind (DO-8), armada desde el Markdown guardado y sin IA (`teacherPlanningSheet`):
  - el plan: la introducción sin número; la tabla «Momentos y tiempos» con el total, cuando al menos dos momentos dicen sus minutos; cada momento con sus minutos junto al título; los datos muestran la duración y la cantidad de momentos;
  - la rúbrica: la introducción y la tabla «Criterios y niveles», con una fila por criterio y una columna por nivel; si los niveles cambian entre criterios, una fila por nivel; los datos muestran criterios y niveles;
  - la tabla repite la cabecera en cada hoja y no parte las filas;
  - una rúbrica que no se lee como tabla y los demás recursos conservan la plantilla anterior (DO-9); el Word no cambia;
  - la tabla vive sólo en el PDF (`FoxMindSheetDocument`): el formato que devuelve la IA no cambia.
- **Scope:** ["apps/shared-ui/foxmind-pdf.ts", "apps/shared-ui/foxmind-pdf-sheet.ts", "apps/shared-ui/foxmind-document-files.ts", "apps/shared-ui/document-downloads.tsx", "apps/web/src/features/foxy/resources/teacher-planning-sheet.ts", "apps/web/src/features/foxy/index.ts", "apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx", "tests/rediseno-documentos-plan-rubrica.test.mjs"]
- **Evidence:** {"command": "run-complete-suite --group fast (puntas 10e y 10f); browser: brujula-responsive-browser brujula-browser p9-home-integration p5-integration entry-glass-browser", "result": "fast 3689 y 3693 pasan, 0 fallan; navegador 5/5 salida 0", "candidate": "sha256:db4e16f0c5a223dcd87e15e338d5e5e92ee43853c1bcdf44fd8f1bff80c49241"}
- **Blocker:** none

### TASK-004 — Plan de repaso y práctica en hoja
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-documentos-estudio.test.mjs
- **Acceptance:** Parte 10d. En Mi estudio, «Ver el PDF» (`SheetPdfButton`, sólo PDF, con la vista previa de la 10b) aparece en el plan de repaso y en la práctica (DO-8). La hoja se arma sin IA con lo que ya muestra la pantalla:
  - el plan de repaso: la evaluación como bajada; la tabla de sesiones con una casilla por fila, cuándo (en la zona horaria del plan), temas y actividad, y minutos; el consejo de Foxy; los datos muestran sesiones y minutos en total;
  - la práctica: cada pregunta con casillas para las opciones (con letra; «Marcá todas las que correspondan» en la de varias respuestas) o renglones para desarrollar (4 para la corta y 10 para la larga); las respuestas ya conocidas (opciones correctas con su explicación, o los criterios de un desarrollo) en una hoja aparte; sin respuestas conocidas no hay hoja de respuestas;
  - las casillas, los renglones y el salto de hoja viven sólo en el PDF.
- **Scope:** ["apps/shared-ui/foxmind-pdf.ts", "apps/shared-ui/foxmind-pdf-sheet.ts", "apps/shared-ui/document-downloads.tsx", "apps/web/src/features/study/model/study-sheets.ts", "apps/web/src/features/study/practice/exam-planning/StudyExamPlanner.tsx", "apps/web/src/features/study/practice/presentation/StudyPracticeView.tsx", "apps/web/src/features/study/styles/parity-study-exact.css", "tests/rediseno-documentos-estudio.test.mjs"]
- **Evidence:** {"command": "run-complete-suite --group fast (puntas 10e y 10f); browser: brujula-responsive-browser brujula-browser p9-home-integration p5-integration entry-glass-browser", "result": "fast 3689 y 3693 pasan, 0 fallan; navegador 5/5 salida 0", "candidate": "sha256:0a3bdd2e8b23cc52e1bf411d182913fc0b5f546c1fbb6646c78e1029be935fb8"}
- **Blocker:** none

### TASK-005 — Esquema en hoja
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-documentos-esquema.test.mjs
- **Acceptance:** Parte 10e. En el lector de esquemas, «Ver el PDF» reemplaza a «Descargar PDF» y abre «Así queda el PDF» (REQ-005):
  - la hoja abre con la figura numerada («Figura 1» y el título), con el mismo dibujo que la imagen, enmarcada y centrada en la columna;
  - una figura no se parte entre hojas: si no entra en lo que queda, pasa entera a la siguiente;
  - después va el texto del esquema (`diagramMarkdown`), con sus secciones; los datos muestran el tipo y la cantidad de elementos;
  - «Descargar imagen» sigue igual; la plantilla anterior deja de usarse para los esquemas;
  - la figura vive sólo en el PDF (`FoxMindSheetFigure`).
- **Scope:** ["apps/shared-ui/foxmind-pdf.ts", "apps/shared-ui/foxmind-pdf-sheet.ts", "apps/shared-ui/diagram-sheet.ts", "apps/shared-ui/diagram-export.ts", "apps/shared-ui/typed-diagram.tsx", "tests/rediseno-documentos-esquema.test.mjs", "tests/foxy-diagram-reader.test.mjs"]
- **Evidence:** {"command": "run-complete-suite --group fast (puntas 10e y 10f); browser: brujula-responsive-browser brujula-browser p9-home-integration p5-integration entry-glass-browser", "result": "fast 3689 y 3693 pasan, 0 fallan; navegador 5/5 salida 0", "candidate": "sha256:6f800a2d1f649db6fd36388716ec727e05f674094791a6a54864acf93e90db78"}
- **Blocker:** none

### TASK-006 — Interacción por tipo de esquema
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-documentos-esquemas.test.mjs
- **Acceptance:** Parte 10f. «Ponete a prueba» se responde por toque: el casillero del dibujo (caja o celda del cuadro) y su par en la lista son botones; la opción del banco va al casillero activo y pasa al siguiente vacío; tocar uno lleno lo vacía; una opción se desactiva cuando ya se usó tantas veces como casilleros la piden. Comprobar marca bien y mal en el dibujo y en la lista, «Otra ronda» vuelve a empezar. Los siete tipos conservan sus datos y Presentar no cambia.
- **Scope:** ["apps/shared-ui/typed-diagram.tsx", "apps/shared-ui/typed-diagram-canvas.tsx", "apps/shared-ui/typed-diagram.module.css", "tests/foxy-diagram-reader.test.mjs", "tests/rediseno-documentos-esquemas.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-documentos-esquemas.test.mjs tests/foxy-diagram-reader.test.mjs; run-complete-suite --group fast; browser: brujula-responsive-browser brujula-browser p9-home-integration p5-integration entry-glass-browser", "result": "13 pasan; fast 3693 pasan, 0 fallan; navegador 5/5 salida 0", "candidate": "sha256:1a9b8227092d88868a63e4df8fda4ffcb313e0cc060dbd2debe522a4538cb107"}
- **Blocker:** none

### TASK-007 — Color de la materia en la hoja
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** tests/rediseno-documentos-color.test.mjs
- **Acceptance:** Parte 10g, pedida por el usuario el 2026-12-10 («Sí, conectá el color de la materia en una parte aparte»). La tabla de colores por portada pasa a apps/shared-ui/subject-color.ts y la usan la cabecera del aula y la hoja. Mi estudio y Foxy (con contexto de aula) ponen el color con un contexto de React; lo leen «Ver el PDF» de los documentos, la hoja de Mi estudio y el esquema. Un color explícito del documento gana. El Word no cambia.
- **Scope:** ["apps/shared-ui/subject-color.ts", "apps/shared-ui/subject-color-context.tsx", "apps/shared-ui/foxmind-pdf.ts", "apps/shared-ui/document-downloads.tsx", "apps/shared-ui/diagram-export.ts", "apps/shared-ui/typed-diagram.tsx", "apps/web/src/features/classrooms/workspace/cabecera-aula.ts", "apps/web/src/screens/study-screen.tsx", "apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx", "tests/rediseno-documentos-color.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; browser.sh (5 suites)", "result": "fast 3697/0; navegador 5/5", "candidate": "sha256:aed369335fa36902fd1cee899b01123839409bec241fd4d9f97ba557267e1c28"}
- **Blocker:** none
