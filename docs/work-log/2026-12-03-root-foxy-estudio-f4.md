# F4: esquemas interactivos dibujados por FoxMind

**Sesión:** coordinador en la raíz, 3 de diciembre de 2026, sobre la rama `claude/exciting-ptolemy-7fjliu` después de F3 (`190aa6e`).

## Alcance autorizado

El usuario pidió seguir con F4 de la [propuesta](../product/foxy-estudio-herramientas-propuesta.md#5-esquemas-interactivos). F4 cubre los esquemas interactivos dibujados por FoxMind (D1): catálogo de tipos, modo «Ponete a prueba», Presentar y exportación.

La autorización de F0 sigue vigente: commit y push a esta rama, e integración en `main` al terminar todo, con su confirmación. No concede despliegue ni proveedor real.

## Punto de partida

- Docente (Imágenes y esquemas) y estudiante (Conectar ideas) comparten el modelo `foxy-diagram-v2` y el lector `apps/shared-ui/interactive-diagram.tsx`. Hoy sólo hay mapa conceptual: conceptos, flechas con explicación y una pregunta opcional.
- El docente recibe además un PNG que dibuja el servidor (`diagram-renderer-layout.ts`, productor `foxy-diagram-png-v1`). Ese PNG es lo que se publica en Biblioteca.

## Plan

1. **Modelo y generación:** `foxy-diagram-v3` con el catálogo (mapa conceptual, árbol, proceso o ciclo, línea de tiempo, cuadro comparativo, causa y consecuencia). Cada nodo suma ejemplo y fuente opcionales. Tipo pedido desde la herramienta, o «Elegilo vos». El PNG del servidor dibuja cada tipo con una geometría compartida.
2. **Lector:** dibujo propio de cada tipo, modo «Ponete a prueba» y Presentar.
3. **Exportación:** imagen y PDF desde el lector, en ambos roles.

Los esquemas v1 y v2 guardados se siguen leyendo igual.

## Qué cambió

### Corte 1: modelo `foxy-diagram-v3` y generación por tipo

- **Catálogo** (`src/core/domain/foxy/diagram-catalog.ts`):
  - siete tipos: mapa conceptual, árbol, proceso, ciclo, línea de tiempo, cuadro comparativo y causa y consecuencia. «Proceso o ciclo» se pide junto;
  - cada tipo tiene su forma: un padre por nodo y hasta cuatro niveles en el árbol, pasos seguidos en el proceso, vuelta al inicio en el ciclo, fechas en la línea de tiempo, filas con un valor por columna en el cuadro, sin ciclos en causa y consecuencia;
  - los nodos suman `example`, `source` y, sólo en la línea de tiempo, `when`;
  - guía de generación por tipo pedido y esquema JSON de respuesta;
  - `parseFoxyDiagram` deriva los v3 a este lector; v1 y v2 se leen igual.
- **Geometría compartida** (`src/core/domain/foxy/diagram-layout.ts`): ubica cajas, flechas, celdas y el eje de cada tipo, con el texto cortado por caracteres. La usan el PNG del servidor y, desde el corte 2, el lector.
- **Docente:**
  - perfil `foxy-diagram-provider-v4`; el v3 queda como histórico y sigue generando v2;
  - el tipo viaja en la primera línea del pedido; el adaptador arma la guía con ese tipo y rechaza un esquema de otro tipo;
  - el formulario de Imágenes y esquemas suma «Tipo de esquema» con una pista por tipo;
  - el PNG del servidor dibuja cada tipo (`diagram-renderer-typed.ts`, que el corte 3 pasó a `src/core/domain/foxy/diagram-svg.ts`). El productor sigue siendo `foxy-diagram-png-v1`: la base lo restringe por nombre y cambiarlo exigiría una migración.
- **Estudiante:**
  - Conectar ideas suma «Tipo de esquema» en el panel de la herramienta;
  - `GENERATE` acepta `diagramType` sólo para `OUTLINE` y lo rechaza antes de reservar cuota si no es válido;
  - el pedido queda en la conversación y el reintento usa el mismo tipo;
  - el motor pide v3 con el catálogo. Sin tipo pedido, un v2 todavía se acepta.

### Corte 2: lector por tipo, «Ponete a prueba» y Presentar

- **Lector** (`apps/shared-ui/typed-diagram.tsx` y `typed-diagram-canvas.tsx`): `InteractiveDiagram` deriva los v3 al dibujo SVG con la geometría de `diagram-layout.ts`, la misma del PNG. Los v1 y v2 siguen con el lector anterior, ahora `ClassicDiagram`. Lo usan el lector docente y el de Mi Estudio sin cambios en ellos.
  - **Explorar:** cajas, etiquetas de flechas y filas del cuadro son botones del SVG, con foco, Enter y espacio. El detalle muestra explicación, ejemplo y fuente; en un cuadro, la fila completa.
  - **Ponete a prueba** (`src/core/domain/foxy/diagram-practice.ts`): oculta cerca de un tercio de los nodos, entre uno y cuatro, o celdas en un cuadro. El banco no repite opciones y va en orden alfabético. Se comprueba por texto y «Otra ronda» elige otros casilleros. La elección es determinista; no guarda resultados.
  - **Presentar** (sólo docente): diálogo a pantalla completa, paso a paso. Lo no mostrado queda como un contorno. Flechas, Re Pág/Av Pág, Inicio y Fin; botón de pantalla completa si el navegador la ofrece.
- La pregunta de repaso del esquema sigue debajo; para el estudiante se llama «Pregunta de repaso», porque «Ponete a prueba» es ahora el modo.

### Corte 3: exportación como imagen y PDF

- **Dibujo compartido:** el SVG de los v3 pasó de la API a `src/core/domain/foxy/diagram-svg.ts`. Lo rasterizan el servidor, para el PNG guardado, y el navegador, para exportar. `diagramExportSize` da un ancho entre 900 y 1600 px según el dibujo y el alto justo.
- **Texto del esquema** (`src/core/domain/foxy/diagram-text.ts`): tipo y descripción, filas del cuadro, cada nodo con su fecha, ejemplo y fuente, las relaciones y la pregunta de repaso. Quita marcas de formato del texto generado.
- **Descargas** (`apps/shared-ui/diagram-export.ts`), en la barra del lector de ambos roles:
  - «Descargar imagen»: PNG dibujado en el navegador;
  - «Descargar PDF»: primera hoja con la figura, apaisada si es más ancha que alta, y después el texto con la plantilla de los PDF privados (`document-pdf.ts`);
  - el módulo se carga sólo al pedir la descarga; un fallo muestra un aviso y deja reintentar.
- El docente conserva además «Descargar archivo visual», el PNG guardado del servidor.

## Comprobaciones

### Corte 1

- **Prueba nueva:** `tests/foxy-diagram-catalog.test.mjs` (8 pruebas), registrada en el inventario, las rutas y `ci-suites`. Los esquemas de ejemplo están en `tests/helpers/diagram-samples.mjs`. Cubre:
  - la lectura de cada tipo y de v1 y v2;
  - el rechazo de cada forma inválida;
  - la línea del pedido y la coincidencia con lo pedido;
  - la geometría sin cajas superpuestas;
  - el adaptador docente con el perfil v4;
  - el PNG determinista de cada tipo;
  - Conectar ideas;
  - los dos formularios.
- **Pruebas ampliadas o ajustadas:**
  - `service.test.ts` de carpetas suma una prueba: tipo inválido sin llamar al proveedor, y el pedido válido que llega al motor y guarda el esquema;
  - `conversation-generation.test.ts` ahora espera que el motor pida v3;
  - `foxy-visual-configuration.test.mjs` espera el perfil v4;
  - `foxy-visual-workspace.test.mjs` cuenta sólo los botones de «¿Cómo querés mostrarlo?».
- **Revisión visual:** se miraron los PNG de los siete tipos de ejemplo. Se ajustó el proceso horizontal (tres pasos por fila) y la etiqueta de las ramas del árbol.
- **En verde:** `tsc` web, `api:build`, `lint:boundaries`, `docs:check`, `complexity-guard` y `audit-complete-suite`.
- **Barridos:**
  - Foxy: 1096 pruebas en verde. Sin fallas nuevas frente al cierre de F3, después de ajustar `foxy-visual-workspace.test.mjs`.
  - Mi Estudio: 285 pruebas en verde y las mismas 9 fallas que la base sin cambios (`git stash -u`), todas de entorno.

### Corte 2

- **Prueba nueva:** `tests/foxy-diagram-reader.test.mjs` (6 pruebas), registrada en el inventario, las rutas y `ci-suites`. Cubre la práctica determinista y su corrección, el cuadro, el dibujo de los siete tipos y el lector clásico de v2, Explorar con teclado, la práctica completa y la presentación con teclado.
- **Prueba ajustada:** `foxy-exact-visual-reader.test.mjs` monta `ClassicDiagram`, porque `InteractiveDiagram` ahora sólo deriva.
- **Revisión visual** en Chromium, de escritorio y a 390 px: se limitó el ancho al tamaño natural del dibujo, para que un esquema chico no se agrande de más, y se fijó un ancho mínimo con desplazamiento horizontal, para que en el celular el texto se lea. No se probó en la aplicación levantada.
- **En verde:** `tsc` web, `api:build`, `lint:boundaries`, `complexity-guard`, `audit-complete-suite` y las pruebas de los lectores.
- **Barrido de Mi Estudio:** 285 en verde y las mismas 9 fallas de entorno de la base.

### Corte 3

- **Pruebas nuevas** en `tests/foxy-diagram-reader.test.mjs` (ahora 9): el texto exportado de un mapa, un cuadro y una línea de tiempo, sin marcas; el tamaño de exportación de los siete tipos; los botones en ambos roles con el módulo de exportación simulado, incluido el aviso de fallo.
- **Prueba en Chromium:** con un empaquetado mínimo del módulo y las fuentes y el logo de `apps/web/public/foxmind`, se descargaron el PNG de un mapa y de una línea de tiempo y el PDF de un mapa y de un cuadro. Se miraron las imágenes y las hojas del PDF. No se probó en la aplicación levantada.
- **PNG del servidor:** las pruebas del dibujo, del diseño largo y del trabajador de visuales siguen en verde con el dibujo movido al dominio. La prueba del repositorio de recursos privados necesita Docker y no corrió.
- **En verde:** `tsc` web, `api:build`, `lint:boundaries`, `docs:check`, `complexity-guard`, `audit-complete-suite` y las pruebas de los lectores.

## Límites y omisiones

- **Fuente de cada nodo:** es el nombre que da el modelo. FoxMind no lo verifica contra los materiales elegidos.
- **Productor del PNG:** sigue siendo `foxy-diagram-png-v1`, aunque dibuje los tipos nuevos, porque la base lo restringe por nombre. Distinguirlo exigiría una migración.
- **Biblioteca:** el esquema publicado sigue siendo el PNG del servidor. La propuesta pide que el estudiante lo explore en Biblioteca y lo guarde en su carpeta vinculada; no se hizo en F4.
- **Esquemas v1 y v2:** conservan su lector, sin «Ponete a prueba», Presentar ni exportación desde el navegador. El docente los sigue descargando como PNG del servidor.
- **«Ponete a prueba»** no guarda resultados ni alimenta el Mapa de temas.
- **Presentar** es sólo del docente.
- **Tipografía:** el ancho del texto se estima por caracteres. Con otra fuente, una etiqueta puede quedar más angosta o más ancha que su caja, aunque no se superpone con otra.
- **Sin Docker en esta sesión:** no corrieron las suites owned-db ni la prueba del repositorio de recursos privados. F4 no cambia SQL.
- **Sin la aplicación levantada:** el lector y las descargas se miraron en Chromium fuera de la aplicación.
- **Inestable:** `foxy-text-adapter.test.mjs` cancela a veces sus últimas cinco pruebas, también en la base.
- **Calibración S0** con `scripts/consumo-cuota-por-capacidad.sql`: sigue pendiente, como decidió el usuario.
- No hubo despliegue, proveedor real ni integración en `main`.

## Primer paso pendiente

Con Docker, correr `npm run api:build` y las suites owned-db de Foxy, Mi Estudio y Actividades, incluidas las pendientes de F3. Después, levantar la app con `local:up`, generar un esquema de cada tipo en ambos roles y probar Explorar, «Ponete a prueba», Presentar y las descargas. Luego, la integración en `main` con la confirmación del usuario.
