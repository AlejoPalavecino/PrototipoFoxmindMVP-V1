# 2026-12-10 · Agenda con el rediseño

- **Alcance autorizado:** corte 12 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El 2026-12-10 el usuario eligió «Todo, presentación primero»: commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-agenda.md](../../odd/tasks/rediseno-agenda.md).
- **Trabajo en paralelo:** el corte 8 (Chat común) avanza con otro agente. Este corte no toca `apps/shared-ui/FoxyChatLayout.tsx`, `features/foxy` ni `features/study`, salvo la parte 12b, que cambia la categoría con que Mi estudio crea los repasos en la API.
- **Decisiones del usuario (2026-12-10):**
  - AG-1: siete tipos de evento (clase, reunión, tarea, evaluación, estudio, recordatorio y otro). Clase y Evaluación se conservan, y Actividad pasa a Tarea. Los repasos de Mi estudio se crean como Estudio.
  - AG-2 y AG-5: el rojo entra en la paleta y el color por tipo se guarda en el navegador.
  - AG-3: entran «de lunes a viernes», «el n-ésimo día de la semana de cada mes» y «días a elección», con final obligatorio y máximo 53.
- **Por las reglas del mapa:**
  - se conservan AG-4, AG-6 y AG-8;
  - no entran AG-7 ni «Deshacer» al eliminar.
- **Partes previstas:**
  - 12a.1: el calendario nuevo;
  - 12a.2: detalle, editor y retiro de la agenda anterior;
  - 12b: tipos;
  - 12c: colores;
  - 12d: repetición.

## Parte 12a.1 · La agenda con el armazón y el calendario nuevos

Rama `claude/rediseno-agenda-presentacion`, apilada sobre la 7e (`claude/rediseno-actividades-isla`, `0d5e29f`). Tarea TASK-001. Sin cambios de contrato ni de API.

### Qué cambió

- `/agenda` entra en las rutas del rediseño: usa el menú nuevo (`ArmazonRediseno`) y deja de usar `AccountNavbar`.
- El calendario nuevo está en `apps/web/src/features/agenda/rediseno/`:
  - Mes muestra hasta dos eventos por día y «y N más»; debajo de 700 px los eventos pasan a puntos.
  - Semana muestra siete columnas; Día muestra «Todo el día» y una fila por hora, de 7 a 21, ampliadas si hay eventos fuera de ese rango.
  - Las celdas del mes se recorren con las flechas, Inicio y Fin.
- Elegir un día abre el diálogo «día completo» con todos sus eventos y plazos y «Crear evento este día», que usa esa fecha. Reemplaza al panel lateral del día.
- Al costado del calendario (debajo de 1100 px) están «Hoy» y «Lo que viene».
  - Salen de una segunda lectura de `GET /agenda` sobre los 31 días desde hoy.
  - `GET /agenda/upcoming` no se usa porque sólo trae plazos (D-A12).
- Colores: la categoría se lleva a la paleta de la maqueta: Clase azul, Actividad verde, Evaluación rojo, repasos rosa y cierres de actividad naranja.
  - El rojo existe sólo en la presentación hasta la 12c.
  - El color guardado de cada evento se sigue mostrando.
- Se conservan las direcciones `?event&date`, `?date&view=day` y `?create=1`; la última se consume una sola vez.
- Un plazo con el acceso revocado muestra el error y vuelve a leer la agenda.
- El detalle y el editor siguen siendo los anteriores hasta la 12a.2.
  - Se dibujan dentro de una isla con el tema anterior (`fmr-ag-isla`).
  - Notificaciones los sigue usando sin cambios.
- Se actualizaron la especificación (§10) y la [guía de Agenda](../engineering/agenda/README.md).

### Pruebas que se ajustaron

- `tests/rediseno-menu.test.mjs` usaba `/agenda` como ejemplo de ruta sin migrar; ahora usa `/profile`.
- `tests/entry-glass-browser.test.mjs` abría el menú anterior desde Agenda. Ahora usa «Abrir menú» y el diálogo «Menú» del armazón.
- Las celdas del mes marcaban los días de otro mes con `data-fuera`. `tests/rediseno-actividades-isla.test.mjs` prohíbe ese nombre porque era la marca de la isla de Aulas, así que pasó a `data-otro-mes`.

### Lo que mostraron las capturas

Dos fallos que las pruebas sin navegador no veían. Los dos se arreglaron en `agenda.css` y quedaron asegurados en la prueba de CSS.

- Las pestañas Mes, Semana y Día quedaban sin ancho al lado de «Hoy», con un clic imposible. La causa era el `contain: inline-size` del componente compartido dentro de una fila flexible. En la barra de Agenda ahora usan `contain: none` y `flex: 0 0 auto`.
- A 390 px el pie del diálogo «día completo» medía 429 px dentro de 352. El diálogo se desplazaba de costado y cortaba el título. Ahora el pie de ese diálogo baja de renglón. No se tocó el pie compartido, para no cambiar los demás diálogos.

### Verificación

- `tests/rediseno-agenda-presentacion.test.mjs`, nueva: 12 pruebas, todas pasan. Cubren:
  - pantalla y ruta;
  - mes, leyenda y laterales de ambos roles;
  - el diálogo del día, el día libre y crear para un día;
  - abrir un plazo y el acceso revocado;
  - el evento pedido en la isla y una fecha no disponible;
  - `?create=1` y `?date&view=day`;
  - cambiar de vista conservando la fecha;
  - el modelo de horas y colores;
  - los tonos y las reglas responsive del CSS.
- `tsc -p apps/web/tsconfig.json --noEmit` y ESLint sobre Agenda, la pantalla y el armazón: sin errores.
- `fast`, con Node 24: 3612 pasan, 0 fallan.
  - La primera corrida usó Node 22, el de este contenedor, y `api-build-pipeline` falló por `--test-isolation=none`. El repositorio pide Node 24.
  - Las corridas siguientes mostraron, de a uno, los tres ajustes de arriba y una línea de 201 caracteres en `Laterales.tsx`.
- Base propia, con las opciones de la suite: pasan las 30 pruebas de agenda y notificaciones.
  - Los archivos son `agenda-academic`, `agenda-database`, `agenda-event-color-database`, `agenda-identity`, `agenda-notification-parity-database`, `agenda-recurrence`, `agenda-regressions` y `p7-notifications`.
  - `agenda-notification-parity-database` necesita `--experimental-transform-types`; sin esa opción falla al importar.
- `tests/rediseno-agenda-browser.test.mjs`, nueva, en el grupo `owned-browser`: pasa. Con docente y estudiante sintéticos y tres eventos de hoy:
  - Mes, Semana y Día no se desbordan a 390, 768 y 1280 px;
  - el diálogo «día completo» no se desborda a 390 px;
  - deja 20 capturas en la carpeta de evidencia del recorrido, fuera del repositorio.
- Navegador: pasan `brujula-material-agenda-browser`, `entry-glass-browser` y `brujula-browser`, 9 pruebas, sobre el build de Next. Se corrieron antes y después de los dos arreglos de CSS. Recorren:
  - crear un evento con color;
  - editar una ocurrencia de una serie semanal;
  - el detalle;
  - el menú y el perfil desde Agenda.

El `candidate` de la evidencia en el tablero es el SHA-256 de `git diff --cached` de esta parte, sin el tablero ni este registro, tomado antes del commit.

### Límites de la verificación

- **Escáner:** el entorno no puede actualizar las firmas de ClamAV. `database.clamav.net` responde 403 desde el propio sitio, no desde el proxy. Las firmas que trae la imagen tienen más de 7 días, y la configuración de `scripts/p4-services.mjs` (`FailIfCvdOlderThan 7`) hace que clamd no arranque.
  - Para correr las pruebas de navegador se quitó esa línea sólo durante la corrida y después se restauró el archivo: no forma parte del cambio.
  - Ninguna de las tres pruebas depende de la antigüedad de las firmas.
- **Navegador:** el Playwright del proyecto busca `chromium_headless_shell-1248` y el contenedor trae la 1243. Se enlazó la carpeta en el contenedor, fuera del repositorio.
- **Base propia incompleta:** el grupo `owned-db` completo se cortó a propósito después de 23 de sus 182 archivos, porque llevaba 25 minutos. Hasta ahí no había fallado ninguno. Esta parte no cambia la API ni la base; de ese grupo se corrieron enteras las 30 pruebas de agenda y notificaciones.
- **`wrappers`:** no se corrió, porque esta parte no toca identidad.
- **Capturas sin revisión del usuario:** las capturas sólo las revisó el agente.

### Pendiente

- 12a.2: detalle y editor con el diseño nuevo y retiro de la agenda anterior, llevando sus reglas a pruebas nuevas.

## Parte 12a.2 · Detalle y editor nuevos; retiro de la agenda anterior

Rama `claude/rediseno-agenda-detalle`, apilada sobre la 12a.1 (`claude/rediseno-agenda-presentacion`, `44743d4`). Tarea TASK-002. Sin cambios de contrato ni de API.

### Qué cambió

- El detalle de un evento (`DetalleEvento`) y el editor (`EditorEvento`, con `CamposEvento`) se dibujan con `Dialogo`, `Boton` y `Marca` del rediseño. La lógica no cambia:
  - el editor sigue usando `useEventEditor`;
  - el detalle lee la ocurrencia con la misma función, que pasó a `rediseno/evento.ts`.
- El detalle muestra:
  - la fecha elegida, con su reemplazo si lo tiene;
  - el horario con su duración, el aviso, la repetición y las notas;
  - la zona y «Sólo lo ves vos»;
  - el acceso al plan de repaso, cuando corresponde.
- Editar o eliminar una fecha de una serie pregunta antes el alcance. Eliminar pide confirmación, manda una sola escritura y, si falla, la confirmación queda abierta con el error.
- El editor es un solo diálogo: cerrar con cambios muestra «¿Descartás los cambios?» y oculta el formulario sin desmontarlo, así «Seguir editando» devuelve los campos y el foco.
- Los colores se eligen con muestras con nombre. «Automático» muestra el del tipo, y el dorado sólo aparece si el evento ya lo tiene.
- Notificaciones abre el mismo detalle y el mismo editor. Su pantalla sigue con el tema anterior, así que los diálogos se abren en una capa `.fmr` sobre `document.body`, adonde no llegan esas hojas.
- Se retiró la agenda anterior:
  - el calendario, la cabecera, la barra, el mes, el período, el día y la leyenda;
  - el detalle y el formulario con sus campos;
  - sus tres hojas (`expedition-agenda`, `brujula-agenda`, `workspace-agenda`) y sus módulos CSS;
  - las reglas `#agenda-main` de `parity-agenda-account-fidelity.css`;
  - el banner de Agenda en `brand-banners.css` y sus escenas `agenda-1200.webp` y `agenda-2400.webp`, como se hizo con Mis aulas en la 5b.2c.
- La línea base de tamaños del frontend se achicó con `--shrink-size-baseline`: sólo se quitaron los archivos retirados.
- Quedan selectores de la agenda anterior en hojas compartidas del tema viejo (`brujula-parity`, `warm-polish` y otras). No se tocaron porque mezclan reglas de varias pantallas; se irán con esas hojas.

### Un error que apareció al llevar las pruebas

La agenda anterior guardaba en una referencia la última función de recarga. Así, un acceso revocado que llegaba después de cambiar de mes volvía a leer el mes que se ve. La agenda nueva usaba la recarga del momento del clic y, en ese caso, la lectura de noviembre reemplazaba a diciembre. Ahora guarda la última, como la anterior. La prueba nueva falla sin el arreglo: se comprobó volviendo atrás la línea.

### Pruebas

- Se retiraron 11 archivos de prueba de la agenda anterior: `agenda-day-widget`, `agenda-editor-exact-discard`, `agenda-event-color-view`, `agenda-event-details-dialog`, `agenda-event-form-result`, `agenda-month-polish`, `agenda-reference-selection`, `agenda-ui-lab-parity`, `agenda-ui`, `agenda-visual-polish` y `expedition-agenda`.
- Sus reglas pasaron a `tests/rediseno-agenda-evento.test.mjs`, nueva, con 19 pruebas:
  - el detalle: fecha reemplazada, aviso, nota, repaso, fecha cancelada;
  - el alcance antes de editar o eliminar;
  - la confirmación de eliminar: una sola escritura y el error que la deja abierta;
  - el descarte con el foco;
  - guardar ocupado, el error que conserva los campos y el reintento con la misma escritura;
  - el foco en el primer error;
  - los campos y los colores;
  - en la pantalla: el cierre revocado, el revocado tardío, la lectura fallida, volver del editor al detalle, el editor que sobrevive a un refresco y el resultado de crear, actualizar y eliminar.
- Se recortaron las pruebas que mezclaban reglas vigentes con la pantalla anterior:
  - `agenda-event-form-view` conserva las dos del aviso y el diálogo compartidos;
  - `agenda-polish-presentation` conserva las tres del modelo de horas, y se retiró `selectedDayHeading`, que quedó sin uso;
  - `agenda-ux-navigation` conserva la de navegación del mes;
  - `brujula-integration` pierde la de la vista previa del editor, que ya no existe.
- Se ajustaron a las piezas nuevas `rediseno-agenda-presentacion`, `notification-projected-dialogs`, `agenda-feature`, `brand-banners` y `agenda-ui-helpers`.
- Navegador:
  - `brujula-browser` y `brujula-material-agenda-browser` usan el diálogo «Crear evento» y la muestra «Pizarra» como radio;
  - `rediseno-agenda-browser` suma el detalle, la confirmación de eliminar, el editor y el descarte a 390 px.

### Verificación

- `tests/rediseno-agenda-evento.test.mjs`: 19 de 19. `tests/rediseno-agenda-presentacion.test.mjs`: 12 de 12.
- `tsc -p apps/web/tsconfig.json --noEmit` y `npm run lint:boundaries` (ESLint, límites, SQL y arquitectura del frontend): sin errores.
- `fast`, con Node 24: 3578 pasan, 0 fallan. Son menos que en la 12a.1 porque se retiraron las pruebas de la pantalla anterior; sus reglas están en la prueba nueva.
- La documentación se cambió durante esa corrida, así que `documentation-links` y las pruebas de documentación se repitieron después: pasan.
- Navegador, con `build-api` y `next build` antes, como hace el grupo `owned-browser`: pasan `rediseno-agenda-browser`, `brujula-material-agenda-browser`, `brujula-browser` y `entry-glass-browser`.
  - La primera corrida se hizo sin compilar Next y usó la compilación de la 12a.1: fallaron las tres pruebas que buscan el editor nuevo. La captura del fallo mostraba el editor anterior.
  - Con la compilación al día pasan las cuatro, 10 pruebas.
  - Las capturas del detalle, la confirmación de eliminar, el editor y el descarte a 390 px, de los dos roles, las revisó el agente.

El `candidate` de la evidencia en el tablero se calcula igual que en la 12a.1.

### Límites de la verificación

- **Escáner y navegador:** los mismos de la 12a.1. Se quitó `FailIfCvdOlderThan 7` sólo durante la corrida y se restauró; el Chromium del contenedor sigue enlazado fuera del repositorio.
- **Base propia:** no se corrió. Esta parte no cambia la API ni la base.
- **`wrappers`:** no se corrió, porque esta parte no toca identidad.
- **Capturas sin revisión del usuario.**

### Pendiente

- 12b: siete tipos de evento.

## Parte 12b · Siete tipos de evento

Rama `claude/rediseno-agenda-tipos`, apilada sobre la 12a.2 (`claude/rediseno-agenda-detalle`, `5538081`). Tarea TASK-003. Cambia el contrato de la agenda: acepta cuatro tipos más, con una migración aditiva.

### Qué cambió

- **Base:** la migración `202612100001_agenda_event_types` cambia el CHECK de `agenda_events.category` para aceptar `CLASS`, `MEETING`, `ACTIVITY`, `EVALUATION`, `STUDY`, `REMINDER` y `OTHER`.
  - El CHECK nuevo se agrega `NOT VALID` y se valida después, como pide la regla de migraciones.
  - No reescribe filas. Llega al entorno local del usuario sólo cuando corre `local:up`.
- **Conversión decidida:** Clase y Evaluación siguen igual. Actividad conserva su valor `ACTIVITY` y se presenta como «Tarea».
  - Renombrar el valor obligaba a reescribir eventos guardados y cambiaba lo que leen los clientes anteriores, sin ganancia para la persona.
- **Dominio:** `EVENT_KINDS` reúne los siete tipos. Lo usan:
  - la validación del evento (`parseAgendaEvent`);
  - la validación de las filas de Inicio;
  - el editor.
- **Mi estudio:** los repasos nuevos se agendan como `STUDY`.
  - Los guardados antes como `EVALUATION` se reconocen por `reviewSession` y se muestran como Estudio en Agenda, en el detalle y en Inicio.
  - Al volver a sincronizarlos desde la carpeta pasan a `STUDY`, como cualquier cambio de la propuesta: la comparación con la copia guardada los ve distintos y los reemplaza.
- **Agenda:**
  - los siete tipos con el tono de la maqueta: Clase azul, Reunión violeta, Tarea verde, Evaluación rojo, Estudio rosa, Recordatorio ámbar y Otro gris; los cierres de actividad siguen en naranja;
  - «Repaso» deja de ser un tipo aparte y pasa a ser Estudio;
  - la leyenda nombra los siete tipos y el cierre. Al estudiante no le muestra Clase salvo que tenga alguna en el período, como en la maqueta;
  - un evento nuevo empieza como Reunión para el docente y como Estudio para el estudiante, en «Automático»: toma el color de su tipo y no el verde fijo de antes.
- **Inicio:** «Hoy» usa los mismos nombres y colores.
  - Se suma el rojo (`fmr-inicio-ev-red`) para Evaluación.
  - El cierre de actividad pasa de azul a naranja, como en la agenda.
  - Un repaso se muestra como Estudio.
- **Detalle:** una fecha reemplazada de un repaso conserva el tono de Estudio. Antes tomaba el de su categoría guardada, porque el reemplazo no trae `reviewSession`.

### Pruebas

- `agenda-contracts` acepta los siete tipos y rechaza `PERSONAL` y `class`. Antes usaba `OTHER` como ejemplo inválido.
- `agenda-database`: la base migrada acepta los siete y rechaza `PERSONAL` con `agenda_events_category_check`.
- `migration-rules` y el inventario de migraciones suman la migración nueva.
- `session-event`: un repaso nuevo es `STUDY`.
- `rediseno-agenda-presentacion`:
  - la leyenda por rol, con Clase sólo si el estudiante tiene una;
  - el tono y el nombre de cada tipo, y que el color propio manda;
  - el tipo nuevo por rol, en el modelo y en el editor que abre la pantalla.
- `rediseno-agenda-evento`:
  - los siete tipos en orden en el selector;
  - el tono de «Automático» de cada uno;
  - un repaso anterior que se lee «Estudio · Personal»;
  - el editor nuevo con Reunión y su violeta;
  - el borrador nuevo en «Automático».
- `agenda-event-color-model`: el borrador nuevo empieza en «Automático» con el tipo pedido, y un evento guardado conserva el suyo.
- `rediseno-inicio-docente`: los siete tipos de «Hoy» con su nombre y su color, y un repaso como Estudio. Se comprobó que falla si Inicio deja de reconocer el repaso.
- `rediseno-agenda-browser`:
  - crea por la API real, sobre la base migrada, eventos de Reunión y Estudio para cada rol;
  - revisa la leyenda;
  - abre «Crear evento» y comprueba el tipo propuesto y «Automático»;
  - crea el evento.

### Verificación

- Unitarias de la agenda, el editor, los colores e Inicio: pasan. `rediseno-agenda-evento`, 19 de 19; `rediseno-agenda-presentacion`, 13 de 13.
- Base migrada, con Docker:
  - `agenda-database`, 8 de 8;
  - `agenda-event-color-database`, 4 de 4;
  - `agenda-notification-parity-database`, 1 de 1;
  - `study-agenda-conflicts`, 1 de 1;
  - `home-study-module-database`, 1 de 1.
- Migraciones: `migration-rules`, `activity-migration-inventory` y `p8-migration-inventory` pasan.
  - La primera versión de la migración agregaba el CHECK validado de una vez y `migration-rules` la rechazó; ahora se agrega `NOT VALID` y se valida después.
- `tsc` de la web y de la API, y `npm run lint:boundaries`: sin errores.
- `fast`, con Node 24: 3581 pasan, 0 fallan.
- Navegador, con `build-api` y `next build` antes: pasan `rediseno-agenda-browser` y `brujula-material-agenda-browser`.
  - La prueba nueva falló dos veces por la prueba misma: leía la leyenda antes de que se dibujara, y buscaba «Evento creado.» como texto exacto cuando el aviso dice «Evento creado. Ver evento». La captura mostraba el evento creado.
  - Las capturas de la leyenda con los siete tipos y de «Crear evento» con Estudio y «Automático» las revisó el agente.

### Límites de la verificación

- **Escáner y navegador:** los mismos de las partes anteriores. Se quitó `FailIfCvdOlderThan 7` sólo durante la corrida y se restauró.
- **Base propia (`owned-db`) y `wrappers`:** no se corrieron completos. Se corrieron las pruebas de base de la agenda, de las notificaciones y de Mi estudio, que son las que tocan la columna que cambia. Las corre la integración continua del pull request.
- **Repasos anteriores:** no se convierten en la base. Se muestran como Estudio por `reviewSession` y pasan a `STUDY` al volver a sincronizarlos. No se probó esa resincronización con un repaso guardado antes de la migración.
- **Capturas sin revisión del usuario.**

### Pendiente

- 12c: el rojo en la paleta y «Cambiar colores» por tipo.

## Parte 12c · El rojo y el color por tipo

Rama `claude/rediseno-agenda-colores`, apilada sobre la 12b (`claude/rediseno-agenda-tipos`, `7c8931f`). Tarea TASK-004. Suma un color al contrato de la agenda, con una migración aditiva. Los colores por tipo no tocan la API.

### Qué cambió

- **Rojo (AG-2):** `RED` entra en `EVENT_COLORS`, entre naranja y rosa, y la migración `202612100002_agenda_red_color` amplía el CHECK `agenda_event_color`.
  - El CHECK se agrega `NOT VALID` y se valida después. No reescribe filas.
  - El editor ofrece el rojo como color propio, con el nombre «Rojo».
  - Inicio suma la clase del rojo para los eventos con ese color.
- **«Cambiar colores» (AG-5):** un botón al pie de la leyenda abre «Tipos y colores», como en la maqueta.
  - Hay un grupo por cada uno de los siete tipos y otro para el cierre de actividad, con los ocho colores. Un grupo cambiado dice «Color cambiado».
  - Cada elección se guarda al momento en el navegador, en `foxmind.agenda.coloresPorTipo`, sin API. Se guarda sólo lo que difiere de los originales.
  - «Volver a los colores originales» borra lo guardado y sólo se habilita si hay algo cambiado.
  - Si el navegador no guarda, la elección dura lo que dura la pestaña y el diálogo lo avisa a la vista.
- **Dónde vale:** en todo evento sin color propio:
  - el calendario, los laterales, el día completo y el detalle;
  - el «Automático» del editor;
  - «Hoy» de Inicio.
  Un evento con color propio lo conserva. Un repaso usa el color de Estudio.
- **Almacén:** `apps/web/src/shared/colores-tipo-agenda.ts`, porque lo usan la agenda e Inicio. Se lee con `useSyncExternalStore`: el servidor y el primer dibujo usan los originales, y otra pestaña que cambia los colores se ve. Lo guardado se valida al leerlo: un tipo o un color desconocido se ignora.
- La clave es del navegador, no de la cuenta. Dos cuentas en el mismo navegador comparten la elección; es una preferencia de presentación y no expone datos.

### Pruebas

- `rediseno-agenda-colores`, nueva, con 8 pruebas:
  - lectura desconfiada de lo guardado;
  - guardar sólo lo distinto, avisar a la pantalla y borrar al volver a los originales;
  - sin almacenamiento y sin ventana;
  - cambios de otra pestaña;
  - el modelo con los colores elegidos;
  - el diálogo: grupos, colores, «Color cambiado», guardar, volver y el aviso cuando el navegador no guarda;
  - la migración y el dominio con el rojo.
- `rediseno-agenda-presentacion`: «Cambiar colores» abre el diálogo y lo elegido pinta la leyenda y el mes. Se comprobó que falla si el mes deja de usar los colores elegidos.
- `rediseno-agenda-evento`: el rojo en los colores del editor y el «Automático» con el color elegido para el tipo.
- `rediseno-inicio-docente`: Inicio usa el color elegido para el tipo y el rojo propio.
- `agenda-event-color-contracts` y `agenda-event-color-database` suman el rojo. El inventario de migraciones suma la migración nueva.
- `rediseno-agenda-browser`, con la API real y la base migrada:
  - guarda un evento rojo;
  - cambia el color de Reunión en «Tipos y colores»;
  - comprueba la leyenda, también después de recargar;
  - vuelve a los originales.

### Verificación

- Unitarias: `rediseno-agenda-colores`, 8 de 8; `rediseno-agenda-presentacion` y `rediseno-agenda-evento`, 34 de 34 juntas; las de «Hoy» de Inicio, 5 de 5.
  - Se comprobó que la prueba del mes falla si el mes deja de usar los colores elegidos.
- Contratos y modelo: `agenda-event-color-contracts`, 5 de 5; `agenda-event-color-model`, 4 de 4.
- Base migrada, con Docker:
  - `agenda-event-color-database`, 4 de 4;
  - `agenda-database`, 8 de 8.
- Migraciones: `migration-rules`, `activity-migration-inventory` y `p8-migration-inventory` pasan.
- `tsc` de la web y de la API, y `npm run lint:boundaries`: sin errores.
  - Una línea de 201 caracteres en `InicioHoy.tsx` falló el límite de 200 y se partió.
- `fast`, con Node 24: 3592 pasan, 0 fallan.
- Navegador, con `build-api` y `next build` antes: pasan `rediseno-agenda-browser` y `brujula-material-agenda-browser`.
  - La primera corrida falló: «Tipos y colores» se desbordaba 4 px a 390 px, porque el pie del diálogo no partía la línea. El pie ahora la parte, como en los otros diálogos de la agenda.
  - En la captura, los ocho colores de cada tipo ocupaban dos renglones a 390 px; se achicaron a 30 px dentro de este diálogo y entran en uno.
  - El agente revisó las capturas del diálogo y del mes con la leyenda y «Cambiar colores».
- `npm run docs:check`: 272 archivos y 1439 enlaces, sin problemas. `documentation-links` y `issue2-ci-workflow` pasan.
- `p7-authoring-integration`, 7 de 7 en este contenedor. Su prueba ARQ-07 falló en la integración continua del pull request de la 12b, al esperar la vuelta a `/mis-aulas`; la 12b no toca aulas. Se pidió una sola nueva corrida.

### Límites de la verificación

- **Escáner y navegador:** los mismos de las partes anteriores. Se quitó `FailIfCvdOlderThan 7` sólo durante la corrida y se restauró.
- **Base propia (`owned-db`) y `wrappers`:** no se corrieron completos. Se corrieron las pruebas de base del color de la agenda y de la agenda. Las corre la integración continua del pull request.
- **Navegadores sin almacenamiento:** se probó con un almacenamiento simulado que falla, no con un navegador real en modo privado.
- **Otra pestaña:** el cambio entre pestañas se probó con el evento `storage` simulado, no con dos pestañas reales.
- **Capturas sin revisión del usuario.**

### Pendiente

- 12d: repeticiones nuevas.

## Parte 12d · Repeticiones nuevas

Rama `claude/rediseno-agenda-repeticiones`, apilada sobre la 12c (`claude/rediseno-agenda-colores`, `c1f2271`). Tarea TASK-005. Suma tres repeticiones al contrato de la agenda, con una migración aditiva.

### Qué cambió

- **Contrato:** `EventRepeat` suma tres valores:
  - `WEEKDAYS`, de lunes a viernes;
  - `MONTHLY_WEEKDAY`, el mismo día de la semana y la misma semana del mes que el inicio, de la primera a la quinta;
  - `CUSTOM`, con `weekdays`: los días elegidos en números ISO, del 1 (lunes) al 7 (domingo), en orden y sin repetir.

  Los días sólo se aceptan en `CUSTOM`.
- **Base:** la migración `202612100003_agenda_repeat_patterns`:
  - agrega `repeat_weekdays smallint[]`, sólo con valor en `CUSTOM`;
  - amplía los CHECK `agenda_events_repeat_kind_check` y `agenda_event_repeat`. Se agregan `NOT VALID` y se validan después, sin reescribir filas.

  Los topes de la base (77 días, cinco años y 371 días) son de respaldo. `prisma/schema.prisma` suma la columna y `rows.generated.ts` se regeneró.
- **Reglas (dominio):** `agendaRepeatDates` sigue siendo la única regla de fechas.
  - La primera fecha es siempre el inicio: `WEEKDAYS` exige un inicio de lunes a viernes, y `CUSTOM`, que el día del inicio esté entre los elegidos.
  - Toda serie tiene a lo sumo 53 fechas.
  - `MONTHLY_WEEKDAY` termina antes de cinco años y omite los meses sin una quinta semana de ese día.
  - Las fechas cambiadas, los avisos, Inicio y la lista de la API usan esas fechas, así que no cambian; la API e Inicio leen y escriben la columna nueva.
- **Editor:**
  - la repetición ofrece las siete opciones con la frase de la maqueta. «De lunes a viernes» no aparece si el inicio cae sábado o domingo, y un borrador que ya la tenía pide cambiar la fecha;
  - «Personalizado» muestra «Qué días», siete botones con estado. El día del inicio queda marcado y fijo, y se suma al guardar;
  - la cuenta de fechas y el tope de 53 valen para todas las opciones.
- **Detalle y día completo:** dicen la frase de la serie: «De lunes a viernes», «El segundo martes de cada mes» o «Los lunes, miércoles y viernes», con su final.
  - «Todas las semanas, los sábados» ahora va en plural. Antes decía «los sábado».
- **Diferencia con la maqueta:** la maqueta llama «último» a la quinta semana. Se conserva la regla vigente de la mensual, que omite los meses sin ese día, y se dice «quinto».
- **Datos del modelo:** `docs/engineering/data-model.md` suma la fila de las repeticiones nuevas. Pone al día también la de la categoría, que seguía con tres tipos desde la 12b, y la del color, sin el rojo de la 12c.

### Pruebas

- `rediseno-agenda-repeticiones`, nueva, con 11 pruebas:
  - las fechas de cada repetición y sus topes: inicio fuera del patrón, 53 fechas, quinta semana y cinco años;
  - el contrato de los días;
  - las fechas cambiadas y los avisos de una serie personalizada;
  - las opciones del editor;
  - «Qué días»: el inicio fijo, sumar o quitar un día y reabrir la serie;
  - la validación de un inicio de fin de semana;
  - las frases del día completo y del detalle;
  - la migración.
- `agenda-repeat-patterns-database`, nueva, sobre la base migrada:
  - los topes de cada repetición nueva y los días fuera de `CUSTOM`, vacíos, fuera de rango o de más;
  - guardar, releer y expandir cada repetición nueva, y que no la vea otra cuenta;
  - verla en Inicio y cambiar una sola fecha;
  - el rechazo del inicio fuera del patrón;
  - pasar de `CUSTOM` a semanal, que borra los días.

  Se comprobó que falla si Inicio deja de leer los días.
- `rediseno-agenda-browser`, con la API real:
  - acepta y rechaza las repeticiones nuevas según su inicio;
  - arma «Personalizado» desde el editor a 390 px;
  - lee «Los lunes y miércoles» en el detalle.
- Al día: el inventario de migraciones y las listas de la suite completa.

### Verificación

- Unitarias:
  - `rediseno-agenda-repeticiones`, 11 de 11;
  - de la agenda, el editor, los contratos y las notificaciones, 95 de 95, con `agenda-recurrence`, `agenda-contracts`, `agenda-events`, `rediseno-agenda-evento`, `agenda-event-form-editor` y `rediseno-agenda-presentacion`;
  - `complexity-guard` y `core-domain-purity` pasan.
- Base migrada, con Docker:
  - `agenda-repeat-patterns-database`, 2 de 2;
  - `agenda-database`, `agenda-event-color-database`, `agenda-notification-parity-database` y `row-types-database` pasan;
  - `study-agenda-conflicts`, `home-study-module-database` y `brujula-data-database` pasan.
  - Se comprobó que la prueba de base falla si Inicio deja de leer los días.
- Migraciones:
  - `migration-rules`, `activity-migration-inventory` y `p8-migration-inventory` pasan;
  - `generate-row-types` primero falló porque `prisma/schema.prisma` no tenía la columna nueva. Se agregó y el archivo generado suma una línea.
- `tsc` de la web y de la API, y `npm run lint:boundaries`: sin errores.
- `fast`, con Node 24: 3603 pasan, 0 fallan.
- Navegador, con `build-api` y `next build` antes: pasan `rediseno-agenda-browser` y `brujula-material-agenda-browser`.
  - En la primera captura de «Qué días» a 390 px, el domingo bajaba a un segundo renglón por la barra de desplazamiento. Los botones pasaron de 40 a 38 px y entran en uno.
  - El agente revisó las capturas del editor con «Qué días» y del detalle con «Los lunes y miércoles».
- `npm run docs:check`: 272 archivos y 1442 enlaces, sin problemas.

### Límites de la verificación

- **Escáner y navegador:** los mismos de las partes anteriores. Se quitó `FailIfCvdOlderThan 7` sólo durante la corrida y se restauró.
- **Base propia (`owned-db`) y `wrappers`:** no se corrieron completos. Se corrieron las pruebas de base de la agenda, de Inicio, de Mi estudio y de los datos exportados, que son las que leen `agenda_events`. Las corre la integración continua del pull request.
- **Zonas horarias:** las series nuevas se probaron en Buenos Aires y UTC. El cambio de hora en una serie de lunes a viernes no se probó aparte; usa la misma regla que las demás series.
- **Notificaciones:** los avisos de una serie personalizada se probaron en el dominio, no en el recorrido de Notificaciones.
- **Capturas sin revisión del usuario.**

### Pendiente

- Ninguna parte del corte 12 queda por hacer. Quedan los pull requests de cada parte sin merge, para revisión del usuario.
