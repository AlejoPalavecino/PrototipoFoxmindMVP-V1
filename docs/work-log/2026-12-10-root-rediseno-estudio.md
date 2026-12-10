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
