# 2026-12-05 · Maqueta de rediseño de FoxMind

- **Alcance autorizado:** una maqueta navegable con datos y flujos simulados que defina el diseño y la experiencia de FoxMind a partir de la auditoría del usuario. Stack libre. Sin cambios en la app, la API, las pruebas ni los proveedores; sin commits, push ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Rama y worktree:** `claude/foxmind-ui-ux-redesign-ac4f65` en `.claude/worktrees/audit-backend-security-a863ab`.
- **Commit inicial:** `6e1b1bf4`.
- **Tablero:** [odd/tasks/foxmind-rediseno-maqueta.md](../../odd/tasks/foxmind-rediseno-maqueta.md).

## Cambios

- **Maqueta nueva** en `design/foxmind-rediseno/`: HTML, CSS y JavaScript sin dependencias, con rutas por hash. Su [README](../../design/foxmind-rediseno/README.md) explica cómo abrirla, los recorridos, las decisiones y los límites. La maqueta anterior (`design/maqueta-demo/`) no se tocó.
- **Pantallas:** inicio, aulas, aula por dentro (plan, muro, biblioteca, actividades, estudiantes con ficha, progreso), asistente único de 4 pasos para aula y carpeta, crear actividad a mano y con Foxy, ver actividad, entregas y corrección, Foxy AI, actividades del estudiante (entrega y cuestionario), Mi estudio y carpeta, acceso (iniciar sesión, crear cuenta, verificación y bienvenida), agenda, notificaciones, perfil y guía de cambios.
- **Componentes compartidos:** zona de subida con arrastre, cargador «Foxy trabajando», desplegable propio, avisos emergentes con «Deshacer», selector de temas, contador y paleta de búsqueda.
- **Recursos:** copia de las tipografías y de las imágenes de marca necesarias en `design/foxmind-rediseno/assets/`.
- **Vista previa:** configuración `foxmind-rediseno` en `.claude/launch.json` (servidor estático en el puerto 4790).
- **Documentación:** nota en [la guía de diseño](../design/README.md) que presenta la maqueta como propuesta sin aprobar, y nota en [la guía de IA](../engineering/ai/README.md#tope-diario-por-usuario) con la decisión del saldo.

## Decisión del usuario registrada

El saldo de IA pasa a tener un único límite, mensual, y se muestra en porcentaje con una barra, sin dólares. Está aplicado **sólo en la maqueta**. La API, las pruebas y el resto de la documentación técnica conservan el tope diario por usuario. Queda por decidir si el tope diario global sigue como control operativo.

## Evidencia

Todo se comprobó en el panel de vista previa sobre `http://localhost:4790`. Cada punto dice sobre qué candidato corrió: el **final** es `index.html` con `?v=10`; el **anterior** es el mismo código antes de los ajustes de estilos para celular y del cambio de desplazamiento inicial de Foxy.

- **Sintaxis (final):** `node --check` sobre los 13 módulos de `js/`, sin errores.
- **Recorrido automático (final, 52 rutas, a 1440 y a 375 px de ancho):** un script en la página visitó cada ruta en su rol y comprobó que la pantalla tuviera contenido, que la ruta no redirigiera, que no hubiera errores, acciones `data-act` sin manejador, imágenes rotas ni elementos fuera del ancho de la ventana (sólo se excluyen los que están dentro de un contenedor con desplazamiento propio). Resultado: 0 fallas funcionales en los dos anchos. El script marcó el panel de la ficha del estudiante 40 px corrido: es su animación de entrada, que el panel de vista previa deja en pausa cuando no está visible; la captura lo muestra en su lugar.
  - Docente (35): `#/inicio`, `#/aulas`, `#/aula/mat/plan`, `#/aula/mat/biblioteca`, `#/aula/mat/muro`, `#/aula/mat/actividades`, `#/aula/mat/estudiantes`, `#/aula/mat/estudiantes/e1`, `#/aula/mat/estudiantes/e2`, `#/aula/mat/estudiantes/e3`, `#/aula/foto/plan`, `#/aula/foto/biblioteca`, `#/aula/foto/muro`, `#/aula/foto/actividades`, `#/aula/foto/estudiantes`, `#/actividad-nueva/mat`, `#/actividad-nueva/mat/1-1`, `#/actividad/tp1`, `#/actividad/tp1/entregas`, `#/actividad/q1`, `#/actividad/q1/entregas`, `#/actividad/ev1`, `#/corregir/tp1/e3`, `#/corregir/tp1/e1`, `#/foxy`, `#/foxy/c1`, `#/foxy/c2`, `#/agenda`, `#/notificaciones`, `#/perfil`, `#/guia`, `#/acceso`, `#/registro`, `#/verificar`, `#/bienvenida`.
  - Estudiante (17): `#/inicio`, `#/aulas`, `#/aula/mat/plan`, `#/aula/mat/biblioteca`, `#/aula/mat/muro`, `#/aula/mat/actividades`, `#/aula/mat/progreso`, `#/actividad/tp1`, `#/actividad/tp1/devolucion`, `#/actividad/q1`, `#/actividad/q1/resolver`, `#/estudio`, `#/carpeta/mat`, `#/agenda`, `#/notificaciones`, `#/perfil`, `#/guia`.
- **Foxy en celular (final):** la conversación vacía arranca arriba, con el saludo a la vista; una conversación guardada arranca en el último mensaje; un mensaje enviado con Enter entra al hilo.
- **Lo que sigue se probó sobre el candidato anterior** y no se repitió después de los últimos ajustes, que tocaron estilos para pantallas angostas y una línea de `js/foxy.js`:
- **Guía de cambios:** los 31 botones «Ver» llevan a una pantalla existente.
- **Flujos con clics:**
  - Crear aula: programa de ejemplo, 5 unidades detectadas, creación y ventana «Tu aula ya existe». Crear carpeta: a mano, hasta la carpeta con sus unidades.
  - Crear actividad con Foxy (pedido, carga, consignas, rúbrica al 100 %, revisión y publicación con «Deshacer») y cuestionario a mano, que después se resuelve como estudiante con sus preguntas.
  - Corregir: sugerencia de Foxy, niveles, nota calculada (8,8) y paso a la entrega siguiente al publicar.
  - Foxy: plan de clase desde el formulario del hilo, fuentes numeradas con su fragmento, panel de fuentes y envío con Enter.
  - Saldo de IA: aviso al 82 %, ventana al 100 % y bloqueo que conserva el texto escrito.
  - Material: «Analizar con Foxy» y vincular los temas detectados.
  - Estudiante: entrega de un trabajo con archivo de ejemplo; cuestionario de 6 preguntas hasta el resultado.
  - Carpeta: esquema pedido a Foxy, práctica con devolución, historial, compartir con el docente y quitar un tema del pedido.
  - Cuenta: crear cuenta, código de verificación, bienvenida que abre el asistente, e iniciar sesión con error y con éxito.
  - Buscador con Ctrl+K.
- **Teclado y arrastre:** el desplegable abre con flecha abajo y elige con Enter; la zona de subida se resalta y carga el archivo. Las dos cosas se probaron con **eventos sintéticos** disparados por script, no con teclado ni arrastre reales.
- **Capturas en celular (375×812):** Inicio, Foxy, corregir, nueva actividad, el asistente, la carpeta y la ficha del estudiante.
- **Documentación:** `npm run docs:check`, resultado en el tablero.

## Fallos encontrados y corregidos

- La clase del aviso emergente chocaba con la de las etiquetas de estado; se renombró a `.emergente`.
- El pie fijo de los flujos quedaba tapado por la barra de la maqueta; se subió.
- El calendario de Agenda tenía columnas desparejas; ahora son `minmax(0, 1fr)`.
- El navegador conservaba hojas de estilo viejas; `index.html` carga los archivos con un parámetro de versión.
- La ventana «Tu aula ya existe» se cerraba sola al navegar; `FM.go` ahora pinta en el momento y descarta el aviso de cambio de ruta que llega después.
- El aula recién creada aparecía dos veces en el menú.
- Las fichas de temas compartían una sola acción entre pantallas; los cuestionarios escritos a mano perdían sus preguntas al publicar; un enlace a la devolución de un cuestionario no tenía pantalla; el pedido a Foxy no seguía si se salía de la pantalla. Corregidos tras una revisión independiente, que también pidió sumar el análisis de un material.
- En celular desbordaban el encabezado del semáforo de Inicio, los botones de Foxy, el saldo dentro de las pestañas de la carpeta, las tablas de estudiantes y entregas, y la consigna vista por el estudiante. La primera comprobación de desborde no los detectaba; se rehízo. Foxy, además, arrancaba desplazado y escondía el saludo.

## Límites

- No se corrió la suite del proyecto (`fast`, `owned-db`): la maqueta no toca código de la app.
- No hay prueba automática de la maqueta; la evidencia es el recorrido descrito.
- No se comprobó `prefers-reduced-motion` (la regla está en `css/base.css`, sin prueba).
- La vista de tableta (entre 700 y 1080 px) no se revisó pantalla por pantalla.
- No se revisó con lector de pantalla ni se midió contraste con herramienta; los roles y nombres accesibles están puestos, pero falta esa comprobación.
- Las respuestas de Foxy, los análisis y las subidas son simulaciones.
- Nada está commiteado ni publicado.

## Primer paso pendiente

Que el usuario recorra la maqueta (conviene empezar por `#/guia`) y marque qué aprueba, qué cambia y si adopta Bricolage para los títulos. Con eso se define el orden para llevarlo a la app, y se abre la tarea de implementar el saldo sólo mensual.

## Segunda ronda · auditoría propia e inicio (2026-12-05)

- **Pedido:** el usuario pidió una auditoría propia de la maqueta, revisar los flujos completos de cada funcionalidad, mejorar el inicio de docente y de estudiante, y no hacer commit ni push hasta su aprobación. Nombró la skill `web-artifacts-builder`.
- **Decisión de stack:** la skill propone un proyecto nuevo en React, Tailwind y shadcn. Se conservó la maqueta en HTML, CSS y JavaScript plano, ya verificada; de la skill se tomaron los criterios de diseño.
- **Tareas:** TASK-003 y TASK-004 del tablero.

### Qué cambió

- **Inicio de cada rol.** La banda de bienvenida lleva el paisaje de marca del rol y a Foxy. El texto y las cifras salen del estado: entregas que esperan devolución y de qué curso, actividades abiertas y cuál vence primero, o que está todo al día. Los botones llevan a la entrega sin corregir y a la actividad abierta que corresponde. El estudiante ve «Devoluciones nuevas» cuando llega una nota. Una cuenta recién creada ve sus primeros pasos: el docente, crear el aula; el estudiante, ingresar con un código o crear una carpeta.
- **Estado compartido entre roles.** Publicar una actividad, entregar, corregir, publicar la nota, retirar una actividad y sumarse a un aula cambian los datos que leen el inicio, el aula, la agenda y las notificaciones del otro rol. «Deshacer» revierte esos mismos datos.
- **Cuenta nueva.** Usa el nombre con el que se registró y arranca sin las aulas, carpetas ni eventos de ejemplo.

### Fallos que encontró la auditoría y quedaron corregidos

- El inicio mostraba textos y contadores fijos, y el banner tomaba la actividad más nueva en vez de la que tiene más entregas pendientes.
- Marina figuraba con entrega hecha para el docente y sin entregar para sí misma.
- Aceptar una invitación o ingresar un código sólo mostraba un aviso: el aula no aparecía.
- No existía el inicio de primera vez del estudiante, y «Entrar con un código» de la bienvenida no abría nada.
- Una cuenta nueva mostraba el nombre de la persona de ejemplo y heredaba sus aulas y carpetas. El aula creada por esa cuenta aparecía después en el menú de la docente de ejemplo.
- «Retirar la actividad» no tenía efecto, y el plazo de una actividad retirada seguía en «Lo que viene».
- Las notificaciones de los dos roles compartían identificadores: leer una marcaba la del otro rol.
- Los eventos propios del estudiante no aparecían en su agenda.
- Las actividades nuevas mostraban la fecha con otro formato.
- La ficha de Marina no reflejaba el interruptor de compartir la carpeta.
- Con el saldo en 100 %, el detalle decía «te alcanza para todo el mes», y el chat de la carpeta borraba el mensaje antes de avisar que no había saldo.
- Perfil guardaba con el nombre vacío o un correo mal escrito, y el nombre nuevo no llegaba al menú ni al encabezado.
- Al llegar a «Nueva actividad» desde un tema del plan, el tema no quedaba elegido si ya había un borrador abierto.
- Durante el trabajo, un script de edición vació `index.html`. Se reconstruyó con las mismas hojas y módulos, y se verificó que carga (17 referencias con `?v=24`).
- La primera corrección del tema del plan lo volvía a agregar en cada redibujado: no se podía quitar. Lo marcó la revisión del asesor; ahora el tema de la dirección se aplica una sola vez por llegada.
- Una cuenta nueva heredaba las notificaciones de la persona de ejemplo. Ahora ve un solo aviso de bienvenida.

### Evidencia

Todo se probó en el navegador sobre `http://localhost:4790`, con clics sobre los controles de la pantalla. El número de versión es el `?v=` con que `index.html` carga hojas y módulos.

- **Sobre el candidato final (`?v=24`):**
  - Recorrido de las 52 rutas de la lista de arriba, a 1440 y a 375 px: sin rutas que redirijan, pantallas vacías, errores, acciones `data-act` sin manejador, imágenes rotas, textos rotos ni elementos fuera del ancho. Único cambio en la lista: `#/corregir/tp1/e5` reemplaza a `#/corregir/tp1/e1`, porque Marina ya no tiene entrega al empezar.
  - Registro de estudiante, verificación y bienvenida hasta el inicio de primera vez, con «Ingresar con un código»; menú sin aulas de ejemplo; un solo aviso de bienvenida, que al leerlo baja el contador; al volver a la docente de ejemplo reaparecen sus 2 avisos.
  - `node --check` sobre los 13 módulos de `js/`.
- **Sobre `?v=23`** (después cambiaron las notificaciones de la cuenta nueva):
  - Tema del plan en «Nueva actividad»: llega elegido aunque haya un borrador, y al quitarlo no vuelve.
  - Saldo de IA: el detalle dice «Te queda el 18 %. Conviene guardarlo…» al 82 % y «No te queda saldo este mes…» al 100 %; con el saldo agotado, el chat de la carpeta conserva lo escrito y no agrega mensajes.
- **Sobre `?v=22`:**
  - Publicar una actividad con la propuesta de Foxy desde un tema del plan: aparece en el inicio del estudiante (3 abiertas), en su aula y en su agenda.
- **Sobre `?v=21`:**
  - Entregar como estudiante: sale de «Lo que tenés abierto»; el docente pasa de 5 a 6 entregas pendientes y ve el comentario.
  - Corregir con la sugerencia de Foxy y publicar la nota (8,8): el docente vuelve a 5; el estudiante ve «Devoluciones nuevas», la tarjeta con nota y devolución, la fila en «Mi progreso» y una notificación.
  - Aceptar la invitación: el aula aparece en Mis aulas y en el menú del estudiante, no en el del docente.
  - Inicio de sesión (correo mal escrito, contraseña equivocada, mostrar contraseña, recuperar, entrada correcta), Perfil (validación, nombre nuevo en menú y encabezado, interruptores, foto, eliminar cuenta, cerrar sesión) y los 31 botones de la Guía de cambios.
- **Sobre `?v=18` a `?v=20`:** carpeta de estudio (entender, practicar, esquema, simulacro completo con resultado y cambio de estado del tema, chat, historial, menú), saldo de IA (detalle sin dólares, aviso al 82 %, ventana al 100 %, bloqueo de Foxy, restablecer), buscador (botón, Ctrl + K, resultados, sin resultados, Enter, Esc), plan de clase, notificaciones por rol y carpeta creada a mano.
- **Sobre `?v=12` a `?v=18`:** registro de estudiante y de docente hasta el inicio de primera vez, código de aula erróneo y correcto, asistente de crear aula completo, cuestionario hasta el resultado, retirar actividad, muro, subir y analizar material, agendar un evento y chat de Foxy con fuentes e historial.
- **Capturas:** inicio de docente y de estudiante a 375 px y a 1440 px. En una captura a 375 px Foxy salió a medio aparecer: el panel estaba oculto y pausó la animación de entrada. Con el panel visible la animación termina y Foxy queda en su lugar.

### Límites

- Los flujos probados sobre versiones anteriores no se repitieron sobre `?v=24`. Los archivos que los implementan cambiaron después sólo en los puntos que se listan como corregidos.
- Foxy contesta siempre el mismo texto de ejemplo, y su propuesta de actividad repite el título de la actividad de muestra.
- El estado compartido cubre el aula de Matemática y a Marina. El historial de la carpeta es fijo.
- Una cuenta nueva conserva las conversaciones de Foxy y el saldo de ejemplo. Al 82 % y al 100 % de prueba, el desglose del saldo sigue sumando 31 %.
- No se revisó con lector de pantalla ni en navegadores distintos del panel de vista previa.
- Sin commit ni push: el usuario aprueba primero.

### Primer paso pendiente

Que el usuario revise la maqueta, empezando por el inicio de cada rol y por el circuito publicar, entregar, corregir y ver la nota. Con su aprobación se decide el commit.

## Tercera ronda · flujos centrales y herramientas (2026-12-05)

- **Pedido:** el usuario pidió auditar y mejorar la creación de aula, de carpeta y de actividades, y las herramientas de Foxy AI y de las carpetas de estudio: accesos y manejo intuitivos, simples y con buen diseño.
- **Decisiones previas que rigen:** la propuesta de herramientas (`docs/product/foxy-estudio-herramientas-propuesta.md`, sección 4: elegir, configurar en un panel corto, generar, usar y cerrar con un siguiente paso) y la barra de herramientas sobre el cuadro de mensaje aprobada el 2026-11-25. No se agregan ni se quitan herramientas.
- **Tarea:** TASK-005 del tablero.

### Qué se encontró

- **Foxy AI:** las herramientas sólo se veían con la conversación vacía; «Explicar» y «Resumir» sólo rellenaban el cuadro de mensaje; había dos botones para lo mismo («Sumar una fuente» y «N materiales»).
- **Carpeta de estudio:** desde la pestaña de Foxy no se llegaba a las herramientas; trabajaban sólo con el primer tema elegido sin decirlo; «Practicar 10 minutos» no practicaba el tema recomendado; el historial era fijo y el de Matemática aparecía en otras carpetas; había un botón vacío en el riel de temas.
- **Asistente de aula y de carpeta:** «Guardar y salir» mostraba el aviso pero no guardaba nada retomable; «Estudiar esta aula» obligaba a pasar por los 4 pasos; el riel no dejaba volver a un paso posterior ya visto.
- **Nueva actividad:** el primer paso apilaba el camino, el tipo, los temas, el pedido, la dificultad, la duración, los materiales y la subida.

### Qué cambió

- `js/foxy.js`: piezas compartidas `FM.herrBarra`, `FM.opciones` y `FM.herrPanel`; la barra de herramientas va dentro del cuadro de mensaje; paneles cortos para «Plan de clase», «Explicar de otra manera» y «Resumir un material»; un solo botón «Fuentes · N».
- `js/estudio.js`: barra de herramientas en la pestaña de Foxy; texto «Sobre X y N más» en cada herramienta; `cp-seguir` practica el tema recomendado, que se recalcula; práctica con pantalla inicial (3 o 5 preguntas) y simulacro con corrección al final y repaso; cierre con «Que Foxy me explique lo que fallé»; historial por carpeta que suma lo hecho en la visita; dominio por carpeta; sección «Carpetas a medio crear» en Mi estudio.
- `js/asistente.js` y `js/inicio.js`: `S.borradores`, con retomar, descartar y deshacer; la pestaña Borradores lista y cuenta los reales; el riel permite ir a cualquier paso ya visitado, con validación al avanzar; «Estudiar esta aula» abre en el paso 4.
- `js/actividades.js`: primer paso en tres bloques (tipo, temas, cómo la preparás) y «Más opciones» plegable con dificultad y duración como opciones para elegir.
- `css/flujos.css`: estilos de la barra, las opciones, el panel, el repaso y «Más opciones», con sus ajustes para pantallas angostas. `js/varios.js`: cinco filas de la Guía de cambios. `README.md`: tres decisiones y los límites.

### Evidencia

- **Sobre el candidato final (`?v=31`):**
  - `node --check` de los 13 módulos.
  - Recorrido automático de las 52 rutas a 1440 y a 375 px: sin rutas que redirijan, pantallas vacías, errores, acciones sin manejador, imágenes rotas ni textos rotos. La única marca es el panel de la ficha del estudiante, 25 a 40 px corrido en sus tres rutas: es la animación de entrada en pausa que ya figura en la segunda ronda. La Guía de cambios conserva sus 31 botones (contados sobre `?v=30`).
  - Publicar de punta a punta por el primer paso nuevo: trabajo práctico con propuesta de Foxy desde un tema del plan, «Más opciones» con duración «Un módulo» (el resumen pasa a «Intermedia · un módulo · 2 materiales»), contenido, revisión y publicación; la actividad aparece en el inicio, el aula, la agenda y las notificaciones de la estudiante.
  - «La escribo yo» desde un borrador limpio, eligiendo dos temas en el panel de temas: trabajo práctico llega al contenido con título y consignas en blanco; cuestionario y evaluación, con una pregunta en blanco. Sin temas, el primer paso no avanza.
  - Foxy AI desde una conversación guardada: «Plan de clase» abre su panel; sin temas no genera; con dos temas elegidos en el panel, 60 minutos, grupos de 4 y una aclaración, arma el plan y cita la aclaración; «Actividad» lleva a «Nueva actividad» del aula.
  - A 375 px: las cuatro herramientas de las dos barras quedan a la vista (la barra pasa a dos renglones) y la pantalla inicial de la práctica no tiene acciones sin manejador.
- **Sobre `?v=28`** (después cambiaron un estilo del estado vacío del chat de la carpeta, los textos de la Guía de cambios, las opciones de duración de «Más opciones», la barra de herramientas en pantallas angostas y una acción vacía de la práctica):
  - Asistente: aula nueva llevada al paso 3 a mano, «Guardar y salir», Borradores pasa de 1 a 2, «Retomar» abre en el paso 3 con la unidad y el tema escritos; por el riel se vuelve al paso 1 y se avanza al 3; al crearla, Borradores vuelve a 1. El borrador de ejemplo abre en el paso 2.
  - «Estudiar esta aula» (Fotografía y luz) abre en el paso 4 de 4; guardada, aparece en «Carpetas a medio crear»; retomada y creada, abre la carpeta y la sección desaparece.
  - Nueva actividad: los tres tipos por los dos caminos llegan al paso 2 (seis combinaciones); «Más opciones» arranca plegado y su resumen refleja el cambio de dificultad.
  - A 375 px: barra y paneles de Foxy, «Más opciones», asistente, barra de la carpeta, simulacro completo y repaso quedan dentro del ancho.
- **Sobre `?v=26`** (después `js/estudio.js` sólo sumó la sección de borradores en Mi estudio):
  - Carpeta: el botón de la recomendación abre la práctica del tema recomendado; el resultado (1 de 3) pasa «7 de 26» a «8 de 26» y deja la fila en «Recién»; «Que Foxy me explique lo que fallé» lleva a la pestaña de Foxy; esquema y simulacro desde la barra del chat; el simulacro no devuelve hasta «Entregar y corregir» y muestra el repaso de las 6; la recomendación cambia al tema siguiente; con dos temas, la práctica dice «y 1 más»; la carpeta de Biología muestra su propio historial.
- **Sobre `?v=25`** (`js/foxy.js` no cambió después): desde una conversación guardada, «Explicar distinto» con «Con una analogía» y «Resumir material» generan su respuesta sin escribir en el cuadro de mensaje.

- **Tablero y documentación:** `taskboard.py check --current` da 5 tareas válidas, con TASK-001, 003 y 004 cerradas de nuevo sobre la huella del candidato final y TASK-005 cerrada; `npm run docs:check` revisó 264 archivos y 1383 enlaces sin problemas.

### Fallos y omisiones

- Sobre `?v=28` el recorrido automático marcó `#/aula/mat/estudiantes/e2` como redirigida: el panel de la ficha anterior, al cerrarse, vuelve a la lista justo cuando el script cambia de ruta. Abierta sola, la ficha de Tomás carga bien. En el recorrido final las tres fichas se visitaron intercaladas con otras rutas y no hubo marcas.
- Corregido tras la revisión independiente: las opciones de duración mostraban su texto corto repetido debajo; la pantalla inicial de la práctica tenía una acción sin manejador; a 375 px la barra escondía dos herramientas.
- No se probó con teclado ni con lector de pantalla. Tampoco el camino sin saldo de IA sobre las piezas nuevas.
- En «Nueva actividad», pasar a «La escribo yo» después de una propuesta de Foxy conserva lo propuesto: ya era así y no se cambió.

### Primer paso pendiente

Que el usuario revise Foxy AI, una carpeta de estudio, «Crear aula» con «Guardar y salir» y el primer paso de «Nueva actividad». Sin commit ni push hasta su aprobación.

## Cuarta ronda · agenda (2026-12-05)

- **Pedido:** cambiar «Agendar algo» por un nombre más formal; que el evento tenga título, descripción opcional, día, hora de inicio y de fin, aviso y repetición al estilo de un calendario (todos los días, ciertos días de la semana, cada mes); abrir el día completo al tocarlo; y ver el calendario por mes, semana y día. La captura del usuario mostraba además el desplegable «Avisarme» cortado dentro de la ventana.
- **Decisiones tomadas sin consultar (reversibles):** el botón se llama «Crear evento»; el detalle del día reemplaza a la tarjeta lateral del día elegido, que ahora muestra siempre «Hoy»; un evento propio se edita y se elimina desde el detalle, y si se repite, el cambio vale para toda la serie.
- **Tarea:** TASK-006 del tablero (REQ-014).

### Qué cambió

- `js/varios.js`: agenda nueva con las vistas de mes, semana y día, la ventana del día, y el formulario «Crear evento» / «Editar evento» con repetición, fecha de fin, aviso, descripción y una frase que resume la repetición. Una fila nueva en la Guía de cambios (32 botones).
- `js/shell.js`: `FM.ocurre`, `FM.agendaDia` y `FM.agendaProx` resuelven las repeticiones; un evento propio sólo lo ve el rol y la cuenta que lo creó (antes lo veía también el otro rol).
- `js/inicio.js`: las listas de Inicio usan las repeticiones; el botón dice «Crear evento»; se quitó el formulario viejo.
- `js/ui.js` y `css/ui.css`: un desplegable dentro de una ventana se abre hacia arriba o se acorta cuando no entra hacia abajo.
- `js/data.js`: «Reunión de área» se repite todos los sábados (docente) y «Repasar ecuaciones», lunes, miércoles y viernes hasta el 16 (estudiante). `css/pantallas.css`: estilos de las vistas, el detalle y el formulario. `README.md`: decisión y límites.

### Evidencia

- **Sobre el candidato final (`?v=36`):** `node --check` de los 13 módulos; recorrido automático de las 52 rutas a 1440 y a 375 px, que en `#/agenda` abre además las tres vistas, el formulario y el detalle de un día: sin rutas que redirijan, pantallas vacías, errores, acciones ni desplegables sin manejador, imágenes rotas, textos rotos ni elementos fuera del ancho. En este recorrido el panel lateral de la ficha del estudiante quedó excluido del control de ancho, por su animación en pausa.
- **Sobre `?v=35`** (después sólo cambiaron un texto repetido en el detalle del día y la fila de la Guía de cambios), con clics a 1440 px:
  - Un día sin eventos abre «Día libre»; «Crear evento este día» trae ese día elegido.
  - Evento con días a elección (martes y jueves) hasta el 24: aparece el 8, 10, 15, 17, 22 y 24; el resumen dice «Los martes y jueves, hasta el 24 de diciembre, de 18:00 a 19:00».
  - Evento de lunes a viernes del 14 al 18: aparece en esos cinco días.
  - Vista de semana: «Semana del 14 al 20 de dic» con los eventos de cada día; el encabezado de un día abre su detalle; «Ver en la vista de día» lleva al día, y la flecha pasa al siguiente.
  - Editar desde el detalle (título nuevo y «Dura todo el día») y eliminar la serie: los cambios se ven en la vista.
  - La estudiante no ve los eventos de la docente y sí el suyo; desde Inicio el botón «Crear evento» abre el mismo formulario.
  - Los tres desplegables del formulario quedan enteros dentro de la ventana; «Se repite» y «Avisarme» se abren hacia arriba.
  - A 375 px: formulario, días de la semana, resumen, barra de vistas, mes, semana, día y detalle quedan dentro del ancho.
- **Segunda pasada sobre `?v=36`**, pedida por la revisión independiente y hecha con un script que hace los clics en la página (rol estudiante, salvo donde se indica):
  - Repeticiones que faltaban: «Todos los días» desde el 9 aparece del 9 al 31, y con fin el 12, del 9 al 12; «Todas las semanas, los lunes» desde el 7 aparece el 7, 14, 21 y 28; «Todos los meses, el día 10» y «el segundo lunes» aparecen una sola vez, por el límite de un solo mes. La frase de resumen coincide en cada caso.
  - Validaciones: sin título, con hora de fin anterior al inicio y con «Personalizado» sin ningún día, la ventana queda abierta y no se guarda nada.
  - Bordes: la primera semana se titula «Semana del 30 de nov al 6 de dic» y la última «Semana del 28 de dic al 3 de ene», con los días de otro mes apagados y sin eventos; las flechas no pasan de esas semanas ni del 1 y el 31 en la vista de día; en la vista de mes las flechas no cambian de mes; «Hoy» vuelve al sábado 5.
  - Eliminar un evento que se repite lo quita de todos sus días, y «Deshacer» lo devuelve en el detalle, el mes y la semana.
  - El cambio de los desplegables es compartido: en «Subir material» (docente) las dos listas quedan dentro de la ventana a 1024 y a 375 px. Es la única otra ventana con desplegables.
- **Sobre `?v=32`** (antes de corregir la vista de semana y el día por defecto de «Personalizado»): sin título no guarda; con hora de fin anterior al inicio no guarda.
- **Tablero y documentación:** `taskboard.py check --current` da 6 tareas válidas; `npm run docs:check`, sin problemas.

### Fallos y omisiones

- Corregidos durante la ronda: la vista de semana fallaba por una variable mal nombrada; «Personalizado» proponía el día de la semana del día original y no del elegido; un evento sin descripción mostraba «Evento tuyo» dos veces.
- No se repitieron sobre `?v=36` los flujos de las rondas anteriores (publicar, entregar, corregir, herramientas de Foxy y de la carpeta, asistente). La visibilidad de eventos cambió para los propios; los de aula no se tocaron.
- No se probó el teclado ni un lector de pantalla. El texto del aviso de error de las validaciones no se leyó en la segunda pasada; sí que el evento no se guarda.

### Límites

- Sólo diciembre de 2026: «todos los meses» ocurre una vez y las repeticiones no pasan de fin de mes.
- Editar o eliminar un evento que se repite afecta a toda la serie; no existe «sólo este día».
- El aviso se elige y se muestra, pero no genera una notificación.
- Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/agenda` en los dos roles. Con su aprobación se decide el commit.

## Quinta ronda · tipo y color de los eventos (2026-12-05)

- **Pedido:** al crear un evento, poder elegir qué tipo de evento es (clase, reunión, tarea, etcétera) y el color con que se muestra en el calendario, y que la persona pueda tener su propia configuración de colores.
- **Decisiones tomadas sin consultar (reversibles):** siete tipos para elegir (clase, reunión, tarea, evaluación, estudio, recordatorio y otro) más «Cierre de actividad», que pone el sistema; ocho colores fijos en lugar de un selector libre, para asegurar que el texto se lea; el color se configura por tipo y, además, un evento puede llevar uno propio; la configuración se guarda en el navegador, por rol.
- **Tarea:** TASK-007 del tablero (REQ-015).

### Qué cambió

- `js/shell.js`: lista de tipos y de colores, color vigente de cada tipo y de cada evento, y guardado de la configuración junto con el rol.
- `js/varios.js`: campos «Tipo de evento» y «Color» en el formulario; ventana «Tipos y colores» desde «Cambiar colores», bajo el calendario; la leyenda muestra los tipos con su color; el detalle del día nombra el tipo. La fila de la Guía de cambios lo menciona.
- `js/inicio.js` y `css/pantallas.css`: las listas de Inicio, el mes, la semana, el día y el detalle toman el color del evento. `js/data.js`: «Reunión de área» es una reunión y «Repasar ecuaciones», estudio. `README.md`: la decisión.

### Evidencia

- **Sobre `?v=37`** (después sólo se achicaron los círculos de color y se cambió el texto de la Guía), con un script que hace los clics, rol docente:
  - Un evento nuevo propone «Reunión» y su color; al elegir «Tarea» el color pasa a verde y el título escrito se conserva; guardado, se ve verde en el mes.
  - Con «Evaluación» y un color elegido a mano, la nota dice «Color propio de este evento»; «Usar el de «Evaluación»» vuelve al rojo; guardado con rosa, el detalle dice «Evaluación» y al editarlo sigue en rosa.
  - En «Tipos y colores», cambiar Tarea, Evaluación y Clase cambia en el acto los eventos de esos tipos y la leyenda; el evento con color propio no cambia; la elección queda en el almacenamiento del navegador.
  - La semana y las listas de Inicio usan los mismos colores; la estudiante ve los suyos.
- **Sobre el candidato final (`?v=39`):** `node --check` de los 13 módulos; recorrido automático nuevo, que sigue los enlaces desde Inicio y Agenda (39 pantallas como docente y 21 como estudiante, sin llegar al tope del script) y abre las tres vistas, el formulario, «Tipos y colores» y el detalle de un día, a 1440 y a 375 px: sin desborde de ancho, pantallas vacías, imágenes rotas, textos rotos ni errores. Este recorrido no es el de 52 rutas de las rondas anteriores: no controla acciones sin manejador ni abre las fichas por ruta directa.
- **Sobre `?v=39`**, con clics: la vista de día del sábado 5 muestra la clase en azul, la reunión en violeta y el recordatorio en ámbar; «Evaluación: primer grado» (día 17) pasó a ser de tipo Evaluación y se ve en rojo; cambiar el color de «Cierre de actividad» como docente no cambia el de la estudiante; después de recargar la página, el calendario y la leyenda conservan los colores elegidos. El contraste del texto sobre el fondo de los ocho colores, calculado con la fórmula de WCAG, va de 5,77 a 10,22 (el mínimo AA es 4,5).
- **Sobre `?v=38`:** «Volver a los colores originales» devuelve las clases al azul y apaga el botón; «Deshacer» repone el verde elegido, en el calendario y en la ventana.
- **Tablero y documentación:** `taskboard.py check --current` da 7 tareas válidas; `npm run docs:check`, sin problemas.

### Fallos y omisiones

- A 375 px los ocho círculos ocupan dos renglones.
- No se repitieron los flujos de rondas anteriores, ni teclado, ni lector de pantalla.

### Límites

- No se pueden crear tipos nuevos ni elegir un color fuera de los ocho.
- Sin commit ni push.

### Primer paso pendiente

Que el usuario revise el formulario y «Cambiar colores» en `#/agenda`.


## Sexta ronda · aula por dentro, crear actividad y corregir (2026-12-05)

- **Pedido:** pulir el aula por dentro (plan más intuitivo y didáctico, respuestas anidadas en el muro, más aire en «Subir material», biblioteca sólo para ver y descargar, sin «Analizar con Foxy»); que «Crear actividad» abra una ventana para elegir entre inteligencia artificial y manual, sin el aviso «Todavía sin guardar», y que se elija cómo se corrige; un botón «Volver» en lugar de la ruta; mejorar la corrección y sumar «Corregir con Foxy», donde el docente sólo aprueba; «Ajustes» como pestaña, sin el interruptor de corrección con IA. Como principio: lo que se usa seguido, a la vista.
- **Decisiones tomadas sin consultar (reversibles):**
  - El plan es un recorrido en una columna: arriba dice por qué tema va el grupo; cada unidad es una tarjeta y cada tema se abre en su lugar.
  - En el muro hay un solo nivel de sangría; responderle a una respuesta nombra a quién va.
  - De la biblioteca se quitó también «Guardar en mi carpeta» y «Vincular con temas», que colgaban del análisis de Foxy.
  - Hay tres formas de corregir un trabajo práctico: con rúbrica, con nota y comentario, o sin nota. Cuestionarios y evaluaciones se corrigen solos, como antes.
  - A mano se conserva el selector de tipo, y los temas son opcionales: si no se eligen, la actividad queda en la unidad en curso.
  - En la corrección la nota sale de la rúbrica y se puede ajustar a mano.
  - Ajustes tiene datos del aula, código de acceso y archivar. Se quitó el menú de tres puntos del aula.
  - En el celular las seis pestañas del aula van en dos filas, para que no haya que deslizar.
- **Tarea:** TASK-008 del tablero (REQ-016). REQ-013 quedó reemplazado en lo que decía de opciones plegadas.

### Qué cambió

- `js/shell.js` y `css/base.css`: botón «Volver a…», usado en aula, actividad, nueva actividad, corrección y carpeta de estudio en lugar de las migas.
- `js/aula.js` y `css/pantallas.css`: plan como recorrido; muro con hilos; biblioteca sin Foxy, con «Descargar», «Ver completo» y «Retirar»; pestaña «Ajustes»; pestañas en dos filas a 375 px.
- `js/actividades.js` y `css/flujos.css`: ventana «Nueva actividad» con los dos caminos, pantallas de cada camino, paso «Corrección y entrega», y la pantalla de corrección con «Corregir con Foxy».
- `js/estudiante.js`: la tarjeta de la nota y el texto de «Cómo te van a evaluar» para una actividad sin nota. `js/inicio.js`, `js/foxy.js`, `js/estudio.js`, `js/varios.js`: enlaces a los caminos nuevos y filas de la Guía de cambios. `README.md`: decisiones y límites.

### Evidencia

Todo con un script que hace los clics en `http://localhost:4790`, a 1440 px salvo donde se indica.

- **Sobre `?v=41`, docente y estudiante:**
  - Plan: dice el tema en curso y «9 de 26 temas dados»; «Marcar como dado» pasa a 10 y mueve el tema en curso, y «Deshacer» lo repone; un tema se abre y se cierra en su lugar; «Ir a ese tema» abre el tema en curso. La estudiante ve «Estudiar este tema con Foxy» y no los botones de docente.
  - Muro: la publicación de ejemplo muestra tres respuestas anidadas, con «→ Lucía» y «→ Marina»; responder a una respuesta y a una publicación las suma debajo.
  - Biblioteca: el panel de un material ofrece «Descargar», «Ver completo» y «Retirar», sin texto de Foxy; «Ver completo» abre la vista grande.
  - Ajustes: tres secciones, sin corrección con IA; guardar cambia el nombre en el encabezado y «Deshacer» lo repone. La estudiante no tiene la pestaña ni llega por dirección.
  - Crear actividad: la ventana se abre desde Actividades, desde un tema del plan (con el tema ya elegido) y desde Inicio; al entrar no hay aviso de guardado; sin título o sin actividad no avanza. A mano con archivo adjunto y «nota y comentario» se publica y la estudiante la ve con el archivo. Con Foxy: sin instrucciones no genera; genera el borrador, pasa por la rúbrica (100 %) y publica. Un cuestionario a mano se publica.
  - Corregir: sin niveles no publica; marcar niveles calcula 8,8 y los puntos por criterio; «11» se rechaza; «9,5» queda como ajustada y «Usar la calculada» vuelve a 8,8. «Corregir con Foxy» muestra la animación sobre la entrega, bloquea «Publicar» mientras tanto y deja niveles, 8,8 y devolución con «Aprobar y publicar»; «Descartar» limpia y «Deshacer» repone; al aprobar, la lista de entregas muestra la nota publicada.
- **Sobre `?v=42`:** Marina entrega el trabajo, la docente lo corrige con Foxy y aprueba, y Marina ve «Ya tenés tu nota», 8,8, la devolución y la notificación.
- **Sobre `?v=44`:** la separación entre el selector y la zona de arrastre de «Subir material» mide 22 px (antes 12); subir el archivo de ejemplo lo suma a la lista.
- **Sobre `?v=46`:**
  - Al entrar a «Crear a mano» no hay aviso de guardado, tampoco justo después de publicar otra actividad; un criterio con peso 0 no deja publicar; un trabajo escrito «sin nota» se publica y la estudiante lee «Sin nota: tu docente registra la entrega y te deja un comentario».
  - Repetidos: marcar un tema como dado, responder en el muro, y «Corregir con Foxy» más «Aprobar y publicar» con la nota reflejada en la lista.
- **Sobre `?v=47`:** con el mouse real, escribir 7,5 en «Ajustar la nota» y tocar «Publicar nota» publica 7,5 en un solo clic. «Cambiar la forma de crearla» cierra la ventana al elegir el mismo camino y conserva el título al elegir el otro. A 375 px no se salen del ancho el borrador de Foxy, el editor de rúbrica, la corrección con la propuesta cargada ni el muro con el formulario de respuesta abierto. Como estudiante, responder en el muro suma la respuesta con su nombre, sin la etiqueta «Docente».
- **Sobre el candidato final (`?v=48`):**
  - `node --check` de los 13 módulos.
  - A 375 px, los botones del pie de corregir y de nueva actividad quedan dentro del pie, también con «Aprobar y publicar»; la vista previa con rúbrica no se sale de la ventana.
  - Recorrido automático siguiendo enlaces desde Inicio y Agenda, más las pantallas nuevas (41 como docente y 22 como estudiante), a 1440 y a 375 px: sin desborde de ancho, pantallas vacías, imágenes rotas, textos rotos, botones fuera del pie ni errores. No controla acciones sin manejador.
  - Los recorridos con clics de `v=41` a `v=47` no se repitieron enteros sobre `v=48`: entre esas versiones y la final sólo cambiaron los puntos que cada renglón nombra.
  - «Retirar» un material lo saca de la lista y «Deshacer» lo repone; «Generar un código nuevo» pide confirmación y cambia el código; una evaluación creada con Foxy llega a publicarse.
- **Tablero y documentación:** `taskboard.py check --current` da 8 tareas válidas, con la huella tomada sobre `v=48`; `npm run docs:check`, sin problemas (264 archivos, 1383 enlaces).
- **Sobre `?v=45`:** una evaluación a mano, un trabajo a mano con rúbrica de dos criterios (repartida 50 y 50) y un cuestionario con Foxy se publican.
- **A 375 px:** la ventana de elección y la de subir material no se salen del ancho (`v=42`); las seis pestañas del aula entran en dos filas y se miraron en captura el plan, el muro y la corrección (`v=43`).

### Fallos y omisiones

- Encontrados y corregidos en la ronda: los temas del plan salían en horizontal por un nombre de clase repetido (`v=41`); la tarjeta de nota de la estudiante quedó mal alineada al cambiar su estilo (`v=42`); a 375 px «Ajustes» quedaba fuera de la vista (`v=43`); el aviso «Borrador guardado» aparecía en un formulario nuevo abierto justo después de publicar, un criterio con peso 0 se podía publicar, y la actividad «sin nota» le decía a la estudiante que se corregía con nota (`v=46`); la revisión independiente pidió además: quitar de la Guía de cambios la fila que seguía ofreciendo «Analizar con Foxy», que ajustar la nota no redibuje la pantalla (el clic siguiente se podía perder), que la ventana de elección se cierre siempre y que cambiar de camino no borre el título (`v=47`); y a 375 px «Aprobar y publicar» se salía del pie y la rúbrica de la vista previa pasaba el ancho por 2 px (`v=48`).
- Queda «Analizar con Foxy» en el asistente de crear aula: es el análisis del programa para armar el plan, no el de un material de la biblioteca, y no se tocó.
- No se probó teclado ni lector de pantalla. No se repitieron los flujos de rondas anteriores que esta ronda no tocó (crear aula, Foxy AI, carpeta, agenda), salvo por el recorrido automático.
- De «Archivar el aula» se probó que pide confirmación y que «Cancelar» deja todo igual; no se confirmó el archivado.

### Límites

- La corrección usa siempre la entrega y la rúbrica del trabajo práctico de ejemplo, y Foxy propone siempre lo mismo. Las actividades creadas en la visita no tienen entregas para corregir.
- El archivo adjunto, «Descargar» y «Ver completo» son simulados.
- Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/aula/mat/plan`, «Crear actividad» y `#/corregir/tp1/e3`, y confirme las decisiones de la lista de arriba.

## Séptima ronda · simetría, nota visible y plan que no salta (2026-12-05)

- **Pedido:** que «Crear con Foxy» y «Crear a mano» midan lo mismo, y simetría y alineación como regla general; la barra flotante de «Cambiar la forma de crearla / Generar con Foxy» interrumpe; falta un botón para confirmar los temas; la nota y la devolución están chicas y muy abajo; sobran las líneas finas arriba y abajo de «Rúbrica», de cada criterio, del nombre del archivo y de «Unidades y temas»; en el plan la página se va arriba al tocar una unidad o un tema; el recuadro del tema abierto es muy ancho, tapa la línea punteada y muestra materiales y actividades de forma pesada; el encabezado del aula está apagado.
- **Causas encontradas:**
  - Las líneas salían de un estilo `.sep` pensado para una raya divisoria, que se aplicaba también a todas las filas `.fila.sep` (que sólo querían separar los extremos). Pasaba en toda la maqueta, no sólo en lo señalado.
  - El botón para usar los temas existía, pero el panel lateral crecía más que la pantalla y el botón quedaba fuera de la vista (a 1024 × 768, a 1.199 px de alto); además la barra de la maqueta tapaba el pie del panel.
  - El plan volvía arriba porque abrir un tema cambia la dirección de la página y el dibujado trataba eso como una pantalla nueva.
- **Decisiones tomadas sin consultar (reversibles):** la barra flotante se quitó de «Nueva actividad» y también de la corrección, donde tapaba la devolución; el cambio de camino pasó a un enlace bajo el título; la devolución va debajo de la entrega y la nota arriba de la rúbrica; el encabezado del aula es claro, teñido con el color del aula.
- **Tarea:** TASK-009 del tablero (REQ-017).

### Qué cambió

- `css/ui.css`: la raya queda sólo para `hr.sep`; el panel lateral no pasa el alto de la pantalla y su pie deja lugar a la barra de la maqueta.
- `js/actividades.js` y `css/flujos.css`: opciones de «Nueva actividad» en dos tarjetas iguales; pie dentro de la página; enlace para cambiar de camino; «Confirmar temas»; en la corrección, bloque de nota grande con el ajuste al lado, devolución en una tarjeta propia bajo la entrega y criterios en bloques con fondo suave.
- `js/aula.js` y `css/pantallas.css`: encabezado del aula nuevo; tema abierto angosto con renglones simples; abrir y cerrar sin mover la página.
- `README.md`: decisiones.

### Evidencia

Con un script que hace los clics en `http://localhost:4790`.

- **Sobre `?v=49`, a 1440 px:** las dos opciones miden 311 × 193 px; abrir la unidad 3 con la página desplazada la deja en la misma altura (588 px antes y después), y lo mismo dos temas (708 y 709; 950 y 950) y al cerrarlo; el recuadro del tema empieza 49 px a la derecha del sendero y mide 630 px; un material del tema abre su panel; en «Crear con Foxy» no hay pie fijo y la fila de «Unidades y temas» no tiene borde.
- **Sobre `?v=50`, a 1440 px:** «Confirmar temas» queda dentro de la pantalla, aplica dos temas y cierra el panel; la corrección muestra «—» sin nota, 10 con tres niveles logrados, 9 «Ajustada a mano» y vuelve a 10 con «Usar la calculada»; publica 10 con la devolución; con Foxy muestra 8,8 en el bloque grande; ninguna fila ni criterio tiene borde. Crear a mano con nota y comentario y crear con Foxy llegan a publicar; el enlace bajo el título cambia de camino y conserva el título. La estudiante ve el encabezado con su docente y el tema con renglones simples. Recorrido automático de 45 pantallas como docente y 24 como estudiante, a 1440 y a 375 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, botones fuera del pie, filas con borde ni errores.
- **Sobre `?v=52`:** `node --check` de los 13 módulos; a 375 px las dos opciones apiladas miden 287 × 190 px y los dos botones del pie de la corrección, 163 × 42 px; 22 pantallas de los dos roles sin desborde ni errores a 375 px, y 23 a 1440 px. Entre `v=50` y `v=52` sólo cambiaron esas dos reglas de celular.
- **Sobre `?v=53`, a 1024 × 768:** la corrección ya no tiene barra fija; con Foxy publica 8,8; las tres fichas del encabezado del aula miden 109 × 75 px; un clic real en «Confirmar temas» aplica los temas y cierra el panel; `#/actividad-nueva/mat` abierta sin la ventana previa funciona.
- **Sobre `?v=54`:** `node --check` de los 13 módulos; las cuatro hojas cargan con `v=54`; «Guardar sin publicar» y «Publicar nota» miden 206 × 50 px a 1024 y a 1440 px, y 165 × 50 px a 375 px; las dos opciones de «Nueva actividad» miden 340 × 174 px a 1024 px y no hay barra fija; las fichas del encabezado, 109 × 75 px. Recorrido automático siguiendo enlaces, 37 pantallas como docente y 21 como estudiante, a 375, 1024 y 1440 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, filas `.fila.sep` con borde ni errores. Entre `v=53` y `v=54` sólo cambió la regla que iguala esos dos botones. Los recorridos con clics de `v=49` a `v=53` no se repitieron sobre `v=54`.
- **Sobre el candidato final (`?v=56`):** `node --check` de los 13 módulos; en «Elegí los temas» las unidades se separan con espacio, sin raya, y «Confirmar temas» queda dentro de la pantalla a 1024 × 768 (de 660 a 702 px de 768); al armar la rúbrica en «Crear a mano», cada criterio es un bloque con fondo suave y sin borde; los dos botones del pie de la corrección miden 206 px a 1440 px. Recorrido automático siguiendo enlaces, 37 pantallas como docente y 21 como estudiante, a 375, 1024 y 1440 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, aviso «no está en tu rol», rayas en filas, unidades del panel ni criterios, ni errores. El recorrido sigue enlaces, así que no es la misma lista de pantallas que la de `v=50`. Entre `v=54` y `v=56` sólo cambiaron esos estilos de `css/flujos.css`. Las consignas de un cuestionario sin raya quedan por la regla de estilo; no se miraron en pantalla.

### Fallos y omisiones

- Corregidos en la ronda: a 375 px las opciones apiladas no medían lo mismo y los botones del pie quedaban desparejos (`v=51`, `v=52`).
- A 1024 px los dos botones del pie de la corrección medían 206 y 200 px; se igualaron con una grilla (`v=54`).
- **Incidente:** al subir la versión a `v=54`, un comando abrió `index.html` para escribir antes de leerlo y lo dejó vacío. La carpeta no está en Git, así que se reconstruyó desde el historial de la sesión (el contenido original más `?v=54` en las 4 hojas y los 13 módulos) y se verificó que carga. Es la segunda vez que pasa en este trabajo: los scripts de edición leen primero a una variable.
- La simetría se aplicó a lo que tocó esta ronda; no se auditó en las pantallas de rondas anteriores.
- No se probó teclado ni lector de pantalla. No se repitieron con clics los flujos que esta ronda no tocó.
- Las rayas que quedaban dentro de lo señalado se quitaron en `v=55` y `v=56`: entre unidades del panel de temas, entre criterios al armar la rúbrica, en la rúbrica resumida y entre consignas.
- **Rayas que siguen, a propósito:** el subrayado de las pestañas, la línea del encabezado y del pie de paneles y ventanas (separan lo fijo de lo que se desplaza), las filas de las tablas (estudiantes), y los separadores de listas largas (actividades, biblioteca, muro, notificaciones, agenda del día, «Antes de publicar»). No se tocaron porque cambian pantallas que esta ronda no revisó.

### Límites

- Los mismos de la sexta ronda. Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/aula/mat/plan`, «Crear actividad» y `#/corregir/tp1/e3`, y decida si las listas largas y las tablas también dejan las rayas, y si se revisa la simetría en las pantallas anteriores.

## Octava ronda · encabezado con textura, relacionar desde el plan y listas sin rayas (2026-12-05)

- **Pedido:** quitar también las rayas de listas largas y tablas y revisar la simetría en las pantallas anteriores; rehacer el encabezado del aula sin recortar la portada (si no entra a lo ancho, darle textura o partículas); y poder relacionar, desde un tema del plan, materiales de la biblioteca y actividades ya creadas, también de otras unidades.
- **Tarea:** TASK-010 del tablero (REQ-018).
- **Decisiones tomadas sin consultar (reversibles):**
  - Las portadas miden 640 × 427 px y el encabezado es mucho más ancho que alto: llenarlo exigía recortarlas. Se eligió la textura. La portada quedó entera, como una foto a la derecha, con la acción principal debajo.
  - El fondo es el color del aula, con texto oscuro o blanco según su luminosidad.
  - Un recurso conserva su tema de origen y suma relaciones en un campo aparte (`vinc`, claves «unidad-tema»). Lo de origen no se quita desde «Relacionar»: aparece marcado y fijo como «Ya es de este tema».
  - Las acciones del tema pasaron a dos pares iguales, uno por columna («Subir» y «Relacionar»; «Crear» y «Relacionar»).
  - Listas: sin raya, con espacio y fondo suave al pasar el mouse. Tablas, guía de cambios y plan de clase de Foxy: fondo suave en filas alternadas.

### Qué cambió

- `js/aula.js` y `css/pantallas.css`: encabezado nuevo (textura con semilla en el id del aula, portada entera, acción bajo la portada); tema abierto con dos pares de acciones; acción «Relacionar» con panel de búsqueda, confirmación y «Deshacer»; el material muestra «También en»; lectura de `vinc` en los materiales y actividades de cada tema, en los dos roles.
- `js/actividades.js`: una actividad publicada con temas de varias unidades guarda los de las otras unidades como relaciones (antes se perdían).
- `css/ui.css`, `css/pantallas.css`, `css/flujos.css`: sin líneas finas en listas, tablas, datos en pares, muro, notificaciones, guía de cambios, herramientas y carpeta de estudio.
- `README.md` y Guía de cambios (`js/varios.js`).

### Evidencia

Con un script que hace los clics en `http://localhost:4790`.

- **Sobre `?v=57`, a 1024 × 768:** la portada se dibuja a 204 × 139 px con marco, sin `object-fit` de recorte ni máscara; en el tema 2 de la unidad 3, los cuatro botones miden 133 × 33 px y están a la misma altura; relacionar un material de la unidad 1 deja el tema en la misma posición (356 px antes y después), el contador pasa de «Sin recursos todavía» a «1 material» y el foco vuelve al botón; el botón «Confirmar» queda entre 660 y 702 px de 768; relacionar una actividad publicada y un borrador deja «1 material · 2 actividades».
- **Sobre `?v=58`, a 1440 px:** la estudiante ve en ese tema el material y la actividad publicada, no el borrador, y no tiene botones de relacionar; quitar una relación muestra «1 relación quitada» y «Deshacer» la repone; el panel del material muestra «También en» con el tema; en el aula de Fotografía, sin biblioteca, el panel lo explica. Control automático de simetría (hermanos de igual clase en una misma fila, 37 + 21 pantallas, a 375, 1024 y 1440 px): sólo informó las dos columnas del Inicio, que son contenido distinto, y los tres campos de Ajustes del aula (nombre, grupo y año, este último más angosto a propósito).
- **Sobre `?v=59`, a 375 px:** los cuatro botones del tema miden 117 × 34 px; las tres fichas, 97 × 71 px; la portada, 96 × 66 px con su proporción; sin desborde.
- **Contraste del texto del encabezado (calculado):** 5,36 sobre el naranja de Matemática, 5,02 sobre el azul de Fotografía y 6,38 (texto blanco) sobre el verde de un aula nueva.
- **Sobre `?v=60`:** `node --check` de los 13 módulos; recorrido automático siguiendo enlaces, 37 pantallas como docente y 21 como estudiante, a 375, 1024 y 1440 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, aviso de rol equivocado ni errores, y ningún elemento visible con borde sólo arriba o abajo fuera de la lista permitida (pestañas, encabezado y pie de paneles y ventanas, grilla de horas de la agenda, buscador); la textura es idéntica entre dos dibujados. Entre `v=58` y `v=60` sólo cambiaron dos textos del panel vacío, el README y una fila de la Guía de cambios. Los clics de `v=57` a `v=59` no se repitieron sobre `v=60`.
- **Sobre `?v=61` y `?v=62`, a 1024 px y celular:** segundo control de simetría, más amplio: grupos de 2 a 4 botones u opciones hermanos en una misma fila, también en filas flexibles, con las ventanas de crear actividad, subir material, invitar, saldo y material abiertas, en las 37 + 21 pantallas. Todas las alturas coinciden. Diferencias de ancho encontradas y corregidas: los controles segmentados (Mes/Semana/Día, Todas/Sin leer, Entregas/Consultas) y los pares Anterior/Siguiente, Anterior/Saltar, Ahora no/Sumarme y Guardar cambios/Cambiar contraseña. El control de filas que se salen de su tarjeta, ventana o panel no encontró ninguna.
- **Sobre el candidato final (`?v=63`):** `node --check` de los 13 módulos; a 1440 px los cuatro botones del tema miden 140 × 33 px, los dos de «Entregas/Consultas» 124 × 34 px y los de la invitación 116 × 42 px; como estudiante, «Mi carpeta de estudio» entra en su botón de 204 px; al aceptar la invitación, el aula verde muestra texto blanco y formas oscuras; capturas miradas de notificaciones, biblioteca y Guía de cambios. Recorrido automático de 37 + 21 pantallas a 1024, 1440 px y celular (el panel informó 394 px de ancho, no 375): sin desborde, pantallas vacías, imágenes rotas, textos rotos, aviso de rol equivocado, errores ni bordes sólo arriba o abajo fuera de la lista permitida. Entre `v=60` y `v=63` cambiaron: la textura (un solo tono, opuesto al del texto, para que nunca le quite contraste), «Deshacer» de relacionar (revierte sólo esa acción), el filtro por unidad de la biblioteca (incluye lo relacionado) y los anchos iguales. Los clics de relacionar no se repitieron después de `v=58`; el nuevo «Deshacer» no se probó con clics.

### Fallos y omisiones

- Una actividad nueva publicada con temas de varias unidades (el cambio de `js/actividades.js`) no se probó con clics.
- El control de rayas recorre pantallas por enlace; de los paneles y ventanas sólo se miraron el de temas, el de relacionar y el del material.
- El control de simetría compara hermanos del mismo tipo en una misma fila; no reemplaza una revisión visual de cada pantalla. Se miraron capturas de Inicio, estudiantes, muro, plan, notificaciones, biblioteca y Guía de cambios.
- **Anchos distintos que quedaron, a propósito:** las pestañas y la barra de herramientas de Foxy (cada una mide según su texto); el pie de las ventanas, donde «Cancelar» o «Cerrar» es un botón de texto junto al principal; «Descargar / Ver completo / Retirar» del panel del material; «Historial / Nueva conversación»; los tres campos de Ajustes del aula (el año es más angosto); las dos columnas del Inicio; y, en celular, «Un archivo / Un apunte escrito», que no entra en dos mitades iguales.
- El contraste informado es sobre el color liso; las formas de la textura son del tono opuesto al texto, así que sólo lo aumentan.
- «Se usa en» del panel del material y los materiales que ve la estudiante dentro de un trabajo práctico siguen mirando sólo la unidad de origen.
- No se probó teclado ni lector de pantalla.
- La actividad no muestra en su propia pantalla con qué temas quedó relacionada; sí el material.

### Límites

- Los mismos de la sexta ronda. Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/aula/mat/plan` (encabezado y «Relacionar» en un tema) y las listas de Inicio, biblioteca, muro y estudiantes.

## Novena ronda · chat común, herramientas en ventana y las mismas que el producto (2026-12-05)

- **Pedido:** que Foxy AI y la carpeta de estudio se parezcan (el centro es un chat con IA); herramientas en un botón «Herramientas» junto a Historial y Nueva conversación; cada herramienta se configura en una ventana emergente; el plan de clase suma duración, forma de trabajo y cómo explicar; mensaje de una línea y Foxy trabajando; resultados cómodos de leer; contexto rotulado con opción general; temas de la carpeta plegables; «Volver» en lugar de rutas; y las mismas herramientas del producto con su flujo simulado.
- **Tarea:** TASK-011 del tablero (REQ-019).
- **Relevamiento:** se leyó el código del producto (`apps/web/src/features/foxy/tools/foxy-tool-groups.ts`, `apps/web/src/features/study/tools/study-tool-catalog.ts` y los formularios), sin levantar la aplicación ni usar saldo de Gemini. Los nombres, grupos y campos salen de ahí; el aspecto real en pantalla no se miró.
- **Decisiones tomadas sin consultar (reversibles):**
  - Un solo archivo (`js/chat.js`) da la pantalla de chat, el motor de las ventanas y los resultados a Foxy AI y a la carpeta: por eso se parecen.
  - El contexto del docente se elige en una ventana («Contexto general» o un aula). Cambiarlo con una conversación empezada abre una nueva.
  - Los temas de la carpeta pasaron a un panel lateral que se abre desde «Temas» y se cierra; ya no ocupan una columna fija.
  - El plan de clase pide además modo de trabajo y qué incluir (actividades, formas de explicar, dinámica). El producto hoy no lo pregunta: es propuesta.
  - «Explicar» y «resumir» no están en el menú del producto: quedaron como sugerencias de mensaje.
  - «Crear una actividad» lleva a la pantalla de crear actividad con Foxy que ya existía, sin ventana propia: es la única de las 14 que no abre ventana. Cuando se llega desde Foxy AI, su botón dice «Volver a Foxy AI».
  - «Entender un tema» responde en texto dentro del chat, sin tarjeta.

### Qué cambió

- `js/chat.js` (nuevo): pantalla de chat común, menú «Herramientas», motor de ventanas, mensaje de una línea, pasos de Foxy a la vista y plegados al terminar, tarjeta de resultado con «Ver en grande», y los resultados (plan, rúbrica, quiz, apunte, esquema con «Ponete a prueba», imagen, práctica con informe).
- `js/foxy.js` (reescrito): contexto, las seis herramientas del docente y sus acciones (guardar, agendar, pasar a actividad, presentar).
- `js/estudio.js`: la carpeta usa la misma pantalla; ocho herramientas, panel de temas, materiales, historial y compartir. La lista de Mi estudio no cambió.
- `js/ui.js`: el menú admite grupos y descripción. `css/flujos.css`: estilos de la ronda y retiro de 32 reglas sin uso. `css/base.css`: retiro de la regla de ruta tipo directorio, que nadie usaba.
- `js/actividades.js`: «Volver a Foxy AI» cuando la actividad se empezó desde Foxy.
- `index.html` (carga `chat.js`), `README.md` y Guía de cambios (`js/varios.js`).

### Evidencia

Con un script que hace los clics en `http://localhost:4790`.

- **Sobre `?v=66` y `?v=67`, a 1024 × 768:** las seis herramientas del docente y las ocho del estudiante se abren desde «Herramientas»; la ventana no desplaza y el botón de confirmar queda a la vista; el mensaje propio mide 42 px de alto (una línea). Resultados con opciones no predeterminadas: plan de 60 min en grupos (momentos de 10, 20, 20 y 10) y de 40 min individual en contexto general con tema escrito (5, 15, 15 y 5); rúbrica oral de 5 criterios y 3 niveles con pesos que suman 100; quiz de 2 preguntas de desarrollo cuyos criterios no aparecen en la vista del estudiante; apunte en formato guía de lectura; esquema cuadro comparativo y causa-efecto con «Explorar», «Ponete a prueba», «Presentar» y «Ver en grande»; práctica de 10 preguntas con informe; repaso de 5 sesiones de 40 min, con rechazo de fechas inválidas. Las acciones del pie de cada resultado respondieron (aviso, ventana o navegación). Panel de temas, historial, materiales, menú y compartir de la carpeta abren y cierran.
- **Sobre `?v=67`, a 375 × 812, docente:** encabezado de 117 px, botones de 36 px, mensaje de 42 px, tarjetas de 337 px, sin desborde, en plan, quiz, rúbrica y esquema.
- **Sobre `?v=68`, a 375 × 812, estudiante:** carpeta sin desborde; práctica de 5 preguntas con mensaje de 42 px; ventana de práctica de 330 px con opciones de 287 px y botón a la vista; panel de temas a todo el ancho.
- **Sobre `?v=69`:** recorrido por hash de 22 pantallas como docente y 18 como estudiante, a 375 y 1440 px: sin desborde, sin pantallas vacías y sin errores. Todas las pantallas que no son del menú principal muestran «Volver a…» (o «Salir» al resolver un quiz); no queda ninguna ruta tipo directorio. A 1024 px: el menú toma el foco y se recorre con flechas; con el selector de temas abierto sobre la ventana del quiz, Escape cierra sólo el selector y el foco vuelve a la ventana; pedir otra herramienta mientras Foxy responde muestra «Foxy todavía está respondiendo» y no abre nada. Carpeta de Biología a 1440 px: encabezado de 79 px, columna de 900 px.
- **Sobre `?v=71`, a 1024 × 768:** pasada de las herramientas con valores por defecto, sin errores. Una revisión independiente marcó cuatro huecos (opciones no predeterminadas sin probar en cinco herramientas, «Crear una actividad» que volvía al aula, celular sin repetir y falta de una mirada real al plan); lo que sigue los cubre.
- **Sobre `?v=72`, a 1024 × 768, con opciones no predeterminadas:** «Entender un tema» con analogía responde en texto con la analogía de la balanza y su inicio queda a la vista; simulacro de 15 preguntas, desafiante; 10 ejercicios; imagen del estudiante con la descripción escrita como título. En la imagen del docente la descripción no aparecía en el pedido: corregido en `?v=73`.
- **Sobre `?v=73`, a 1024 × 768:** «Crear una actividad» desde Foxy AI abre `#/actividad-nueva/mat/foxy` con «Volver a Foxy AI», que vuelve a `#/foxy`; la misma pantalla abierta desde el aula dice «Volver a Actividades». El pedido de imagen del docente muestra la descripción escrita. Plan de clase mirado en captura con el panel a la vista: tarjeta de 638 px en una columna de 766 px, sin desplazamiento interno, texto de 16 px; «Ver en grande» abre una ventana de 969 × 717 px con texto de 17 px, también mirada en captura.
- **Sobre `?v=74`, a 375 × 812:** dentro de cada grupo de opciones todas miden lo mismo (139 × 49 o 287 × 49 px, con 1 px de redondeo); los grupos con una opción destacada conservan esa primera a todo el ancho y el resto en pares.
- **Sobre el candidato final (`?v=75`):** `node --check` de los 14 módulos. Recorrido por hash de 24 pantallas como docente y 18 como estudiante, a 375, 1024 y 1440 px, incluidas la corrección (`#/corregir/tp1/e3`) y la ficha del estudiante: sin desborde, pantallas vacías, imágenes rotas, textos rotos ni errores, y todas las pantallas fuera del menú principal con «Volver a…» o «Salir». Pasada de las 13 herramientas con ventana, a 1024 × 768 y a 375 × 812, con valores por defecto: botón de confirmar a la vista, pedido de 42 px de alto, pasos plegados, inicio del resultado a la vista y sin desborde. A 1024 × 768 ninguna ventana desplaza; a 375 px desplazan seis (plan, rúbrica, imágenes y esquemas, practicar, evaluación y ejercicios), con el botón a la vista.

### Fallos y omisiones

- Las opciones no predeterminadas se probaron en `?v=66`, `?v=67` y `?v=72`; sobre el candidato final se repitieron los valores por defecto. Los cambios posteriores fueron el botón «Volver», el texto del pedido de imagen, el tamaño de las opciones en celular y el retiro de reglas sin uso.
- Las acciones del pie de cada resultado se probaron en `?v=66` y `?v=67`, no sobre el candidato final. La práctica pregunta por pregunta, también en `?v=66`.
- «10 ejercicios» se probó cambiando además los tipos de pregunta, pero no se comprobó que el resultado respete los tipos elegidos.
- No se recorrieron las pantallas de acceso y registro en esta ronda; no se tocaron.
- En celular seis ventanas desplazan su contenido. El criterio de no desplazar se cumplió a 1024 × 768.
- En celular el encabezado de la carpeta mide 223 px (los botones ocupan dos filas) y deja 308 px de conversación.
- Se miraron capturas del plan de clase en el chat y en «Ver en grande». Los demás resultados se midieron por script, sin revisión visual fina.
- Teclado: se probó foco, flechas del menú y Escape. No se probó lector de pantalla ni el recorrido completo con Tab.
- La barra de la maqueta (roles) tapa parte del pie de «Ver en grande»; el botón «Cerrar» queda a la vista.

### Límites

- Sólo diciembre de 2026: «todos los meses» ocurre una vez y las repeticiones no pasan de fin de mes.
- Editar o eliminar un evento que se repite afecta a toda la serie; no existe «sólo este día».
- El aviso se elige y se muestra, pero no genera una notificación.
- Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/agenda` en los dos roles. Con su aprobación se decide el commit.

## Quinta ronda · tipo y color de los eventos (2026-12-05)

- **Pedido:** al crear un evento, poder elegir qué tipo de evento es (clase, reunión, tarea, etcétera) y el color con que se muestra en el calendario, y que la persona pueda tener su propia configuración de colores.
- **Decisiones tomadas sin consultar (reversibles):** siete tipos para elegir (clase, reunión, tarea, evaluación, estudio, recordatorio y otro) más «Cierre de actividad», que pone el sistema; ocho colores fijos en lugar de un selector libre, para asegurar que el texto se lea; el color se configura por tipo y, además, un evento puede llevar uno propio; la configuración se guarda en el navegador, por rol.
- **Tarea:** TASK-007 del tablero (REQ-015).

### Qué cambió

- `js/shell.js`: lista de tipos y de colores, color vigente de cada tipo y de cada evento, y guardado de la configuración junto con el rol.
- `js/varios.js`: campos «Tipo de evento» y «Color» en el formulario; ventana «Tipos y colores» desde «Cambiar colores», bajo el calendario; la leyenda muestra los tipos con su color; el detalle del día nombra el tipo. La fila de la Guía de cambios lo menciona.
- `js/inicio.js` y `css/pantallas.css`: las listas de Inicio, el mes, la semana, el día y el detalle toman el color del evento. `js/data.js`: «Reunión de área» es una reunión y «Repasar ecuaciones», estudio. `README.md`: la decisión.

### Evidencia

- **Sobre `?v=37`** (después sólo se achicaron los círculos de color y se cambió el texto de la Guía), con un script que hace los clics, rol docente:
  - Un evento nuevo propone «Reunión» y su color; al elegir «Tarea» el color pasa a verde y el título escrito se conserva; guardado, se ve verde en el mes.
  - Con «Evaluación» y un color elegido a mano, la nota dice «Color propio de este evento»; «Usar el de «Evaluación»» vuelve al rojo; guardado con rosa, el detalle dice «Evaluación» y al editarlo sigue en rosa.
  - En «Tipos y colores», cambiar Tarea, Evaluación y Clase cambia en el acto los eventos de esos tipos y la leyenda; el evento con color propio no cambia; la elección queda en el almacenamiento del navegador.
  - La semana y las listas de Inicio usan los mismos colores; la estudiante ve los suyos.
- **Sobre el candidato final (`?v=39`):** `node --check` de los 13 módulos; recorrido automático nuevo, que sigue los enlaces desde Inicio y Agenda (39 pantallas como docente y 21 como estudiante, sin llegar al tope del script) y abre las tres vistas, el formulario, «Tipos y colores» y el detalle de un día, a 1440 y a 375 px: sin desborde de ancho, pantallas vacías, imágenes rotas, textos rotos ni errores. Este recorrido no es el de 52 rutas de las rondas anteriores: no controla acciones sin manejador ni abre las fichas por ruta directa.
- **Sobre `?v=39`**, con clics: la vista de día del sábado 5 muestra la clase en azul, la reunión en violeta y el recordatorio en ámbar; «Evaluación: primer grado» (día 17) pasó a ser de tipo Evaluación y se ve en rojo; cambiar el color de «Cierre de actividad» como docente no cambia el de la estudiante; después de recargar la página, el calendario y la leyenda conservan los colores elegidos. El contraste del texto sobre el fondo de los ocho colores, calculado con la fórmula de WCAG, va de 5,77 a 10,22 (el mínimo AA es 4,5).
- **Sobre `?v=38`:** «Volver a los colores originales» devuelve las clases al azul y apaga el botón; «Deshacer» repone el verde elegido, en el calendario y en la ventana.
- **Tablero y documentación:** `taskboard.py check --current` da 7 tareas válidas; `npm run docs:check`, sin problemas.

### Fallos y omisiones

- A 375 px los ocho círculos ocupan dos renglones.
- No se repitieron los flujos de rondas anteriores, ni teclado, ni lector de pantalla.

### Límites

- No se pueden crear tipos nuevos ni elegir un color fuera de los ocho.
- Sin commit ni push.

### Primer paso pendiente

Que el usuario revise el formulario y «Cambiar colores» en `#/agenda`.


## Sexta ronda · aula por dentro, crear actividad y corregir (2026-12-05)

- **Pedido:** pulir el aula por dentro (plan más intuitivo y didáctico, respuestas anidadas en el muro, más aire en «Subir material», biblioteca sólo para ver y descargar, sin «Analizar con Foxy»); que «Crear actividad» abra una ventana para elegir entre inteligencia artificial y manual, sin el aviso «Todavía sin guardar», y que se elija cómo se corrige; un botón «Volver» en lugar de la ruta; mejorar la corrección y sumar «Corregir con Foxy», donde el docente sólo aprueba; «Ajustes» como pestaña, sin el interruptor de corrección con IA. Como principio: lo que se usa seguido, a la vista.
- **Decisiones tomadas sin consultar (reversibles):**
  - El plan es un recorrido en una columna: arriba dice por qué tema va el grupo; cada unidad es una tarjeta y cada tema se abre en su lugar.
  - En el muro hay un solo nivel de sangría; responderle a una respuesta nombra a quién va.
  - De la biblioteca se quitó también «Guardar en mi carpeta» y «Vincular con temas», que colgaban del análisis de Foxy.
  - Hay tres formas de corregir un trabajo práctico: con rúbrica, con nota y comentario, o sin nota. Cuestionarios y evaluaciones se corrigen solos, como antes.
  - A mano se conserva el selector de tipo, y los temas son opcionales: si no se eligen, la actividad queda en la unidad en curso.
  - En la corrección la nota sale de la rúbrica y se puede ajustar a mano.
  - Ajustes tiene datos del aula, código de acceso y archivar. Se quitó el menú de tres puntos del aula.
  - En el celular las seis pestañas del aula van en dos filas, para que no haya que deslizar.
- **Tarea:** TASK-008 del tablero (REQ-016). REQ-013 quedó reemplazado en lo que decía de opciones plegadas.

### Qué cambió

- `js/shell.js` y `css/base.css`: botón «Volver a…», usado en aula, actividad, nueva actividad, corrección y carpeta de estudio en lugar de las migas.
- `js/aula.js` y `css/pantallas.css`: plan como recorrido; muro con hilos; biblioteca sin Foxy, con «Descargar», «Ver completo» y «Retirar»; pestaña «Ajustes»; pestañas en dos filas a 375 px.
- `js/actividades.js` y `css/flujos.css`: ventana «Nueva actividad» con los dos caminos, pantallas de cada camino, paso «Corrección y entrega», y la pantalla de corrección con «Corregir con Foxy».
- `js/estudiante.js`: la tarjeta de la nota y el texto de «Cómo te van a evaluar» para una actividad sin nota. `js/inicio.js`, `js/foxy.js`, `js/estudio.js`, `js/varios.js`: enlaces a los caminos nuevos y filas de la Guía de cambios. `README.md`: decisiones y límites.

### Evidencia

Todo con un script que hace los clics en `http://localhost:4790`, a 1440 px salvo donde se indica.

- **Sobre `?v=41`, docente y estudiante:**
  - Plan: dice el tema en curso y «9 de 26 temas dados»; «Marcar como dado» pasa a 10 y mueve el tema en curso, y «Deshacer» lo repone; un tema se abre y se cierra en su lugar; «Ir a ese tema» abre el tema en curso. La estudiante ve «Estudiar este tema con Foxy» y no los botones de docente.
  - Muro: la publicación de ejemplo muestra tres respuestas anidadas, con «→ Lucía» y «→ Marina»; responder a una respuesta y a una publicación las suma debajo.
  - Biblioteca: el panel de un material ofrece «Descargar», «Ver completo» y «Retirar», sin texto de Foxy; «Ver completo» abre la vista grande.
  - Ajustes: tres secciones, sin corrección con IA; guardar cambia el nombre en el encabezado y «Deshacer» lo repone. La estudiante no tiene la pestaña ni llega por dirección.
  - Crear actividad: la ventana se abre desde Actividades, desde un tema del plan (con el tema ya elegido) y desde Inicio; al entrar no hay aviso de guardado; sin título o sin actividad no avanza. A mano con archivo adjunto y «nota y comentario» se publica y la estudiante la ve con el archivo. Con Foxy: sin instrucciones no genera; genera el borrador, pasa por la rúbrica (100 %) y publica. Un cuestionario a mano se publica.
  - Corregir: sin niveles no publica; marcar niveles calcula 8,8 y los puntos por criterio; «11» se rechaza; «9,5» queda como ajustada y «Usar la calculada» vuelve a 8,8. «Corregir con Foxy» muestra la animación sobre la entrega, bloquea «Publicar» mientras tanto y deja niveles, 8,8 y devolución con «Aprobar y publicar»; «Descartar» limpia y «Deshacer» repone; al aprobar, la lista de entregas muestra la nota publicada.
- **Sobre `?v=42`:** Marina entrega el trabajo, la docente lo corrige con Foxy y aprueba, y Marina ve «Ya tenés tu nota», 8,8, la devolución y la notificación.
- **Sobre `?v=44`:** la separación entre el selector y la zona de arrastre de «Subir material» mide 22 px (antes 12); subir el archivo de ejemplo lo suma a la lista.
- **Sobre `?v=46`:**
  - Al entrar a «Crear a mano» no hay aviso de guardado, tampoco justo después de publicar otra actividad; un criterio con peso 0 no deja publicar; un trabajo escrito «sin nota» se publica y la estudiante lee «Sin nota: tu docente registra la entrega y te deja un comentario».
  - Repetidos: marcar un tema como dado, responder en el muro, y «Corregir con Foxy» más «Aprobar y publicar» con la nota reflejada en la lista.
- **Sobre `?v=47`:** con el mouse real, escribir 7,5 en «Ajustar la nota» y tocar «Publicar nota» publica 7,5 en un solo clic. «Cambiar la forma de crearla» cierra la ventana al elegir el mismo camino y conserva el título al elegir el otro. A 375 px no se salen del ancho el borrador de Foxy, el editor de rúbrica, la corrección con la propuesta cargada ni el muro con el formulario de respuesta abierto. Como estudiante, responder en el muro suma la respuesta con su nombre, sin la etiqueta «Docente».
- **Sobre el candidato final (`?v=48`):**
  - `node --check` de los 13 módulos.
  - A 375 px, los botones del pie de corregir y de nueva actividad quedan dentro del pie, también con «Aprobar y publicar»; la vista previa con rúbrica no se sale de la ventana.
  - Recorrido automático siguiendo enlaces desde Inicio y Agenda, más las pantallas nuevas (41 como docente y 22 como estudiante), a 1440 y a 375 px: sin desborde de ancho, pantallas vacías, imágenes rotas, textos rotos, botones fuera del pie ni errores. No controla acciones sin manejador.
  - Los recorridos con clics de `v=41` a `v=47` no se repitieron enteros sobre `v=48`: entre esas versiones y la final sólo cambiaron los puntos que cada renglón nombra.
  - «Retirar» un material lo saca de la lista y «Deshacer» lo repone; «Generar un código nuevo» pide confirmación y cambia el código; una evaluación creada con Foxy llega a publicarse.
- **Tablero y documentación:** `taskboard.py check --current` da 8 tareas válidas, con la huella tomada sobre `v=48`; `npm run docs:check`, sin problemas (264 archivos, 1383 enlaces).
- **Sobre `?v=45`:** una evaluación a mano, un trabajo a mano con rúbrica de dos criterios (repartida 50 y 50) y un cuestionario con Foxy se publican.
- **A 375 px:** la ventana de elección y la de subir material no se salen del ancho (`v=42`); las seis pestañas del aula entran en dos filas y se miraron en captura el plan, el muro y la corrección (`v=43`).

### Fallos y omisiones

- Encontrados y corregidos en la ronda: los temas del plan salían en horizontal por un nombre de clase repetido (`v=41`); la tarjeta de nota de la estudiante quedó mal alineada al cambiar su estilo (`v=42`); a 375 px «Ajustes» quedaba fuera de la vista (`v=43`); el aviso «Borrador guardado» aparecía en un formulario nuevo abierto justo después de publicar, un criterio con peso 0 se podía publicar, y la actividad «sin nota» le decía a la estudiante que se corregía con nota (`v=46`); la revisión independiente pidió además: quitar de la Guía de cambios la fila que seguía ofreciendo «Analizar con Foxy», que ajustar la nota no redibuje la pantalla (el clic siguiente se podía perder), que la ventana de elección se cierre siempre y que cambiar de camino no borre el título (`v=47`); y a 375 px «Aprobar y publicar» se salía del pie y la rúbrica de la vista previa pasaba el ancho por 2 px (`v=48`).
- Queda «Analizar con Foxy» en el asistente de crear aula: es el análisis del programa para armar el plan, no el de un material de la biblioteca, y no se tocó.
- No se probó teclado ni lector de pantalla. No se repitieron los flujos de rondas anteriores que esta ronda no tocó (crear aula, Foxy AI, carpeta, agenda), salvo por el recorrido automático.
- De «Archivar el aula» se probó que pide confirmación y que «Cancelar» deja todo igual; no se confirmó el archivado.

### Límites

- La corrección usa siempre la entrega y la rúbrica del trabajo práctico de ejemplo, y Foxy propone siempre lo mismo. Las actividades creadas en la visita no tienen entregas para corregir.
- El archivo adjunto, «Descargar» y «Ver completo» son simulados.
- Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/aula/mat/plan`, «Crear actividad» y `#/corregir/tp1/e3`, y confirme las decisiones de la lista de arriba.

## Séptima ronda · simetría, nota visible y plan que no salta (2026-12-05)

- **Pedido:** que «Crear con Foxy» y «Crear a mano» midan lo mismo, y simetría y alineación como regla general; la barra flotante de «Cambiar la forma de crearla / Generar con Foxy» interrumpe; falta un botón para confirmar los temas; la nota y la devolución están chicas y muy abajo; sobran las líneas finas arriba y abajo de «Rúbrica», de cada criterio, del nombre del archivo y de «Unidades y temas»; en el plan la página se va arriba al tocar una unidad o un tema; el recuadro del tema abierto es muy ancho, tapa la línea punteada y muestra materiales y actividades de forma pesada; el encabezado del aula está apagado.
- **Causas encontradas:**
  - Las líneas salían de un estilo `.sep` pensado para una raya divisoria, que se aplicaba también a todas las filas `.fila.sep` (que sólo querían separar los extremos). Pasaba en toda la maqueta, no sólo en lo señalado.
  - El botón para usar los temas existía, pero el panel lateral crecía más que la pantalla y el botón quedaba fuera de la vista (a 1024 × 768, a 1.199 px de alto); además la barra de la maqueta tapaba el pie del panel.
  - El plan volvía arriba porque abrir un tema cambia la dirección de la página y el dibujado trataba eso como una pantalla nueva.
- **Decisiones tomadas sin consultar (reversibles):** la barra flotante se quitó de «Nueva actividad» y también de la corrección, donde tapaba la devolución; el cambio de camino pasó a un enlace bajo el título; la devolución va debajo de la entrega y la nota arriba de la rúbrica; el encabezado del aula es claro, teñido con el color del aula.
- **Tarea:** TASK-009 del tablero (REQ-017).

### Qué cambió

- `css/ui.css`: la raya queda sólo para `hr.sep`; el panel lateral no pasa el alto de la pantalla y su pie deja lugar a la barra de la maqueta.
- `js/actividades.js` y `css/flujos.css`: opciones de «Nueva actividad» en dos tarjetas iguales; pie dentro de la página; enlace para cambiar de camino; «Confirmar temas»; en la corrección, bloque de nota grande con el ajuste al lado, devolución en una tarjeta propia bajo la entrega y criterios en bloques con fondo suave.
- `js/aula.js` y `css/pantallas.css`: encabezado del aula nuevo; tema abierto angosto con renglones simples; abrir y cerrar sin mover la página.
- `README.md`: decisiones.

### Evidencia

Con un script que hace los clics en `http://localhost:4790`.

- **Sobre `?v=49`, a 1440 px:** las dos opciones miden 311 × 193 px; abrir la unidad 3 con la página desplazada la deja en la misma altura (588 px antes y después), y lo mismo dos temas (708 y 709; 950 y 950) y al cerrarlo; el recuadro del tema empieza 49 px a la derecha del sendero y mide 630 px; un material del tema abre su panel; en «Crear con Foxy» no hay pie fijo y la fila de «Unidades y temas» no tiene borde.
- **Sobre `?v=50`, a 1440 px:** «Confirmar temas» queda dentro de la pantalla, aplica dos temas y cierra el panel; la corrección muestra «—» sin nota, 10 con tres niveles logrados, 9 «Ajustada a mano» y vuelve a 10 con «Usar la calculada»; publica 10 con la devolución; con Foxy muestra 8,8 en el bloque grande; ninguna fila ni criterio tiene borde. Crear a mano con nota y comentario y crear con Foxy llegan a publicar; el enlace bajo el título cambia de camino y conserva el título. La estudiante ve el encabezado con su docente y el tema con renglones simples. Recorrido automático de 45 pantallas como docente y 24 como estudiante, a 1440 y a 375 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, botones fuera del pie, filas con borde ni errores.
- **Sobre `?v=52`:** `node --check` de los 13 módulos; a 375 px las dos opciones apiladas miden 287 × 190 px y los dos botones del pie de la corrección, 163 × 42 px; 22 pantallas de los dos roles sin desborde ni errores a 375 px, y 23 a 1440 px. Entre `v=50` y `v=52` sólo cambiaron esas dos reglas de celular.
- **Sobre `?v=53`, a 1024 × 768:** la corrección ya no tiene barra fija; con Foxy publica 8,8; las tres fichas del encabezado del aula miden 109 × 75 px; un clic real en «Confirmar temas» aplica los temas y cierra el panel; `#/actividad-nueva/mat` abierta sin la ventana previa funciona.
- **Sobre `?v=54`:** `node --check` de los 13 módulos; las cuatro hojas cargan con `v=54`; «Guardar sin publicar» y «Publicar nota» miden 206 × 50 px a 1024 y a 1440 px, y 165 × 50 px a 375 px; las dos opciones de «Nueva actividad» miden 340 × 174 px a 1024 px y no hay barra fija; las fichas del encabezado, 109 × 75 px. Recorrido automático siguiendo enlaces, 37 pantallas como docente y 21 como estudiante, a 375, 1024 y 1440 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, filas `.fila.sep` con borde ni errores. Entre `v=53` y `v=54` sólo cambió la regla que iguala esos dos botones. Los recorridos con clics de `v=49` a `v=53` no se repitieron sobre `v=54`.
- **Sobre el candidato final (`?v=56`):** `node --check` de los 13 módulos; en «Elegí los temas» las unidades se separan con espacio, sin raya, y «Confirmar temas» queda dentro de la pantalla a 1024 × 768 (de 660 a 702 px de 768); al armar la rúbrica en «Crear a mano», cada criterio es un bloque con fondo suave y sin borde; los dos botones del pie de la corrección miden 206 px a 1440 px. Recorrido automático siguiendo enlaces, 37 pantallas como docente y 21 como estudiante, a 375, 1024 y 1440 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, aviso «no está en tu rol», rayas en filas, unidades del panel ni criterios, ni errores. El recorrido sigue enlaces, así que no es la misma lista de pantallas que la de `v=50`. Entre `v=54` y `v=56` sólo cambiaron esos estilos de `css/flujos.css`. Las consignas de un cuestionario sin raya quedan por la regla de estilo; no se miraron en pantalla.

### Fallos y omisiones

- Corregidos en la ronda: a 375 px las opciones apiladas no medían lo mismo y los botones del pie quedaban desparejos (`v=51`, `v=52`).
- A 1024 px los dos botones del pie de la corrección medían 206 y 200 px; se igualaron con una grilla (`v=54`).
- **Incidente:** al subir la versión a `v=54`, un comando abrió `index.html` para escribir antes de leerlo y lo dejó vacío. La carpeta no está en Git, así que se reconstruyó desde el historial de la sesión (el contenido original más `?v=54` en las 4 hojas y los 13 módulos) y se verificó que carga. Es la segunda vez que pasa en este trabajo: los scripts de edición leen primero a una variable.
- La simetría se aplicó a lo que tocó esta ronda; no se auditó en las pantallas de rondas anteriores.
- No se probó teclado ni lector de pantalla. No se repitieron con clics los flujos que esta ronda no tocó.
- Las rayas que quedaban dentro de lo señalado se quitaron en `v=55` y `v=56`: entre unidades del panel de temas, entre criterios al armar la rúbrica, en la rúbrica resumida y entre consignas.
- **Rayas que siguen, a propósito:** el subrayado de las pestañas, la línea del encabezado y del pie de paneles y ventanas (separan lo fijo de lo que se desplaza), las filas de las tablas (estudiantes), y los separadores de listas largas (actividades, biblioteca, muro, notificaciones, agenda del día, «Antes de publicar»). No se tocaron porque cambian pantallas que esta ronda no revisó.

### Límites

- Los mismos de la sexta ronda. Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/aula/mat/plan`, «Crear actividad» y `#/corregir/tp1/e3`, y decida si las listas largas y las tablas también dejan las rayas, y si se revisa la simetría en las pantallas anteriores.

## Octava ronda · encabezado con textura, relacionar desde el plan y listas sin rayas (2026-12-05)

- **Pedido:** quitar también las rayas de listas largas y tablas y revisar la simetría en las pantallas anteriores; rehacer el encabezado del aula sin recortar la portada (si no entra a lo ancho, darle textura o partículas); y poder relacionar, desde un tema del plan, materiales de la biblioteca y actividades ya creadas, también de otras unidades.
- **Tarea:** TASK-010 del tablero (REQ-018).
- **Decisiones tomadas sin consultar (reversibles):**
  - Las portadas miden 640 × 427 px y el encabezado es mucho más ancho que alto: llenarlo exigía recortarlas. Se eligió la textura. La portada quedó entera, como una foto a la derecha, con la acción principal debajo.
  - El fondo es el color del aula, con texto oscuro o blanco según su luminosidad.
  - Un recurso conserva su tema de origen y suma relaciones en un campo aparte (`vinc`, claves «unidad-tema»). Lo de origen no se quita desde «Relacionar»: aparece marcado y fijo como «Ya es de este tema».
  - Las acciones del tema pasaron a dos pares iguales, uno por columna («Subir» y «Relacionar»; «Crear» y «Relacionar»).
  - Listas: sin raya, con espacio y fondo suave al pasar el mouse. Tablas, guía de cambios y plan de clase de Foxy: fondo suave en filas alternadas.

### Qué cambió

- `js/aula.js` y `css/pantallas.css`: encabezado nuevo (textura con semilla en el id del aula, portada entera, acción bajo la portada); tema abierto con dos pares de acciones; acción «Relacionar» con panel de búsqueda, confirmación y «Deshacer»; el material muestra «También en»; lectura de `vinc` en los materiales y actividades de cada tema, en los dos roles.
- `js/actividades.js`: una actividad publicada con temas de varias unidades guarda los de las otras unidades como relaciones (antes se perdían).
- `css/ui.css`, `css/pantallas.css`, `css/flujos.css`: sin líneas finas en listas, tablas, datos en pares, muro, notificaciones, guía de cambios, herramientas y carpeta de estudio.
- `README.md` y Guía de cambios (`js/varios.js`).

### Evidencia

Con un script que hace los clics en `http://localhost:4790`.

- **Sobre `?v=57`, a 1024 × 768:** la portada se dibuja a 204 × 139 px con marco, sin `object-fit` de recorte ni máscara; en el tema 2 de la unidad 3, los cuatro botones miden 133 × 33 px y están a la misma altura; relacionar un material de la unidad 1 deja el tema en la misma posición (356 px antes y después), el contador pasa de «Sin recursos todavía» a «1 material» y el foco vuelve al botón; el botón «Confirmar» queda entre 660 y 702 px de 768; relacionar una actividad publicada y un borrador deja «1 material · 2 actividades».
- **Sobre `?v=58`, a 1440 px:** la estudiante ve en ese tema el material y la actividad publicada, no el borrador, y no tiene botones de relacionar; quitar una relación muestra «1 relación quitada» y «Deshacer» la repone; el panel del material muestra «También en» con el tema; en el aula de Fotografía, sin biblioteca, el panel lo explica. Control automático de simetría (hermanos de igual clase en una misma fila, 37 + 21 pantallas, a 375, 1024 y 1440 px): sólo informó las dos columnas del Inicio, que son contenido distinto, y los tres campos de Ajustes del aula (nombre, grupo y año, este último más angosto a propósito).
- **Sobre `?v=59`, a 375 px:** los cuatro botones del tema miden 117 × 34 px; las tres fichas, 97 × 71 px; la portada, 96 × 66 px con su proporción; sin desborde.
- **Contraste del texto del encabezado (calculado):** 5,36 sobre el naranja de Matemática, 5,02 sobre el azul de Fotografía y 6,38 (texto blanco) sobre el verde de un aula nueva.
- **Sobre `?v=60`:** `node --check` de los 13 módulos; recorrido automático siguiendo enlaces, 37 pantallas como docente y 21 como estudiante, a 375, 1024 y 1440 px: sin desborde, pantallas vacías, imágenes rotas, textos rotos, aviso de rol equivocado ni errores, y ningún elemento visible con borde sólo arriba o abajo fuera de la lista permitida (pestañas, encabezado y pie de paneles y ventanas, grilla de horas de la agenda, buscador); la textura es idéntica entre dos dibujados. Entre `v=58` y `v=60` sólo cambiaron dos textos del panel vacío, el README y una fila de la Guía de cambios. Los clics de `v=57` a `v=59` no se repitieron sobre `v=60`.
- **Sobre `?v=61` y `?v=62`, a 1024 px y celular:** segundo control de simetría, más amplio: grupos de 2 a 4 botones u opciones hermanos en una misma fila, también en filas flexibles, con las ventanas de crear actividad, subir material, invitar, saldo y material abiertas, en las 37 + 21 pantallas. Todas las alturas coinciden. Diferencias de ancho encontradas y corregidas: los controles segmentados (Mes/Semana/Día, Todas/Sin leer, Entregas/Consultas) y los pares Anterior/Siguiente, Anterior/Saltar, Ahora no/Sumarme y Guardar cambios/Cambiar contraseña. El control de filas que se salen de su tarjeta, ventana o panel no encontró ninguna.
- **Sobre el candidato final (`?v=63`):** `node --check` de los 13 módulos; a 1440 px los cuatro botones del tema miden 140 × 33 px, los dos de «Entregas/Consultas» 124 × 34 px y los de la invitación 116 × 42 px; como estudiante, «Mi carpeta de estudio» entra en su botón de 204 px; al aceptar la invitación, el aula verde muestra texto blanco y formas oscuras; capturas miradas de notificaciones, biblioteca y Guía de cambios. Recorrido automático de 37 + 21 pantallas a 1024, 1440 px y celular (el panel informó 394 px de ancho, no 375): sin desborde, pantallas vacías, imágenes rotas, textos rotos, aviso de rol equivocado, errores ni bordes sólo arriba o abajo fuera de la lista permitida. Entre `v=60` y `v=63` cambiaron: la textura (un solo tono, opuesto al del texto, para que nunca le quite contraste), «Deshacer» de relacionar (revierte sólo esa acción), el filtro por unidad de la biblioteca (incluye lo relacionado) y los anchos iguales. Los clics de relacionar no se repitieron después de `v=58`; el nuevo «Deshacer» no se probó con clics.

### Fallos y omisiones

- Una actividad nueva publicada con temas de varias unidades (el cambio de `js/actividades.js`) no se probó con clics.
- El control de rayas recorre pantallas por enlace; de los paneles y ventanas sólo se miraron el de temas, el de relacionar y el del material.
- El control de simetría compara hermanos del mismo tipo en una misma fila; no reemplaza una revisión visual de cada pantalla. Se miraron capturas de Inicio, estudiantes, muro, plan, notificaciones, biblioteca y Guía de cambios.
- **Anchos distintos que quedaron, a propósito:** las pestañas y la barra de herramientas de Foxy (cada una mide según su texto); el pie de las ventanas, donde «Cancelar» o «Cerrar» es un botón de texto junto al principal; «Descargar / Ver completo / Retirar» del panel del material; «Historial / Nueva conversación»; los tres campos de Ajustes del aula (el año es más angosto); las dos columnas del Inicio; y, en celular, «Un archivo / Un apunte escrito», que no entra en dos mitades iguales.
- El contraste informado es sobre el color liso; las formas de la textura son del tono opuesto al texto, así que sólo lo aumentan.
- «Se usa en» del panel del material y los materiales que ve la estudiante dentro de un trabajo práctico siguen mirando sólo la unidad de origen.
- No se probó teclado ni lector de pantalla.
- La actividad no muestra en su propia pantalla con qué temas quedó relacionada; sí el material.

### Límites

- Los mismos de la sexta ronda. Sin commit ni push.

### Primer paso pendiente

Que el usuario revise `#/aula/mat/plan` (encabezado y «Relacionar» en un tema) y las listas de Inicio, biblioteca, muro y estudiantes.

## Novena ronda · chat común, herramientas en ventana y las mismas que el producto (2026-12-05)

- **Pedido:** que Foxy AI y la carpeta de estudio se parezcan (el centro es un chat con IA); herramientas en un botón «Herramientas» junto a Historial y Nueva conversación; cada herramienta se configura en una ventana emergente; el plan de clase suma duración, forma de trabajo y cómo explicar; mensaje de una línea y Foxy trabajando; resultados cómodos de leer; contexto rotulado con opción general; temas de la carpeta plegables; «Volver» en lugar de rutas; y las mismas herramientas del producto con su flujo simulado.
- **Tarea:** TASK-011 del tablero (REQ-019).
- **Relevamiento:** se leyó el código del producto (`apps/web/src/features/foxy/tools/foxy-tool-groups.ts`, `apps/web/src/features/study/tools/study-tool-catalog.ts` y los formularios), sin levantar la aplicación ni usar saldo de Gemini. Los nombres, grupos y campos salen de ahí; el aspecto real en pantalla no se miró.
- **Decisiones tomadas sin consultar (reversibles):**
  - Un solo archivo (`js/chat.js`) da la pantalla de chat, el motor de las ventanas y los resultados a Foxy AI y a la carpeta: por eso se parecen.
  - El contexto del docente se elige en una ventana («Contexto general» o un aula). Cambiarlo con una conversación empezada abre una nueva.
  - Los temas de la carpeta pasaron a un panel lateral que se abre desde «Temas» y se cierra; ya no ocupan una columna fija.
  - El plan de clase pide además modo de trabajo y qué incluir (actividades, formas de explicar, dinámica). El producto hoy no lo pregunta: es propuesta.
  - «Explicar» y «resumir» no están en el menú del producto: quedaron como sugerencias de mensaje.
  - «Crear una actividad» lleva a la pantalla de crear actividad con Foxy que ya existía, sin ventana propia: es la única de las 14 que no abre ventana. Cuando se llega desde Foxy AI, su botón dice «Volver a Foxy AI».
  - «Entender un tema» responde en texto dentro del chat, sin tarjeta.

### Qué cambió

- `js/chat.js` (nuevo): pantalla de chat común, menú «Herramientas», motor de ventanas, mensaje de una línea, pasos de Foxy a la vista y plegados al terminar, tarjeta de resultado con «Ver en grande», y los resultados (plan, rúbrica, quiz, apunte, esquema con «Ponete a prueba», imagen, práctica con informe).
- `js/foxy.js` (reescrito): contexto, las seis herramientas del docente y sus acciones (guardar, agendar, pasar a actividad, presentar).
- `js/estudio.js`: la carpeta usa la misma pantalla; ocho herramientas, panel de temas, materiales, historial y compartir. La lista de Mi estudio no cambió.
- `js/ui.js`: el menú admite grupos y descripción. `css/flujos.css`: estilos de la ronda y retiro de 32 reglas sin uso. `css/base.css`: retiro de la regla de ruta tipo directorio, que nadie usaba.
- `js/actividades.js`: «Volver a Foxy AI» cuando la actividad se empezó desde Foxy.
- `index.html` (carga `chat.js`), `README.md` y Guía de cambios (`js/varios.js`).

### Evidencia

Con un script que hace los clics en `http://localhost:4790`.

- **Sobre `?v=66` y `?v=67`, a 1024 × 768:** las seis herramientas del docente y las ocho del estudiante se abren desde «Herramientas»; la ventana no desplaza y el botón de confirmar queda a la vista; el mensaje propio mide 42 px de alto (una línea). Resultados con opciones no predeterminadas: plan de 60 min en grupos (momentos de 10, 20, 20 y 10) y de 40 min individual en contexto general con tema escrito (5, 15, 15 y 5); rúbrica oral de 5 criterios y 3 niveles con pesos que suman 100; quiz de 2 preguntas de desarrollo cuyos criterios no aparecen en la vista del estudiante; apunte en formato guía de lectura; esquema cuadro comparativo y causa-efecto con «Explorar», «Ponete a prueba», «Presentar» y «Ver en grande»; práctica de 10 preguntas con informe; repaso de 5 sesiones de 40 min, con rechazo de fechas inválidas. Las acciones del pie de cada resultado respondieron (aviso, ventana o navegación). Panel de temas, historial, materiales, menú y compartir de la carpeta abren y cierran.
- **Sobre `?v=67`, a 375 × 812, docente:** encabezado de 117 px, botones de 36 px, mensaje de 42 px, tarjetas de 337 px, sin desborde, en plan, quiz, rúbrica y esquema.
- **Sobre `?v=68`, a 375 × 812, estudiante:** carpeta sin desborde; práctica de 5 preguntas con mensaje de 42 px; ventana de práctica de 330 px con opciones de 287 px y botón a la vista; panel de temas a todo el ancho.
- **Sobre `?v=69`:** recorrido por hash de 22 pantallas como docente y 18 como estudiante, a 375 y 1440 px: sin desborde, sin pantallas vacías y sin errores. Todas las pantallas que no son del menú principal muestran «Volver a…» (o «Salir» al resolver un quiz); no queda ninguna ruta tipo directorio. A 1024 px: el menú toma el foco y se recorre con flechas; con el selector de temas abierto sobre la ventana del quiz, Escape cierra sólo el selector y el foco vuelve a la ventana; pedir otra herramienta mientras Foxy responde muestra «Foxy todavía está respondiendo» y no abre nada. Carpeta de Biología a 1440 px: encabezado de 79 px, columna de 900 px.
- **Sobre el candidato final (`?v=71`), a 1024 × 768:** `node --check` de los 14 módulos; pasada de las 14 herramientas con sus valores por defecto: 12 abren ventana sin desplazamiento y con el botón a la vista, dejan mensaje de 42 px, pasos plegados y, salvo «Entender un tema» (texto), una tarjeta cuyo inicio queda a la vista; «Crear una actividad» navega a `#/actividad-nueva/mat/foxy`; «Crear una imagen» no avanza sin descripción y avisa. Sin desborde ni errores.

### Fallos y omisiones

- Sobre `?v=70` y `?v=71` (cambios de README, Guía de cambios y retiro de una regla sin uso) no se repitió el recorrido en celular ni a 1440 px; sí la pasada de herramientas a 1024 px.
- «Crear una imagen» con descripción se probó sobre `?v=66`, no sobre el candidato final: el script final no logró escribir en el campo.
- La ruta de corrección (`#/corregir/…`) no entró en el recorrido de esta ronda; no se tocó.
- En celular la ventana de «Planificar una clase» y la de «Imágenes y esquemas» desplazan su contenido (el botón queda a la vista). El criterio de no desplazar se cumplió a 1024 × 768.
- En celular el encabezado de la carpeta mide 223 px (los botones ocupan dos filas) y deja 308 px de conversación.
- Las capturas salieron lavadas porque el panel del navegador estaba oculto; las medidas se tomaron por script. No hubo revisión visual fina de cada resultado.
- Teclado: se probó foco, flechas del menú y Escape. No se probó lector de pantalla ni el recorrido completo con Tab.
- La práctica no se recorrió pregunta por pregunta sobre el candidato final (sí sobre `?v=66`).

### Límites

- El contenido de los resultados es siempre el ejemplo de ecuaciones, también en la carpeta de Biología, en contexto general o con un tema escrito a mano. Lo que cambia con la configuración es la estructura (minutos, cantidad, tipo, niveles, formato).
- El relevamiento salió de leer el código del producto. No se abrió la aplicación ni se usó Gemini: el aspecto y los textos reales pueden diferir.
- Campos que la maqueta agrega y el producto no tiene: modo de trabajo y «qué incluir» en el plan de clase.
- Los demás límites de la sexta ronda siguen. Sin commit ni push: falta la aprobación del usuario.

### Primer paso pendiente

Que el usuario revise `#/foxy` (docente) y `#/carpeta/mat` (estudiante): abrir «Herramientas», configurar una y mirar el resultado.

## Décima ronda · hojas PDF con el formato FoxMind y esquemas interactivos (2026-12-06)

- **Pedido:** modelar cómo se ven los PDF que se descargan de FoxMind (plan de clase, apunte, esquema exportado), mejorar el estilo visual de los esquemas y hacerlos interactivos de verdad, y tener presente lo mismo en Mi estudio (preparar un apunte, conectar ideas).
- **Tarea:** TASK-012 del tablero (REQ-020).
- **Relevamiento:** el formato de documentos ya está decidido por el usuario en `docs/product/foxy-estudio-herramientas-propuesta.md` (sección 6 y D7: Nunito y Literata) y tiene un prototipo en `design/documentos-foxmind/`, que se usó sólo como referencia. El modelo del producto se leyó en `src/core/domain/documents/foxmind-document.ts` (bloques) y `src/core/domain/foxy/visual.ts` (tipos de esquema, nodos con explicación, ejemplo y fuente). No se abrió la aplicación.


### Decisiones tomadas en línea

- Se aplicó el formato de documentos ya aprobado (propuesta de herramientas, sección 6 y D7) sin rediseñarlo. El acento por familia y el modo «prieto» del paginador son detalles propios de la maqueta.
- La hoja se arma leyendo la tarjeta que está en pantalla. Por eso un apunte editado o un plan configurado llegan al papel sin un segundo modelo de datos.
- «PDF» abre una vista previa antes de bajar nada. «Imprimir» usa la impresión real del navegador; «Descargar PDF» sigue siendo un aviso.
- En papel el esquema va en su forma completa (sin modos ni estados) y lo que en pantalla se lee al tocar pasa a una leyenda numerada.
- En celular el mapa, la línea de tiempo y el cuadro conservan su forma y se desplazan dentro de su recuadro; árbol, proceso y causa se apilan.

### Qué cambió

- `js/esquemas.js` (nuevo): seis tipos con dibujo, datos e interacción propios; modos Explorar y Ponete a prueba; versión estática numerada y leyenda para el papel.
- `js/docs.js` (nuevo): conversión de tarjeta a documento, hoja A4, paginador que no parte bloques ni deja un título solo, vista previa, impresión, muestrario `#/documentos` y hoja suelta `#/hoja/<id>`.
- `css/docs.css` (nuevo): Literata, estilos de esquemas, de la hoja, de la vista previa y de impresión.
- `js/chat.js`: «PDF» abre la vista previa; el apunte suma bajada, «Tu ruta» y notas de glosario; el quiz guarda sus preguntas para la hoja. Se quitó el código viejo de esquemas.
- `js/foxy.js`, `js/estudio.js`: contexto del documento (materia y quién lo preparó) y trece muestras. `js/shell.js`: botón «Documentos PDF» en la barra de la maqueta. `js/varios.js`: grupo «Documentos y esquemas» en la guía.
- `css/flujos.css`: sin las reglas viejas de esquemas. `index.html`: 5 hojas de estilo y 16 módulos. `assets/`: Literata (con su licencia OFL) y el trazo del zorro, copiados del repositorio.
- `README.md`: recorridos, decisiones, límites y estructura.

### Evidencia

Todo en el navegador integrado contra `http://localhost:4790`, por script y con capturas miradas. La versión figura en cada renglón.

- `?v=84`, 1280 × 800: las 13 hojas de muestra paginan sin bloques cortados ni cuerpo desbordado. Hojas: plan 2, rúbrica 1, quiz 3, apunte 1, material por secciones 2, guía de lectura 1, ficha 1, mapa 2, árbol 2, proceso 1, línea de tiempo 1, cuadro 1, causa 2. Sin errores de consola. La guía muestra el grupo nuevo con 5 filas. `node --check` de los 16 módulos: sin errores.
- `?v=84`: en los seis tipos, el primer nodo es un botón que recibe foco y al activarlo abre el detalle; «Ponete a prueba» muestra entre 3 y 5 huecos según el tipo.
- `?v=79` a `?v=81`, capturas miradas a tamaño real de: plan (hoja 1), apunte (hoja 1), quiz (hojas 1 y 3), rúbrica, ficha y los seis esquemas en papel; y del mapa y la causa en pantalla.
- `?v=80`, interacción propia de cada tipo: el mapa atenúa lo no vecino (3 resaltados, 13 atenuados) y la relación abre su explicación; el árbol pasa de 2 a 0 a 6 hojas al cerrar una rama y «Abrir todo»; el proceso pasa de «Paso 1 de 4» a «Paso 2 de 4» con 2 pasos por venir; la línea de tiempo llega a «Hito 2 de 5»; el cuadro marca 3 filas distintas y 1 igual, y al elegir una columna resalta 4 celdas; la causa resalta 1 cadena y atenúa 10 piezas.
- `?v=80`, recorrido real en Foxy AI (docente): esquema de mapa generado desde «Imágenes y esquemas»; «Ponete a prueba» corrige («Acertaste 1 de 5» con respuestas al azar) y «Otra ronda» lo reinicia; «Ver en grande» y «Presentar» siguen siendo interactivos (Presentar agranda la letra a 17 px); «PDF» abre 2 hojas con 6 nodos numerados y 13 renglones de leyenda.
- `?v=81`, Foxy AI (docente): plan configurado en 60 minutos y en grupos → la hoja dice «Duración 60 minutos» y «Trabajo En grupos» (2 hojas). Apunte editado a mano → el texto editado está en la hoja, con 3 notas al margen. Rúbrica: 1 hoja con encabezado y 4 criterios. Quiz: 2 hojas, 3 preguntas y 3 respuestas en hoja aparte.
- `?v=81`, carpeta de Matemática (estudiante): apunte 1 hoja, mapa 2 hojas, plan de repaso 1 hoja con 4 sesiones, ejercicios 3 hojas. Firmadas «De Marina Demo».
- `?v=81`, impresión real: Edge sin ventana con `--print-to-pdf` sobre `#/hoja/plan`, `#/hoja/apunte-apunte` y `#/hoja/esquema-mapa` → PDF de 2, 1 y 2 páginas, tamaño 595 × 842 puntos (A4). El texto extraído de plan y mapa no contiene nada de la interfaz de la maqueta.
- `?v=81` a `?v=82`, 375 × 812: los seis esquemas sin desborde de la página (mapa, línea de tiempo y cuadro se desplazan dentro de su recuadro: 267, 367 y 167 px); la vista previa del PDF escala la hoja a 306 px y entra entera.
- `?v=83`: recorrido de regresión sin errores ni desborde horizontal a 1024 × 768 (18 rutas de docente y 13 de estudiante) y a 1440 × 900 (6 rutas). En el tamaño «celular» el panel midió 515 px de ancho en esta corrida, no 375: 14 rutas sin desborde.
- La impresión se ejerció por la ruta `#/hoja/<id>`. El botón «Imprimir» de la vista previa usa el mismo mecanismo (`window.print()` sobre las mismas hojas) y no se accionó: abre un diálogo del sistema.

Segunda pasada, tras la revisión independiente (candidato final `?v=86`):

- `?v=85`, Foxy AI (docente), los otros cinco tipos generados desde «Imágenes y esquemas»: en árbol, proceso, línea de tiempo, cuadro y causa, «Ponete a prueba» corrige («Acertaste n de N» con respuestas al azar), «Otra ronda» vacía los huecos, «Ver en grande» abre el detalle al tocar un nodo y «Presentar» también, con letra de 17 px. Capturas miradas en la tarjeta del chat: cuadro con «Resaltar diferencias», árbol, proceso en el paso 2 y línea de tiempo en el hito 1.
- `?v=86`: capturas miradas del mapa con el título largo (los rótulos ya no tocan el nodo central) y del apunte en la tarjeta de Foxy (bajada, «Tu ruta», Literata en peso 400).
- `?v=86`, teclado con teclas reales: desde «Explorar», tres Tab llegan a una relación del mapa, Enter la abre y el foco queda en ella; con el foco en el dibujo, flecha derecha dos veces lleva el proceso a «Paso 3 de 4»; en la línea de tiempo, tres a la derecha y una a la izquierda dejan «Hito 2 de 5».
- `?v=86`, prueba rápida de lo que tocó `chat.js`: quiz → «Preparar en Actividades» llega a «Crear con Foxy» con «Volver a Foxy AI»; en la carpeta, «Practicar» abre su ventana con la pregunta 1 de 5 y sus opciones; el apunte se sigue pudiendo editar (probado en `?v=81`).
- `?v=86`, 375 × 812 comprobado por `innerWidth`: 14 rutas de estudiante y 13 de docente sin desborde ni errores; árbol angosto con el conector fuera del texto (captura mirada); apunte en una columna (captura mirada); botones de la vista previa de 138 × 41 px los dos.
- `?v=86`: 19 rutas de docente a 1024 × 768 (incluye `#/actividad/tp1` y `#/corregir/tp1/e3`) y 6 a 1440 × 900, sin desborde ni errores.
- Cierre: `taskboard.py check odd/tasks/foxmind-rediseno-maqueta.md --current` → «OK: 12 tareas válidas»; `npm run docs:check` → 264 archivos y 1383 enlaces, 0 problemas; `node --check` de los 16 módulos sin errores.
- `?v=86`: las muestras de plan, rúbrica y quiz salen firmadas por la docente también cuando el rol activo es estudiante. Al salir de `#/hoja/…` la zona de impresión queda vacía (2 hojas → 0).

### Fallos y omisiones

- La primera versión de la hoja mostraba el texto corrido en negrita (peso heredado), dejaba la «Fuente» sola en una segunda hoja y apilaba el árbol, el proceso y la causa como en celular. Se corrigió en `?v=77` a `?v=79`. La causa tenía 1 bloque cortado en `?v=76`; quedó en 0.
- En el mapa, el título largo del centro tapaba los rótulos de las relaciones; se corrieron hacia el nodo de afuera (`?v=81`) y se miró en pantalla en `?v=86`. En papel, con las letras «d» y «e» delante, no se volvió a mirar.
- Los PDF impresos no se miraron como imagen (no hay visor en este entorno): se comprobó cantidad de páginas, tamaño y texto. Los colores de fondo en la impresión quedan sin ver.
- Los botones de la vista previa en celular medían distinto (115 y 157 px); se igualaron en `?v=83` y miden 138 px los dos en `?v=86`.
- La primera comprobación de teclado (`?v=84`) no probaba nada: usaba clics y una lista vacía. Se rehízo con teclas reales en `?v=86`. Lector de pantalla, sin probar.
- La zona de impresión quedaba cargada al salir de una hoja suelta, así que imprimir otra pantalla habría sacado la última hoja; se vacía al cambiar de ruta (`?v=85`).
- En el cuadro, las marcas «Acá se distinguen» pisaban el borde de la fila de arriba; se separaron las filas (`?v=86`) y no se volvió a capturar.
- El primer barrido «celular» corrió a 515 px porque el panel no había tomado el tamaño; se repitió a 375 px en `?v=86`.
- La regresión de TASK-001 y TASK-003 a TASK-011 fue un barrido de carga, errores y desborde por ruta más la prueba rápida de quiz, práctica y apunte. No se repitieron los recorridos funcionales completos de las rondas anteriores.
- En la práctica se abrió la primera pregunta y se eligió una opción; no se llegó a la devolución ni al final.
- El material por secciones, la guía de lectura y las hojas 2 de plan, apunte y esquemas se comprobaron por medidas, sin captura mirada.

### Límites

- «Descargar PDF» no guarda un archivo. El número de documento es de adorno y cambia en cada vista.
- El contenido de los esquemas es siempre el ejemplo de ecuaciones (la línea de tiempo, la historia del álgebra), en cualquier aula o carpeta.
- El estudiante no tiene «Presentar». «Practicar» y «Preparar una evaluación» no tienen hoja. El muestrario no incluye plan de repaso ni ejercicios.
- La hoja de ejercicios del estudiante lleva renglón de nombre y fecha, igual que el quiz del docente.
- El formato es una maqueta en HTML: el producto genera sus PDF con otro mecanismo y puede diferir en cortes de hoja y tipografía.
- Sin commit ni push: falta la aprobación del usuario.

### Primer paso pendiente

Que el usuario revise `#/documentos` (las trece hojas) y un esquema desde `#/foxy` → Herramientas → «Imágenes y esquemas».

## Publicación (2026-12-07)

- **Autorización:** el usuario aprobó la maqueta y pidió commitear y dejar todo en main para que otro agente tenga acceso. Quedó asentada en AGENTS.md. No incluye despliegue ni cambios en apps/.
- **Alcance:** `design/foxmind-rediseno/` (70 archivos, 2,2 MB; unas 3.800 líneas de autoría entre HTML, CSS y JS, y el resto son tipografías e imágenes de marca copiadas del repositorio), la entrada del servidor local en `.claude/launch.json`, este registro, el tablero y las notas en `docs/design/README.md`, `docs/engineering/ai/README.md` y AGENTS.md.
- **Corte:** supera el presupuesto de 400 líneas y no se divide: es un prototipo de diseño nuevo, sin código de producto, y sus módulos sólo funcionan juntos.
- **Estado:** el resultado comprobado del push figura en el mensaje de cierre de la sesión; este registro no afirma un hash propio.
