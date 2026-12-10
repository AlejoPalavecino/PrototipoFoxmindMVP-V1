# 2026-12-10 · Foxy docente con el rediseño

- **Alcance autorizado:** corte 9 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Seguí con el 9» el 2026-12-10. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-foxy.md](../../odd/tasks/rediseno-foxy.md).
- **Decisiones del usuario (2026-12-10):**
  - **FX-2:** «Crear una actividad» lleva a Actividades. Foxy pide el aula y abre «Crear con Foxy» ahí, con el contexto cargado. Se actualiza la especificación.
  - **Producto nuevo:**
    - FX-1: campos del plan y de la rúbrica;
    - FX-3: quiz mixto con cuatro formatos y texto libre opcional;
    - FX-8: sumar el plan a la agenda;
    - FX-9: «Copiar» y «Otra versión».
  - **Recomendaciones del mapa:**
    - FX-10: renombrar y borrar desde el Historial;
    - FX-11: `/foxy-ai/<id>` con redirección desde `?chat=`;
    - FX-12: el recurso nace en la primera acción;
    - el extracto en las fuentes, en su propia parte.
- **Por las reglas del mapa:** se conservan FX-4 (en contexto general, sólo adjuntos), FX-5 (sólo etapas reales) y FX-6 (guardar en el aula con destino, preparación, revisión y confirmación). Cada cambio de contrato va en su propia parte.
- **Partes previstas:**
  - 9.0: dirección;
  - 9a: cáscara, redactor y fuentes;
  - 9b: Fuentes e Historial con el diseño nuevo, con FX-10;
  - 9c: herramientas, con FX-1 y FX-2;
  - 9d: quiz mixto (FX-3);
  - 9e: extracto (contrato);
  - 9f: resultado en el hilo, con FX-8, FX-9 y FX-12;
  - 9g: retiro de lo anterior.

## Parte 9.0 · Una dirección por conversación

Rama `claude/rediseno-foxy-registro`, apilada sobre la 8c. Tarea TASK-001.

### Qué se hizo

- **`foxy-rutas.ts`** reúne la dirección de Foxy:
  - `foxyHref` arma `/foxy-ai/<id>` en minúsculas;
  - `rutaFoxy` la lee y rechaza consultas y segmentos de más;
  - `foxyThreadId` lee la forma vieja;
  - `foxyDestino` decide adónde redirigir.
- **La página:** `pages/foxy-ai.tsx` pasa a `pages/foxy-ai/[[...conversacion]].tsx`. Con `foxyPageProps`, la página responde del lado del servidor, sin caché, y redirige `?chat=` y las direcciones inválidas. El segmento se llama `conversacion` y no `chat`: Next mezcla los parámetros de la ruta con la consulta, y con el mismo nombre la redirección no veía el `?chat=` viejo. Lo detectó la prueba de navegador.
- **Entrada al documento:** `isFoxyDocument` acepta entrar por una conversación, así recargar `/foxy-ai/<id>` no vuelve a `/foxy-ai`.
- **La sesión:**
  - abre la conversación de la dirección;
  - reemplaza la dirección cuando cambia la conversación;
  - vuelve a `/foxy-ai` en un borrador nuevo.
- **Caché del navegador:** volver desde la caché del navegador restaura la misma dirección.
- **Iniciar sesión** vuelve a la conversación. `safeDestination` admite sólo `/foxy-ai/<id>` exacto.

### Pruebas

- **Nueva:** `tests/rediseno-foxy-rutas.test.mjs`, con 5 pruebas.
- **Ajustadas:** la prueba de la página, que ahora lee la página nueva, y la del puente, que ahora restaura `/foxy-ai/<id>`.
- **Navegador:** `brujula-responsive-browser` comprueba que el servidor redirige `/foxy-ai?chat=<id>` a `/foxy-ai/<id>` y `/foxy-ai/no-es-un-id` a `/foxy-ai`, y que la pantalla abre.

### Resultados

- Pruebas puntuales (rutas, navegación, puente, flujos y espacio de Foxy): 73 de 73.
- `tsc` de la web, sin errores. Límites y tamaño del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3628 pruebas, ninguna falla.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- **Fallos en el camino:**
  - la primera corrida de `fast` falló en `identity-composition`, que no listaba `foxyPageProps`; se agregó;
  - la primera corrida de navegador falló porque el segmento se llamaba `chat` y tapaba la consulta; se renombró a `conversacion`.

### Límites

- Una conversación que no existe redirige del lado del servidor a su dirección y después la pantalla vuelve a `/foxy-ai`, como antes con `?chat=`.
- No hay cambios de contrato ni de API.

### Primer paso pendiente

Parte 9a: la cáscara del chat en Foxy.

## Parte 9a · La cáscara del chat en Foxy

Rama `claude/rediseno-foxy-cascara`, apilada sobre la 9.0. Tarea TASK-002.

### Qué se hizo

- **Armazón:** `/foxy-ai` entra al menú del rediseño (`ArmazonRediseno`). La ruta se suma a `rediseno-routes.ts`.
  - El menú navega por el puente de Foxy, que avisa si hay algo sin guardar (`onNavigate`).
  - Cerrar sesión sale por `/auth/logout` y vuelve a iniciar sesión con la dirección actual.
  - Lo que todavía no migró queda en la isla `#foxmind-product.fm3d-theme`, que toma la letra y el fondo del rediseño.
- **Saldo compartido:** el armazón publica el saldo que ya escucha (`saldo-compartido.ts`) y su detalle (`PanelSaldo`). El chat lo lee sin abrir otra conexión.
- **Cáscara (`foxy-workspace.tsx`):**
  - `ChatCascara` con el título de la conversación y `ContextoChat`, que se bloquea mientras se sube un archivo o se espera una respuesta;
  - `BarraChat` con Herramientas, Historial y Nueva conversación. El menú y la bienvenida ofrecen las mismas herramientas en el mismo orden;
  - `BienvenidaChat` («¿Qué preparamos hoy?») con «Retomá» (`foxy-retoma.tsx`), las tres últimas creaciones;
  - `RedactorChat` con el saldo, «Fuentes» (abre la biblioteca vigente) y el aviso sin saldo del corte 8;
  - el Historial es un `Panel` que por ahora reúne los paneles vigentes de conversaciones y creaciones;
  - la creación abierta va al costado y, por debajo de 1100 px, encima del chat.
- **Hilo (`foxy-transcript.tsx`):**
  - el pedido es `MensajePropio`;
  - la respuesta va en `MensajeFoxy`, con la tarjeta de creación vigente hasta la parte 9f;
  - la espera es `EsperaChat`, con sólo las etapas reales;
  - tras una falla o al detener, «Retomar mensaje» devuelve el texto al redactor.
- **Retiro:** `foxy-composer.tsx` y `foxy-welcome.tsx` quedan sin uso y se borran, con su prueba del redactor, que ya cubre `RedactorChat`.
- **Chat común:** `ChatCascara` acepta el desplazamiento del hilo; `ContextoChat` acepta `deshabilitado`; `PanelSaldo` se exporta.
- **Bienvenida:** se lee desde arriba. El hilo sigue al final sólo cuando hay mensajes, espera o visuales.
- **Aviso de carga:** «Actualizando Foxy AI…» queda sólo para lectores de pantalla; antes se veía sin estilo sobre la cabecera.

### Pruebas

- **Nueva:** `tests/rediseno-foxy-cascara.test.mjs`, con 6 pruebas.
- **Ajustadas:** las del espacio de Foxy, que leían `FoxyChatLayout`, ahora leen la barra, el contexto y el Historial. Se suman `chatToolButtons` y la expansión de `RespuestaFoxy` en `agenda-ui-helpers`.
- **Sesión:** el contexto del saldo vive en un módulo sin el enrutador de Next, para que las pruebas de la sesión no lo carguen.

### Resultados

- Pruebas puntuales del espacio de Foxy, la sesión, el armazón y el chat común, en verde.
- `tsc` de la web, sin errores. Límites del frontend, en verde; la línea base de tamaño baja (`foxy-workspace.tsx` en 919 líneas).
- `run-complete-suite --check`, en verde (840 pruebas en el inventario). Grupo `fast`: 3633 pruebas, ninguna falla.
- Navegador, con la página compilada: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde. Las capturas de 390, 768, 1280 y 1440 px muestran el armazón, la bienvenida y el redactor.
- **Fallos en el camino:**
  - las pruebas de la sesión fallaban con «document is not defined»: el armazón carga el enrutador de Next. El contexto del saldo pasó a `saldo-compartido.ts`;
  - un cambio en `agenda-ui-helpers` rompió `activity-ai-ui` y las del saldo del armazón; se separó la lista de componentes del chat que se expanden y se buscan por nombre;
  - la línea base de tamaño quedaba excedida; se compactó el código;
  - a 390 px la bienvenida aparecía desplazada hasta el final; se corrigió con el seguimiento del hilo sólo cuando hay mensajes.

### Límites

- El Historial todavía muestra los paneles anteriores dentro del `Panel` nuevo; su diseño nuevo, con renombrar y borrar, va en la parte 9b.1.
- «Fuentes» abre la biblioteca vigente; su panel nuevo va en la parte 9b.2.
- No hay cambios de contrato ni de API.

### Primer paso pendiente

Parte 9b.1: el Historial con `PanelHistorial`, renombrar y borrar (FX-10), y el retiro de los paneles anteriores.

## Parte 9b.1 · El Historial con el diseño nuevo, renombrar y borrar

Rama `claude/rediseno-foxy-historial`, apilada sobre la 9a. Tarea TASK-003, primera entrega.

### Qué se hizo

- **Historial (`foxy-historial.tsx`):** `FoxyHistorial` arma `PanelHistorial` del chat común con las conversaciones y las creaciones del catálogo.
  - La búsqueda y los filtros (contexto, tipo y estado) los resuelve el servidor, como antes; el panel sólo pide otra consulta.
  - Cada conversación tiene «Más acciones» con Renombrar y Borrar (FX-10). La abierta se marca como actual.
  - Cada creación muestra tipo, estado, contexto, fecha y las aulas donde está; se abre al costado del chat y ofrece «Volver a preparar».
  - Pie: el espacio es privado.
- **Borrar (`FoxyBorrarConversacion`):** un diálogo confirma el borrado.
  - Avisa que lo ya llevado a un aula sigue en la Biblioteca o en Actividades, y que lo que estaba en preparación no se termina (la API lo verifica contra la conversación borrada).
  - El controlador llama `removeConversation` con la revisión y `confirm`. Si era la abierta, el chat queda vacío y empieza una conversación nueva; si no, sólo sale de la lista.
  - Un conflicto o un error dejan el aviso en el diálogo, sin sacarla.
- **Chat común:** `PanelHistorial` acepta filtros controlados, «Más conversaciones» y «Más creaciones», acciones por conversación, «Volver a preparar», un estado deshabilitado y un pie.
- **Retiro:** `FoxyConversationPanel`, `FoxyCollectionPanel` y sus estilos (`foxy-workspace.module.css` y `parity-ai-fidelity.css`).
- **Especificación:** el párrafo del catálogo de Foxy describe el Historial, renombrar y borrar.

### Pruebas

- **Nueva:** `tests/rediseno-foxy-historial.test.mjs`, con 5 pruebas (controlador, diálogo, panel y retiro).
- **Ajustadas:** las del espacio de Foxy y de la cáscara, que leían los paneles anteriores, ahora leen `FoxyHistorial`; se quitó la de los chips de tipo, que ya no existen.

### Resultados

- Pruebas puntuales del espacio de Foxy, sus conversaciones y el chat común: 282 de 282.
- `tsc` de la web, sin errores. Límites del frontend, en verde; la línea base de tamaño baja (`foxy-workspace.tsx` en 914 líneas).
- `run-complete-suite --check`, en verde (841 pruebas en el inventario). Grupo `fast`: 3637 pruebas, ninguna falla. El aviso de lo que estaba en preparación se sumó al diálogo durante la corrida; su prueba se corrió aparte, en verde.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- **Fallos en el camino:**
  - la primera corrida de navegador no encontró las pruebas porque se pasaron con la ruta completa; se repitió con sus nombres;
  - quitar los estilos muertos con un recorte automático había juntado líneas en blanco ajenas; se rehízo línea por línea.

### Límites

- Borrar no cancela lo que estaba en preparación para un aula: la API deja de completarlo porque la conversación quedó borrada. El diálogo lo avisa.
- La conversación borrada no se puede recuperar desde la pantalla.
- No hay cambios de contrato ni de API: el borrado ya existía (`DELETE /conversations/:id`).

### Primer paso pendiente

Parte 9b.2: el panel «Fuentes de Foxy» y el cierre de TASK-003.

## Parte 9b.2 · El panel «Fuentes de Foxy»

Rama `claude/rediseno-foxy-fuentes`, apilada sobre la 9b.1. Tarea TASK-003, segunda entrega.

### Qué se hizo

- **Panel (`foxy-fuentes.tsx`):** «Fuentes» del redactor abre `FoxyFuentes`, un `Panel` del rediseño que reúne lo que antes eran la «Biblioteca de contexto» y el diálogo «Temas y fuentes».
  - Arriba, el contexto (el aula o «Contexto general») con «Cambiar» o «Elegir un aula», que abre el selector de contexto vigente.
  - En un aula: «Aula completa» o «Elegir temas y fuentes». Al elegir, temas del plan y fuentes por tipo (planes, materiales, actividades).
  - Los topes son los vigentes del servidor: hasta 20 fuentes y 6 documentos por pedido. El contador suma los archivos privados, porque la API los cuenta en el mismo tope.
  - Un material disponible se abre en su aula; una fuente no disponible queda deshabilitada.
  - «Sólo para esta conversación»: los adjuntos privados, con la zona de subida común (PDF, Word o PowerPoint de hasta 20 MB) y quitar con confirmación.
  - En contexto general, sólo los adjuntos (FX-4).
- **Retiro:** `FoxyLibraryPanel`, `FoxyScopeDialog`, el estado `scopeOpen` y sus estilos en `parity-ai-fidelity.css`.
- **Sin la pestaña «Plan de estudio»:** la anterior ofrecía «Estudiar» un tema, que escribía un pedido en el redactor. La maqueta no la tiene: los temas se eligen en el alcance.
- **Especificación:** la barra de Foxy docente, «Fuentes de Foxy» y los topes.

### Pruebas

- `tests/rediseno-foxy-historial.test.mjs` suma 2 pruebas: la subida con un id nuevo, el rechazo y la falla, y el retiro.
- **Ajustadas:**
  - la de los adjuntos, que sólo se quitan con confirmación;
  - la del tope de documentos, con adjuntos incluidos;
  - la del aula, con las fuentes no disponibles;
  - una nueva del contexto general, que sólo ofrece adjuntos.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde; la línea base de tamaño baja (`foxy-workspace.tsx` en 885 líneas).
- `run-complete-suite --check`, en verde. Grupo `fast`: 3640 pruebas, ninguna falla.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- **Fallos en el camino:**
  - las clases nuevas empezaban con `fmr-fx-` y no cumplían la regla de selectores de Foxy; se renombraron a `fmr-foxy-f-`;
  - `study-shared-strategy-db`, corrida suelta fuera de la suite, falló porque `initdb` no arranca como root sin el envoltorio de Postgres de las pruebas. Es del entorno y no toca este corte.

### Límites

- Los topes y el alcance son los vigentes del servidor; el panel sólo los muestra antes de enviar.
- Se deja la pestaña «Plan de estudio» con «Estudiar» un tema: no está en la maqueta.

### Primer paso pendiente

Parte 9c.1: «Crear una actividad» lleva a Actividades (FX-2), con el destino `create-activity` y el modo `foxy`.

## Parte 9c.1 · «Crear una actividad» lleva a Actividades (FX-2)

Rama `claude/rediseno-foxy-actividad`, apilada sobre la 9b.2. Tarea TASK-004, primera entrega.

### Qué se hizo

- **Destino:** `create-activity` admite el modo `foxy` (`src/core/domain/home`). La dirección del aula lo conserva, también al redirigir desde `/mis-aulas?aula=`.
- **Actividades:** con el modo `foxy`, abre «Crear con Foxy» en lugar de «Nueva actividad». Sigue sin abrir nada en un aula archivada o sin permiso.
- **Foxy (`foxy-elegir-aula.tsx`):** la herramienta «Crear una actividad» ya no arma la actividad en Foxy. Pide el aula entre las no archivadas, propone la de la conversación y lleva a Actividades de esa aula. Sin aulas activas, lo explica.
- «Volver a preparar» un trabajo práctico anterior pide el aula de la misma forma. «Hacer un quiz» sigue en Foxy.
- **Especificación:** la frase de «Crear una actividad» en Foxy.

### Pruebas

- `tests/rediseno-foxy-herramientas.test.mjs`, nueva, con 5 pruebas: el destino y su dirección, Actividades con y sin el modo, el aula que pasa el modo, el selector de aula y la herramienta en Foxy con «Volver a preparar».
- `tests/foxmind-3d-flows-targets.test.mjs` suma el destino con el modo `foxy`.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3646 pruebas, ninguna falla.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- **Fallos en el camino:**
  - una corrida suelta de pruebas que incluía las de navegador de Aulas falló en 3, porque necesitan la página compilada; dentro de la suite no corren así;
  - la prueba de «Nueva actividad» buscaba el componente, que la vista despliega por no tener estado propio; se cambió a su diálogo «Nueva actividad».

### Límites

- El aula se elige entre las del docente que Foxy ya conoce; un aula archivada no se ofrece.
- Foxy no pasa a Actividades lo conversado: «Crear con Foxy» arranca con su propio formulario.

### Primer paso pendiente

Parte 9c.2: las herramientas en la ventana, con plan y rúbrica con campos propios (FX-1).

## Parte 9c.2 · Las herramientas en la ventana, con plan y rúbrica con campos (FX-1)

Rama `claude/rediseno-foxy-ventanas`, apilada sobre la 9c.1. Tarea TASK-004, segunda entrega.

### Qué se hizo

- **Ventana (`foxy-ventana.tsx`, `foxy-ventanas.ts`):** «Preparar un apunte», «Planificar una clase», «Pensar una rúbrica» y «Crear un quiz» se abren en `VentanaHerramienta` del chat común, tomada de `DEFS` de la maqueta. Cada una pide los temas del plan (sin plan, el tema se escribe) y un texto opcional.
  - **Plan:** duración (40, 60 u 80 minutos), cómo trabaja el grupo y qué incluir.
  - **Rúbrica:** qué se evalúa, 3 o 4 niveles de logro y de 3 a 5 criterios.
  - **Apunte y quiz:** los formatos vigentes (FX-3 es TASK-005).
- **Línea legible (`src/core/domain/foxy/foxy-tool-lines.ts`):** el plan y la rúbrica anteponen una línea al pedido, como el formato del apunte y la cantidad del quiz. No cambia el contrato del turno ni los perfiles guardados. El mensaje del docente la muestra como etiqueta («Plan de clase · 60 min · en grupos»).
- **Temas:** el pedido suma una línea «Temas: …» con los nombres, que también titula la conversación nueva.
- **«Volver a preparar»:** abre la misma ventana con la línea, los temas y el texto. Un pedido anterior sin línea abre con los valores de siempre y su texto como nota. Un quiz vuelve a su ventana; un trabajo práctico va a Actividades (9c.1).
- **`VentanaHerramienta`** suma `ocupado` y `error`: mientras se envía, no se repite ni se cierra, y la falla queda a la vista con lo elegido.
- **Imágenes y esquemas** se ofrece sólo con su espacio propio (`onOpenVisual`). La sesión siempre lo crea; el atajo que mandaba el esquema desde el formulario de texto sólo lo usaban las pruebas.
- **Retiro:** `FoxyToolDialog`, la tarjeta acoplada al redactor (`toolInline`) y sus estilos en `parity-ai-fidelity.css` y `expedition-foxy.css`.
- **Especificación:** las herramientas de Foxy docente en la ventana y sus campos.

### Pruebas

- `tests/rediseno-foxy-herramientas.test.mjs` suma 4 pruebas:
  - la línea del plan y la rúbrica, de ida y de vuelta, y su etiqueta;
  - el pedido de las ventanas y «Volver a preparar»;
  - la ventana mientras envía y con falla;
  - las cuatro herramientas en Foxy con los temas del plan.
- **Ajustadas al cambio de formulario a ventana:** `foxy-exact-tools`, `foxy-workspace-start`, `foxy-workbench`, `foxy-quiz-types` y `foxy-teacher-material`. Se quitó la prueba del trabajo práctico armado en Foxy, que ya va a Actividades.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde; la línea base de tamaño baja (`foxy-workspace.tsx` en 867 líneas, sin `foxy-tool-dialog.tsx`).
- `run-complete-suite --check`, en verde. Grupo `fast`: 3649 pruebas, ninguna falla.
- Navegador, con la página compilada en el commit de la ventana: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde. El commit siguiente sólo cambia una prueba.
- **Fallos en el camino:**
  - la primera corrida de `fast` falló en `expedition-desk`, que pedía el estilo del control segmentado retirado; la prueba ahora comprueba que ya no está;
  - «Volver a preparar» un quiz no abría su ventana, porque el pedido ya no se distinguía en el formulario; se marca como quiz al reabrir y la prueba lo cubre;
  - en el árbol nuevo, tres pruebas sueltas fallaron por falta de la compilación estricta de la API, que prepara la suite; corridas sin ella, pasan.

### Límites

- La línea del plan y de la rúbrica es castellano para Foxy; la API no la valida ni la interpreta.
- Los temas escritos sin plan van como texto: no se vinculan a temas del aula.
- El quiz conserva sus formatos vigentes; el mixto con cuatro formatos es TASK-005.

### Primer paso pendiente

Parte 9d: el quiz mixto con cuatro formatos (FX-3, TASK-005).

## Parte 9d · El quiz mixto con cuatro formatos (FX-3)

Rama `claude/rediseno-foxy-quiz-mixto`, apilada sobre la 9c.2. Tarea TASK-005.

### Qué se hizo

- **Formato nuevo (`foxy-quiz.ts`):** `ALL_FORMATS` es el «Mixto» que se ofrece ahora. Combina opción única, selección múltiple, verdadero o falso y desarrollo en un mismo quiz. Lleva su propia línea en el pedido y acepta cualquier tipo de pregunta; la cantidad pedida sigue rigiendo.
- **API (`foxy-prompt.ts`):**
  - el esquema de respuesta admite las tres formas de pregunta;
  - la instrucción pide los cuatro formatos, cada uno al menos una vez desde cuatro preguntas.
  - El verdadero o falso es una pregunta de opción única con «Verdadero» y «Falso».
  - Los formatos anteriores conservan su instrucción y su esquema, así que un turno en cola se pide igual.
- **Mixto anterior:**
  - `MIXED` (opción única y verdadero o falso) se sigue leyendo, pero ya no se ofrece;
  - «Volver a preparar» lo abre como «Mixto»;
  - el mensaje lo sigue mostrando con su etiqueta.
- **Ventana:** «Mixto · Combina los cuatro formatos» es el primero y el que se propone. El texto del docente ya era opcional desde 9c.2.
- **Especificación:** el mixto combina los cuatro formatos y el texto del docente es opcional.
- **Guía de IA (`docs/engineering/ai/foxy.md`):** el quiz con el mixto nuevo, «Crear una actividad» hacia Actividades (9c.1) y las líneas del plan y la rúbrica (9c.2), que esas partes no habían llevado a la guía.

### Pruebas

- `tests/rediseno-foxy-quiz-mixto.test.mjs`, nueva, con 4 pruebas:
  - el pedido y su lectura, también del mixto anterior;
  - el quiz con los cuatro formatos y su paso al aula;
  - el esquema y la instrucción;
  - la ventana y la etiqueta.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3653 pruebas, ninguna falla.
- Navegador, con la página compilada en el commit del quiz: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde. El commit siguiente sólo cambia la guía de IA; `documentation-links` pasa.
- No hubo fallos en el camino.

### Límites

- La API no exige que el mixto traiga los cuatro formatos: lo pide la instrucción, y la respuesta se acepta con cualquier tipo de pregunta. Un quiz con menos de cuatro preguntas no puede tenerlos todos.
- No se probó con Gemini real: las pruebas usan proveedores sintéticos.

### Primer paso pendiente

Parte 9e: el extracto en las fuentes citadas (TASK-006), con una versión nueva de las instrucciones de Foxy.

## Parte 9e · El extracto en las fuentes citadas

Rama `claude/rediseno-foxy-extracto`, apilada sobre la 9d. Tarea TASK-006. Es un cambio de contrato: `FoxyCitation.excerpt`.

### Qué se hizo

- **Versión de las instrucciones:** el perfil vigente pasa a `foxy-chat-v9`.
  - Repite las instrucciones de V8 y agrega una: cada referencia lleva `quote`, el pasaje exacto en que se apoyó la respuesta, de hasta 300 caracteres, o vacío.
  - El esquema exige `quote` sólo en V9, también en el material y el quiz. V8 queda como versión histórica: un turno encolado con V8 se pide igual y su respuesta, sin la clave, sigue siendo válida.
  - No hace falta migración: el perfil se fija al encolar, como en V8.
- **Validación (`foxy-response.ts`, `worker-output.ts`):**
  - el pasaje de una fuente de texto se conserva sólo si aparece en lo que Foxy leyó, sin distinguir mayúsculas ni espacios;
  - el de una página de PDF no se puede comprobar en el servidor y se guarda como llegó;
  - un pasaje vacío, de más de 300 caracteres o con caracteres de control se descarta sin rechazar la respuesta.
- **Guardado y lectura:** el pasaje se guarda en `source_report`, junto a la cita. `GET …/turns/:turnId/citations` lo devuelve como `excerpt`, y lo deja en `null` si la cita no es válida o la fuente ya no está disponible.
- **Web:** el panel «Fuentes de esta respuesta» muestra el fragmento entre comillas y la advertencia de la maqueta («Foxy usó estos fragmentos…»). Los estilos están en `apps/shared-ui/rediseno/chat.css`.
- **Especificación y guía de IA:** el extracto y sus reglas.

### Pruebas

- `tests/rediseno-foxy-extracto.test.mjs`, nueva, con 4 pruebas:
  - la versión, las instrucciones y los esquemas;
  - la validación del pasaje;
  - el recorrido hasta la lista de citas;
  - el panel.
- Ajustes intencionales:
  - la versión vigente en `ai-generation-snapshots` y `foxy-resource-service` pasa a V9;
  - `foxy-citation-service` suma `excerpt` a las claves de una cita;
  - `foxy-text-adapter` suma una prueba: V9 es V8 más el pedido del pasaje.

### Resultados

- `tsc` de la web, sin errores. Compilación de la API, sin errores. Límites del frontend, en verde.
- Pruebas de turnos, citas y adaptador de Foxy: pasan, salvo dos que necesitan Docker (`P4 Docker inspect unavailable`), propias del entorno.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3658 pruebas, ninguna falla.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- Fallo en el camino: el primer intento duplicaba la regla `.fmr-extracto`, que ya existía en `chat.css`. Se dejó sólo lo nuevo y se repitió la suite.

### Límites

- El pasaje de un PDF no se comprueba contra el documento: se muestra como Foxy lo citó.
- Las respuestas anteriores a V9 no tienen extracto.
- No se probó con Gemini real: las pruebas usan proveedores sintéticos.

### Primer paso pendiente

Parte 9f (TASK-007): el resultado en el hilo, «Copiar» y «Otra versión» (FX-9), el recurso en la primera acción (FX-12) y sumar el plan a la agenda (FX-8).

## Parte 9f.1 · El resultado en el hilo, con Copiar y Otra versión (FX-9, FX-12)

Rama `claude/rediseno-foxy-resultado`, apilada sobre la 9e. Primera mitad de TASK-007; sumar el plan a la agenda (FX-8) va en la 9f.2.

### Qué se hizo

- **Tarjeta en el hilo (`foxy-resultado.tsx`):** una creación lista ya no es un botón que abre el panel lateral. Se ve en la tarjeta del chat común (`TarjetaResultado`) con:
  - su tipo, el título del catálogo y las aulas donde ya está;
  - el contenido; el quiz, con sus preguntas, la respuesta correcta marcada y los criterios de desarrollo;
  - «Ver en grande», «Editar y guardar» y, según el tipo, «Usar rúbrica en una actividad» o «Preparar en Actividades»;
  - las fuentes numeradas («Se apoyó en»), cada una con su extracto de la 9e; las citas se piden una vez, al mostrarse la tarjeta, y sólo si la respuesta usó fuentes del aula o adjuntos;
  - «Copiar» y «Otra versión» debajo.
- **FX-12:** leer, ampliar o copiar no crea el recurso editable. Se crea con «Editar y guardar» (el panel lateral de siempre, con edición y publicación, FX-6) o con el traspaso a Actividades.
- **Copiar:** el título y el contenido; el quiz, en texto con las respuestas marcadas. Avisa en voz alta si copió o si el navegador no lo permitió.
- **Otra versión (`foxy-otra-version.ts`):** repite el pedido del turno con los temas y fuentes con que se creó, del catálogo de Creaciones, y consume saldo. Si esos temas ya no valen, abre la herramienta con el pedido, como «Volver a preparar». Se deshabilita mientras hay un envío en curso.
- **Retiro:** los estilos de la tarjeta anterior (`parity-foxy-creation*`).
- **Especificación:** la tarjeta, sus acciones y cuándo se crea el recurso.
- El espacio de trabajo quedó por debajo de su tamaño congelado; la línea base se achicó.

### Pruebas

- `tests/rediseno-foxy-resultado.test.mjs`, nueva, con 4 pruebas:
  - el texto para copiar;
  - la tarjeta y sus acciones;
  - las fuentes numeradas y su extracto;
  - el hilo de Foxy y «Otra versión».
- Ajustes intencionales: `foxy-workbench` y `foxy-workspace.test` buscan la tarjeta nueva y comprueban que mostrarla no crea el recurso.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3662 pruebas, ninguna falla.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- Fallo en el camino: la primera versión no mostraba las fuentes numeradas con su extracto, que pide REQ-005. Se sumaron antes de publicar.

### Primer paso pendiente

Parte 9f.2: sumar el plan a la agenda (FX-8).

## Parte 9f.2 · Sumar el plan a la agenda (FX-8)

Rama `claude/rediseno-foxy-agenda`, apilada sobre la 9f.1. Segunda mitad de TASK-007.

### Qué se hizo

- **Botón y diálogo (`foxy-agenda.tsx`):**
  - la tarjeta del plan de clase ofrece «Sumar a la agenda»;
  - el diálogo pide la fecha (hoy, para empezar) y la hora de inicio (8:00), y dice cuánto dura la clase;
  - la duración sale de la línea del plan (40, 60 u 80 minutos), o es de 60 minutos si el pedido no la tiene;
  - el aviso dice el día y la hora, y ofrece «Ver agenda».
- **Alta en Agenda (`foxy-plan-agenda.ts`, capa de aplicación):**
  - crea una clase privada con el título del plan, con el alta actual de Agenda (`PUT /agenda/events/:id`) y sin contrato nuevo;
  - el evento pasa por las reglas del editor de Agenda (`eventDraft` y `validateDraft`);
  - una fecha u hora vacía se rechaza antes, porque el borrador de Agenda no la admite;
  - el diálogo reintenta con el mismo evento, así que una respuesta incierta no duplica la clase; abrirlo otra vez es otro evento.
- **Conexión:** `FoxyWorkspaceSession` crea el cliente de Agenda y pasa el alta al hilo, porque las funcionalidades no se importan entre sí.
- **Especificación:** sumar el plan a la agenda.

### Pruebas

- `tests/rediseno-foxy-agenda.test.mjs`, nueva, con 4 pruebas:
  - el evento;
  - el alta y sus errores;
  - el diálogo con su reintento;
  - en qué tarjetas aparece el botón.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3666 pruebas, ninguna falla.
- Navegador, con la página compilada con este mismo código (el commit sólo difiere en el registro de la 9f.1): `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- Fallo en el camino: una fecha vacía hacía fallar el borrador de Agenda («Invalid time value»). Ahora se rechaza antes, con un mensaje.

### Límites

- La hora se toma en la zona del navegador, como el editor de Agenda. El evento no queda vinculado al plan: si el plan cambia, la clase de la agenda no se actualiza.

### Primer paso pendiente

Parte 9g (TASK-008): retirar lo anterior.

## Parte 9g · Retiro de lo anterior

Rama `claude/rediseno-foxy-retiro`, apilada sobre la 9f.2. Tarea TASK-008, REQ-006.

### Qué se hizo

- **Lo que ya se había ido:** la ventana anterior con su modo en línea (`FoxyToolDialog`) salió en la 9c.2 y la tarjeta compacta, en la 9f.1. Esta parte deja una prueba que impide que vuelvan.
- **Selector anterior:** se borra `apps/shared-ui/FoxyToolPicker.tsx`, que ya no usaba ninguna pantalla. La guía de diseño apunta ahora a la ventana de herramienta del chat común.
- **Bandeja «Creaciones»:** Foxy ya no la muestra; las creaciones están en el Historial. Sigue en `FoxyChatLayout` porque Mi estudio la usa hasta el corte 11.
- **Estilos sin uso:** se borran las reglas cuyas clases ya no aparecen en ningún componente ni prueba. Entre ellas, la bienvenida anterior, las intenciones y «Retomá», los chips de herramientas, las etapas, la respuesta de creación, el mapa conceptual viejo, la bandeja de herramientas y `.parity-foxy-tools`. En las listas `:is()` sólo se quitó la clase muerta, sin tocar las demás.
- **Lo que queda a propósito:** el modo en línea del lector de visuales (el esquema abierto junto al chat), la bandeja y sus estilos para Mi estudio, y el panel de creación (`parity-foxy-panel*`), que es el de «Editar y guardar».
- El registro histórico `docs/verification/foxy-study-ux-polish.json` conserva la huella de `FoxyToolPicker.tsx`: es evidencia de su fecha.

### Pruebas

- `tests/rediseno-foxy-retiro.test.mjs`, nueva, con 3 pruebas:
  - la ventana anterior y el selector no existen;
  - Foxy no usa la tarjeta compacta ni la bandeja;
  - los estilos retirados no están en las hojas, y los que siguen en uso sí.
- Ajuste intencional: `agenda-ui-helpers` ya no nombra `FoxyToolPicker`.

### Resultados

- `tsc` de la web, sin errores. Límites del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3669 pruebas, ninguna falla.
- Navegador, con la página compilada en esta parte: `brujula-responsive-browser`, `brujula-browser`, `p9-home-integration`, `entry-glass-browser` y `p5-integration`, en verde. Las dos últimas recorren pantallas de Mi estudio y del aula que usan las hojas tocadas.
- Fallo en el camino: el primer intento de borrar reglas separaba los selectores por cada coma, también dentro de `:is()`, y rompía reglas vivas. Se descartó y se rehízo separando sólo en el nivel superior; la prueba nueva y la suite lo cubren.
- Con esta parte termina el corte 9. El corte siguiente necesita su propia autorización.

### Límites

- Quedan estilos anteriores que todavía usa Mi estudio (la bandeja, el redactor y la barra anteriores). Se retiran cuando Mi estudio adopte el chat común, en el corte 11.
- No se probó con Gemini real: las pruebas usan proveedores sintéticos.

### Primer paso pendiente

El corte 9 queda en pull requests apilados (#101, #103, #104, #106 y del #108 al #114), sin merge. El corte siguiente del mapa necesita la autorización del usuario.

