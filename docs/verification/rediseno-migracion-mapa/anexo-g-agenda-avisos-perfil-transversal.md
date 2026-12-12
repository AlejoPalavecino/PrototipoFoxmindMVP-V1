> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# G · Agenda, Notificaciones, Perfil/Ajustes de cuenta + inventario transversal

Relevamiento de sólo lectura sobre `claude/rediseno-migracion-mapa` (e93df133). Rutas relativas a la raíz del repo.
Etiquetas: **[leído]** = abrí el código citado; **[inferido]** = por nombre, grep o estructura, sin leer el cuerpo completo.
**Regla de marcado por fila:** en todas las tablas, cada fila es **[leído]** salvo que lleve explícitamente **[inferido]**. Son [inferido], además de los marcados en línea: todo lo que se apoya en `AgendaMonth.tsx`/`AgendaDay.tsx`/`AgendaPeriod.tsx`/`agendaRows.tsx` (sólo grep), el filtro por publicación de `agenda-query.ts`, la columna «Pruebas que lo llaman» de §2.1 (por nombre de archivo), los conteos por prefijo/familia de §6 y §7 y las estimaciones de tamaño.
**Regla de estado en §3:** el estado es lo que el contrato necesitaría si se migra tal como muestra la maqueta; si depende de una decisión, lleva el sufijo «(pendiente D-xx)» que remite a §5. Las capacidades que sólo tiene el producto quedan SE MANTIENE + §5.
Abreviaturas: `M:` = `design/foxmind-rediseno/`; `W:` = `apps/web/`; `A:` = `apps/api/src/`; `D:` = `src/core/domain/`; `C:` = `src/core/contracts/`.

---

## 1. Pantallas

### 1.1 `#/agenda` (maqueta) frente a `/agenda` (app)

**Maqueta** [leído] — `M:js/varios.js:29-37` (ruta), `:41-48` (detalle del día), `:63-73` (colores), `:76-117` (formulario); datos `M:js/data.js:94-103`; tipos/colores/visibilidad `M:js/shell.js:5-6,13-26`.

| Bloque | Qué muestra / hace | Cita |
|---|---|---|
| Cabecera | «Agenda» + subtítulo por rol (docente: «Tus clases, los cierres de actividades y tus eventos»; estudiante: «Los cierres de tus actividades y tus eventos de estudio») + botón primario «Crear evento» | `M:js/varios.js:30` |
| Barra del calendario | Título del período, pestañas Mes/Semana/Día (`role=tab`), «Hoy», anterior/siguiente | `:31-32`, `:28` |
| Vista Mes | grilla 7×N, hasta 2 chips por día + «y N más», botón por día abre el detalle | `:20-21` |
| Vista Semana | 7 columnas con chips; «Libre» si vacío | `:22-24` |
| Vista Día | franja «Todo el día» + filas horarias 07–21 (se amplía según eventos) | `:25-27` |
| Leyenda | puntos por tipo con su color; «Cambiar colores» | `:34` |
| Lateral «Hoy» | fecha de hoy, lista del día, «Ver el día completo» | `:35-36` |
| Lateral «Lo que viene» | próximos 4 eventos de cualquier tipo con fecha, rango y tipo; vacío «Nada más por este mes» | `:29,37` |
| Detalle del día (diálogo) | cada evento: hora/rango, título, tipo, descripción, repetición en frase, aviso, «Abrir la actividad» si es cierre; editar/eliminar sólo eventos propios; vacío «Día libre»; pie «Ver en la vista de día» + «Crear evento este día» | `:41-48` |
| Eliminar | borra (si es serie, toda la serie) + aviso con «Deshacer» | `:57-58` |
| «Tipos y colores» | color por tipo (8 tipos incl. «Cierre de actividad»), «Volver a los colores originales» con «Deshacer»; **se guarda en `localStorage` por rol** | `:63-73`; `M:js/shell.js:4-6,18-20` |
| Formulario «Crear/Editar evento» | Título (máx 80), Tipo (7 elegibles), Color (8 + «usar el del tipo»), Día (sólo diciembre), Desde/Hasta, «Dura todo el día», «Se repite» (no / todos los días / lunes a viernes / semanal / mensual día N / mensual n-ésimo día de semana / personalizado con días), «Termina» (sin fecha o día), frase-resumen, «Avisarme» (a la hora/10/30/60 min/1 día/sin aviso), Descripción opcional; validaciones y aviso «Evento creado» con «Ver el día» | `:76-117`, constantes `:9-11` |
| Estados | vacío del día («Día libre»), vacío «Lo que viene», «sólo diciembre» como aviso de maqueta | `:47`, `:37`, `:38` |
| Variante por rol | docente ve clases, cierres y propios; estudiante ve sólo cierres (`plazo`) y propios | `M:js/shell.js:26` |
| Sin estados de carga/error/sin saldo | la maqueta no los dibuja | — |

**App hoy** [leído salvo indicación]:

| Pieza | Archivo | Notas |
|---|---|---|
| Página | `W:pages/agenda.tsx:1` | reexporta la pantalla |
| Pantalla | `W:src/screens/agenda-screen.tsx:61-133` | sesión, `AccountNavbar` con «Mi perfil»/«Cerrar sesión» (`:78-89`), aviso de enlace inválido (`:91-93`), `<Agenda>`; abrir plazo → `/mis-aulas?aula=…&actividad=…` (`:112-116`) |
| Ruteo real | query params `event`+`date` (detalle de ocurrencia), `date`+`view=day`, `create=1` | `W:src/screens/agenda-screen.tsx:65-66,103-111`; `docs/engineering/agenda/README.md:50`; parseo en `W:src/application/navigation/agenda-target.ts` [inferido] |
| Contenedor | `W:src/features/agenda/calendar/Agenda.tsx:21-167` | modo MONTH/WEEK/DAY en estado interno; día/mes/zona en `sessionStorage` (`useAgendaView.ts:14,24`); `useAgenda(..., calendarOnly=true)` (`Agenda.tsx:40-41`) ⇒ **no** consulta `upcoming` ni «después de este día» (`useAgenda.ts:49-53`) |
| Cabecera | `AgendaHeader.tsx:7-11` | «Mi agenda», subtítulo por rol, «Crear evento» |
| Barra | `AgendaToolbar.tsx:14-24` | anterior/siguiente, título, Mes/Semana/Día (`aria-pressed`, no tabs), «Agenda personal», «Hoy» |
| Mes / Semana / Día | `AgendaMonth.tsx`, `AgendaPeriod.tsx`, `AgendaDay.tsx`, `agendaRows.tsx` [inferido: sólo grep] | en Mes, panel del día al costado/abajo (`Agenda.tsx:158-161`) en lugar de diálogo |
| Leyenda | `AgendaLegend.tsx:3-6` (usada en `AgendaMonth.tsx:138`) | sólo «Tus eventos personales solo son visibles para vos»; **no** hay leyenda por tipo ni «Cambiar colores» |
| Detalle de evento | `event-details/EventDetails.tsx:24-158` | diálogo por evento (no por día): tipo o «Repaso», duración, fecha, «Para recordar», aviso, repetición, «Personal · zona»; «Abrir plan de repaso» si `reviewSession`; editar con alcance «Solo este evento / Toda la serie»; eliminar con alcance si es serie (`:93-127`) |
| Editor | `event-editor/EventForm.tsx:29-…`, `EventFields.tsx:16-46`, `EventWhenFields.tsx`, `EventRepeatFields.tsx`, `EventColorFields.tsx` | ver tabla campo por campo §3.1; selector «Aplicar a» (`EventForm.tsx:87-102`); confirmación de descarte; conflicto de revisión (`:106-111`) |
| Estados | «Consultando tu agenda…», error con «Volver a intentar», «Abriendo en tu agenda…», «Este evento ya no está disponible» | `Agenda.tsx:141-149`; `EventDetails.tsx:95-98` |
| Estilos | `calendar/agenda-surface.module.css` (531), `agenda-ux.module.css` (282), `agenda-exact.module.css` (139), `event-details/EventDetails.module.css` (124), `event-editor/agenda-event-editor.module.css` (133), y globales `styles/brujula-agenda.css` (88), `expedition-agenda.css` (50), `workspace-agenda.css` (63) | importadas desde `W:src/application/shell/styles/{product,workspace,brujula-parity}.css` [inferido por grep] |

**Qué cambia (estructura/navegación/textos):**
- Título «Mi agenda» → «Agenda»; subtítulos distintos (`AgendaHeader.tsx:7-8` vs `M:varios.js:30`).
- Mes: panel lateral del día → diálogo «día completo» con todos los eventos (`M:varios.js:41-48` vs `Agenda.tsx:158-161`). El diálogo de evento individual de la app (`EventDetails`) pasaría a ser renglón dentro del diálogo del día; las acciones editar/eliminar con alcance siguen siendo necesarias (ver §5).
- Laterales nuevos «Hoy» y «Lo que viene» (no existen en Agenda; el README de ingeniería dice que «Después de este día» se retiró: `docs/engineering/agenda/README.md:9`).
- Leyenda por tipo y «Cambiar colores» (no existen).
- Vista Día: grilla horaria 07–21 (la app muestra lista del día; `Agenda.tsx:155`) [inferido sobre la forma exacta de `AgendaDay`].
- Navegación: la maqueta no usa query params; la app sí y otros dominios dependen de ellos (Inicio, notificaciones: `notification-destinations.ts:8`). Deben conservarse.

**Componentes que quedarían sin uso si se migra tal cual** [inferido]: `AgendaLegend.tsx` (texto de privacidad), panel `agenda-month-day-panel` de `Agenda.tsx`, `AgendaToolbar` contexto «Agenda personal», `agenda-exact.module.css`/`agenda-ux.module.css` (capas de pulido sobre el diseño actual), `styles/brujula-agenda.css`, `styles/expedition-agenda.css`, `styles/workspace-agenda.css`. `EventDetails` y `EventForm` **no** quedan sin uso: también los monta `W:src/application/workflows/notification-review/NotificationReview.tsx:88-92`.

### 1.2 `#/notificaciones` frente a `/notificaciones`

**Maqueta** [leído] `M:js/varios.js:120-129`, datos `M:js/data.js:104-116`, contador del menú `M:js/shell.js:100-102`:
- Cabecera «Notificaciones», «Tenés N sin leer» / «Estás al día», botón «Marcar todas como leídas» (deshabilitado sin no leídas) (`:122`).
- Pestañas «Todas» / «Sin leer (N)» (`:123`).
- Lista de filas-enlace: ícono, título, detalle, cuándo, punto «Sin leer»; tocar = marca leída y navega (`:124,127`).
- Vacío: «No te queda nada por leer» + «Ver todas» (`:124`).
- Pie: «Elegí qué avisos recibir por correo desde tu perfil» (`:125`).
- «Marcar todas» con «Deshacer» (`:128`).
- Cuenta nueva: un único aviso «Tu cuenta ya está lista» (`M:js/shell.js:100-101`).
- No hay: filtro por tipo, «marcar como no leída» por fila, agrupación por fecha, paginación, estado de carga/error.

**App hoy** [leído]:
- `W:pages/notificaciones.tsx:1` → `W:src/screens/notifications-screen.tsx:16-110` (sesión, `AccountNavbar`, `<Notifications presentation="center">`, `NotificationReview` para eventos de agenda e invitaciones `:96-106`).
- `W:src/features/notifications/inbox/Notifications.tsx:20-187`: carga paginada `GET /notifications/page` (`:51`), abrir `POST …/open` (`:145-157`), alternar leída/no leída (`:158-166`), marcar todas (`:167-176`); en modo `preview` es el botón-campana con contador del menú (`:182-186`) que publica el evento `foxmind:notification-count` (`:9,31-34`).
- `NotificationCenter.tsx:30-104`: encabezado con ilustración «carta», filtros «Todas/No leídas» con totales (`:47-50`), **filtros por tipo** Actividades/Aulas/Agenda (`:51-56`), agrupación Hoy/Ayer/Esta semana/Anteriores (`:71-72`), botón de acción por fila + alternar leída (`:84-90`), «Cargar más» (`:96`), nota «Leer un aviso no confirma…» (`:97`), diálogo «contenido ya no disponible» (`:99-102`).
- Textos por tipo: `notice-presentation.ts:11-26`; destinos: `notification-destinations.ts:4-12`.
- Estilos: `notification-center.module.css` (673 líneas), `styles/notifications.css` (69), `styles/expedition-notifications.css` (52).

**Qué cambia:** fila entera como enlace vs botón de acción + alternar; sin filtro por tipo; sin agrupación; sin paginación visible; «Deshacer» en marcar todas; pie hacia preferencias de correo. **Componentes que quedarían sin uso** [inferido]: ilustración `.nt-letter`, `nt-kind-filters`, `groupNotices` (si se quita la agrupación), botón «Cargar más» (si no hay paginación — decisión §5), CSS de `notification-center.module.css` en buena parte.

### 1.3 `#/perfil` frente a `/profile` + `/settings` (+ `/cancel-account-deletion`)

**Maqueta** [leído] `M:js/varios.js:132-155`:
| Bloque | Contenido | Cita |
|---|---|---|
| Identidad | avatar de iniciales, nombre, rol · correo, «Cambiar foto» (zona de subida JPG/PNG hasta 5 MB) | `:135`, `:145-146` |
| Tus datos | **un** campo «Nombre y apellido», «Correo» **editable**, «Guardar cambios», «Cambiar contraseña» (`data-act="pronto"`: sin implementar en la maqueta) | `:136-137`, `:146-151` |
| Saldo de IA | % usado del mes, barra, «Ver en qué lo usé», renovación | `:138-140` (datos `M:js/data.js:117-120`) |
| Avisos por correo | 2 interruptores: entregas/devoluciones; resumen semanal | `:141`, `:152` |
| Sesión y cuenta | «Cerrar sesión» (en este equipo) y «Eliminar cuenta» (alerta con 14 días de gracia; docente debe archivar aulas activas con estudiantes) | `:142-143`, `:153-154` |
| Navegación | sin entrada en el menú (`nav: ''`), se llega desde el menú de cuenta / pie de notificaciones | `:134`, `:125` |

**App hoy** [leído]:
| Pieza | Archivo | Contenido |
|---|---|---|
| `/profile` | `W:pages/profile.tsx:1-3` → `W:src/screens/identity-screen.tsx:210-238` → `W:src/features/identity/profile/account-profile.tsx:21-125` | Vista previa con avatar, «Cambiar avatar» (catálogo fijo, `:61,107-123`), Nombre y Apellido **separados** (`:69-84`), correo y rol **sólo lectura** (`:85-86`), descartar/guardar (`:88-94`), aside «Configuración de cuenta» con enlace a `/settings` y cerrar sesión (`:98-106`) |
| `/settings` | `W:pages/settings.tsx:4-9` → `W:src/features/identity/settings/account-settings.tsx:7-43` | Contraseña (actual/nueva/repetir, `:11-22`), «Sesión actual» + cerrar sesión (`:23`), «Eliminar cuenta» **sólo con `ACCOUNT_DELETION_ENABLED=true`** (`pages/settings.tsx:4-7`; `account-settings.tsx:24,28-42`): contraseña + escribir ELIMINAR |
| `/cancel-account-deletion` | `W:pages/cancel-account-deletion.tsx:1-3` → vista de entrada `identity-screen.tsx:188-209` | canje del token del correo (`account-view.ts:3,11`) |
| Zona horaria | **no** hay zona horaria en ajustes de cuenta: la zona vive por evento (`D:agenda/types.ts:7`) y por aula; la vista de agenda toma la del navegador o `sessionStorage` (`useAgendaView.ts:12-16`). La premisa del encargo («settings tiene zona horaria») no se confirma. | |
| Avatar | catálogo fijo, la API **rechaza** URLs (`D:identity/account-avatar.ts:1-15`; `A:modules/identity/accounts/application/runtime.ts:290-295`) | |

**Qué cambia:** fusión de perfil y configuración en una pantalla; nombre en un campo; correo editable; foto subida; saldo de IA dentro del perfil; preferencias de correo; botón «Cambiar contraseña» que en la maqueta no tiene flujo. Ver contradicciones §5. **Sin uso si se migra tal cual** [inferido]: la maqueta de `account-settings.tsx` (sólo su disposición de contraseña/sesión, si pasan al perfil; **el bloque de borrado de cuenta se reubica o se conserva, nunca se retira** — D-P4/D-P5), selector de avatar (si se reemplaza por foto: decisión abierta), `account-profile.module.css`, `styles/brujula-account.css`, `expedition-account.css`, `foxmind-3d-account.css`, `workspace-account.css`, `folders-account.css`.

### 1.4 `#/guia`
Sólo de la maqueta (`M:js/varios.js:157-213`; `M:README.md:15,19`). No tiene equivalente ni debe migrarse.

---

## 2. Inventario de endpoints existentes del dominio

### 2.1 Agenda (`/api/v1/agenda…`) — montaje `A:bootstrap/agenda-transport.ts:14-23` (middleware en `/api/v1`, filtra `/agenda*`), manejador `A:modules/agenda/events/presentation/http.ts:17-35`, rutas `…/http-routes.ts:27-53`, servicio `…/application/agenda-service.ts:12-66`, UoW con proyección académica `A:bootstrap/agenda-composition.ts:6-8`. Proxy web: `W:pages/api/v1/agenda/[[...path]].ts:5-7` → `W:src/application/server/agenda-proxy.ts:9-16` (lista blanca de rutas/métodos). Cliente: `W:src/features/agenda/api/client.ts:6-20` sobre `W:src/application/clients/agenda-client.ts:14,40` (CSRF, `/api/v1/agenda`). Contratos: `D:agenda/types.ts`, `D:agenda/validation.ts`.

| Método | Ruta | Registro | Contrato | Consumidores web | Pruebas que lo llaman |
|---|---|---|---|---|---|
| GET | `/agenda?startDate&endDateExclusive&timeZone[&cursor]` | `http-routes.ts:28-32` | `AgendaRange`, `AgendaPage` (`types.ts:53-58`); rango 1–93 días (`validation.ts:53-59`) | `client.ts:8-12` ← `useAgenda.ts:47-48` (Agenda); `W:src/features/home/api/home-api.ts:1` (Inicio, tipo) [inferido] | `tests/agenda-http`, `agenda-client-http`, `agenda-database` [inferido por nombre] |
| GET | `/agenda/upcoming?limit` (1–20, def. 5) | `http-routes.ts:33-40` | `{serverTime, items: AcademicDeadline[]}` | `client.ts:13` ← `useAgenda.ts:49-50`, **deshabilitado** en Agenda (`calendarOnly=true`, `Agenda.tsx:40-41`). No encontré otro consumidor (búsqueda: `grep -rn "\.upcoming(" apps/web/src`). | `tests/agenda-client-http.test.mjs`, `agenda-academic`, `agenda-client` |
| GET | `/agenda/events/:id` | `http-routes.ts:9` | `PrivateEvent` (`types.ts:22-29`) | `client.ts:14` ← `Agenda.tsx:90`, `NotificationReview.tsx:43`, `use-agenda-target` [inferido] | agenda-http, agenda-client-http |
| PUT | `/agenda/events/:id` (crear idempotente; 201/200; 409 si difiere) | `http-routes.ts:11-14`; `agenda-service.ts:15-28` | `EventPayload` (`types.ts:13-21`) | `client.ts:15` ← `useEventEditor` [inferido] | ídem |
| PATCH | `/agenda/events/:id` `{revision, event}` | `http-routes.ts:15-19` | ídem | `client.ts:16` ← editor | ídem |
| DELETE | `/agenda/events/:id` `{revision}` | `http-routes.ts:20-24` | — | `client.ts:17` ← `EventDetails.tsx:81` | ídem |
| PATCH / DELETE | `/agenda/events/:id/occurrences/:date` (excepción de una fecha; reemplazo sin repetición) | `http-routes.ts:42-44`; `agenda-service.ts:44-53` | `PrivateEvent.exceptions` (`types.ts:27`) | `client.ts:18` ← `EventDetails.tsx:80` (eliminar «Solo este evento»), editor con alcance `single` (`EventForm.tsx:31-32`) | `agenda-regressions`, `agenda-database` [inferido] |
| POST | `/agenda/open` `{classroomId, activityId}` | `http-routes.ts:45-49` | `AgendaTarget` (`types.ts:5`) | `client.ts:19` ← `Agenda.tsx:126`, `W:src/application/navigation/use-agenda-target.ts:18` | agenda-client-http |

Otros escritores/lectores de `agenda_events` fuera del módulo [leído por grep]: repasos de estudio (`A:modules/study/reviews/infrastructure/agenda-integration.ts`, `session-event.ts:18` crea eventos `category:'EVALUATION'`), mini agenda de Inicio (`A:modules/home/dashboard/infrastructure/private-events.ts`, `miniagenda.ts`), avisos (`A:modules/agenda/events/infrastructure/due-notices.ts:5-12`), borrado de cuenta (`…/infrastructure/account-erasure.ts:4-10`).

### 2.2 Notificaciones (`/api/v1/classrooms/notifications…`) — viven en el módulo **home**, no en `communication`
Rutas `A:modules/home/notifications/presentation/academic-routes.ts:6-28` (montadas con las académicas en `A:bootstrap/academic-http.ts:17,89`, prefijo `/classrooms`), servicio `…/application/inbox.ts:10-59`, composición con avisos de agenda `A:bootstrap/academic-notifications-composition.ts:7-16`, proyecciones `…/infrastructure/notification-projections.ts:20-50` (invitación, ingreso al aula, repaso, AGENDA_REMINDER), página `…/notification-page.ts:25,33`. Contrato `D:home/notifications.ts:2-59`, `C:notifications.ts:5-13`. Proxy `W:src/application/server/classroom-proxy.ts:64-66` (vía `W:pages/api/v1/classrooms/[[...path]].ts`). Cliente: `ClassroomClient.call` (`C:academic-client.ts`) desde `Notifications.tsx`.

| Método | Ruta | Registro | Consumidores web | Observación |
|---|---|---|---|---|
| GET | `/classrooms/notifications` (listado heredado) | `academic-routes.ts:11-12`; `inbox.ts:16-20` | **ninguno en UI**. Búsqueda: `grep -rnE "['\"\`]/notifications['\"\`?]" apps/web/src apps/shared-ui src tests scripts` → sólo `classroom-proxy.ts:64` y pruebas `tests/backend-academic-routes.test.mjs:49`, `tests/p6-wall-client.test.mjs:44`, `tests/classroom-query-forwarding.test.mjs:29`, fixtures `tests/helpers/*`. | Observación, no SE ELIMINA (no lo decide la maqueta) |
| GET | `/classrooms/notifications/page?cursor&limit&unread&kind` | `academic-routes.ts:13-14` | `Notifications.tsx:51` | `kind ∈ all/activity/classroom/agenda` (`D:home/notifications.ts:2`) |
| POST | `/classrooms/notifications/read-all` | `:15-18` | `Notifications.tsx:168` | responde `{read, updatedCount}` |
| POST | `/classrooms/notifications/:id/read` · `/unread` · `/open` | `:19-22`; `inbox.ts:37-58` | `Notifications.tsx:146,160`; `W:src/application/workflows/classroom-collection/ClassroomsApp.tsx:171` (open por `?notificacion=`) | `open` devuelve el destino autorizado (`notification-destinations.ts:4-12`) |

Tipos que la bandeja produce hoy (`D:home/notifications.ts:10-19`): WALL_NOTICE, WALL_QUERY, WALL_REPLY, ACTIVITY_PUBLISHED, ACTIVITY_DEADLINE_CHANGED, FIRST_SUBMISSION_ENABLED, ATTEMPT_REOPENED, SUBMISSION_RECEIVED, GRADE_PUBLISHED, GRADE_CORRECTED (persistidos) y CLASSROOM_INVITATION, CLASSROOM_JOINED, AGENDA_REMINDER, STUDY_REVIEW_REMINDER (proyectados). No hay correo de notificaciones: el único correo es de cuenta (`A:modules/identity/mail-delivery/infrastructure/mail/templates.ts:6-12`: verificación, recuperación, borrado).

### 2.3 Identidad / perfil / cuenta — `A:modules/identity/accounts/presentation/transport.ts:14-18,46-124`; proxy comodín `W:pages/api/v1/[...path].ts:8-25` → `W:src/application/server/identity-proxy.ts:5-11`; cliente `W:src/features/identity/api/account-client.ts:25-65`.

| Método | Ruta | Registro | Lógica | Consumidor web |
|---|---|---|---|---|
| GET | `/auth/session`, `/auth/csrf` | `transport.ts:14,111-116` | — | todos los screens (`account.session()`), clientes con CSRF |
| POST | `/auth/logout` | `:14,103-107` | `runtime.logout` | botones «Cerrar sesión» (`identity-screen.tsx:173`, `agenda-screen.tsx:51`, `notifications-screen.tsx:81`) |
| GET / PATCH | `/account` (`firstName`, `lastName`, `avatarKey`) | `:14,101-102,109-110` | `runtime.ts:284-316` (`:290` forma del cuerpo; `:293-295` avatar del catálogo) | `account-profile.tsx:46` |
| POST | `/account/password` | `:16,90-93` | `runtime.ts:254` | `account-settings.tsx:14` |
| POST | `/account/deletion` (bandera) | `:18,51,94-97` | `runtime.ts:318,324` | `account-settings.tsx:35` |
| POST | `/auth/account-deletion/cancel` (bandera) | `:18,98-100` | `runtime.ts:368` | `/cancel-account-deletion` (`identity-screen.tsx:163-165`) |
| (otros: login, register, verify, recovery) | `:14-16` | | dominio de acceso (otro relevamiento) |

Bandera: `A:bootstrap/identity-configuration.ts:9,16` (API) y `W:pages/settings.tsx:4-7` (web). Saldo de IA del perfil: `/api/v1/ai-quota` (`W:pages/api/v1/ai-quota/[[...path]].ts`) — dominio de cuota (otro relevamiento).

---

## 3. Contratos frente a la maqueta

### 3.1 Agenda — formulario de evento, campo por campo

| Campo (maqueta) | Maqueta | Contrato / UI actual | Estado | Qué toca |
|---|---|---|---|---|
| Título | obligatorio, `maxlength=80` (`M:varios.js:84,108`) | obligatorio, ≤160 (`D:agenda/validation.ts:34`; `EventFields.tsx:19`) | **SE MANTIENE** (80 es más estricto que 160; si se alinea el máximo: SE MODIFICA (pendiente D-A13)) | — |
| Descripción | opcional (`:96`) | `description` ≤4000, obligatorio como string (`validation.ts:35`) | **SE MANTIENE** | — |
| Tipo | 7 elegibles: clase, reunión, tarea, evaluación, estudio, recordatorio, otro (`M:varios.js:9`; `M:shell.js:16`) | `category ∈ CLASS/ACTIVITY/EVALUATION` (`types.ts:2`; `validation.ts:36`; UI `EventFields.tsx:13,24-27`); CHECK en BD `prisma/migrations/202610230001_agenda_events/migration.sql:6`; Estudio crea `EVALUATION` (`A:…/study/reviews/infrastructure/session-event.ts:18`) y compara la categoría para detectar edición independiente (`…/agenda-integration.ts:68`) | **SE MODIFICA (pendiente D-A1)** (enum + migración del CHECK + mapeo de los 3 valores existentes; ACTIVITY no tiene equivalente directo en la maqueta) | dominio, validación, UI, migración, Estudio, Inicio (colores/etiquetas) |
| Color | 8: azul, verde, naranja, ámbar, **rojo**, rosa, violeta, gris; «usar el del tipo» (`M:shell.js:15`; `M:varios.js:86-87,104`) | 7: BLUE, GREEN, YELLOW, ORANGE, PINK, PURPLE, GRAPHITE + omitido = automático (`types.ts:3`; CHECK `prisma/migrations/202611050006_agenda_graphite_color/migration.sql:2-3`); la UI ofrece 6 + Automático (`EventColorFields.tsx:9`) | **SE MODIFICA (pendiente D-A2)** (agregar rojo; YELLOW≈ámbar, GRAPHITE≈gris: renombrar sólo etiquetas) | dominio, CHECK, `event-colors.ts:7-15`, `EventColorFields.tsx:9`; pruebas que fijan la paleta actual (7 colores / 6 + AUTO): `tests/agenda-event-color-contracts.test.mjs`, `agenda-event-color-model`, `agenda-event-color-view`, `agenda-event-color-database` [inferido por nombre] |
| Día | selector de día (sólo diciembre, limitación de maqueta `M:README.md:81`) | `schedule.startDate`/`startLocal` con fecha libre | **SE MANTIENE** | — |
| Desde / Hasta | horas; fin opcional (`M:varios.js:89,110`: si hay fin, posterior al inicio) | TIMED exige `endLocal > startLocal` (`validation.ts:17`) | **SE MANTIENE**; si se aceptan eventos sin hora de fin (`fin: ''`, `M:data.js:98,100`), SE MODIFICA (pendiente D-A6) | — |
| Dura todo el día | casilla (`:90`) | `ALL_DAY` con `endDateExclusive` (`types.ts:9`); además la app permite **varios días** (`EventWhenFields.tsx:24`) | **SE MANTIENE** (multi-día: capacidad que la maqueta no muestra → D-A11) | — |
| Zona horaria | no aparece | por evento (`types.ts:7`), DST/ambigüedad (`time.ts:4-23`; `EventWhenFields.tsx:18-33`) | **SE MANTIENE** (no se muestra; decidir si la UI la oculta — D-A11) | — |
| Repetición: no / diaria | `no`, `dia` | `NONE`, `DAILY` | **SE MANTIENE** | — |
| Repetición: de lunes a viernes | `habiles` | no existe | **SE CREA (pendiente D-A4)** (forma propuesta dentro del mismo `PUT/PATCH /agenda/events/:id`: `repeat:{kind:'WEEKLY', weekdays:[1..5], untilDate}`; permisos: sólo el dueño del evento, como hoy) | dominio (`repeat.ts`, `series.ts`), validación, CHECK `prisma/migrations/202610280001_agenda_recurrence/migration.sql:2-15`, nueva columna, avisos (`reminders.ts`), proyección de Inicio |
| Repetición: semanal | `semana` (mismo día de semana) | `WEEKLY` (`repeat.ts:10-15`) | **SE MANTIENE** | — |
| Repetición: mensual día N | `mes-n` | `MONTHLY` conserva día y omite meses sin él (`repeat.ts:16-27`) | **SE MANTIENE** | — |
| Repetición: mensual n-ésimo día de semana | `mes-dow` («el segundo martes») | no existe | **SE CREA (pendiente D-A4)** (`repeat:{kind:'MONTHLY', by:'WEEKDAY_ORDINAL', untilDate}`; sólo el dueño) | ídem |
| Repetición: personalizado (días a elección) | `custom` con `dias[]` (`M:varios.js:92,106`) | no existe | **SE CREA (pendiente D-A4)** (`weekdays[]` sobre `WEEKLY`; sólo el dueño) | ídem |
| Termina | «Sin fecha de fin» o día (`:93`) | `untilDate` **obligatorio** y máx. 53 ocurrencias (`types.ts:10`; `repeat.ts:8,13,25`; CHECK `…/202610280001…/migration.sql:6-15`; UI `EventRepeatFields.tsx:47-60`); la especificación exige «con final y máximo 53» (`docs/foxmind-v1-functional-spec.md:151`) | **SE MODIFICA (pendiente D-A4)** — `untilDate` opcional + quitar tope de 53; contradice spec y REQ-014, no se toca sin decisión | dominio, CHECK, spec |
| Frase-resumen de repetición | `repTxt` (`M:varios.js:14-16,94`) | vista previa con conteo y límite (`event-summary.ts`, `EventRepeatFields.tsx:61-65`) | **SE MANTIENE** (cambia el texto) | UI |
| Avisarme | a la hora, **10**, 30, 60 min, 1 día, sin aviso (`M:varios.js:11`) | 0, **5, 15**, 30, 60, 1440 o ninguno (`types.ts:11`; CHECK `prisma/migrations/202611150003_agenda_projected_notifications/migration.sql:2`; UI `event-reminders.ts:3-11`); especificación fija la lista (`docs/foxmind-v1-functional-spec.md:147`) | **SE MODIFICA (pendiente D-A5)** (agregar 10; quitar 5/15) | dominio, CHECK, UI; repasos de Estudio usan su propio CHECK (`prisma/migrations/202611080005_study_review_sessions/migration.sql:11`) |
| Aviso llega a Notificaciones | en la maqueta **no** llega (`M:README.md:81`; `docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:236`) | sí llega: `AGENDA_REMINDER` proyectado (`due-notices.ts:5-12`; `notification-projections.ts:46-47`; `reminders.ts:25-40`) | **SE MANTIENE** (el producto ya hace más que la maqueta) | — |
| Color por tipo («Cambiar colores») | por persona y rol, **en el navegador** (`M:shell.js:4-6,18-20`; decisión «reversible» `docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:246`; `M:README.md:60`; REQ-015 `odd/tasks/foxmind-rediseno-maqueta.md:27`) | no existe en ningún lado (búsqueda `localStorage|categoryColor|typeColor|Cambiar colores` en `W:src` → sin resultados de agenda) | **SE CREA (pendiente D-A3)** — (a) `localStorage` como la maqueta, sin API; (b) preferencia en servidor: `GET/PUT /api/v1/agenda/preferences {typeColors: Record<Tipo,Color>}`, permisos: sólo la cuenta en sesión sobre su propia preferencia, tabla nueva | — |
| Editar / eliminar | edita/elimina toda la serie; eliminar con «Deshacer» (`M:varios.js:57-58`); la maqueta declara que no tiene «sólo este día» como limitación (`M:README.md:81`) | alcance «Solo este evento / Toda la serie» (`EventDetails.tsx:93-127`; `EventForm.tsx:87-102`; ruta de ocurrencias) — exigido por spec (`docs/foxmind-v1-functional-spec.md:151`) | **SE MANTIENE** (la UI nueva debe conservar el alcance; D-A7) | — |
| «Deshacer» tras eliminar | restaura el evento (`:58`) | no hay restauración: el borrado es físico. `PUT /agenda/events/:id` con el mismo id lo volvería a crear (`agenda-service.ts:15-28`: si no existe, `create(id, payload)`), pero `EventPayload` no incluye `exceptions`, así que se perderían las ocurrencias borradas/editadas y la revisión arrancaría de nuevo [inferido sobre la revisión] | **SE CREA (pendiente D-A8)** — p. ej. borrado diferido o `POST /agenda/events/:id/restore` con ventana corta; permisos: sólo el dueño. Alternativa sin API: re-crear con PUT aceptando perder excepciones | — |

### 3.2 Agenda — datos que muestra la pantalla

| Dato / acción | Fuente actual | Estado |
|---|---|---|
| Eventos propios en mes/semana/día | `GET /agenda` (rango ≤93 días) | **SE MANTIENE** |
| Cierres de actividad («Cierre de actividad», con «Abrir la actividad») | `AcademicDeadline` (`D:agenda/types.ts:40-52`) proyectado en `A:modules/classrooms/academic-projection/infrastructure/agenda.ts:7-57` (docente: todos; estudiante: pendientes/entregados según intento); abrir con `POST /agenda/open` | **SE MANTIENE** (la maqueta muestra al estudiante sólo cierres — `M:shell.js:26`; que se limite a actividades publicadas en la consulta es [inferido], no leí el filtro de `agenda-query.ts`) |
| Clases del aula proyectadas (`tipo:'clase'` con `aula`, no propias: `M:data.js:95,99,102`) | **no existe** horario de clases en el producto (búsqueda `schedule|timetable|horario|weekday|class_session|lesson` en `prisma/schema.prisma` → sólo `schedule_kind` de `agenda_events`) | **SE CREA (pendiente D-A9)** — requiere modelo de horario por aula (alcance nuevo); lectura: docente del aula y estudiantes inscriptos |
| Recordatorio del sistema «Corregir TP de 3.°A · 5 entregas esperan» (`M:data.js:98`) | no existe como evento de agenda | **SE CREA (pendiente D-A10)** — proyección sin persistir, sólo para el docente del aula |
| «Repaso» de Estudio | `reviewSession` (`types.ts:28`) + «Abrir plan de repaso» (`EventDetails.tsx:132-133,152`) | **SE MANTIENE** (la maqueta no lo muestra en Agenda; no retirar; D-A11) |
| Lateral «Hoy» | `GET /agenda` del día | **SE MANTIENE** (reutiliza la misma consulta) |
| Lateral «Lo que viene» (todos los tipos) | `GET /agenda/upcoming` sólo devuelve plazos académicos (`academic-projection …/agenda.ts:49-54`); alternativa: `GET /agenda` con rango futuro (lógica `afterDay` ya existe en `useAgenda.ts:51-53`, hoy desactivada) | **SE MANTIENE** usando `GET /agenda` (alternativa: SE MODIFICA `upcoming` para incluir propios, pendiente D-A12) |
| Leyenda por tipo | — | **SE CREA** (UI) |

### 3.3 Notificaciones

| Dato / acción maqueta | Endpoint / tipo actual | Estado |
|---|---|---|
| Lista + contador sin leer | `GET /classrooms/notifications/page` (`unreadCount`, `totalCount`) | **SE MANTIENE** |
| Pestañas Todas / Sin leer | `unread=true/false` | **SE MANTIENE** |
| Fila tocada = leída + navega | `POST …/:id/open` (marca leída y devuelve destino) | **SE MANTIENE** |
| «Marcar todas como leídas» | `POST …/read-all` | **SE MANTIENE** |
| «Deshacer» de marcar todas | no hay operación inversa masiva; sólo `POST …/:id/unread` por ítem | **SE CREA (pendiente D-N2)** (p. ej. `read-all` devuelve los ids afectados y `POST …/unread-batch {ids}`; permisos: sólo el destinatario, ids propios) |
| «5 entregas nuevas en «…»» (agrupado por actividad, `M:data.js:106`) | `SUBMISSION_RECEIVED` es por entrega (`D:home/notifications.ts:11`) | **SE MODIFICA (pendiente D-N3)** (agrupación en presentación o en consulta) |
| «Tomás hizo una consulta» | `WALL_QUERY` | **SE MANTIENE** |
| «Marina compartió su estudio con vos» (`M:data.js:108`) | **no existe** tipo de notificación para compartir estudio | **SE CREA (pendiente D-N3)** (tipo nuevo `STUDY_SHARED` proyectado desde la tabla de compartir de Estudio; lo ve sólo el docente destinatario) |
| «Tu material … ya está publicado» (`M:data.js:109`) | no existe (los materiales no notifican al autor) | **SE CREA (pendiente D-N3)** (lo ve sólo el autor) |
| «Tenés un cuestionario nuevo» | `ACTIVITY_PUBLISHED` | **SE MANTIENE** |
| «Te invitaron a …» | `CLASSROOM_INVITATION` + `NotificationReview` | **SE MANTIENE** |
| «Mañana toca repasar» | `STUDY_REVIEW_REMINDER` | **SE MANTIENE** |
| «Tu cuenta ya está lista» (bienvenida) | no existe | **SE CREA (pendiente D-N3)** (o se resuelve en la UI como vacío de cuenta nueva, sin API) |
| Pie «Elegí qué avisos recibir por correo» | no hay correo de notificaciones ni preferencias (búsqueda `notification_preferences|email_preferences|weekly_digest|resumen semanal` → sin resultados) | **SE CREA (pendiente D-N4)** (ver §3.4) |
| Filtro por tipo (Actividades/Aulas/Agenda), «marcar no leída», agrupación por fecha, «Cargar más» | existen (`NotificationCenter.tsx:51-56,88-90,71-72,96`) y la spec pide filtro por origen y marcado reversible (`docs/foxmind-v1-functional-spec.md:27`) | **SE MANTIENE** (la maqueta no los muestra; D-N1) |
| Contador del menú (badge) | `Notifications` `presentation="preview"` (`Notifications.tsx:182-186`) en `account-navbar.tsx` y `ClassroomsApp.tsx:17` | **SE MANTIENE** (la maqueta pide un único componente de contador: `M:varios.js:166`) |

### 3.4 Perfil / cuenta

| Dato / acción maqueta | Contrato actual | Estado |
|---|---|---|
| Nombre (un campo «Nombre y apellido») | `firstName`, `lastName` separados ≤80 (`runtime.ts:290-292`; `account-client.ts:70`) | **SE MANTIENE** el contrato; la UI decide si parte el campo (D-P3). Partir «Lucía Demo» en servidor sería ambiguo |
| Correo editable | correo **sólo lectura** (`account-profile.tsx:85`); spec: «Correo es sólo lectura» y «sin cambio de email» (`docs/foxmind-v1-functional-spec.md:17,171`) | **SE CREA (pendiente D-P1)** — contradice la spec; si se aprueba: `POST /account/email-change {newEmail, password}` + verificación por correo; sólo la cuenta en sesión |
| «Cambiar foto» (subir JPG/PNG) | sólo catálogo de avatares; «never accept avatar URLs» (`D:identity/account-avatar.ts:1-15`); spec: «No se infieren avatar subido» (`spec:17,171`) | **SE CREA (pendiente D-P2)** — contradice la spec; si se aprueba: subida multipart a almacenamiento propio, sólo la cuenta en sesión |
| «Cambiar contraseña» | `POST /account/password` (en `/settings`) | **SE MANTIENE** (la maqueta no dibuja el flujo: `data-act="pronto"`, `M:varios.js:137`) |
| Saldo de IA en el perfil (% mensual) | `/api/v1/ai-quota` (otro dominio); la maqueta lo marca «falta implementarlo» (`M:varios.js:209`) | **SE MANTIENE** el endpoint de cuota (otro dominio; ubicación y unidad pendientes D-P7) |
| Avisos por correo (2 interruptores) | no existen | **SE CREA (pendiente D-N4)** — `GET/PATCH /api/v1/account/notification-preferences {submissions:boolean, weeklyDigest:boolean}`, permisos: sólo la cuenta en sesión; + columnas/tabla + plantillas y envío en `mail-delivery` |
| Cerrar sesión | `POST /auth/logout` | **SE MANTIENE** |
| Eliminar cuenta | `POST /account/deletion` con contraseña + ELIMINAR, detrás de bandera apagada; cancelación por enlace del correo | **SE MANTIENE**. La maqueta simplifica (alerta, sin contraseña ni bandera). El flujo de borrado/retención **no se propone retirar ni cambiar**: sólo decisión abierta de presentación (D-P5) |
| `/cancel-account-deletion` | `POST /auth/account-deletion/cancel` | **SE MANTIENE** (la maqueta no lo muestra) |

**SE ELIMINA:** ninguno. Ni la maqueta ni su registro (`M:README.md`, `docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md`, `odd/tasks/foxmind-rediseno-maqueta.md`) deciden retirar endpoints de agenda, notificaciones o cuenta. Las «limitaciones» de `M:README.md:81` describen a la maqueta, no al producto.

---

## 4. Candidatos a retiro (sólo si se migra como la maqueta)

| Elemento | Hoy lo usa | Certeza | Nota |
|---|---|---|---|
| `W:src/features/agenda/calendar/AgendaLegend.tsx` | `AgendaMonth.tsx:138` | media | reemplazado por leyenda por tipo |
| `W:src/features/agenda/calendar/agenda-exact.module.css`, `agenda-ux.module.css` | `Agenda.tsx:6,19` | media | capas de pulido del diseño actual |
| `W:src/features/agenda/styles/{brujula,expedition,workspace}-agenda.css` | importadas por hojas de `application/shell/styles` [inferido] | media | estilos de versiones anteriores (Brújula/Expedición) |
| `apps/web/public/foxmind-3d/agenda-reference/agenda-hero-960.webp` (único archivo de la carpeta) | **nadie en código**. Búsqueda `grep -rn agenda-hero apps src tests scripts docs design` → sólo `tests/brand-banners.test.mjs:62` (patrón que exige que `expedition-agenda.css` **no** la use) y `:70` (lista de huérfanos ya borrados), work-logs `docs/work-log/2026-11-24-expedition-agenda.md:14` y `2026-12-05-root-brand-clay-banners.md:25,28`, y la maqueta vieja `design/maqueta-demo/views.js:437` | alta (huérfano ya hoy) | el work-log del 2026-12-05 borró sus hermanas por huérfanas |
| Panel `agenda-month-day-panel` de `Agenda.tsx:158-161` | Agenda | media | lo reemplaza el diálogo del día |
| Ilustración `.nt-letter` y filtros por tipo de `NotificationCenter.tsx:42-45,51-56` | Notificaciones | baja (los filtros los pide la spec) | sólo la ilustración es retirable sin decisión |
| `W:src/features/notifications/inbox/styles/{notifications,expedition-notifications}.css` | `shell/styles/{workspace,product}.css` (`workspace.css:22`, `product.css:34`) | media | |
| Disposición de contraseña/sesión de `W:src/features/identity/settings/account-settings.tsx:11-23` y la página `/settings` como pantalla aparte | `identity-screen.tsx:233`; enlaces desde `account-profile.tsx:103` | baja | sólo si se fusiona perfil+configuración (D-P4). **Excluido:** el bloque de borrado de cuenta (`account-settings.tsx:24,28-42`, `pages/settings.tsx:4-7`) y `/cancel-account-deletion` no son candidatos: se reubican o se conservan (D-P5, D-P6). La ruta `/settings` puede estar enlazada desde correos/navegación [inferido] |
| `W:src/features/identity/styles/{brujula-account,expedition-account,foxmind-3d-account,workspace-account,folders-account}.css`, `profile/account-profile.module.css` | shell e `account-profile.tsx:12` | media | |
| Selector de avatares (`account-profile.tsx:107-123`), `/brujula/avatars/*` | perfil, registro (`register-steps.tsx:9-10`), `D:identity/account-avatar.ts:4-7` | **no retirar** sin decisión | spec lo exige hoy |
| `GET /classrooms/notifications` (heredado) | sin UI; pruebas/fixtures citados en §2.2 | observación | no lo decide la maqueta |
| `GET /agenda/upcoming` | sin consumidor activo (llamada deshabilitada) | observación | idem; `tests/agenda-client-http.test.mjs` y `agenda-academic` lo cubren |
| Pruebas de UI del dominio que afirman marcado/texto actual (ver §6): `tests/agenda-ui*.test.mjs`, `agenda-visual-polish`, `agenda-view-modes`, `agenda-month-polish`, `agenda-day-widget`, `agenda-polish-presentation`, `agenda-reference-selection`, `agenda-event-color-view`, `agenda-event-form-view`, `agenda-event-details-dialog`, `agenda-editor-exact-discard`, `agenda-ux-navigation`, `notifications-ui-lab-parity`, `notifications-presentation`, `notification-projected-dialogs`, `product-parity-profile-ui`, `expedition-{agenda,notifications,profile,settings}`, `brujula-agenda-account-complete` | — | media | se **reescriben**, no se borran a ciegas. **No borrar** `tests/agenda-ui-helpers.test.mjs` ni `agenda-event-form-helpers.test.mjs`: son helpers importados por **140** y **12** archivos de prueba respectivamente (exclusión `kind:'helper'` en `scripts/complete-suite-inventory.json`) |
| Entradas de `scripts/frontend-size-baseline.json:93-111,244-263,340` | límites de tamaño de `Agenda.tsx`, `AgendaDay.tsx`, `agendaRows.tsx`, `EventFields.tsx`, `EventWhenFields.tsx`, `event-validation.ts`, `useEventEditor.ts`, identidad, `NotificationCenter.tsx`, `Notifications.tsx`, `identity-screen.tsx` | alta | hay que actualizarlas si cambian/desaparecen esos archivos |
| Galería `docs/design/current/vigente-{agenda,agenda-semana,notificaciones,perfil,configuracion}-*.png` (14 capturas, catálogo `docs/design/current/catalog.json`) | `docs/design/current/README.md`, `docs/README.md:9` | alta (quedan desactualizadas) | reemplazar, no sólo borrar (`docs/documentation-policy.md:40`) |
| Docs: `docs/engineering/agenda/README.md` (textos «Después de este día», panel lateral, enlaces a `Agenda.tsx`/`EventForm.tsx`/prueba en `:17,50`), `docs/engineering/home/README.md:29` (enlace a `Notifications.tsx`), `docs/engineering/identity/README.md:7`, `docs/engineering/data-model.md:92-98` (enlaces a pruebas de agenda) | docs:check verifica esos enlaces | alta | si se mueven/borran esos archivos, `npm run docs:check` falla |

**Tablas/columnas de `prisma/` que dejarían de usarse** (nunca proponer borrado; sólo listado): ninguna con certeza. `users.avatar_key` (`prisma/schema.prisma:131`) dejaría de usarse **sólo** si se decidiera reemplazar avatares por foto (contradice la spec). `agenda_events.category` cambiaría de dominio de valores, no de uso. `agenda_events.time_zone`, `start/end_offset_minutes`, `exceptions` siguen en uso aunque la maqueta no los muestre.

---

## 5. Decisiones abiertas

| # | Tema | Maqueta | Producto / especificación | Opciones |
|---|---|---|---|---|
| D-A1 | Tipos de evento | 7 elegibles + «Cierre de actividad» de sistema (`M:shell.js:16`; REQ-015 `odd/tasks/foxmind-rediseno-maqueta.md:27`) | 3 categorías (`D:agenda/types.ts:2`); spec sólo dice «tipo» (`spec:147`) | ampliar enum con migración y mapeo (CLASS→clase, EVALUATION→evaluación, ACTIVITY→¿tarea?) |
| D-A2 | Paleta | 8 con rojo (`M:shell.js:15`) | 7 sin rojo (`types.ts:3`) | agregar RED; renombrar etiquetas |
| D-A3 | Color por tipo | en el navegador por rol (decisión «reversible tomada sin consultar»: work-log `:246`; `M:README.md:60`) | no existe | (a) `localStorage` (barato, no viaja entre equipos); (b) preferencia en servidor |
| D-A4 | Repetición | hábiles, n-ésimo día, personalizado; **sin fecha de fin** (`M:varios.js:91-93`; REQ-014 `:26` dice «con fecha de fin») | DAILY/WEEKLY/MONTHLY, `untilDate` obligatorio, ≤53 (`repeat.ts`; CHECK; `spec:151`) | contradicción: la maqueta permite «sin fin», la spec y REQ-014 exigen final. Decidir antes de tocar dominio |
| D-A5 | Aviso | 10 min; sin 5/15 (`M:varios.js:11`) | lista fija 0/5/15/30/60/1440 (`spec:147`) | conservar la lista del producto o cambiar spec + CHECK |
| D-A6 | Evento sin hora de fin | permitido (`M:data.js:98,100`) | prohibido (`validation.ts:17`) | exigir fin o permitir eventos puntuales |
| D-A7 | Alcance de edición/eliminación | toda la serie (limitación declarada `M:README.md:81`) | «Solo este evento / Toda la serie» obligatorio (`spec:151`; `docs/engineering/agenda/README.md:13`) | conservar el alcance en el diálogo del día |
| D-A8 | «Deshacer» al eliminar | sí (`M:varios.js:58`) | sin restauración | crear restauración (ventana de gracia) o quitar «Deshacer» |
| D-A9 | Clases proyectadas desde aulas | visibles para el docente (`M:data.js:95,99,102`; subtítulo `M:varios.js:30`) | no hay horario de clases en el modelo | alcance nuevo (horario por aula) o quitar del diseño |
| D-A10 | Recordatorio automático «Corregir TP» | `M:data.js:98` | no existe | alcance nuevo o quitar |
| D-A11 | Capacidades del producto no mostradas | — | eventos de varios días, zona horaria/DST, conflicto de revisión, repasos de Estudio, enlaces `?event&date`/`?create=1` | conservar; decidir dónde se ven |
| D-A12 | «Lo que viene» | todos los tipos | `upcoming` sólo plazos académicos | usar `GET /agenda` con rango o ampliar `upcoming` |
| D-A13 | Título | máx 80 | máx 160 | alinear |
| D-N1 | Filtro por tipo, «marcar no leída», agrupación por fecha, «Cargar más» | no aparecen | existen; spec pide filtro por origen y marcado reversible (`spec:27`; `docs/product/features-by-role.md:16`) | conservar en la UI nueva (recomendado) |
| D-N2 | «Deshacer» de marcar todas | sí | no hay operación inversa | crear o quitar |
| D-N3 | Tipos de notificación nuevos (estudio compartido, material publicado, bienvenida) y agrupación «N entregas» | `M:data.js:106-109`, `M:shell.js:100` | no existen | alcance nuevo por tipo |
| D-N4 | Avisos por correo / resumen semanal | `M:varios.js:125,141` | sin correo de notificaciones; spec: «No se infieren … preferencias nuevas» (`spec:17`) | alcance nuevo (mail-delivery + preferencias) o quitar del diseño |
| D-P1 | Correo editable | `M:varios.js:136,149` | sólo lectura; «sin cambio de rol/email» (`spec:17,171`) | contradicción: requiere decisión humana |
| D-P2 | Foto subida | `M:varios.js:135,145` | catálogo de avatares Foxy/iniciales; «personalización fuera del catálogo» excluida (`spec:171`; `D:identity/account-avatar.ts:1`) | contradicción |
| D-P3 | Nombre en un campo | `M:varios.js:136` | dos campos (contrato) | UI con dos campos o partir en cliente |
| D-P4 | Perfil + Configuración en una pantalla | todo en `#/perfil` | `/profile` y `/settings` separados | fusionar (mover contraseña y borrado) o mantener |
| D-P5 | Eliminar cuenta | alerta simple con 14 días (`M:varios.js:154`) | contraseña + ELIMINAR, bandera apagada hasta revisión legal (AGENTS.md, 2026-11-30); spec `:17` aún dice que no se infiere eliminación de cuenta | **no proponer retiro ni cambio de reglas**; sólo decidir presentación. Ojo: la spec (`:17`) está desactualizada respecto de la decisión del 2026-11-30 |
| D-P6 | `/cancel-account-deletion` | no aparece | existe | conservar (entra por correo) |
| D-P7 | Saldo de IA en el perfil | `M:varios.js:138-140` | cuota en la cabecera; USD 3/5 (`spec:141`) — la maqueta lo quiere en %, sin tope diario (`M:varios.js:209`) | coordinar con el dominio de cuota |

---

## 6. Riesgos para el corte

**Componentes compartidos con otros dominios:**
- `EventDetails`/`EventForm`/`agendaSurface` también los usa `NotificationReview.tsx:8,88-92` (Notificaciones) → cambiar el diálogo de agenda rompe la revisión de avisos.
- `Notifications` (badge `preview`) lo usan `W:src/application/navigation/account-navbar.tsx:7` y `ClassroomsApp.tsx:17` (menú global) → es parte de la navegación (otro relevamiento).
- `AccountNavbar` lo montan 7 pantallas (`agenda`, `files`, `foxy`, `identity`, `notifications`, `study` screens + `account-navbar.tsx`).
- `createWebAgendaClient` lo usan `classrooms-screen.tsx:35`, `ClassroomsApp.tsx:90` (mini agenda de Inicio) y `notifications-screen.tsx:38`.
- Datos de agenda en Inicio: `A:modules/home/dashboard/infrastructure/{private-events,miniagenda}.ts` y `W:src/features/home/dashboard/home-daily-agenda.ts:3`; cualquier cambio de tipo/color debe propagarse a la mini agenda.
- Estudio escribe eventos (`category:'EVALUATION'`) y detecta ediciones independientes comparando `category` (`agenda-integration.ts:68`).
- `apps/shared-ui/time-zones.ts` (agenda + aulas: `features/curriculum/model/classroom-zones.ts`), `AccountAvatar.tsx` (perfil, `NavbarParts.tsx`, `FoxyChatLayout.tsx`).
- `classroom-proxy.ts` sirve notificaciones y todo el dominio de aulas.

**Dependencias de orden:** (1) decidir D-A1/A2/A4/A5 antes de tocar UI (cambian contrato y BD); (2) migraciones de CHECK antes del dominio; (3) dominio → servicio/API → cliente → UI; (4) actualizar Estudio y mini agenda de Inicio en el mismo corte que los tipos; (5) primero la UI con el contrato actual (sólo presentación: diálogo del día, laterales, leyenda), después los cambios de contrato.

**Tamaño estimado:** carpeta `features/agenda` 44 archivos / 3 258 líneas (1 410 de CSS); `features/notifications` 8 / 1 167 (794 CSS); `features/identity` 20 / 1 863 (1 360 CSS); screens 133 + 110 + 239. Sólo presentación (sin contrato): ~15–25 archivos y ~1 500–2 500 líneas cambiadas, más pruebas de UI. Con contrato de tipos/colores/repetición: + dominio (`types.ts`, `validation.ts`, `repeat.ts`, `series.ts`, `reminders.ts`), 1–3 migraciones, Estudio, Inicio, ~10 pruebas de contrato/BD [estimación].

**Pruebas existentes del dominio** (`tests/`):
- Agenda (39 archivos `agenda-*`): dominio/contrato `agenda-contracts`, `agenda-recurrence`, `agenda-time`, `agenda-event-color-{model,contracts}`; transporte `agenda-client`, `agenda-http`, `agenda-client-http`, `agenda-proxy`; BD `agenda-database`, `agenda-event-color-database`, `agenda-academic`, `agenda-identity` (está en `criticalOwnedFiles`, `scripts/ci-suites.mjs:299`), `agenda-notification-parity-database`, `agenda-regressions`; UI por render `agenda-ui`, `agenda-ui-lab-parity`, `agenda-view-modes`, `agenda-visual-polish` (afirma textos como «Observaciones», «Ciudad del evento»: `tests/agenda-visual-polish.test.mjs:8-15`), `agenda-event-form-{view,editor,model,result}`, `agenda-event-color-view`, `agenda-event-details-dialog`, `agenda-editor-exact-discard`, `agenda-day-widget`, `agenda-month-polish`, `agenda-polish-presentation`, `agenda-reference-selection`, `agenda-ux-navigation`, `agenda-notification-parity{,-ui}`; módulos `agenda-feature`, `agenda-module`, `agenda-events`; helpers `agenda-ui-helpers`, `agenda-event-form-helpers`, `agenda-database-helpers` [clasificación por nombre, salvo los abiertos].
- Notificaciones: `notifications-ui-lab-parity`, `notifications-presentation`, `notification-projected-dialogs`, `audit-notifications-{contract,database}`, `brujula-notifications-{batch,complete}`, `p7-notifications{,-integration}`, `p6-notifications`, `p6-wall-client`, `backend-academic-routes`, `classroom-query-forwarding`; en el API `A:modules/home/notifications/{application/inbox.test.ts, infrastructure/projections.test.ts, infrastructure/repository.test.ts}`.
- Perfil/cuenta: `product-parity-profile-ui`, `account-avatar-selection`, `account-deletion-web`, `account-erasure-database`, `identity-feature`, `identity-composition`, `p33-*` (wrappers: registration-profile, password-change, account-deletion…), `expedition-{profile,settings}`.
- Fuente como texto: `expedition-agenda`, `expedition-notifications`, `expedition-profile`, `agenda-day-widget`, `agenda-month-polish`, `identity-feature`.
- Navegador: `brujula-material-agenda-browser`, `brujula-browser`, `brujula-complete-browser`, `entry-glass-browser`, `p7-notifications-integration` (grupo `owned-browser`).
- En la ruta `fast` hay 41 archivos del dominio (búsqueda por nombre en `scripts/complete-suite-routes.json`).

---

## 7. Inventario transversal

### 7.1 `tests/` (711 archivos)

- Raíz: 616 archivos (614 `.mjs` + 2 `.jsx`: `audit-notifications-preview.jsx`, `audit-resource-preview.jsx`); `tests/helpers/`: 91; `tests/fixtures/`: 4. Total 711.
- Por primer segmento del nombre (raíz): classroom 51 · agenda 39 · p7 37 · brujula 36 · p8 35 · study 28 · grading 26 · p9 25 · activity 25 · audit 23 · foxmind 22 · p4 20 · foxy 20 · ai 19 · p33 18 · p5 15 · home 14 · teacher 13 · p6 12 · frontend 12 · expedition 11 · parity 6 · student 5 · product 5 · p32 4 · monthly 4 · entry 4 · backend 4 · (resto ≤3: wizard, web, p3, office, database, brand, api, account, notifications 2, identity 2, …). Los `pN` son fases históricas (p3 cuentas … p9 Inicio, p31–p33 identidad).
- Dominio aproximado: aulas (classroom/classrooms/p5/pending/wizard) ~75; actividades/corrección (activity/grading/p7/p8/questionnaire) ~125; Foxy/Estudio/IA (foxy/study/ai/monthly/folder) ~75; Agenda 39; Inicio (home/p9/teacher) ~52; identidad (p3/p33/account/identity/entry/login) ~30; arquitectura/auditoría/CI (audit/architecture/ci/backend/frontend/technical/platform) ~50; visuales históricas (brujula/expedition/foxmind/parity/product/brand) ~82 [estimado por prefijo].

**Cómo se registra cada prueba (qué tocar al borrar una):**
1. `scripts/complete-suite-inventory.json` → `entries` (807 rutas: 582 de `tests/` y 225 del árbol `apps/`/`src/`) **o** `exclusions` (57: helper 9, manual 37, opt-in 5, typecheck 5, retired 1, cada una con `reason`) y `manual` (57). Validador `scripts/ci-suites.mjs:204-222`: falla con «Missing file» si la ruta no existe, «Unclassified» si un archivo descubierto no está registrado, «Duplicate».
2. `scripts/complete-suite-routes.json` → la ruta en `files` de un grupo: `fast` (567), `owned-db` (174), `owned-browser` (46), `owned-services` (9) y 20 wrappers (p33 con `--group`). Validador `scripts/ci-suites.mjs:262-288`: «Unrouted», «Unknown or excluded route file», «Required wrapper».
3. `scripts/ci-suites.mjs:2-201` → listas `study`, `pure`, `transport`, `integration-owned` (si figura) y `criticalOwnedFiles` (`:293-311`).
4. Nombres fijos en `.github/workflows/issue2-ci.yml:49-51` (p7/p8/p5-web-proxy) y patrón `tests/grading-ai-*.test.mjs` (`:56-60`); `tests/issue2-ci-workflow.test.mjs` verifica el workflow.
5. Enlaces desde documentación activa (p. ej. `docs/engineering/data-model.md:92-98`, `docs/engineering/agenda/README.md:50`) → `docs:check` falla si se borra el destino.
6. Bases: `scripts/frontend-size-baseline.json` lista archivos de **código** (no pruebas); `complexity-baseline.json` y `test-boundaries-baseline.json` no listan archivos de este dominio (0 coincidencias).
7. Pruebas de meta-inventario que lo verifican: `tests/architecture-test-discovery.test.mjs`, `tests/audit-complete-suite.test.mjs`, `tests/ci-pr-gate.test.mjs`.

**Qué corre CI** (`.github/workflows/issue2-ci.yml`):
- `push` a `main` (`:6-7`): sólo el job `verify` (docs:check, api:build, tsc web, web:build, lint:boundaries, suites `pure` y `transport` de `ci-suites.mjs`, contrato del workflow, regresiones P7/P8 nombradas y `grading-ai-*`) (`:14-60`).
- `pull_request` (`:4`): `verify` + `integration-owned` (suite `integration-owned`, `:107-131`) + `complete-suite` con grupos `fast`, `critical`, `owned-services` (`:134-160`).
- `workflow_dispatch`: además `full-suite` con `owned-db`, `owned-browser`, `wrappers` (`:164-191`).

**Pruebas frágiles ante un rediseño** (método: grep sobre `tests/*.mjs`):
| Clase | Cómo se detectó | Cantidad | Ejemplos |
|---|---|---|---|
| A. Renderizan componentes `.tsx` y afirman marcado/texto/clases | `loadTsModule('apps/web…|apps/shared-ui….tsx')` | **102** | `agenda-visual-polish` (afirma «Observaciones», orden de campos), `agenda-ui-lab-parity` (monta `Agenda`), `product-parity-profile-ui` (`AccountProfile`, «Descartar cambios»), `notifications-ui-lab-parity` (`Notifications`) |
| B. Leen fuente `.tsx`/`.css` como texto y hacen `assert.match` | `readFileSync` + cadena `.tsx`/`.css` | **35** (≈30 reales; falsos positivos como `issue2-ci-workflow`, `audit-boundaries-guard`, que leen fuente por reglas de arquitectura, no de diseño) | `expedition-{access,activities,agenda,classrooms,desk,home,library,navigation,notifications,profile}`, `brand-banners`, `brand-foundation`, `entry-glass-polish`, `platform-glass`, `agenda-month-polish`, `agenda-day-widget` |
| C. Navegador real (Playwright) | grupo `owned-browser` | **46** | `brujula-browser`, `brujula-material-agenda-browser`, `entry-glass-browser`, `foxmind-3d-*` |
| A∪B | | **122** | ≈20 % de los 614 `.mjs` de la raíz de `tests/` (denominador sin helpers ni fixtures) |
Prefijos con mayor fragilidad: `expedition-*`, `brujula-*`, `parity-*`/`product-parity-*`, `foxmind-3d-*`, `*-ui`, `*-visual*`, `*-polish*`. Las pruebas de dominio, transporte y BD no dependen del diseño.

### 7.2 `docs/documentation-map.json`

- Forma [leído]: `{ schemaVersion: 1, baseCommit (40 hex), hashPolicy (texto), activeFiles: string[] (264), moves: [] , fixedPaths: string[] (5), preserved: [], duplicateDecisions: [] }`. Validación de esquema en `scripts/documentation-manifest.mjs:13-33`. No hay «entrada» con metadatos: un documento se registra agregando su ruta a `activeFiles`.
- `fixedPaths` (deben existir siempre): `docs/foxmind-v1-functional-spec.md`, `docs/implementation-roadmap.md`, `docs/api/accounts-sessions.openapi.json`, `odd/tasks/grading-ai-issue-2.md`, `docs/work-log/README.md`.
- `npm run docs:check` = `node scripts/check-documentation.mjs` (`package.json:53`): recorre **sólo** `activeFiles` y verifica enlaces relativos y anclas (`scripts/documentation-links.mjs:18-46,67-76`), más `fixedPaths`. **Registrar no es obligatorio para pasar**: un archivo no listado no se revisa. Hoy hay sin registrar: `odd/tasks` 17 de 52 (incluido `odd/tasks/foxmind-rediseno-maqueta.md`), `docs/verification` 159 de 191, `docs/work-log` 54 de 194, `docs/product` 3 de 6.
- Lo que sí rompe `docs:check`: borrar/mover un archivo listado en `activeFiles`, o borrar/mover un destino enlazado desde un archivo activo (código, pruebas, imágenes).
- Política: «Agregar guías activas al mapa» (`docs/documentation-policy.md:32`) — es convención, no requisito técnico.
- Ejemplos: `docs/verification/pedagogical-pilots.md` y `docs/verification/flows.md` están en `activeFiles` (no en `fixedPaths` ni `preserved`); `docs/verification/flows.json` no está. Para un documento nuevo de `docs/verification/` u `odd/tasks/`: agregar su ruta a `activeFiles` (orden alfabético, como el resto) si se quiere que sus enlaces se validen.
- Prueba del validador: `tests/documentation-links.test.mjs`.

### 7.3 `docs/design/current/catalog.json`

- Forma [leído]: `{ schemaVersion, date, candidate, buildId, environment, browser, captures: [...], count: 55, note }`; cada captura: `id, role, result, width, height, scrollWidth, scrollY, headings[], alerts[], typography{family,fontReady}, shell{background,ink,accent,navWidth}, path, route, sha256, bytes` y opcionalmente `date, candidate, environment, browser` propios (migraciones Expedición del 24–26/11).
- 55 capturas (docente 26, estudiante 26, público 3) y 57 archivos en la carpeta (55 PNG + `README.md` + `catalog.json`). Por sección: agenda 4 (+ agenda-semana 1), aulas 4, cuota-ia 4, inicio 4, notificaciones 4, perfil 4, plan-aula 4, búsqueda 2, chat-estudio 2, crear-aula 2, foxy 2, menú 2, mi-estudio 2, y 1 cada una: acceso, configuración, crear-carpeta, ingresar-aula, registro, registro-datos, ajustes-aula, apunte-biblioteca, herramientas, práctica, resultado-práctica, repaso, origen-carpeta, quiz.
- Ninguna prueba ni script lee el catálogo (búsqueda `catalog.json|design/current` en `tests`, `scripts`, `apps`); sólo lo enlazan `docs/README.md:9`, `docs/implementation-roadmap.md:14` y el README de la galería. Del dominio: 14 capturas (`vigente-agenda-*` ×4, `vigente-agenda-semana-docente-1440`, `vigente-notificaciones-*` ×4, `vigente-perfil-*` ×4, `vigente-configuracion-docente-1440`).

### 7.4 `apps/web/public`

| Carpeta | Archivos | Tamaño | Cómo se referencia |
|---|---|---|---|
| `brand/` (+ `banners/`) | 29 | 812 K | `apps/shared-ui/foxmind-assets.ts:4-13` (logo, marca, wordmark); pantallas de acceso (`identity-screen.tsx:195,205`) |
| `brujula/` (+ `avatars/`) | 15 | 721 K | **vivo**: sprite de íconos `apps/shared-ui/FoxmindIcon.tsx:59`, mascota `AsyncFeedback.tsx:14`, `FoxyChatLayout.tsx:16`, avatares `D:identity/account-avatar.ts:4-7`, portadas `apps/shared-ui/brujula-assets.ts:2-3`, fuente `lexend.woff` y chevron en CSS |
| `entry-glass/icons` | 15 | 102 K | `apps/shared-ui/EntryIcon.tsx` (1 referencia) |
| `folders/` | 9 | 5,5 M | portadas/Foxy de carpetas (5 archivos de código y 18 pruebas lo nombran; el patrón `/folders/` también coincide con rutas, conteo poco fiable) |
| `fonts/` | 2 | 40 K | 1 referencia |
| `foxmind/` | 23 | 1 008 K | fuentes Literata/Nunito, avatares y escenas antiguas [inferido] |
| `foxmind-3d/` | 128 | 3,2 M | `apps/shared-ui/raster-catalog.ts` (covers 21, scenes 12, hero 12, states 9 variantes), `parity-assets.ts:4-7` (`/foxmind-3d/covers/…`), sprite `foxmind-assets.ts:14`; subcarpetas `agenda-reference` 1, `auth-reference` 4, `classrooms-reference` 6, `wizard-reference` 2, `classroom-interior` 1, `brand` 9, `icons` 45 |

Catálogos de versiones anteriores de la interfaz (por nombre y contenido): `brujula-assets.ts` (Brújula), `parity-assets.ts` (Paridad, con claves heredadas `create/explore/discover`: `parity-assets.ts:3`), carpetas `*-reference` (capturas de referencia de rediseños previos). Ojo: `/brujula/` **no** es residual: el sprite de íconos y los avatares del dominio salen de ahí. `agenda-reference/agenda-hero-960.webp` no tiene uso (§4). Los nombres `classroom-interior`, `classrooms-reference`, `wizard-reference` aparecen en CSS/TSX, pero el grep no distingue clase CSS de ruta de imagen: certeza baja sobre su uso real.

### 7.5 Estilos

- `apps/web/styles/globals.css`: 104 líneas, `@import "tailwindcss"` + `@theme` con tokens `--fm-*` y reglas base. Se importa desde `W:src/application/shell/styles/product.css` (único CSS que importa `W:pages/_app.tsx:4`) y lo referencia `apps/web/components.json` (shadcn).
- `product.css` (40 líneas) agrega 38 `@import`; `workspace.css` 40 `@import`.
- CSS modules: 28 archivos en `apps/web` + `apps/shared-ui`, 7 719 líneas en total. Mayores del dominio: `notification-center.module.css` 673, `agenda-surface.module.css` 531, `account-surface.module.css` 516.
- CSS globales no-módulo: 91 archivos, 10 844 líneas. Por familia (prefijo del nombre): `expedition-*` 17, `parity-*` 13, `brujula-*` 12, `workspace-*` 9, `foxmind-3d-*` 7, `folders-*` 6, y hojas sueltas (`academic.css` 784, `parity-ai-fidelity.css` 682, `brujula-workspaces.css` 668, `brujula-parity.css` 607, `parity-study-exact.css` 424…). Son capas superpuestas de rediseños anteriores (Brújula → Paridad → Expedición → FoxMind 3D) y el candidato natural a retiro en una migración completa, con la salvedad de las pruebas de clase B que leen estas hojas (§7.1).
