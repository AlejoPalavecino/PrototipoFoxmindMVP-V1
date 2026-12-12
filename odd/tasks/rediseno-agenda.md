# Feature: Agenda con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 12 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Todo, presentación primero»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-agenda.md). Corre en paralelo con el corte 8 (Chat común), que no comparte archivos con este.

## Especificacion

- **REQ-001:** Agenda adopta el armazón nuevo y la presentación de la maqueta con el contrato actual (12a.1):
  - cabecera «Agenda» con un subtítulo por rol y «Crear evento»;
  - barra con el período, las pestañas Mes, Semana y Día, «Hoy» y anterior y siguiente;
  - Mes muestra hasta dos eventos por día y «y N más»; Semana, siete columnas; Día, «Todo el día» y una fila por hora de 7 a 21, que se amplía si hay eventos fuera de ese tramo;
  - elegir un día abre el diálogo del día completo, que reemplaza al panel lateral;
  - al costado, «Hoy» y «Lo que viene» (los próximos cuatro de los 30 días siguientes);
  - una leyenda por tipo.

  Se conservan las direcciones `?event&date`, `?date&view=day` y `?create=1`, el aviso de enlace inválido, la apertura autorizada de los plazos de actividad, el detalle con alcance «Solo este evento / Toda la serie» y el editor.
- **REQ-002:** El detalle del evento y el editor con el diseño nuevo, y el retiro de la agenda anterior (12a.2):
  - el detalle muestra la fecha elegida, con su reemplazo si lo tiene, su horario y duración, el aviso, la repetición, las notas, la zona y «Sólo lo ves vos», y el acceso al plan de repaso cuando corresponde;
  - editar o eliminar una fecha de una serie pide antes el alcance; eliminar pide siempre confirmación, manda una sola escritura y un error deja la confirmación abierta;
  - el editor conserva las reglas actuales: título de hasta 160, horario de fin, todo el día, varios días, la hora repetida al cambiar el horario, repetición con final y máximo 53, la lista fija de avisos, el conflicto de revisión con «Revisar versión guardada» y el alcance de una fecha o toda la serie;
  - cerrar con cambios pide descartar dentro del mismo diálogo, y «Seguir editando» conserva los campos y el foco;
  - Notificaciones abre el mismo detalle y el mismo editor;
  - se retiran el calendario, el detalle y el formulario anteriores, sus hojas, las reglas de la agenda en hojas compartidas y el banner con sus escenas; sus pruebas se reemplazan por pruebas de las piezas nuevas con las mismas reglas.
- **REQ-003:** Siete tipos de evento (AG-1) con migración aditiva y la conversión decidida; repasos de Mi estudio como Estudio (12b):
  - los tipos son Clase, Reunión, Tarea, Evaluación, Estudio, Recordatorio y Otro; la API, la base y la validación del editor aceptan los siete y rechazan cualquier otro;
  - la conversión no reescribe filas: Clase y Evaluación siguen igual, y Actividad conserva su valor (`ACTIVITY`) y se llama «Tarea»;
  - los repasos nuevos de Mi estudio se crean como Estudio; los anteriores, guardados como Evaluación, se muestran como Estudio en Agenda, el detalle e Inicio;
  - cada tipo tiene el tono de la maqueta, y la leyenda nombra los siete y el cierre de actividad; al estudiante no le muestra Clase salvo que tenga alguna;
  - un evento nuevo empieza como Reunión (docente) o Estudio (estudiante), con el color de su tipo;
  - Inicio usa los mismos nombres y colores.
- **REQ-004:** El rojo en la paleta (AG-2) con migración aditiva y «Cambiar colores» por tipo guardado en el navegador (AG-5) (12c):
  - la API, la base y el editor aceptan el rojo como color propio de un evento;
  - «Cambiar colores», al pie de la leyenda, abre «Tipos y colores» con un grupo por tipo y otro para el cierre de actividad, con los ocho colores;
  - cada elección se guarda al momento en el navegador, sin API, y vale para los eventos sin color propio en Agenda, sus diálogos e Inicio; un evento con color propio lo conserva;
  - «Volver a los colores originales» borra lo elegido; sin almacenamiento, la elección dura lo que dura la pestaña y se avisa.
- **REQ-005:** Las repeticiones «de lunes a viernes», «el n-ésimo día de la semana de cada mes» y «días a elección» (AG-3), con final obligatorio y máximo 53 ocurrencias (12d):
  - la API y la base aceptan `WEEKDAYS`, `MONTHLY_WEEKDAY` y `CUSTOM` con sus días, con una migración aditiva que no reescribe filas;
  - la primera fecha es siempre el inicio: «de lunes a viernes» empieza un día hábil y «Personalizado» incluye el día del inicio;
  - el n-ésimo día sigue la semana del inicio, de la primera a la quinta, omite los meses sin ella y termina antes de cinco años;
  - el editor ofrece las siete opciones con la frase de la maqueta, «Qué días» para «Personalizado» y la cuenta de fechas;
  - el detalle, el día completo, las fechas cambiadas, los avisos e Inicio leen las series nuevas.

## Diseno tecnico

La parte 12a.1 suma `/agenda` a las rutas migradas (`rediseno-routes.ts`) y monta la pantalla en `ArmazonRediseno`, como Notificaciones. El calendario nuevo vive en `features/agenda/rediseno/` y lee la misma consulta paginada `GET /agenda` que el anterior. Los laterales hacen una segunda lectura de 31 días desde hoy, sin usar `GET /agenda/upcoming`, que sólo trae plazos (D-A12 del anexo G). Las categorías y los colores actuales se pintan con la paleta de la maqueta; el color automático sigue la categoría (Clase azul, Actividad verde, Evaluación rojo), los repasos van en rosa y los cierres de actividad en naranja. El rojo es sólo de presentación hasta la 12c. El detalle y el editor actuales se abren dentro de una isla del tema anterior hasta la 12a.2, como hizo Aulas; Notificaciones sigue usándolos sin cambios.

La parte 12a.2 dibuja el detalle (`DetalleEvento`) y el editor (`EditorEvento` con `CamposEvento`) con `Dialogo`, `Boton` y `Marca` del rediseño, sin tocar su lógica: el editor sigue usando `useEventEditor`, y el detalle, la misma lectura de la ocurrencia (`eventOccurrence`, ahora en `rediseno/evento.ts`). El editor es un solo diálogo: la confirmación de descarte oculta el formulario sin desmontarlo, para devolverle el foco al volver. Notificaciones está dentro del tema anterior, así que abre los diálogos en una capa `.fmr` sobre `document.body`. Al retirar el calendario anterior, la agenda nueva toma su guarda para un acceso revocado que llega tarde: vuelve a leer el período que se ve, no el de cuando se pidió.

La parte 12b amplía el CHECK de `agenda_events.category` con la migración `202612100001_agenda_event_types` (agregado `NOT VALID` y validado), sin reescribir filas. Se conserva el valor `ACTIVITY` para «Tarea» en lugar de renombrarlo: renombrarlo obligaba a reescribir eventos guardados y a cambiar lo que leen los clientes anteriores, sin ganancia para la persona. El dominio expone `EVENT_KINDS`, que usan la validación del evento, la de Inicio y el editor. Los repasos se reconocen por `reviewSession`, así que se muestran como Estudio aunque se hayan guardado como Evaluación. El tipo de un evento nuevo llega al editor como `tipoNuevo` desde el rol, y el borrador nuevo queda en «Automático».

La parte 12c suma `RED` a `EVENT_COLORS` y al CHECK `agenda_event_color` con la migración `202612100002_agenda_red_color`. Los colores por tipo viven en `apps/web/src/shared/colores-tipo-agenda.ts`, porque los usan la agenda e Inicio: un almacén sobre `localStorage` leído con `useSyncExternalStore`, que en el servidor da los originales y se entera de los cambios de otra pestaña. Lo guardado se valida al leerlo. Las funciones de tono del modelo reciben los colores elegidos; sin ellos usan los originales. El editor los pasa a `CamposEvento` como `coloresTipo`.

La parte 12d amplía `EventRepeat` con `WEEKDAYS`, `MONTHLY_WEEKDAY` y `CUSTOM` (con `weekdays` ISO, en orden y sin repetir) y guarda los días en la columna nueva `repeat_weekdays smallint[]` de la migración `202612100003_agenda_repeat_patterns`, que también amplía los CHECK de tipo y de topes. `agendaRepeatDates` sigue siendo la única regla de fechas, así que las fechas cambiadas, los avisos, Inicio y la lista de la API no cambian; sólo leen y escriben la columna nueva. El editor guarda los días elegidos en el borrador y `draftRepeat` suma el del inicio al armar la repetición. La quinta semana se dice «quinto» y no «último», como en la maqueta, para conservar la regla de omitir los meses que no la tienen.

## Tasks

### TASK-001 — La agenda con el armazón y el calendario nuevos
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-agenda-presentacion.test.mjs, tests/rediseno-agenda-browser.test.mjs
- **Acceptance:** parte 12a.1. Lo que pide REQ-001, sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/screens/agenda-screen.tsx", "apps/web/src/features/agenda/rediseno/", "apps/web/src/features/agenda/styles/rediseno/agenda.css", "apps/web/src/features/agenda/index.ts", "apps/web/src/application/shell/styles/product.css", "tests/rediseno-agenda-presentacion.test.mjs", "tests/rediseno-agenda-browser.test.mjs", "tests/rediseno-menu.test.mjs", "tests/entry-glass-browser.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/agenda/README.md"]
- **Evidence:** {"command": "node --test tests/rediseno-agenda-presentacion.test.mjs; tsc apps/web; eslint agenda; run-complete-suite --group fast (Node 24); node --test agenda-academic, agenda-database, agenda-event-color-database, agenda-identity, agenda-notification-parity-database, agenda-recurrence, agenda-regressions, p7-notifications; navegador rediseno-agenda-browser, brujula-material-agenda-browser, entry-glass-browser, brujula-browser", "result": "unitarias 12 de 12; tsc y ESLint sin errores; suite rápida 3612 pasan, 0 fallan; base de agenda y notificaciones 30 de 30; navegador 4 de 4 archivos en verde, con Mes, Semana y Día sin desborde a 390, 768 y 1280 px para ambos roles. Límites: el escáner corrió sin el control de antigüedad de firmas sólo durante la corrida; owned-db completo cortado en 23 de 182 archivos sin fallos; wrappers no corrido", "candidate": "sha256:46831b4e3b545bad771dd885d2194ad84925541226f1c3840b389d7b7ff7cbcb"}
- **Blocker:** none

### TASK-002 — Detalle y editor con el diseño nuevo; retiro de la agenda anterior
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-agenda-evento.test.mjs, tests/rediseno-agenda-presentacion.test.mjs, tests/notification-projected-dialogs.test.mjs, tests/rediseno-agenda-browser.test.mjs
- **Acceptance:** parte 12a.2. Lo que pide REQ-002, sin cambios de contrato ni de API; las reglas de las pruebas retiradas siguen cubiertas por la prueba nueva.
- **Scope:** ["apps/web/src/features/agenda/", "apps/web/src/application/workflows/notification-review/", "apps/web/src/application/shell/styles/", "apps/web/public/brand/banners/", "tests/", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "scripts/ci-suites.mjs", "scripts/frontend-size-baseline.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/agenda/README.md"]
- **Evidence:** {"command": "node --test tests/rediseno-agenda-evento.test.mjs tests/rediseno-agenda-presentacion.test.mjs; tsc apps/web; npm run lint:boundaries; run-complete-suite --group fast (Node 24); build-api y next build; navegador rediseno-agenda-browser, brujula-material-agenda-browser, brujula-browser, entry-glass-browser", "result": "unitarias 19 de 19 y 12 de 12; tsc y lint:boundaries sin errores; suite rápida 3578 pasan, 0 fallan; navegador 4 de 4 archivos en verde con la compilación al día (la primera corrida, sin next build, falló sobre la compilación anterior). Límites: escáner sin el control de antigüedad de firmas sólo durante la corrida; owned-db y wrappers no corridos porque no cambia la API", "candidate": "sha256:83091e7854be6fd0c24140bf51996220e2f4ebb432838647505b4cf06f342409"}
- **Blocker:** none

### TASK-003 — Siete tipos de evento
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/agenda-contracts.test.mjs, tests/agenda-database.test.mjs, tests/migration-rules.test.mjs, tests/rediseno-agenda-presentacion.test.mjs, tests/rediseno-agenda-evento.test.mjs, tests/rediseno-inicio-docente.test.mjs, apps/api/src/modules/study/reviews/infrastructure/tests/session-event.test.mjs, tests/rediseno-agenda-browser.test.mjs
- **Acceptance:** parte 12b. Lo que pide REQ-003, con una migración aditiva que no reescribe filas.
- **Scope:** ["prisma/migrations/202612100001_agenda_event_types/", "src/core/domain/agenda/", "src/core/domain/home/rows-validation.ts", "apps/api/src/modules/study/reviews/infrastructure/session-event.ts", "apps/web/src/features/agenda/", "apps/web/src/features/home/", "tests/", "apps/api/src/modules/study/reviews/infrastructure/tests/session-event.test.mjs", "docs/foxmind-v1-functional-spec.md", "docs/engineering/agenda/README.md"]
- **Evidence:** {"command": "node --test agenda-contracts, agenda-event-color-model, rediseno-agenda-evento, rediseno-agenda-presentacion, rediseno-inicio-docente, session-event; node --test agenda-database, agenda-event-color-database, agenda-notification-parity-database, study-agenda-conflicts, home-study-module-database, migration-rules, activity-migration-inventory, p8-migration-inventory; tsc apps/web y apps/api; npm run lint:boundaries; run-complete-suite --group fast (Node 24); build-api y next build; navegador rediseno-agenda-browser, brujula-material-agenda-browser", "result": "unitarias en verde (19 de 19 y 13 de 13 en las de la agenda); base migrada y migraciones en verde; tsc y lint:boundaries sin errores; suite rápida 3581 pasan, 0 fallan; navegador 2 de 2 archivos en verde, con los tipos nuevos creados por la API real y el tipo del rol en «Crear evento». Límites: escáner sin el control de antigüedad de firmas sólo durante la corrida; owned-db y wrappers no corridos completos; resincronización de un repaso anterior a la migración no probada", "candidate": "sha256:8411cde7d89a3683759a876cc6bc32410d6bf3b48061241eae647462306452ef"}
- **Blocker:** none

### TASK-004 — El rojo y el color por tipo
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-agenda-colores.test.mjs, tests/rediseno-agenda-presentacion.test.mjs, tests/rediseno-agenda-evento.test.mjs, tests/rediseno-inicio-docente.test.mjs, tests/agenda-event-color-contracts.test.mjs, tests/agenda-event-color-database.test.mjs, tests/migration-rules.test.mjs, tests/rediseno-agenda-browser.test.mjs
- **Acceptance:** parte 12c. Lo que pide REQ-004, con una migración aditiva que no reescribe filas y los colores por tipo sin API.
- **Scope:** ["prisma/migrations/202612100002_agenda_red_color/", "src/core/domain/agenda/types.ts", "apps/web/src/shared/colores-tipo-agenda.ts", "apps/web/src/features/agenda/", "apps/web/src/features/home/inicio/InicioHoy.tsx", "tests/", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/agenda/README.md"]
- **Evidence:** {"command": "node --test rediseno-agenda-colores, rediseno-agenda-presentacion, rediseno-agenda-evento, rediseno-inicio-docente, agenda-event-color-contracts, agenda-event-color-model; node --test agenda-event-color-database, agenda-database, migration-rules, activity-migration-inventory, p8-migration-inventory; tsc apps/web y apps/api; npm run lint:boundaries; run-complete-suite --group fast (Node 24); build-api y next build; navegador rediseno-agenda-browser, brujula-material-agenda-browser; npm run docs:check", "result": "unitarias en verde (8 de 8 en la nueva; 34 de 34 en las de la agenda); base migrada y migraciones en verde; tsc y lint:boundaries sin errores; suite rápida 3592 pasan, 0 fallan; navegador 2 de 2 archivos en verde tras partir el pie de «Tipos y colores», que se desbordaba 4 px a 390 px; docs:check sin problemas. Límites: escáner sin el control de antigüedad de firmas sólo durante la corrida; owned-db y wrappers no corridos completos; sin almacenamiento y entre pestañas probados con simulaciones", "candidate": "sha256:b6b65c0505ae43fe0b79bb2f9f4887f2a06a7d3f21b2b9bf1fa78703ca5eb972"}
- **Blocker:** none

### TASK-005 — Repeticiones nuevas
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-agenda-repeticiones.test.mjs, tests/agenda-repeat-patterns-database.test.mjs, tests/agenda-database.test.mjs, tests/row-types-database.test.mjs, tests/migration-rules.test.mjs, tests/rediseno-agenda-evento.test.mjs, tests/rediseno-agenda-browser.test.mjs
- **Acceptance:** parte 12d. Lo que pide REQ-005, con una migración aditiva que no reescribe filas.
- **Scope:** ["prisma/migrations/202612100003_agenda_repeat_patterns/", "prisma/schema.prisma", "src/core/domain/agenda/", "apps/api/src/modules/agenda/events/infrastructure/", "apps/api/src/modules/home/dashboard/infrastructure/private-events.ts", "apps/api/src/platform/database/rows.generated.ts", "apps/web/src/features/agenda/", "tests/", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/agenda/README.md", "docs/engineering/data-model.md"]
- **Evidence:** {"command": "node --test rediseno-agenda-repeticiones, agenda-recurrence, agenda-contracts, agenda-events, rediseno-agenda-evento, agenda-event-form-editor, rediseno-agenda-presentacion, complexity-guard; node --test agenda-repeat-patterns-database, agenda-database, agenda-event-color-database, agenda-notification-parity-database, row-types-database, study-agenda-conflicts, home-study-module-database, brujula-data-database, migration-rules, activity-migration-inventory, p8-migration-inventory; generate-row-types; tsc apps/web y apps/api; npm run lint:boundaries; run-complete-suite --group fast (Node 24); build-api y next build; navegador rediseno-agenda-browser, brujula-material-agenda-browser; npm run docs:check", "result": "unitarias en verde (11 de 11 en la nueva); base migrada y migraciones en verde, con la prueba de Inicio comprobada por mutación; tsc y lint:boundaries sin errores; suite rápida 3603 pasan, 0 fallan; navegador 2 de 2 archivos en verde, con «Personalizado» creado desde el editor y leído en el detalle; docs:check sin problemas. Límites: escáner sin el control de antigüedad de firmas sólo durante la corrida; owned-db y wrappers no corridos completos; cambio de hora en una serie de lunes a viernes y avisos en Notificaciones no probados aparte", "candidate": "sha256:92cb0ba0a399392721fb0ddbd891d272eaa0709fe2044aefce28194c56353622"}
- **Blocker:** none

### TASK-006 — La confirmación no empuja el calendario
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-agenda-evento.test.mjs
- **Acceptance:** Arreglo autorizado por el usuario el 2026-12-11 («Seguí con los avisos de Agenda»), en su propio pull request. Dentro del armazón, crear, guardar o eliminar un evento se confirma con el aviso común, arriba a la derecha y sin mover el calendario («Avisos que no empujan», maqueta). Crear y guardar ofrecen «Ver evento» o «Ver inicio de la serie» en el aviso. Eliminar no ofrece ver ni «Deshacer», como decidió 12a.2. Sin proveedor de avisos, la pantalla suelta sigue confirmando en la página. Los errores (`role="alert"`) siguen en la página. Los textos no cambian.
- **Scope:** ["apps/web/src/features/agenda/rediseno/AgendaRediseno.tsx", "apps/web/src/features/agenda/calendar/useAgendaResult.ts", "tests/rediseno-agenda-evento.test.mjs", "tests/rediseno-agenda-browser.test.mjs", "odd/tasks/rediseno-agenda.md", "docs/work-log/2026-12-11-root-rediseno-agenda-avisos.md"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; resto con executeFastFile; tsc -p apps/web/tsconfig.json --noEmit", "result": "fast: 2367 pasan; 3 fallan sólo en Windows (rutas C:\\C:\\ en tests/rediseno-estudio-retiro.test.mjs); los 280 archivos restantes: 1394 pasan, 0 fallan; tsc sin errores", "candidate": "sha256:ad0cb37911a41d729049716b78411d697ab3fdaa34cb6575c6c105849bd48aa0"}
- **Blocker:** none
