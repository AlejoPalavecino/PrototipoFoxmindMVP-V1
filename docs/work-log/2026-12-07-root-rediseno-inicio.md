# 2026-12-07 · Inicio con el rediseño

- **Alcance autorizado:** corte 4 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, corte 4» el 2026-12-07. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Un explorador de sólo lectura relevó los datos de Mi estudio para el módulo nuevo; su informe se usa en la parte 4b.
- **Tablero:** [odd/tasks/rediseno-inicio.md](../../odd/tasks/rediseno-inicio.md).
- **Decisiones del usuario (2026-12-07):**
  - IN-2: se muestra «Devoluciones nuevas» en Inicio del estudiante y se actualiza la especificación.
  - IN-3: «Seguí donde dejaste» entra en este corte, con un módulo `study` nuevo en `/home`.
  - La tarjeta del pendiente no muestra la cantidad de archivos del borrador.
  - «Seguí donde dejaste» dice cuántas preguntas practicó, sin aciertos (D2: «nunca como nota»), y propone el tema de la sugerencia de Foxy (D2), el mismo que se ve dentro de la carpeta.
- **Por las reglas del mapa, sin volver a preguntar:** semáforo de tres niveles (IN-1), selector que confirma el aula (IN-4), orden de Entregas y Consultas, muestra de aulas con enlace al catálogo y mini agenda compartida por los dos roles.
- **Partes:** 4a Inicio como pantalla propia con el menú nuevo; 4b módulo de estudio en `/home`, sin pantalla; 4c Inicio docente; 4d Inicio estudiante y retiro de lo que quede sin uso.

## Parte 4a · Inicio como pantalla propia

Rama `claude/rediseno-inicio-pantalla`, apilada sobre la 3c. Tarea TASK-001.

### Qué se hizo

- `apps/web/src/screens/home-screen.tsx`: Inicio deja de pasar por `ClassroomsScreen` y `ClassroomsApp`. Arma la sesión, los clientes (aulas, agenda, Inicio y acompañamiento) y el menú nuevo (`ArmazonRediseno`). El contenido es el Inicio vigente, dentro del tema anterior (`#foxmind-product.fm3d-theme` y las clases de la colección), hasta las partes de cada rol.
- Lo que antes resolvía la colección en el lugar ahora navega:
  - crear aula hace el `POST /drafts` desde Inicio y lleva a Mis aulas con ese borrador abierto;
  - unirse con código lleva a Mis aulas con el ingreso abierto;
  - ver actividades lleva al aula con la pestaña de actividades;
  - los destinos de `/home` usan `classroomHomeHref`, como antes; responder una actividad concede la respuesta antes de navegar; un evento privado lleva a Agenda.
- `apps/web/src/application/navigation/pedido-coleccion.ts`: el pedido viaja en memoria, atado a la cuenta y al destino, y Mis aulas lo usa sólo para su primer dibujo (`requestedIntent`). No se agregó ningún parámetro a la dirección: recargar Mis aulas no crea otro borrador y la lista de destinos seguros no cambia.
- `useClassroomEnrollment` acepta abrir el ingreso desde el comienzo.
- `/inicio` pasa a `MIGRADAS`. `home-screen.tsx` deja de ser el puente a la colección y pasa a ser la pantalla de Inicio, con el nombre que exige `tests/academic-features.test.mjs`.
- La rama `home` de `ClassroomsApp` queda sin ruta. Cinco pruebas la montan directamente; se reescriben y se retira en la parte 4d.
- Pruebas: `tests/rediseno-inicio.test.mjs` (8), registrada en el inventario y en la ruta `fast`.

- **Borde de los controles (decisión del usuario: corregirlo en esta parte).** Con Docker arriba, `entry-glass-browser` mostró que el borde del campo de correo del corte 2 tenía 1,87:1 sobre blanco. `--fmr-linea-fuerte` pasa de `#CDBBA5` (el de la maqueta) a `#8F7A62`: 4,10 sobre blanco, 3,81 sobre crema, 3,51 sobre hundido y 3,21 sobre hundido 2. `tests/rediseno-foundation.test.mjs` lo exige; falló antes del cambio. El error queda en la tabla de errores de la maqueta del mapa.
- Pruebas de navegador adaptadas al menú nuevo en `/inicio`, sin quitar comprobaciones:
  - `tests/entry-glass-browser-helpers.mjs` reconoce los dos menús mientras conviven: la barra lateral, el diálogo «Menú» del celular y el enlace a Mi perfil;
  - `p9-home-integration` y `p9-home-recovery-integration` llegan a Notificaciones por el ítem del menú y abren el diálogo «Menú» en el celular;
  - `brujula-browser` busca en la paleta (un combobox) el destino «Mi perfil», que reemplaza a «Configuración» entre los destinos;
  - `entry-glass-browser` mide también la barra del rediseño;
  - `rediseno-access` cuenta `/notificaciones` e `/inicio` entre las rutas migradas.
- La galería espera a que el aviso del saldo se mude adentro del menú del celular antes de contarlo: con la máquina cargada fallaba de a ratos.

### Verificación

- `tests/rediseno-inicio.test.mjs`: 0 de 8 antes de implementar; 8 de 8 después.
- Pruebas del rediseño y de marca: 81 de 81. Galería en navegador: 123 de 123.
- Suite rápida: 3514 pasan, 0 fallan.
- ESLint con `react-hooks` sobre lo tocado, límites de arquitectura y de propiedad, tipos de los archivos tocados y `docs:check`: sin observaciones.
- Grupo `owned-browser` completo, archivo por archivo, con API, base y correo propios y proveedores sintéticos: 44 de 46 en la primera corrida. Pasan, entre otras, `login-inicio-integration`, `p9-home-integration`, `p9-home-recovery-integration`, `brujula-browser`, `p6-mobile-navigation` y `p7-notifications-integration`. Con esto queda verificado también el menú de la 3c en `/notificaciones`, que no se había podido correr.
- Las dos que fallaron se volvieron a correr:
  - `entry-glass-browser` pasa 7 de 7 con el borde corregido;
  - `p9-service-recovery-integration` falla igual sobre `main` (`e93df133`), con el mismo tiempo agotado esperando `/auth/csrf` mientras la base está pausada. No viene de este corte; queda anotada abajo.

### Fallos y omisiones

- `p9-service-recovery-integration` falla en esta máquina también sobre `main`. Pausa la base mientras se responde un cuestionario dentro del aula, que usa el menú anterior y este corte no toca. No se investigó la causa.
- No se recorrió `/inicio` a mano en la app real: `local:up` usa Gemini real. Las pruebas de navegador con sesión real cubren el recorrido.
- Sólo Chromium, sin lector de pantalla.

### Límites

Implementado y verificado localmente; no integrado ni desplegado.

Publicada como [pull request #48](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/pull/48), sobre la 3c.

## Parte 4b · Módulo de estudio en `/home`

Rama `claude/rediseno-inicio-estudio`, apilada sobre la 4a. Tarea TASK-002. No cambia ninguna pantalla: «Seguí donde dejaste» se dibuja en la 4d.

### Qué se hizo

- El contrato de Inicio suma el módulo `study` y el destino `study-folder`. Es aditivo, como `drafts` y `submitted`: una respuesta sin el módulo lo lee como no aplicable. La fila no tiene aula y su validación rechaza campos de más (aciertos, puntajes, respuestas o un aula), un tema sugerido que no sea «Te está costando» o «Para repasar» y un destino que no sea la misma carpeta. Los demás módulos rechazan el destino de carpeta.
- `apps/api/src/modules/study/domain/resume.ts` proyecta la carpeta. Toma la cantidad de preguntas de la última práctica terminada y el tema de `studySuggestedTopic(studyTopicMap(...))`, con las mismas prácticas que usa la ficha compartida (D5). No sale ninguna respuesta, puntaje ni consigna.
- `apps/api/src/modules/study/application/home-resume.ts` hace una sola consulta fija. Elige la carpeta propia y activa con la práctica terminada más reciente; sin prácticas, la que cambió último. Lee sólo los campos y las prácticas, y cuenta las carpetas activas. Está en la capa de aplicación del módulo, como los fragmentos SQL de Aulas, porque las reglas de límites no dejan publicar infraestructura.
- El puerto de lectura de Inicio pregunta el rol de la cuenta: el docente recibe `not-applicable` sin leer carpetas. El estudiante lo recibe aunque no tenga aulas, porque Mi estudio no depende de ellas. Corre dentro del mismo punto de guardado que los otros módulos, así que una falla queda en el módulo.
- La API y el proxy de la web aceptan `/home/modules/study`, sin orden ni páginas.
- En la web, `HomeRowModule` separa los módulos de aula de `study`, y los dos lugares que abren destinos de Inicio llevan `study-folder` a `/carpetas-de-estudio/{id}`.
- Tres pruebas fijaban la lista de módulos y se actualizaron sin quitar comprobaciones: `foxmind-3d-service`, y `foxmind-3d-client` y `foxmind-3d-contracts`, que ahora esperan `study` como no aplicable en una respuesta anterior.
- Pruebas nuevas: `tests/home-study-module.test.mjs` (9, ruta `fast`) y `tests/home-study-module-database.test.mjs` (1, `owned-db`).
- Documentación: sección «Módulo de estudio» en la [guía de Inicio](../engineering/home/README.md). La especificación funcional se actualiza en la 4d, cuando el bloque se vea.

### Verificación

- `tests/home-study-module.test.mjs`: falló antes de implementar porque `studyResumeItem` no existía; 9 de 9 después.
- `tests/home-study-module-database.test.mjs` se escribió después de implementar y pasó de entrada, así que no tuvo rojo propio. Cubre la carpeta más reciente, la ajena, la borrada, la archivada, el borrador, el docente con carpetas y el estudiante sin carpetas ni aulas.
- Pruebas con base de Inicio, más `sql-prepare-database` sobre las consultas nuevas: 17 de 17.
- Pruebas rápidas que tocan Inicio, una por una: todas en verde tras actualizar las dos listas.
- La primera corrida de la suite rápida se cortó en `complexity-guard`: la validación de filas (`row`) llegó a 38 con las ramas nuevas, sobre el tope de 30. No se subió el tope ni se agregó a la línea base. La fila de estudio se despacha antes de `row` y el destino de carpeta se rechaza en una función aparte.
- `lint:boundaries` (ESLint, límites, interpolación SQL y propiedad del frontend), tipos completos de la web y de la API, y `docs:check`: sin observaciones.

### Límites

Implementado y verificado localmente; no integrado ni desplegado. Sin pantalla, así que no hay recorrido de navegador en esta parte.

Publicada como [pull request #49](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/pull/49), sobre la 4a.

## Parte 4c.1 · Piezas del Inicio docente

Rama `claude/rediseno-inicio-docente-piezas`, apilada sobre la 4b. Tarea TASK-003.

La 4c pasaba de las 400 líneas, y `p9-home-integration` mide la geometría del Inicio docente anterior. Se parte en tres, como el corte 3: piezas con su galería (4c.1), semáforo y «Hoy» (4c.2) y el montaje en `/inicio` con las pruebas de navegador adaptadas (4c.3). Partir la pantalla montada en mitades dejaría una página con dos temas que no puede pasar los tres anchos. El tablero suma TASK-005 y TASK-006.

### Qué se hizo

- `apps/web/src/features/home/inicio/banda-docente.ts` arma el texto de la banda sólo con el contrato de Inicio:
  - cuántas entregas esperan devolución (`totals.needsReview`, o el total del módulo);
  - el grupo, sólo si todas las entregas visibles son de la misma aula y no hay más páginas;
  - la fecha de la más antigua y la clase de hoy (categoría `CLASS`, que empieza hoy en la zona de la cuenta);
  - «Estás al día» sólo con Entregas listo y vacío; con Entregas en error o sin total, un texto neutro sin cero y sin «Corregir entregas».
  Primera vez, sólo aulas archivadas y docente sin aulas propias tienen su banda. «Crear actividad» se ofrece sólo con aulas propias; si no, «Crear aula».
- Piezas en la misma carpeta:
  - `InicioBanda`: escena de la maqueta, Foxy decorativo, acciones como botones y Foxy AI como enlace;
  - `PorAcompanar`: las pestañas del rediseño con contador o «—», entregas agrupadas por actividad con «Revisar {estudiante}» hacia el intento, consultas, vacíos y reintento por módulo, sin control de orden;
  - `TusAulas`: hasta tres aulas activas con avance del plan, estudiantes si se conocen y «Ver todas».
  Todavía no se montan en `/inicio`: el Inicio vigente no cambia.
- Diferencias con la maqueta por las reglas vigentes:
  - «Tus aulas» es una muestra de tres, no la lista entera;
  - «Crear actividad» no salta a la primera aula: avisa a la pantalla, que en la 4c.3 abre el selector que confirma el aula;
  - cada entrega tiene su botón, porque la vista previa abre el intento correspondiente.
- `inicio-docente-1200.webp` se copió sin cambios de la maqueta a `apps/web/public/rediseno/` y se registró en `rediseñoEscenas`. La prueba compara los dos archivos byte por byte.
- Estilos en `apps/web/src/features/home/styles/rediseno/inicio.css`, cargado desde `product.css` y sujeto a las reglas de la capa. Las filas se separan con espacio, sin rayas.
- Dos ajustes salieron de mirar la galería:
  - la barra de pestañas compartida no toma ancho de su contenido (`contain: inline-size`) y en la cabecera quedaba casi en cero;
  - a 375 px el borde de la escena cortaba el texto de la banda, así que en el celular la escena ocupa sólo la franja de abajo.
- Galería: `tests/helpers/rediseno/inicio-galeria.tsx`, copiada como `/inicio` por el arnés, con los estados normal, error, «al día» y primera vez.

### Verificación

- `tests/rediseno-inicio-docente.test.mjs`: 0 de 9 antes de implementar, porque las piezas no existían; 9 de 9 después. Está registrada en el inventario y en la ruta `fast`.
- `tests/rediseno-foundation.test.mjs` y `tests/rediseno-access.test.mjs`: 23 de 23. La primera corrida falló porque la hoja nueva apagaba el contorno de foco; se quitó esa regla.
- Galería en navegador (`node tests/helpers/rediseno/verificar.mjs`): 154 de 154. Las de Inicio cubren:
  - a 375, 1024 y 1440 px: sin desborde, Foxy sin tapar texto ni acciones, pestañas con su ancho dentro de la tarjeta;
  - a 375 px: columnas apiladas y escena debajo de las acciones;
  - teclado: Enter en las acciones, flechas entre pestañas y aro de foco visible;
  - destinos de cada fila;
  - Entregas caído: sin «al día», contador «—» y reintento por módulo;
  - primera vez.
- `lint:boundaries` (ESLint, límites, interpolación SQL y propiedad del frontend), tipos de la web, `complexity-guard` y `docs:check`: sin observaciones.

### Límites

Implementado y verificado localmente, sólo en la galería. Las piezas todavía no están en `/inicio`, así que no hay recorrido con sesión real hasta la 4c.3. Sólo Chromium, sin lector de pantalla.

## Parte 4c.2: semáforo y «Hoy»

Rama `claude/rediseno-inicio-docente-semaforo`, apilada sobre la 4c.1. TASK-005.

### Qué se hizo

- `apps/web/src/features/teacher-support/SemaforoDocente.tsx`: el semáforo con el diseño nuevo.
  - Barra con tres niveles (alta, media y baja) y su leyenda. «Sin evidencia» no aparece: se consulta en Estudiantes, como fija la especificación.
  - Filtro de aula con el desplegable del rediseño; cambia totales, barra y lista.
  - Muestra de tres filas, «Ver todos» y «Cargar más» por páginas, sin repetir inscripciones.
  - «Ver ficha» entrega la inscripción a quien monta el semáforo (`renderFicha`), con cerrar y volver a leer. En la 4c.3 la pantalla pasa ahí el diálogo de ficha vigente.
  - Estados: carga, vacío, error con reintento y acceso retirado («Este seguimiento ya no está disponible», con «Actualizar»).
  - Vive en `teacher-support`, la funcionalidad dueña, y no en `home`: la regla de límites no deja que una funcionalidad importe otra. Es el mismo arreglo que el widget vigente, que compone la pantalla.
- `apps/web/src/features/home/inicio/InicioHoy.tsx`: «Hoy», compartido por los dos roles.
  - Tira de cinco días con enlace a cada día de la agenda, el de hoy marcado y un punto en los días con eventos.
  - Eventos del día con horario, tipo, duración, hora de fin y color; cada uno abre su destino.
  - «Ver agenda» y «Crear evento». Un error nunca se muestra como día vacío; la sesión vencida avisa a la pantalla.
- Los dos componentes deducen la carga de la lectura guardada para el pedido actual, en vez de poner «cargando» dentro del efecto, como pide la regla `react-hooks/set-state-in-effect`.
- Estilos en `inicio.css`. A 375 px el texto de las filas del semáforo quedaba de una letra por renglón; ahora el texto toma su propio ancho y la etiqueta y el botón bajan.
- Galería: el semáforo y la agenda falsos, con fecha fija en un viernes.

### Verificación

- `tests/rediseno-inicio-docente.test.mjs`: los cinco casos nuevos fallaban antes de implementar porque las piezas no existían; 14 de 14 después.
- `tests/rediseno-foundation.test.mjs` y `tests/rediseno-access.test.mjs`: 23 de 23.
- Galería (`node tests/helpers/rediseno/verificar.mjs`): 168 de 168. Las nuevas cubren:
  - a 375, 1024 y 1440 px: tres segmentos, cinco días con el viernes marcado, filas dentro de su tarjeta y texto legible;
  - teclado: filtro de aula, «Ver ficha» con Enter, Escape que cierra y devuelve el foco;
  - destino de un evento;
  - error: avisos del semáforo y de la agenda, nunca «No tenés nada agendado».
- `lint:boundaries`, tipos de la web, `complexity-guard` y `docs:check`: sin observaciones. La primera corrida del lint marcó el cambio de estado dentro del efecto y la dependencia entre funcionalidades; los dos se corrigieron.
- Suite `fast`: 3537 pasan, 0 fallan.

### Tamaño

Unas 430 líneas de autoría, la mitad pruebas y galería. Separar semáforo y «Hoy» daría dos cortes que tocan la misma galería y la misma hoja.

### Límites

Implementado y verificado localmente, sólo en la galería. Nada se monta todavía en `/inicio`. Sólo Chromium, sin lector de pantalla.

## Parte 4c.3: montaje del Inicio docente en `/inicio`

Rama `claude/rediseno-inicio-docente-montaje`, apilada sobre la 4c.2. TASK-006.

### Qué se hizo

- `apps/web/src/features/home/inicio/InicioDocente.tsx` arma el Inicio docente con las piezas de la 4c.1 y la 4c.2.
  - Lee el contrato de Inicio con el mismo `useHome` del Inicio anterior: el mismo orden, los mismos reintentos por módulo y la misma lectura al volver a la pestaña.
  - Carga: saludo y esqueleto. Error global: «No pudimos cargar tu inicio.» con «Reintentar», sin banda; un error nunca se presenta como «al día».
  - Banda: «Corregir entregas» abre la primera entrega; «Crear actividad» abre el selector que confirma el aula (IN-4), que al elegir abre la actividad en esa aula; «Crear aula» y «Ver mis aulas» siguen yendo a Mis aulas.
  - Primera vez y sólo aulas archivadas: banda (con «Cómo sigue» la primera vez) y nada más, sin columnas vacías.
- `apps/web/src/screens/home-screen.tsx`: el docente ve `InicioDocente` dentro del menú nuevo; el estudiante conserva el Inicio anterior hasta la 4d.
  - El semáforo lo compone la pantalla, porque es de `teacher-support`. «Ver ficha» abre la ficha vigente (`TeacherSupportDialog`).
  - La ficha y el selector de aula conservan el tema anterior hasta su propio corte; la pantalla los envuelve con ese tema.
  - «Tus aulas» muestra los estudiantes de cada aula con el `studentCount` que ya trae la lista de aulas, sin pedidos nuevos.
  - `TeacherSupportWidget` sale de Inicio; Mis aulas lo sigue usando.
- `inicio.css`: saludo de la carga y 44 px de superficie táctil para los enlaces de cabecera y pie («Ver todos», «Ver agenda», «Ver todas»). La segunda salió de `teacher-support-flow`, que mide esa superficie.
- Pruebas de navegador adaptadas al Inicio docente nuevo, sin quitar comprobaciones:
  - `p9-home-integration`: aulas como enlaces del rediseño, consultas en la pestaña «Consultas», error global del rediseño y, para el docente, una medición propia de la banda en 320, 375 y 1280 px (sin desborde, Foxy entero dentro de la banda y sin tapar texto ni acciones, texto dentro de la banda). El estudiante conserva la medición anterior.
  - `login-inicio-integration`: un docente sin aulas ve «Te damos la bienvenida, Files».
  - `brujula-complete-browser`: la entrega se abre desde su grupo por actividad.
  - `entry-glass-browser`: el aula del docente se busca por su nombre dentro del enlace.
  - `teacher-support-flow`: el filtro de aula es el desplegable del rediseño (lista de opciones, no diálogo).
  - `p9-home-recovery-integration`: el diagnóstico atribuye las alertas del Inicio nuevo.

### Verificación

- `tests/rediseno-inicio-docente.test.mjs` y `tests/rediseno-inicio.test.mjs`: los tres casos nuevos fallaban antes de implementar; 16 de 16 y 9 de 9 después.
- Pruebas de navegador con API, base, correo y proveedores sintéticos propios, una por una:
  - `p9-home-integration` 13 de 13, `p9-home-recovery-integration` 6 de 6, `login-inicio-integration` 6 de 6, `brujula-browser` 1 de 1, `brujula-complete-browser` 1 de 1, `entry-glass-browser` 7 de 7, `teacher-support-flow` 6 de 6 y `teacher-support-sharing-flow` 6 de 6;
  - la primera corrida de `teacher-support-flow` falló porque «Ver todos» medía menos de 44 px; tras el ajuste de la hoja se repitieron `teacher-support-flow`, `p9-home-integration` y `entry-glass-browser`.
- Galería: 168 de 168 tras el ajuste de la hoja. Capa del rediseño: 23 de 23.
- `lint:boundaries`, tipos de la web, `complexity-guard` y `docs:check`: sin observaciones. El lint marcó primero que la pantalla importaba la entrada interna de `home/inicio`; ahora usa la entrada pública de `home`.
- Suite `fast`: 3540 pasan, 0 fallan.

### Límites

Implementado y verificado localmente con sesión real y proveedores sintéticos. Sólo Chromium, sin lector de pantalla. La ficha y el selector de aula siguen con el tema anterior. No se corrió el grupo `owned-browser` completo, sólo las pruebas que tocan `/inicio` del docente.

## Parte 4d.1: piezas del Inicio del estudiante

Rama `claude/rediseno-inicio-estudiante`, apilada sobre la 4c.3. TASK-004.

La 4d se parte en tres, como la 4c:

- 4d.1: las piezas y su galería.
- 4d.2: el montaje en `/inicio` con las pruebas de navegador del estudiante (TASK-007).
- 4d.3: el retiro del Inicio anterior que quede sin uso (TASK-008). Antes hay que decidir con el usuario qué pasa con las pruebas que hoy lo usan.

### Qué se hizo

- `banda-estudiante.ts` arma la banda del estudiante, igual que la del docente, sólo con el contrato de Inicio.
  - **Hay pendientes:** cuenta lo abierto y nombra lo que cierra primero, con día y hora. «Seguir con…» abre la actividad para responder; si el plazo cerró, «Consultar la actividad».
  - **No queda nada:** «Estás al día» aparece sólo si los pendientes llegaron y vinieron vacíos. Si fallaron o no traen el total, la banda queda con un texto neutro.
  - **Primera vez:** ofrece «Ingresar con un código» y «Crear una carpeta de estudio», con los tres pasos. Con invitaciones, o con aulas sólo archivadas, lleva a Mis aulas.
  - Usa la escena del estudiante de la maqueta (`inicio-estudiante-1200.webp`, sin cambios). Las acciones con destino propio son enlaces.
- `LoQueTenesAbierto.tsx` lista los pendientes en el orden que da la API.
  - Cada uno muestra fecha, aula y estado: «Todavía no subiste tu archivo», «Borrador guardado, falta entregar», «Reentrega habilitada», «Plazo cerrado» o «Vencida · se recibe fuera de plazo».
  - Los cuestionarios muestran su avance en una barra accesible.
  - El botón dice Empezar, Continuar o Consultar.
  - Nunca muestra cuántos archivos tiene el borrador.
  - «Ver actividades del aula» sigue llevando al listado.
- `DevolucionesNuevas.tsx` (IN-2) muestra la nota publicada y si hay devolución escrita. Si no hay devoluciones, no aparece.
- `SeguiDondeDejaste.tsx` (IN-3) lee el módulo `study` de la 4b.
  - Dice cuántas preguntas practicó, nunca cuántas acertó (D2): la maqueta dice «acertaste 3» y rige la regla vigente.
  - Muestra el tema que sugiere Foxy; sin carpetas, invita a crear una.
- Cada tarjeta caída ofrece «Reintentar» con su propio mensaje, nunca un vacío.
- `inicio.css`:
  - bloque de fecha (el más cercano en naranja);
  - nota, tarjeta de estudio y botones de 44 px;
  - a 375 px el botón de cada pendiente baja alineado con el texto.
  - Separación con espacio, sin rayas.
- Galería `/inicio-estudiante` con los estados normal, al día, error y primera vez.

### Verificación

- `tests/rediseno-inicio-estudiante.test.mjs`: 0 de 8 antes de implementar (RED); 8 de 8 después. Las pruebas del Inicio docente siguen 16 de 16 y 9 de 9.
- Galería: 198 de 198. Las 30 nuevas cubren:
  - 375, 1024 y 1440 px sin desborde, con Foxy sin tapar texto y botones de 44 px;
  - teclado en la banda;
  - destinos, «al día», error con reintento por tarjeta y primera vez.
  - La primera corrida falló por la comprobación, no por la pantalla: esperaba «jueves» y el 4 de diciembre de 2026 es viernes. También mostró que Intl escribe «viernes, 4 de diciembre», y la banda quita esa coma.
- Las capturas mostraron un hueco en los botones: el ícono `play` no existe en el catálogo. Se quitó; en la maqueta esos botones no llevan ícono.
- `lint:boundaries` marcó dos líneas de más de 200 caracteres, que se partieron. Después: sin observaciones. Tipos de la web, `complexity-guard`, `docs:check` y el ruteo de la suite: sin observaciones.
- Suite `fast`: 3548 pasan, 0 fallan.
- La banda y la hoja son compartidas con el docente. Se repitieron con sesión real y proveedores sintéticos `p9-home-integration` (13 de 13) y `login-inicio-integration` (6 de 6).

### Tamaño

Unas 540 líneas. Más de la mitad son la prueba unitaria y la galería; el código de producto ronda las 220. Separar las pruebas de lo que prueban rompería la verificación.

### Límites

Las piezas están implementadas y verificadas en la galería, sin sesión ni API. Sólo se probó en Chromium, sin lector de pantalla.

El estudiante todavía ve el Inicio anterior. La especificación cambia con el montaje (4d.2), porque describe el comportamiento vigente: hoy dice «sin bloques adicionales en Inicio».

## Parte 4d.2: montaje del Inicio del estudiante en `/inicio`

Rama `claude/rediseno-inicio-estudiante-montaje`, apilada sobre la 4d.1. TASK-007.

### Qué se hizo

- `apps/web/src/features/home/inicio/InicioEstudiante.tsx` arma el Inicio del estudiante con las piezas de la 4d.1. Lee el contrato con el mismo `useHome` que el docente.
  - **Carga:** saludo y esqueleto.
  - **Error global:** «No pudimos cargar tu inicio.» con «Reintentar», sin banda.
  - **Columnas:** a la izquierda, lo abierto, las devoluciones y Mi estudio; a la derecha, «Hoy» y «Tus aulas», las mismas piezas del docente (mini agenda compartida).
  - **Acciones de la banda:**
    - «Seguir» abre la actividad para responder;
    - «Ingresar con un código» abre el ingreso en Mis aulas, con el pedido de una sola vez;
    - «Ver invitaciones» y «Ver mis aulas» llevan a Mis aulas.
  - «Ver actividades del aula» abre las del primer aula activa del estudiante y, sin aula, va a Mis aulas, como el Inicio anterior.
  - **Sin aulas activas:** sólo la banda, y «Seguí donde dejaste» si tiene carpetas.
- `apps/web/src/screens/home-screen.tsx`:
  - los dos roles usan el Inicio del rediseño;
  - la lista de aulas se pide sólo para el docente, que la usa para contar estudiantes;
  - mientras se comprueba la sesión se conserva el envoltorio anterior.
- `docs/foxmind-v1-functional-spec.md`: Inicio del estudiante muestra los pendientes por cierre sin la cantidad de archivos, las devoluciones nuevas (IN-2) y dónde dejó su estudio (IN-3), con las preguntas practicadas y nunca los aciertos.
- Pruebas adaptadas al Inicio del estudiante nuevo.
  - `rediseno-inicio` y `home-study-module` buscan `InicioEstudiante` en vez del Inicio anterior.
  - `p9-home-integration`:
    - los dos roles usan los selectores del rediseño;
    - la bienvenida del estudiante sin aulas se acepta como saludo;
    - «Ingresar con un código» abre el ingreso.
    - La medición del estudiante en 320, 375 y 1280 px es ahora la misma de la banda del docente: sin desborde, Foxy entero dentro de la banda, texto y acciones sin tapar y dentro de la banda, con el texto esperado del escenario. Reemplaza la medición del encabezado anterior, que ya no existe (unas 90 líneas).
  - `p9-home-recovery-integration`: tarjetas y error global del rediseño.
  - `brujula-browser`: después de «Ver actividades del aula» se espera «Lo que tenés abierto».
  - `brujula-complete-browser`: el pendiente se empieza desde su fila con «Empezar: título».
  - `entry-glass-browser`: el aula del estudiante se busca por su nombre en negrita.
  - `teacher-support-flow`: antes de comprobar que el estudiante no ve el semáforo, se espera su Inicio nuevo, así la comprobación no pasa sin que la pantalla haya cargado.

### Verificación

- `tests/rediseno-inicio-estudiante.test.mjs`: los tres casos del montaje fallaban antes de implementar; después, 11 de 11. `rediseno-inicio` 9 de 9, `rediseno-inicio-docente` 16 de 16, `home-study-module` 9 de 9.
- Suite `fast`: 3551 pasan, 0 fallan.
- `lint:boundaries`, tipos de la web, `complexity-guard` y `docs:check`: sin observaciones.
- Pruebas de navegador con API, base, correo y proveedores sintéticos propios, una por una. Sin cambios después de la primera corrida:
  - `brujula-browser` 1 de 1, `brujula-complete-browser` 1 de 1;
  - `entry-glass-browser` 7 de 7;
  - `teacher-support-flow` 6 de 6, `teacher-support-sharing-flow` 6 de 6;
  - `login-inicio-integration` 6 de 6.
- `p9-home-integration`: la primera corrida falló porque quedó una búsqueda de título sobre la tarjeta nueva. Corregida, 13 de 13.
- `p9-home-recovery-integration`: la primera corrida falló en `/profile`, en el ayudante del menú anterior: a 1280 px el cajón abierto a 375 px se cerró solo antes del clic. `/profile` no cambia en este corte. Repetida sin cambios en el código ni en la prueba, 6 de 6. Se registra como inestabilidad del ayudante del menú anterior, no de Inicio.

### Límites

Implementado y verificado localmente con sesión real y proveedores sintéticos. Sólo se probó en Chromium, sin lector de pantalla. No se corrió el grupo `owned-browser` completo, sólo las pruebas que entran a `/inicio`.

El Inicio anterior (`features/home/dashboard`) queda sin ruta. Lo siguen usando `home-reference-dashboard`, `brujula-home-complete`, `foxmind-3d-client-lifecycle` y otras pruebas de componente; su retiro es TASK-008.

## Parte 4d.3a: reglas del Inicio anterior cubiertas en las piezas nuevas

El usuario autorizó el retiro del Inicio anterior («Sí, la 4d.3»). Rama `claude/rediseno-inicio-retiro-reglas`, apilada sobre la 4d.2. TASK-008.

### Cómo se partió el retiro

Antes de borrar se hicieron dos relevamientos de sólo lectura.

- **Qué afirma cada prueba que toca el Inicio anterior:** unos 25 archivos. Cada prueba se clasificó en una de tres clases:
  - una regla que sigue vigente;
  - sólo el diseño viejo;
  - algo ajeno que sobrevive.
- **Qué selectores de sus hojas siguen en uso:**
  - 7 hojas se borran enteras;
  - `teacher-home.css` conserva el selector de aula;
  - `home-warm-navigation.css` conserva la navegación `.fm-home-navigation`, que es global;
  - `.entry-home` sigue vivo en el envoltorio anterior de Inicio y en las hojas de carpetas.

El retiro tiene unas 1100 líneas de componentes, unas 1000 de CSS y unos 25 archivos de prueba, así que se parte en tres:

- **4d.3a (esta parte):** cubrir en las piezas nuevas cada regla que sólo probaba el Inicio anterior.
- **4d.3b (TASK-009):** borrar los componentes y adaptar las pruebas.
- **4d.3c (TASK-010):** borrar los estilos, con capturas de las pantallas vivas antes y después.

### Qué se hizo

La mayoría de las reglas ya tenía prueba en el rediseño. Quedaban cinco huecos, y ahora cada uno tiene la suya:

- `TusAulas`: el clic con Ctrl, Cmd, Shift, Alt o la rueda queda en manos del navegador; un plan sin temas no dibuja barra ni porcentaje.
- `bandaEstudiante`: en ocho escenarios nunca ofrece acciones de docente.
- `InicioEstudiante`: «Ver actividades del aula» no abre un aula archivada ni una de docente; va a Mis aulas.
- `InicioEstudiante`: un `FORBIDDEN` al reintentar un módulo borra todo y deja el error global, sin la banda ni los módulos anteriores.
- Pantalla: la lista de aulas del docente se pide una vez, con GET, y se cancela al salir de Inicio.

### Verificación

- El comportamiento ya existía, así que las pruebas nuevas pasan de entrada. No son RED/GREEN, sino pruebas que fijan lo vigente.
- Para comprobar que detectan una regresión, se rompió a propósito cada regla, de a una, y se restauró el archivo:
  - el clic modificado que se intercepta;
  - el avance calculado sin temas;
  - el filtro de aulas archivadas;
  - `FORBIDDEN` fuera de los errores fatales del reintento;
  - una acción `foxy` en la banda del estudiante;
  - la cancelación quitada.
  - Las seis roturas hicieron fallar su prueba.
- Resultados:
  - `rediseno-inicio` 10 de 10, `rediseno-inicio-docente` 17 de 17, `rediseno-inicio-estudiante` 14 de 14;
  - suite `fast`: 3556 pasan, 0 fallan;
  - `lint:boundaries`, tipos de la web, `complexity-guard` y `docs:check`: sin observaciones.

### Límites

Sólo cambian pruebas; el código de producto no se toca.

## Parte 4d.3b: retiro de los componentes del Inicio anterior

Rama `claude/rediseno-inicio-retiro-componentes`, apilada sobre la 4d.3a. TASK-009.

### Dos reglas que faltaban

Al revisar las pruebas que fallaban aparecieron dos reglas vigentes sin prueba en el rediseño. Se cubrieron antes de borrar las viejas:

- **Semáforo:** la respuesta tardía de un aula que ya se dejó no pisa la lista actual. Antes la probaba el widget viejo de acompañamiento.
- **Inicio del estudiante:** una respuesta de `/home` de otra cuenta se rechaza y no dibuja banda ni módulos. Antes la probaba `Home`.

Cada una se comprobó rompiendo su regla: el chequeo de cancelación en `SemaforoDocente` y el de cuenta en `use-home`. Las dos pruebas fallaron y los archivos se restauraron.

### Qué se borró

- **Componentes:**
  - `Home.tsx`, `HomeClassCards`, `HomeCover`, `HomeFocus`, `HomeMiniagenda` y `HomeShortcuts`;
  - `HomeModule`, `HomeModulePanel`, `HomePriorities`, `HomeRow` y `HomeWorkList`;
  - `model/home-expedition.ts` y `TeacherSupportWidget`, que el semáforo reemplazó.
- **Funciones de modelo sin uso:** de `home-presentation.ts` quedan `homeGreetingDate`, `homeCalendarWeek`, `homeAgendaTime` y `homeEventDuration`; de `home-labels.ts` queda `homeTime`.
- **Rama `home` de Mis aulas:**
  - `ClassroomsApp` deja de tener `initialPresentation`, `homeClient` y la presentación `home`;
  - ir a Inicio desde Mis aulas navega a `/inicio`;
  - `ClassroomsScreen` sólo atiende `/mis-aulas`.
- **Se conservan:** `use-home.ts`, `HomeRoomPicker`, `home-daily-agenda.ts` y `home-queue.ts`, que usa el Inicio nuevo.
- **Registros que se achican:** la línea base de tamaño (`shrinkFrontendSizeBaseline`), dos supresiones de ESLint de archivos borrados, el inventario de la suite y las listas de CI.
- **Guía de Inicio:** `docs/engineering/home/README.md` describía el Inicio viejo y enlazaba `Home.tsx`; ahora describe las piezas nuevas.
- **Sin tocar:** `docs/verification/frontend-cohesion-moves.json` y los registros y manifiestos anteriores, porque son historia.

### Qué pasó con cada prueba

- **Archivos retirados enteros:** sólo medían el diseño o el modelo viejos.
  - `brujula-home-complete` y `home-by-role`;
  - `home-reference-summary` y `home-refinement-copy`, que probaban funciones borradas;
  - `foxmind-3d-flows-loading`, `expedition-home` y `home-parity-navigation`.
- **Recortados a lo que sigue vivo:**
  - `home-reference-dashboard` queda con la prueba de borradores privados dentro del aula;
  - `home-miniagenda-reference` queda con `homeAgendaTime`;
  - `home-polish-presentation` queda con el saludo según la zona.
- **Retiradas por estar cubiertas en el rediseño:**
  - el `D9` de `foxmind-3d-client-lifecycle`: el error global ya se prueba en el rediseño;
  - el estudiante de `entry-glass-client` y la sidebar de `brujula-fidelity-navigation`: cubiertos en la 4d.3a;
  - las acciones por rol de `folder-platform`: cubiertas por las bandas;
  - la de `p9-home-client`: cubierta por la banda «sólo aulas archivadas».
- **Retiradas porque la pieza ya no existe:**
  - `workspace-disclosure` (recursos de `Home`);
  - `teacher-home-polish`: las herramientas docentes de `HomeShortcuts` y la paginación de `HomeModulePanel`. Inicio ya no tiene esas acciones ni ese listado; crear actividad con selector está cubierto. `home-queue-complete` sigue probando la cola completa.
  - `brand-banners` (el Foxy del saludo viejo);
  - `teacher-support-ui` (el widget).
- **Adaptadas:**
  - `classroom-creation-four-steps` queda con la vuelta desde Mis aulas;
  - `foxy-navigation` deja de pasar `initialPresentation`.

### Verificación

- Pruebas de componente afectadas: 18 archivos pasan completos, entre ellos:
  - `rediseno-inicio-docente` 18/18 y `rediseno-inicio-estudiante` 15/15;
  - `classroom-creation-four-steps` 14/14 y `teacher-home-polish` 8/8;
  - `foxy-navigation` 4/4.
- Tipos de la web, `lint:boundaries` (límites y tamaño), `complexity-guard` y `docs:check`: sin observaciones.
- Suite `fast`: 3492 pasan, 0 fallan. Antes eran 3556: se retiraron las pruebas viejas y se sumaron dos.
- Navegador, con la API y la web compiladas: `p9-home-integration` 13, `p9-home-recovery-integration` 6, `brujula-browser` 1, `brujula-complete-browser` 1, `entry-glass-browser` 7, `teacher-support-flow` 6, `login-inicio-integration` 6, `brujula-responsive-browser` 1 y `p5-integration` 13. Todas pasan y ninguna falla.

### Tamaño

49 archivos: 62 líneas agregadas y 3093 borradas. Casi todo es retiro.

## Parte 4d.3c: retiro de los estilos del Inicio anterior

Rama `claude/rediseno-inicio-retiro-estilos`, apilada sobre la 4d.3b. TASK-010.

### Criterio

Sólo se borra una regla cuyo selector exige una clase que ya no emite ningún componente. Un selector así no puede coincidir con nada, así que quitarlo no cambia ninguna pantalla.

- El analizador lee todos los `.ts`, `.tsx`, `.js` y `.mjs` de `apps/`, sin contar pruebas, y junta las clases que aparecen.
- Las clases armadas con plantilla (`fm-home-room-dialog--${tono}`) cuentan como vivas por su prefijo.
- Lo que está dentro de `:not()`, `:is()`, `:where()` o `:has()` no se exige. Es el caso dudoso, y en ese caso se conserva la regla.
- En las hojas compartidas sólo se quitaron selectores cuya clase faltante es del Inicio anterior (contiene `home`). Los otros selectores muertos de la app (unos 3000) quedan fuera de este corte.

### Qué se borró

- **Hojas sin ninguna regla viva:** `expedition-home`, `home-reference`, `home-warm`, `home-warm-widgets`, `parity-home`, `sky-home` y `workspace-home`, con sus `@import` en `product.css` y `workspace.css`.
- **Hojas que se conservan recortadas:**
  - `teacher-home.css` queda sólo con el diálogo del selector de aula, que sigue en uso;
  - `home-warm-navigation.css` pierde 3 reglas y conserva la navegación `.fm-home-navigation` y el envoltorio `.entry-home`;
  - `home-reference-shell.css` queda entera, porque todas sus reglas siguen vivas.
- **Reglas sueltas en 11 hojas compartidas:** 381 selectores, en `brujula`, `brujula-fidelity`, `brujula-parity`, `academic`, `warm-polish`, `workspace-desk`, `folders-academic`, `education-flows`, `parity-catalog-fidelity`, `brand-banners` y `brujula-controls`.
- **Imágenes:** las cuatro `brand/banners/inicio-*` quedaron sin uso; el Inicio nuevo usa las de `/rediseno/`.
- **Pruebas:** `brand-banners` ahora comprueba que esas imágenes no existan y ya no exige las escenas del Inicio viejo; `brand-foundation` deja de leer `parity-home.css`.

### Verificación

- **Capturas:** 72, antes y después, con `brujula-responsive-browser`. Recorre los dos roles, Mis aulas, Agenda, Perfil, Ajustes, Notificaciones, Foxy AI y cada sección del aula en varios anchos.
  - 39 son idénticas píxel a píxel.
  - Las otras 33 también cambian entre dos corridas del mismo código. Son pantallas capturadas mientras cargaban o en medio de un fundido, y fechas y horas generadas.
  - Sólo dos cambiaron entre antes y después y no entre las dos de después. Vistas una al lado de la otra, el contenido visible es igual; cambia hasta dónde había cargado la página.
  - Las capturas, solas, no alcanzaban para afirmarlo.
- **Coincidencias en el navegador:** una prueba temporal, que no entra al repositorio, cargó la app real.
  - Abrió 80 vistas: los dos roles, `/inicio`, las pantallas de arriba y las secciones del aula, en varios anchos.
  - En cada una contó los elementos que coinciden con los 1011 selectores retirados. El resultado fue 0 en todas.
- **Suites y comprobaciones:**
  - suite `fast`: 3492 pasan, 0 fallan;
  - navegador: `p9-home-integration` 13, `teacher-support-flow` 6, `entry-glass-browser` 7 y `brujula-responsive-browser` 1, todas en verde;
  - galería del rediseño: 198 de 198;
  - `brand-banners` 7 de 7 y `brand-foundation` 9 de 9;
  - `lint:boundaries` y `docs:check`: sin observaciones.

### Límites

- La comprobación de coincidencias no abrió los diálogos que el Inicio nuevo monta con el tema anterior: el selector de aula y la ficha de acompañamiento. Sus reglas (`.fm-home-room-*`, `.entry-home`) se conservaron, porque siguen vivas.
- Los selectores muertos ajenos al Inicio anterior quedan como deuda.

### Tamaño

28 archivos: 16 líneas agregadas y 1488 borradas.

## Primer paso pendiente

El corte 4 (Inicio) quedó completo en PR apilados, de #48 a la 4d.3c. Sigue la revisión y la integración de esos PR por parte del usuario. El corte 5 necesita su propia autorización.
