# F3: compartir en varias aulas, material teórico docente y quiz docente

**Sesión:** coordinador en la raíz, 3 de diciembre de 2026, sobre la rama `claude/exciting-ptolemy-7fjliu` después de F2 (`89e00f8`).

## Alcance autorizado

El usuario pidió seguir con F3 de la [propuesta](../product/foxy-estudio-herramientas-propuesta.md). F3 cubre:
- compartir una creación en varias aulas en un paso, con revisión final (D3, sección 8);
- material teórico para el docente con el formato FoxMind (sección 4.2);
- quiz docente con selección múltiple y desarrollo con criterios (sección 3).

La autorización de F0 sigue vigente: commit y push a esta rama, e integración en `main` al terminar todo, con su confirmación. No concede despliegue ni proveedor real.

## Plan

Tres cortes, cada uno con su commit:
1. **Quiz docente:** selección múltiple y desarrollo con criterios.
2. **Material teórico docente:** formatos y salida con el formato FoxMind.
3. **Compartir en varias aulas:** revisión final (D3), aulas de cada creación en Creaciones con filtro, y aviso al editar algo publicado.

## Qué cambió

### Corte 1: quiz docente con selección múltiple y desarrollo con criterios

- **Dominio** (`src/core/domain/foxy/foxy-quiz.ts`):
  - formatos nuevos `MULTIPLE` y `DEVELOPMENT`, con su línea en el pedido;
  - las preguntas pueden llevar `type`. Sin `type` son de opción única, así que los quizzes guardados antes se leen igual;
  - selección múltiple: de tres a cinco opciones, dos correctas o más y al menos una incorrecta;
  - desarrollo: sin opciones, con uno a cinco criterios distintos de hasta 300 caracteres;
  - con el formato pedido, todas las preguntas tienen que ser de ese tipo;
  - `foxyQuizGradingCriteria` arma la guía de corrección («Pregunta N:» y los criterios), y el quiz se rechaza si pasa de 5000 caracteres;
  - `foxyQuizComposition` describe la mezcla («1 pregunta de opción única, 1 de selección múltiple y 1 de desarrollo»).
- **Proveedor** (`foxy-prompt.ts`, `foxy-response.ts`):
  - un esquema JSON por formato;
  - instrucciones propias para selección múltiple y desarrollo; desarrollo no pide respuesta modelo;
  - las instrucciones de opción única, verdadero o falso y mixto quedan idénticas, por eso no cambia el perfil `foxy-chat-v8`;
  - la respuesta se valida contra el formato pedido.
- **Traspaso a Actividades:**
  - opción única pasa a `SINGLE_CHOICE` con puntaje exacto, selección múltiple a `MULTIPLE_CHOICE` con puntaje parcial y desarrollo a `DEVELOPMENT`;
  - `activity-handoff.ts` envía los criterios como `aiGradingRubric`;
  - `createActivityDraftInTransaction` ahora guarda `ai_grading_rubric` al crear el borrador. Antes sólo lo guardaba la edición; los demás que llaman siguen guardando una cadena vacía.
  - Sigue creando un borrador privado.
- **Web:**
  - el formulario ofrece «Opción única», «Selección múltiple», «Verdadero o falso», «Desarrollo con criterios» y «Mixto». «Opción múltiple» pasó a llamarse «Opción única», que es lo que siempre fue;
  - la revisión muestra el tipo y los criterios;
  - la vista estudiante (`foxy-quiz-preview.tsx`) usa casillas para selección múltiple y un campo de texto para desarrollo, sin mostrar los criterios;
  - el panel de traspaso describe la mezcla de preguntas y avisa dónde quedan los criterios;
  - la etiqueta del pedido en la conversación incluye los formatos nuevos.
- **Documentación:** `docs/engineering/ai/foxy.md` y la especificación funcional.

### Corte 2: material teórico docente con el formato FoxMind

- **Dominio** (`src/core/domain/foxy/foxy-material.ts`):
  - formatos `apunte`, `guia-teorica`, `guia-lectura` y `ficha`, con las etiquetas del formulario y las de la cabecera de Mi Estudio;
  - la línea «Formato del material: …» al principio del pedido, y su lectura;
  - una instrucción por formato, sumada a `foxMindDocumentInstructions`.
- **Proveedor:**
  - con la línea de formato, el adaptador agrega la instrucción y pide `foxyMaterialResponseSchema` (el esquema de Foxy más `document`);
  - `foxy-response.ts` valida el documento con `parseFoxMindDocument` y `foxMindWritingIssues`, y rechaza el que incumple la guía;
  - guarda el Markdown canónico, con el título del documento como título del recurso;
  - en `INSUFFICIENT_CONTENT`, `document` es `null`;
  - sin la línea de formato nada cambia, por eso no hay perfil nuevo.
- **Web:**
  - «Preparar un apunte» suma el grupo «Formato del material», que por defecto es Apunte;
  - al reabrir un pedido, se recupera el formato;
  - el chat muestra «Material · …» y el texto del docente;
  - el lector y las descargas de Foxy llevan la etiqueta del formato en la cabecera (`documentKind`).
- **Documentación:** `docs/engineering/ai/foxy.md` y la especificación funcional.

### Corte 3a: compartir un texto en varias aulas con revisión final (D3)

- **Orquestación** (`apps/web/src/features/foxy/publication/foxy-multi-share.ts`):
  - `shareRows` arma una fila por aula, sin aulas repetidas, con título y un tope de 20;
  - `prepareShareRows` prepara cada aula con el pedido de siempre y consulta hasta que el PDF está listo (45 consultas, cada 2 s);
  - `confirmShareRows` confirma cada aula lista con su revisión;
  - cada fila guarda sus identidades de pedido. Un corte de red reintenta el mismo pedido; un conflicto o un fallo al preparar generan uno nuevo;
  - `textSharePorts` y `visualSharePorts` adaptan los pedidos de textos y de visuales.
- **Panel** (`foxy-multi-share-panel.tsx`):
  - elige aulas activas con su unidad y su tema;
  - la revisión final lista cada aula, unidad, tema y estado, y exige marcar «Revisé las aulas, las unidades y los temas»;
  - si la creación cambia, la revisión se descarta;
  - se abre desde «Compartir en varias aulas a la vez» dentro de Llevar a Biblioteca, para textos guardados que no son quiz.
- **Runtime:** `multiShare` expone `loadClassroom`, `inspect`, `confirm`, `prepareText` y `prepareVisual`, sin pedidos nuevos a la API.
- **Tamaño:** `FoxyResourceWorkspace.tsx` bajó de 844 a 832 líneas al compactar los `<option>`. La línea base se redujo.

### Corte 3b: imágenes, esquemas y actividades en varias aulas

- **Visuales:** el panel de publicación visual suma «Compartir en varias aulas a la vez» con `visualSharePorts`. Cada aula prepara la misma revisión del archivo y del texto editorial.
- **Actividades:**
  - `foxy-activity-multi-room.ts` valida el contenido con cada destino antes de crear nada y crea un borrador privado por aula con el traspaso de siempre;
  - si no hay respuesta, se reintenta con el mismo pedido; si hay un conflicto, el aula vuelve a cargarse;
  - el componente `foxy-activity-multi-room.tsx` pide unidad y temas por aula, muestra la revisión final y enlaza cada borrador;
  - se abre desde «Crear el borrador en varias aulas a la vez» dentro de Preparar en Actividades.
- **Corrección del corte 1:** la revisión del borrador de un quiz mostraba «Solución» con una sola opción. Ahora muestra todas las correctas de selección múltiple y los criterios de desarrollo.
- **Runtime:** `multiShare.prepareActivity`.

### Corte 3c: aulas de cada creación y aviso de versiones

- **Creaciones:**
  - cada tarjeta muestra las aulas donde está la creación, sin repetir («En Física 4°A, Química»). Antes decía «Con vínculos»;
  - el filtro por aula de `creation-repository.ts` ahora reúne lo creado en sus conversaciones y lo compartido en ella como material o borrador de actividad. La condición pasó del CTE de conversaciones a la consulta final, sobre `destinations`.
- **Aviso de versiones** (`foxy-resource-multi-share.tsx`):
  - el texto compartido muestra «Esta creación está en N aulas. Editar esta creación no modifica lo que ya compartiste.»;
  - cuenta las aulas activas del docente con una versión publicada, sin repetir;
  - **Actualizar en esas aulas** abre «Compartir en varias aulas a la vez» con esas aulas elegidas. Cada una vuelve a preparar y revisar, y queda como versión nueva.
- **Tamaño:** las piezas nuevas viven en un archivo aparte. `FoxyResourceWorkspace.tsx` quedó en 831 líneas y la línea base se redujo.

## Comprobaciones

### Corte 1

- **Prueba nueva:** `tests/foxy-quiz-types.test.mjs` (5 pruebas). Queda registrada en el inventario, las rutas y `ci-suites`.
- **Pruebas ampliadas:** una prueba en `foxy-text-adapter.test.mjs` con los esquemas y el rechazo por formato. `foxy-workbench.test.mjs` ahora espera los cinco formatos.
- **En verde:**
  - `npx tsc -p apps/web/tsconfig.json --noEmit`;
  - `npm run api:build`;
  - `npm run lint:boundaries`;
  - `npm run docs:check`;
  - `complexity-guard`, `audit-complete-suite`, `foxy-quiz-format`, `foxy-quiz-handoff` y `ai-generation-snapshots`.
- **Barrido de 226 archivos de Foxy y Actividades** (752 pruebas en verde). Los fallos que quedan no vienen de este corte:
  - los de Docker o `initdb` son del entorno;
  - `activity-ai-budget`, `activity-ai-lifecycle` y `activity-ai-source-limits` fallan igual en la base;
  - `foxy-text-adapter.test.mjs` cancela a veces sus cinco últimas pruebas («Promise resolution is still pending»). Pasa igual en la base sin estos cambios: de tres corridas, falló en las tres. La causa es el plazo de la prueba de cancelación.

### Corte 2

- **Prueba nueva:** `tests/foxy-teacher-material.test.mjs` (4 pruebas). Queda registrada en el inventario, las rutas y `ci-suites`.
- **Prueba actualizada:** `foxy-exact-tools.test.mjs` ahora espera la línea de formato por defecto en el pedido del apunte.
- **En verde:** `tsc` web, `api:build`, `lint:boundaries`, `docs:check`, `complexity-guard` y `audit-complete-suite`.
- **Barrido de Foxy y Actividades:** 761 pruebas en verde. Los 322 fallos son los mismos del corte 1: Docker, `initdb` y las tres suites que ya fallan en la base. Esta vez no hubo cancelaciones en `foxy-text-adapter`.

### Corte 3a

- **Prueba nueva:** `tests/foxy-multi-share.test.mjs` (6 pruebas). Queda registrada en el inventario, las rutas y `ci-suites`. Cubre:
  - la preparación por aula sin confirmar antes de la revisión;
  - los fallos parciales y su reintento sin duplicar;
  - el reintento de la confirmación con el mismo pedido, y el conflicto;
  - los límites;
  - el panel completo: elegir aulas, unidad y tema, revisión final y compartir.
- **En verde:** `tsc` web, `lint:boundaries` (con la línea base reducida), `complexity-guard` y `audit-complete-suite`.
- **Barrido de Foxy y Actividades, más las pruebas de `apps/web/src/features/foxy`:** 1102 pruebas en verde. Tres pruebas del panel de creaciones fallaban porque su runtime falso no tiene `multiShare`; el panel ahora se muestra sólo si el runtime lo trae. El resto de los fallos son los de entorno ya conocidos.

### Corte 3b

- **Pruebas:** `tests/foxy-multi-share.test.mjs` sube a 9 pruebas: los pedidos de visuales, el orquestador de actividades (creadas, sin confirmar, fallidas y validación previa) y el panel de actividades.
- **En verde:** `tsc` web, `lint:boundaries`, `complexity-guard` y `audit-complete-suite`.
- **Barrido de Foxy:** 1103 pruebas en verde. Los 322 fallos son de entorno. Hubo 5 cancelaciones de `foxy-text-adapter`, el plazo inestable que ya falla igual en la base.

### Corte 3c

- **Pruebas:** `tests/foxy-multi-share.test.mjs` sube a 11 pruebas: el conteo de aulas compartidas y el filtro por destino con los nombres en la tarjeta. `foxy-collections.test.mjs` ahora espera los nombres de las aulas en lugar de «Con vínculos».
- **En verde:** `tsc` web, `api:build`, `lint:boundaries` (con la línea base reducida), `docs:check`, `complexity-guard` y `audit-complete-suite`.
- **Barrido de Foxy:** 1090 pruebas en verde, ninguna falla nueva frente al corte 3b. Los 322 fallos son los de entorno y hubo 5 cancelaciones de `foxy-text-adapter`. El total es menor porque este barrido no incluyó las suites de auditoría, que corrieron aparte y pasan.

## Límites y omisiones

- **Sin Docker en esta sesión:** no se verificaron contra una base migrada el `INSERT` de `ai_grading_rubric` (corte 1) ni el filtro nuevo de Creaciones (corte 3c). Falta correr `PREPARE` y las suites owned-db.
- **Editor de actividades:** no muestra la guía de corrección (`aiGradingRubric`) que trae un quiz con desarrollo. Se guarda y la usa la corrección asistida, pero el docente no la ve ni la edita desde Actividades.
- **PDF de Biblioteca:** el PDF del servidor (`foxy-pdf-v2`) no usa la plantilla FoxMind. Las descargas privadas en PDF y Word sí la usan.
- **Visuales:** «Versiones preparadas» no se actualiza después de compartir en varias aulas; se ve al reabrir el panel.
- **Varias aulas:** la orquestación vive en el navegador. Si se cierra la pestaña a mitad, lo preparado queda como preparación privada en cada aula y nada se publica sin confirmar. No se probó cómo se retoma desde el panel de cada aula.
- **Quizzes en Biblioteca:** siguen yendo sólo a Actividades.
- **Inestable:** `foxy-text-adapter.test.mjs` cancela a veces sus últimas cinco pruebas, también en la base.
- **Calibración S0** con `scripts/consumo-cuota-por-capacidad.sql`: sigue pendiente, como decidió el usuario.
- No hubo despliegue, proveedor real ni integración en `main`.

## Primer paso pendiente

Con Docker, correr `npm run api:build` y las suites owned-db de Foxy y Actividades, y verificar con `PREPARE` contra una base migrada la consulta de Creaciones y el borrador de actividad con `ai_grading_rubric`. Después, F4 cuando el usuario lo pida, y la integración en `main` con su confirmación.
