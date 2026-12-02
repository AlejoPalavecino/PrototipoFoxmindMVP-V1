# Formato FoxMind (F0) y simulación de cuota (S0)

**Sesión:** coordinador en la raíz, 2 de diciembre de 2026. Rama `claude/exciting-ptolemy-7fjliu` sobre `78e7f3c3` (igual a `main`), sin worktree. Sesión en la nube; no hay identificador de sesión expuesto en el repositorio.

## Alcance autorizado

El usuario pidió ver el plan de implementación de la [propuesta de herramientas](../product/foxy-estudio-herramientas-propuesta.md) y empezar a desarrollarla. Según D8 el orden es F0 (formato FoxMind) con S0 (simulación de cuota) en paralelo.

Al principio no había autorización para commit, push, integración en `main`, despliegue ni gasto de proveedor real.

El mismo 2 de diciembre, tras el primer informe, el usuario decidió:

1. Commit y push a la rama `claude/exciting-ptolemy-7fjliu`. La integración en `main` se hará al terminar todo el trabajo y todavía no está hecha.
2. La guía de redacción se aplica rechazando el apunte que la incumple.
3. La calibración de S0 con `consumo-cuota-por-capacidad.sql` queda pendiente, porque hoy no tiene acceso para correrla.

Esto no concede despliegue ni proveedor real.

## Entorno

- Node 22.23.5 en el contenedor; el repositorio declara `>=24 <25`. `npm ci` instaló igual.
- Sin Docker: las suites con PostgreSQL (owned-db) no corren en esta sesión.

## Qué cambió

**S0, simulación de cuota (D6).**
- `scripts/ai-quota-simulation.mjs` es puro. Define supuestos de tokens por operación, cuatro perfiles de uso y las tarifas de ejemplo ya registradas en el repositorio (0,25 / 1,5 / 30 USD por millón).
- `scripts/simulate-ai-quota.mjs` es la línea de comandos.
- `scripts/consumo-cuota-por-capacidad.sql` es una consulta de sólo lectura para calibrar con costos reales.
- Resultado con las tarifas de ejemplo:

  | Perfil | Costo del mes | Con entrada ×8 |
  |---|---|---|
  | Uso liviano | USD 0,09 | USD 0,40 |
  | Buen uso | USD 0,40 (13,3 % de USD 3) | USD 1,42 |
  | Buen uso con F1 | USD 0,45 | USD 1,64 |
  | Intensivo | USD 0,85 | USD 3,08 (no alcanza) |

  Con 0,5 / 3 USD por millón, el buen uso cuesta USD 0,72. Son estimaciones; no hay datos observados.

**F0, formato FoxMind.**
- **Modelo (`src/core/domain/documents/foxmind-document.ts`).**
  - Define bloques tipados y un validador estricto (`parseFoxMindDocument`), con el esquema JSON y las instrucciones del prompt.
  - Hace el ida y vuelta con un Markdown canónico (`foxMindDocumentToMarkdown` / `markdownToFoxMindDocument`) y detecta el formato (`isFoxMindMarkdown`).
  - También incluye las corridas en línea y el tiempo de lectura.
- **Guía de redacción (`writing-guide.ts`).** Detecta saludo, anuncio, cierre, emoji, título-etiqueta, más de un término en negrita por párrafo, rayas encadenadas y autorreferencia como IA. Por decisión del usuario se aplica en la generación de NOTE: si el documento la incumple, se rechaza con `INVALID_STUDY_OUTPUT` sin reintento automático. Las instrucciones del prompt (`study-v6`) enumeran las mismas reglas.
- **División silábica en español (`spanish-hyphenation.ts`).**
- **Word (`foxmind-docx.ts`).** Escrito a mano sobre `encodeStoredZip`, que ahora está exportado y acepta bytes. Incluye estilos, numeración, división automática, encabezado con marca, pie con número de página, marca de agua detrás del texto y `es-AR`.
- **PDF (`apps/shared-ui/foxmind-pdf.ts`).**
  - Usa pdf-lib con fontkit e incrusta Nunito y Literata.
  - Compone el texto justificado, con sangría, división silábica, cabecera con curvas de nivel (`foxmind-topo.ts`), ruta, secciones con notas, bloques paginados, cierre, pie «Página n de N» y marca de agua.
  - `foxmind-document-files.ts` trae los recursos en el navegador.
- **Lector (`foxmind-document-reader.tsx` y `foxmind-document.module.css`).**
  - `DocumentReader` y `DocumentDownloads` lo usan sólo para Markdown en formato FoxMind. Los apuntes anteriores no cambian.
  - Estudio pasa la cabecera materia › carpeta desde `study-workspace.tsx`.
- **Literata (D7).** Instancias estáticas WOFF para el PDF y variables WOFF2 para la web, bajo OFL, en `apps/web/public/foxmind/`. `@font-face` está en `parity-foundation.css`. También se agregó la marca de agua `foxmind-trazo-marca.png` (6 % de opacidad).
- **Generación de apuntes en Estudio.**
  - La salida estructurada de NOTE pide `document` (FoxMind o null) en lugar de `markdown`.
  - El prompt sube a `study-v6`; `study-v5` pasa al histórico.
  - `parseStudyAnswer` valida el documento y lo guarda como Markdown canónico. Una respuesta NOTE sin `document` conserva el contrato anterior.
  - EXPLANATION no cambia.
- **Documentación.** Se actualizó `docs/engineering/study/README.md` (v6, formato y descargas) y `docs/engineering/ai/README.md` (sección S0).
- **Pruebas nuevas.**
  - `tests/foxmind-document.test.mjs` (12) y `tests/ai-quota-simulation.test.mjs` (3) están registradas en `ci-suites` (`pure`) y en el inventario y rutas `fast`.
  - Se agregaron casos al motor de Estudio y al esquema de respuesta.

## Comprobaciones

- `npm run api:build`: correcto.
- `npx tsc -p apps/web/tsconfig.json --noEmit`: sin errores.
- `npm run lint:boundaries`: correcto, después de recortar las líneas de más de 200 caracteres en `foxmind-pdf.ts` y `foxmind-topo.ts` y de no pasar el tope de `study-workspace.tsx`.
- `npm run docs:check`: 0 problemas.
- Tanda dirigida (motor de Estudio, esquema, protocolo de generación, ejecución de Estudio, snapshots, FoxMind, simulación, Estudio exacto, frontend de Estudio, recurso de Foxy y enlaces de documentación): 165/165.
- Revisión visual del Word: convertido a PDF con LibreOffice y rasterizado.
- Revisión visual del PDF: rasterizado con `pdftoppm`. Se comparó con `design/documentos-foxmind/index.html`.
- Grupo `fast` sin escala: se detuvo en `foxy-text-adapter.test.mjs`, con 5 pruebas canceladas por plazo. El mismo archivo falla igual en el árbol limpio, sin estos cambios (`git stash`). Con `FOXMIND_TEST_TIMEOUT_SCALE=4` pasa 21/21.
- Grupo `fast` con `FOXMIND_TEST_TIMEOUT_SCALE=4`: el runner volvió a cortar en `foxy-text-adapter` (291 pasaron, 1 archivo falló).
- Los 502 archivos que el runner no llegó a correr se corrieron aparte en un solo `node --test` con la misma escala. De 3060 pruebas pasaron 3042; hubo 11 fallos y 7 cancelaciones, en dos archivos:
  - `activity-ai-adapter.test.mjs`: cancelaciones intermitentes. Sola alterna 11/11 y 4/11 (7 canceladas), y en el árbol limpio pasa exactamente lo mismo.
  - `api-build-pipeline.test.mjs`: 3 fallos porque Node 22 no reconoce `--test-isolation=none`; es un problema del entorno, no de estos cambios.
- Todos los fallos observados se reproducen sin estos cambios o dependen de Node 22.

## Límites y omisiones

- Las suites owned-db, owned-services, owned-browser y wrappers no se corrieron, porque no hay Docker. Los proveedores sintéticos devuelven NOTE en Markdown, que el analizador tolerante conserva, pero eso no se verificó contra PostgreSQL.
- El contenedor tiene Node 22; CI usa Node 24.
- No se probó con Gemini real ni se midió el costo de `study-v6`.
- El lector y las descargas FoxMind no se probaron en un navegador real.
  - El render del lector se verificó con una prueba de componente.
  - El PDF y el Word se verificaron en Node y visualmente.
- En el formato FoxMind, el PDF no incluye ilustraciones y el Word no incrusta tipografías (cae a Georgia o Calibri si faltan).
- El rechazo por la guía de redacción consume la cuota de la llamada ya hecha. Su frecuencia con Gemini real no se midió: si hay falsos positivos frecuentes, conviene revisar las reglas.
- F0 todavía no se aplica a «Preparar un apunte» de Foxy docente, al PDF de publicación del servidor (`foxy-pdf-v2`, Helvetica) ni a las explicaciones.
- S0 usa supuestos de tokens sin calibrar.
- Commit y push sólo a la rama de trabajo. Sin integración en `main` ni despliegue.

## Primer paso pendiente

1. Medir con Gemini real (`local:up`, a cargo del usuario) cuántos apuntes `study-v6` se rechazan por la guía de redacción.
2. Con Docker y Node 24, correr las suites owned-db y wrappers.
3. Seguir con F1 según D8.
4. Cuando el usuario tenga acceso, calibrar S0 con `consumo-cuota-por-capacidad.sql`.
5. Al terminar todo, integrar en `main` con su confirmación.
