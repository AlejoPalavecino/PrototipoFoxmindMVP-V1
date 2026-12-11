> **Anexo de evidencia del [mapa de migración](../rediseno-migracion-mapa.md).** Lo escribió un relevador de sólo lectura el 2026-12-07 sobre el commit `e93df133`. El coordinador contrastó las conclusiones que usa el mapa, no cada fila: las marcadas [inferido] no se abrieron. Si este anexo y el mapa difieren, vale el mapa.

# Mapa de migración · Dominio A: Acceso, Armazón (shell) e Inicio

Relevamiento de sólo lectura sobre `claude/rediseno-migracion-mapa` (commit e93df133), 2026-12-07.
Convención: **[leído]** = abrí el código/documento y la cita apunta a la línea; **[inferido]** = deducido por nombre, importaciones o búsqueda sin leer el cuerpo completo.
Rutas relativas a la raíz del repo. `M/` = `design/foxmind-rediseno/`.

## 0. Corrección de premisa del encargo (punto a)

La maqueta **sí** muestra tres de las cuatro cosas que el encargo da por ausentes, sólo que con otra forma:

| Capacidad | En la maqueta | Diferencia real |
|---|---|---|
| Recuperar contraseña | Diálogo «Recuperar tu contraseña» desde «Olvidé mi contraseña» en `#/acceso` (`M/js/acceso.js:14`, `:53-54`) [leído] | No hay pantalla para **fijar** la contraseña nueva (`/recover-password`), que es el destino del enlace del correo. |
| Búsqueda (NavigationSearch) | Paleta Ctrl+K desde el menú (`M/js/shell.js:58-93`, `:108`; `M/js/ui.js:211`; guía `M/js/varios.js:197`) [leído] | Cambia el índice: agrega Estudiantes (docente) y Carpetas de estudio (estudiante), y no incluye destinos de navegación ni «Mi perfil/Configuración». |
| Eliminar cuenta / cancelar | «Eliminar mi cuenta» en Perfil con alerta de 14 días (`M/js/varios.js:143`, `:154`) [leído] | La maqueta dice «si volvés a entrar, la cuenta se conserva»; hoy la cuenta queda bloqueada y sólo se cancela con el enlace del correo (`/cancel-account-deletion`). No hay pantalla equivalente a esa página. |
| Verificación de correo | `#/verificar` con código de 6 dígitos (`M/js/acceso.js:30-39`) [leído] | Hoy es un enlace de un uso, no un código. |

Consecuencia: `/forgot-password` puede convertirse en diálogo, pero `/recover-password`, `/verify-email` y `/cancel-account-deletion` **son destinos de correo** codificados en las plantillas (`apps/api/src/modules/identity/mail-delivery/infrastructure/mail/templates.ts:7-15,20`), en el script que captura el token del fragmento (`apps/web/src/application/server/token-capture.ts:2`) y en `proofViews` (`apps/web/src/features/identity/model/account-view.ts:3`). No pueden desaparecer sin cambiar el flujo de correo. [leído]

---

## 1. Pantallas

### 1.1 `#/acceso` — Iniciar sesión

| Aspecto | Maqueta | App hoy |
|---|---|---|
| Ruta | `#/acceso`, sin menú lateral (`sinShell`) (`M/js/acceso.js:6-9,12-17`) [leído] | `/sign-in` y `/` → `AccountScreen view="sign-in"` (`apps/web/pages/sign-in.tsx:3`, `apps/web/pages/index.tsx:3`) con `getServerSideProps` que fija `no-store` (`apps/web/src/application/server/account-page.ts:3-7`) [leído] |
| Estructura | Columna izquierda de marca (logo crema, frase, Foxy «sillón»), caja a la derecha; en celular, logo arriba (`acceso.js:5-9`) [leído] | Cabecera con logo horizontal y enlace «Crear cuenta» arriba a la derecha; panel y guía Foxy con globo (`apps/web/src/screens/identity-screen.tsx:188-208`; escenas en `account-view.ts:17-24`) [leído] |
| Campos | Correo, contraseña con botón mostrar/ocultar, «Recordarme en este equipo», «Olvidé mi contraseña» (diálogo) (`acceso.js:10,13-15`) [leído] | Correo, contraseña, enlace a `/forgot-password` (`apps/web/src/features/identity/authentication/account-flow-forms.tsx:23-36`) [leído]. Mostrar/ocultar: [inferido] dentro de `AccountField password` (`features/identity/controls/account-field.tsx`). No hay «Recordarme». |
| Cambio a registro | Debajo del formulario («¿Todavía no tenés cuenta?») (`acceso.js:16`; guía `varios.js:194`) [leído] | Arriba a la derecha **y** debajo del formulario (`identity-screen.tsx:196-198`; `account-flow-forms.tsx:33`) [leído] |
| Errores | Aviso emergente + `aria-invalid` y foco en el campo (`acceso.js:46,55-56`) [leído] | Recuadro `notice` con `role=alert` y foco (`identity-screen.tsx:177-178,102`); mensajes por código (`features/identity/api/account-client.ts:6-19`); cuenta regresiva por `Retry-After` (`identity-screen.tsx:64,182`) [leído] |
| Sesión ya abierta | No contemplado | «Ya tenés una sesión abierta. Continuar con mi cuenta» (`account-flow-forms.tsx:26`) [leído] |
| Destino | `#/inicio` (`acceso.js:48`) [leído] | `/inicio` o la continuación segura `?next=` (`identity-screen.tsx:123-129`; `application/navigation/destinations.ts:22-36`) [leído] |
| Sólo maqueta | Botones «Como docente / Como estudiante» (`acceso.js:17`) — no migrar | — |

### 1.2 `#/registro` — Crear cuenta

| Aspecto | Maqueta | App hoy |
|---|---|---|
| Pasos | Una sola pantalla: rol (tarjetas con ícono), nombre y apellido en un campo, correo, contraseña con reglas en vivo, casilla «Tengo 13 años o más» sólo para estudiante, términos y privacidad (`M/js/acceso.js:19-27,50,58-61`) [leído] | Tres paradas «Tu rol / Tus datos / Tu correo» con sendero (`features/identity/authentication/register-steps.tsx:12,15-22,26-99`); nombre y apellido separados (`:87`); aviso «No vas a poder cambiar el rol después» (`:78`) [leído] |
| Reglas de contraseña | «12 caracteres o más», «Letras y números» (`acceso.js:23,59`) [leído] | 16–128 puntos de código (`account-client.ts:69`; spec `docs/foxmind-v1-functional-spec.md:13`) [leído] |
| Al enviar | Va a `#/verificar` con el correo cargado (`acceso.js:61`) [leído] | Respuesta genérica 202; pantalla «Revisá tu correo» dentro de la tercera parada con el correo y 3 pasos (`register-steps.tsx:13,51-63`); `POST /auth/register` no abre sesión (`apps/api/src/modules/identity/accounts/presentation/transport.ts:73-75`) [leído] |
| Sólo maqueta | «Completar con datos de ejemplo» (`acceso.js:27,57`) | — |

### 1.3 `#/verificar` — Verificar el correo

| Aspecto | Maqueta | App hoy |
|---|---|---|
| Mecanismo | Código de 6 dígitos, vence en 15 min, pegado y teclado por casilla, reenvío con cuenta regresiva de 30 s, «Cambiar el correo» que vuelve a registro (`M/js/acceso.js:30-39,62-66`) [leído] | Enlace de un uso con token en el fragmento `#token=` (`templates.ts:20`), capturado antes de hidratar (`token-capture.ts:2`); 1 h de validez y reenvío mínimo 60 s (`apps/api/src/modules/identity/domain/session-policy.ts:3-12`; spec `:13`) [leído] |
| Estados | Comprobando (puntos), error «Ese código no es el que te mandamos», éxito «Correo confirmado» → `#/bienvenida` (`acceso.js:64-66`) [leído] | Con token: «Confirmá tu dirección» + botón; sin token con sesión: «Revisá tu correo», Reenviar, Actualizar estado, Cerrar sesión; verificado: «Ir a Inicio/Mis Aulas/…»; sin sesión: `VerificationGuidance` + enlaces (`account-flow-forms.tsx:42-53`) [leído] |
| Ruta | `#/verificar` | `/verify-email` (`apps/web/pages/verify-email.tsx:3`) [leído] |

### 1.4 `#/bienvenida` — Cuenta lista (punto c)

| Aspecto | Maqueta | App hoy |
|---|---|---|
| Contenido | Ilustración de éxito, «Tu cuenta está lista, {pila}», texto por rol; docente: «Crear mi primera aula»; estudiante: «Entrar a un aula con un código» y «Crear una carpeta de estudio»; ambos «Lo hago después» (`M/js/acceso.js:41-44`) [leído] | **No existe** pantalla equivalente. Tras confirmar la verificación se muestra «Tu correo está verificado» + botón «Ir a Inicio» en la misma `/verify-email` (`account-flow-forms.tsx:49`) [leído] |
| Acción | Entra con cuenta nueva y dispara el asistente de aula, el ingreso por código o crear carpeta (`acceso.js:47-48,67`) [leído] | El primer paso equivalente está en Inicio vacío (ver 1.6) |

### 1.5 Armazón (shell): menú, buscador, saldo, rutas

| Aspecto | Maqueta | App hoy |
|---|---|---|
| Router | Hash, tabla `rutas` filtrada por rol; ruta de otro rol muestra «Esta pantalla no está en tu rol» (`M/js/shell.js:34-35,139-152`) [leído] | Next pages router; cada página monta su propia barra. `_app` sólo envuelve con `ApplicationShell` que enfoca el `h1` al cambiar de ruta y aplica `.fm3d-theme` (`apps/web/pages/_app.tsx:6-8`; `apps/web/src/application/shell/ApplicationShell.tsx:4-14`) [leído] |
| Menú | Lago, marca + plegar, «Buscar Ctrl K», ítems por rol, «Tus aulas» (todas), pie con **Saldo de IA** y **cuenta** (`shell.js:95-118`) [leído]. Docente: Inicio, Mis aulas, Agenda, Foxy AI, Notificaciones; estudiante: Inicio, Mis aulas, Mi estudio, Agenda, Notificaciones (`shell.js:96-98`) [leído] | `AppNavbar` (`apps/shared-ui/AppNavbar.tsx:31-103`): marca, plegar persistido en `localStorage` (`:34,44-47`), `NavigationSearch` (`:81`), indicador de saldo (`:82`), enlaces (`:83`), notificaciones como **panel**, no como ítem (`:84`), «Tus aulas» **sólo 3** (`:66`), **Ayuda** (`:92`; `NavbarParts.tsx:161-207`), cuenta y Configuración (`:93`; `NavbarParts.tsx:41-122`) [leído] |
| Dónde se monta | Una sola vez en `render()` (`shell.js:148-149`) | **Dos** montajes con listas de enlaces duplicadas: `AccountNavbar` (`apps/web/src/application/navigation/account-navbar.tsx:15-62`, enlaces `:53`) usado por agenda, files, foxy, notificaciones, estudio e identidad; y `ClassroomsApp` (`apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx:202-227`, enlaces `:205-209`) para Inicio y Mis aulas [leído] |
| Ítem activo | «Parada» con círculo sol (`M/css/base.css:122-129`; guía `varios.js:163`) [leído] | Fila blanca con marca naranja (`docs/design/README.md:38`) [leído] |
| Plegado / móvil | Plegado sin persistir (`shell.js:119`); quiebre 860 px con tapa móvil (`M/css/base.css:149-160`) [leído] | Plegado persistido; quiebre 1000/1001 px con cajón `<dialog>` (`AppNavbar.tsx:55,94-101`; spec `:21`) [leído] |
| Notificaciones | Ítem del menú con contador; cuenta nueva ve un solo aviso «Tu cuenta ya está lista» (`shell.js:99-102,110`) [leído] | Componente `Notifications` dentro de la barra (`account-navbar.tsx:60`; `ClassroomsApp.tsx:224-226`) y página `/notificaciones` [leído]. Fuera de este dominio salvo el contador. |
| Buscador | Paleta propia; índice local de aulas, temas, actividades (docente: todas; estudiante: publicadas), materiales, estudiantes o carpetas; sin texto muestra «Para ir rápido»; sin resultados con ilustración (`shell.js:58-93`) [leído] | `NavigationSearch` + `SearchDialog` nativo (`apps/shared-ui/NavigationSearch.tsx:7-74`) contra `GET /api/v1/classrooms/search?q=&cursor=` paginado (`apps/shared-ui/brujula-search-client.ts:3-7`); tipos `classroom/topic/material/activity` (`NavigationSearch.tsx:25`; `src/core/domain/classrooms/brujula-search.ts:9`); además filtra destinos de navegación y Mi perfil/Configuración (`NavigationSearch.tsx:61-62`) [leído] |
| Saldo de IA | Botón al pie «Saldo de IA · N % usado» + barra con clases `alta` (≥80) y `tope` (≥100) (`shell.js:38,114-115`); panel lateral «Tu saldo de IA» con % usado, frase según lo que queda, desglose por uso en %, «Qué pasa si llegás al 100 %» (`shell.js:39-51`); aviso emergente al 80 % y alerta bloqueante al 100 % (`shell.js:52-56`) [leído] | `AiQuotaIndicator` «Saldo de IA · N %» **disponible** (`apps/web/src/application/navigation/ai-quota-indicator.tsx:45-58`, etiqueta `:52`) y `Dialog` «Tu cuota mensual de IA» con **dólares** (disponible, límite, consumido, reservado) y tabla por herramienta (`:60-85`) [leído]. No hay aviso al 80 % ni ventana al 100 % [leído: búsqueda sin coincidencias de umbral en el indicador]. |
| Volver | Botón «Volver a …» (`shell.js:28`) | Migas en perfil/configuración (`identity-screen.tsx:218`) [leído]; en otras pantallas fuera de este dominio |
| Barra de la maqueta | `shell.js:122-136`, `M/css/base.css:92-98` — no migrar | — |

### 1.6 `#/inicio` — Inicio docente y estudiante

Ruta real: `/inicio` → `HomeScreen` → `ClassroomsScreen initialPresentation="home"` (`apps/web/pages/inicio.tsx:3`; `apps/web/src/screens/home-screen.tsx:3`; `apps/web/src/screens/classrooms-screen.tsx:17,26,36`) → `ClassroomsApp` estado `presentation` (`ClassroomsApp.tsx:82,273-286`) → `Home` (`apps/web/src/features/home/dashboard/Home.tsx:36-164`) [leído]. **Inicio no es una pantalla independiente: vive dentro de la colección de aulas.**

| Bloque | Maqueta | App hoy |
|---|---|---|
| Banda de bienvenida | Escena por rol (`inicio-docente-1200.webp`/`inicio-estudiante-1200.webp`), fecha, «Hola, {pila}», texto armado con datos (entregas que esperan y de qué curso, la más antigua; clase de hoy; o «Estás al día»), 2–3 acciones (`M/js/inicio.js:12-15,66-71,85-90`) [leído] | `HomeGreeting`: fecha, «Hola/Buen día», resumen con cantidad (`Home.tsx:165-197`), ruta del día (`:209-218`), acciones «Crear actividad/Crear aula» + «Preparar con Foxy» (docente) o «Continuar actividad» + «Mi estudio» (estudiante) (`:219-245`), globo urgente (`:247-252`), `foxy-saludo-640.webp` (`:253-261`) [leído] |
| Primera vez docente | Banda «Te damos la bienvenida», «Crear mi primera aula», «Conocer a Foxy», tarjeta «Cómo sigue» con 3 pasos (`inicio.js:60,64-65`) [leído] | Si `participation === 'none'`: bloque «Tu próximo paso empieza acá» + botón «Crear mi primera aula» y, debajo, el tablero completo vacío (`Home.tsx:69-101`) [leído] |
| Primera vez estudiante | Banda + «Ingresar con un código» y «Crear una carpeta de estudio» + 3 pasos (`inicio.js:83-84`) [leído] | Mismo bloque: «Unirme con código» o «Ver invitaciones» o «Ver mis aulas» si hay archivadas; **sin** crear carpeta (`Home.tsx:79-99`) [leído] |
| Semáforo (docente) | Barra única con 4 segmentos (Al día, Para mirar, Prioridad, Sin evidencia) y leyenda; desplegable propio de aula; «Para mirar primero» con motivo y enlace a la ficha del estudiante en el aula; vacío «nadie necesita una mirada urgente» o «Todavía no hay estudiantes» (`inicio.js:34,39-49,58`) [leído] | `TeacherSupportWidget` (`apps/web/src/features/teacher-support/TeacherSupportWidget.tsx:15-54`): 3 contadores Alta/Media/Baja (`:25-29`; `SupportPriority.tsx:4-5`), filtro de aula en diálogo (`:56-72`), 3 filas con «Ver ficha» que abre `TeacherSupportDialog` en el mismo Inicio (`:31-38`), «Ver todos/Cargar más» (`:44-50`); excluye `insufficient` (`:12`) [leído] |
| Por acompañar (docente) | Tarjeta con pestañas «Entregas N» / «Consultas N»; cada actividad con contador y «Corregir» a la entrega más antigua sin nota (`inicio.js:50-57`) [leído] | `HomePriorities` «Por acompañar» con pestañas review/queries, **orden asc/desc** y reintento por módulo (`apps/web/src/features/home/queue/HomePriorities.tsx:55-56,69,168-170`; `Home.tsx:104-125`) [leído] |
| Hoy / Lo que viene | Docente: «Hoy» con tira semanal y horario del día + «Crear evento» (`inicio.js:18-24`); estudiante: «Lo que viene» próximos 4 cierres/eventos (`inicio.js:26-30`) [leído] | `HomeMiniagenda` con agenda del día (`Home.tsx:126-136`; `features/home/dashboard/HomeMiniagenda.tsx`) [inferido en detalle; leído el uso] |
| Tus aulas | Lista de todas las aulas con portada y avance «N de M temas dados» (`inicio.js:61,73`) [leído] | `HomeClassCards` hasta 3 aulas activas con avance del plan (`Home.tsx:138-144`; `docs/engineering/home/README.md:23`) [leído] |
| Lo que tenés abierto (estudiante) | Pendientes ordenados por cierre; TP muestra «Borrador guardado · N archivos» o «Todavía no subiste»; cuestionario muestra «h de n respondidas»; botón Empezar/Continuar (`inicio.js:93-99`) [leído] | `HomePriorities` rama estudiante «Tu próximo paso» sobre `modules.pending` (`HomePriorities.tsx:69,202-204`) [leído] |
| Devoluciones nuevas (estudiante) | Tarjeta con nota y «con devolución escrita» (`inicio.js:92`) [leído] | **No se muestra**. El módulo `feedback` existe en el contrato y la API lo calcula, pero ningún componente vigente lo consume (sección 4) [leído] |
| Seguí donde dejaste (estudiante) | Progreso de estudio y sugerencia de Foxy, enlaza a la carpeta (`inicio.js:100-102`) [leído] | **No existe** en Inicio [leído: `HomeResponse` no tiene datos de estudio, `src/core/domain/home/home.ts:64-70`] |
| Carga / error | No hay estados de carga ni error | «Estamos preparando tus próximos pasos…» y error global con «Reintentar» (`Home.tsx:44-59`); error por módulo (`use-home.ts`) [leído] |
| Crear actividad | Botón directo al aula 1 (`inicio.js:66,71`) que abre «¿Cómo la querés crear?» (`M/js/actividades.js:40`) [leído] | Selector paginado de aulas `HomeRoomPicker` que exige confirmar destino (`Home.tsx:145-161`; spec `:31`) [leído] |

### 1.7 Componentes de la app que quedarían sin uso si se migra tal cual (resumen; detalle en §4)

`RegisterSteps` y su sendero, `VerificationGuidance`, `accountScene`/guía con globo, `AccountFlowForms.Forgot` (si pasa a diálogo), `HomeGreeting`, `HomeClassCards` (si se usa la lista nueva), `TeacherSupportWidget` tal como está (contadores y diálogo de filtro), `AiQuotaIndicator` (vista en dólares), `NavigationSearch/SearchDialog` (si la paleta nueva lo reemplaza), `ShellHelp` (Ayuda), el cajón `NavbarDrawer`, y las hojas Brújula/Expedición de acceso, navegación e Inicio.

---

## 2. Inventario de endpoints existentes del dominio

Registro en la API: `installIdentityTransport` (`apps/api/src/bootstrap/application.ts:147`), `installHomeTransport` (`:149`), `installAiQuotaTransport` (`:150`); rutas académicas en `apps/api/src/bootstrap/academic-http.ts:80` (catálogo/búsqueda), `:87` (semáforo), `:89` (notificaciones) [leído]. Contrato externo de cuentas: `docs/api/accounts-sessions.openapi.json` (13 rutas, consumido por CI según `AGENTS.md`) [leído].

### 2.1 Identidad (proxy web genérico `apps/web/pages/api/v1/[...path].ts` → `proxyAccountRequest`, lista blanca en `apps/web/src/application/server/identity-proxy.ts:4-12`)

| Método y ruta | Registro API | Contrato / tipos | Consumidores web | Pruebas que lo llaman (muestra) |
|---|---|---|---|---|
| GET `/auth/session` | `modules/identity/accounts/presentation/transport.ts:14,111-112` [leído] | `AccountSession` (`features/identity/api/account-client.ts:4-5`) | `account-client.ts:46` → todas las pantallas con `createAccountClient()` (`screens/identity-screen.tsx:13,70`, `classrooms-screen.tsx:14`, `agenda-screen.tsx:13`, `files-screen.tsx:9`, `foxy-screen.tsx:12`, `notifications-screen.tsx:14`, `study-screen.tsx:48`, `PrivateFilePanel.tsx:12`) [leído] | `p33-identity-http`, `login-inicio-integration`, `p4/p5-session-bridge` [inferido] |
| GET `/auth/csrf` | `transport.ts:14,113-115` | `csrfToken` | `account-client.ts:50,60`; `clients/classroom-client.ts:11`; `clients/agenda-client.ts:6` [leído] | `p33-identity-security` [inferido] |
| POST `/auth/register` | `transport.ts:73-75` (202 genérico) | cuerpo `accountRole, firstName, lastName, email, password` (`identity-screen.tsx:157`; `register-steps.tsx:87-89`) | `register-steps.tsx:32` vía `submit` [leído] | `p33-registration-profile`, `exclusive-account-role` [inferido] |
| POST `/auth/login` | `transport.ts:69-72` | sesión + cookie `__Host-` | `account-flow-forms.tsx:27` [leído] | `login-inicio-integration` |
| POST `/auth/logout` | `transport.ts:103-107` | 204 | `identity-screen.tsx:173`; `AccountNavbar` vía `accountActions` [leído] | — |
| POST `/auth/email-verification/confirm` | `transport.ts:76-79` | `{token}` 43 chars del fragmento | `account-flow-forms.tsx:45-46` [leído] | `p33-verification`, `p33-verification-runner` |
| POST `/auth/email-verification/resend` | `transport.ts:80-82` | 202, reenvío ≥60 s | `account-flow-forms.tsx:48` [leído] | `p33-verification` |
| POST `/auth/password-recovery/request` | `transport.ts:83-85` | 202 genérico | `account-flow-forms.tsx:58` [leído] | `p33-recovery` |
| POST `/auth/password-recovery/confirm` | `transport.ts:86-89` | `{token,newPassword}`; limpia cookie | `account-flow-forms.tsx:69` [leído] | `p33-recovery`, `p33-recovery-runner` |
| GET/PATCH `/account` | `transport.ts:101-102,109-110` | `AccountUser` | `identity-screen.tsx:73,133` (perfil) [leído] | `account-avatar-selection` |
| POST `/account/password` | `transport.ts:90-93` | 204 + rotación | `features/identity/settings/account-settings.tsx` [inferido] | `p33-password-change` |
| POST `/account/deletion` | `transport.ts:18,94-97` (sólo con bandera) | `{confirmation:'ELIMINAR'}` → `deleteAfter` | `identity-screen.tsx:117-122,160`; `account-settings.tsx` [leído/inferido]; bandera web `apps/web/pages/settings.tsx:5-8` [leído] | `p33-account-deletion`, `account-deletion-web` |
| POST `/auth/account-deletion/cancel` | `transport.ts:98-100` (sólo con bandera) | `{token}` | `account-flow-forms.tsx:79-90` [leído] | `account-deletion-web`, `p33-account-deletion` |

Trabajos en segundo plano ligados: buzón de correo (`bootstrap/identity-runtime.ts:44,56`; `modules/identity/mail-delivery/infrastructure/outbox/worker.ts`) y purga de controles/cuentas (`identity-runtime.ts:48-53`) [leído]. Scripts que llaman a `/auth/*` para sembrar: `scripts/activity-ai-live-seed.mjs`, `scripts/folder-preview.mjs`, `scripts/foxy-browser-seed.mjs`, `scripts/student-ai-real-live.mjs` [inferido por búsqueda].

### 2.2 Inicio (proxy `apps/web/pages/api/v1/home/[[...path]].ts` → `proxyHomeRequest`, `apps/web/src/application/server/home-proxy.ts:17`)

| Método y ruta | Registro API | Contrato | Consumidor web | Pruebas |
|---|---|---|---|---|
| GET `/home?timeZone=` | `apps/api/src/bootstrap/home-host.ts:8-15`; `modules/home/dashboard/presentation/http.ts:11-36`; servicio `modules/home/dashboard/application/service.ts:11-23` (calcula **los 9 módulos**) [leído] | `HomeResponse` (`src/core/domain/home/home.ts:64-70`), validación `src/core/domain/home/validation.ts` | `application/clients/home-client.ts:3,22-25` → `use-home.ts` → `Home.tsx:38` (`classrooms-screen.tsx:36`) [leído] | `p9-home-client`, `p9-home-integration`, `home-by-role`, `home-queue-complete` |
| GET `/home/modules/{pending,review,feedback,agenda,queries,materials,classrooms,drafts,submitted}?timeZone=&cursor=&order=` | `http.ts:20` (regex) [leído] | `HomeModuleResponse` (`home.ts:73-75`); `order` sólo review/queries (`docs/engineering/home/README.md:21`) | `home-client.ts:26-32`; `use-home.ts` (classrooms, review, queries); `HomeMiniagenda` (agenda) [leído/inferido] | `home-order`, `home-order-database`, `p9-home-recovery-integration` |

### 2.3 Saldo de IA (proxy `apps/web/pages/api/v1/ai-quota/[[...path]].ts` → `apps/web/src/application/server/ai-quota-proxy.ts:19`)

| Método y ruta | Registro API | Contrato | Consumidor web | Pruebas |
|---|---|---|---|---|
| GET `/ai-quota` | `apps/api/src/bootstrap/ai-quota-transport.ts:12-29`; `bootstrap/ai-quota-http.ts:21-51` [leído] | `AiQuotaSnapshot` (`src/core/contracts/ai-quota.ts:33-43`); lectura `apps/api/src/platform/ai/monthly-budget.ts:91-120` | `application/clients/ai-quota-client.ts:54-74` (respaldo) [leído] | `monthly-ai-quota-transport`, `monthly-ai-quota-client`, `monthly-ai-quota-database` |
| GET `/ai-quota/events` (SSE, cada 900 ms) | `ai-quota-http.ts:16-18,52-97` [leído] | mismo snapshot, `id:` = versión | `ai-quota-client.ts:76-93` → `ai-quota-indicator.tsx:48` [leído] | `ai-quota-completion-race`, `monthly-ai-quota-errors` |

Scripts: `scripts/simulate-ai-quota.mjs`, `scripts/ai-quota-simulation.mjs`, `scripts/consumo-cuota-por-capacidad.sql`, `scripts/reconcile-ai-cost.mjs` (`docs/engineering/ai/README.md:19,39-41`) [leído en doc].

### 2.4 Rutas académicas usadas por el armazón e Inicio (proxy `apps/web/pages/api/v1/classrooms/[[...path]].ts`, reglas en `apps/web/src/application/server/classroom-proxy.ts:15-19`)

| Método y ruta | Registro API | Contrato | Consumidor web |
|---|---|---|---|
| GET `/classrooms/search?q=&cursor=` | `modules/classrooms/catalog/presentation/academic-routes.ts:12-13`; SQL `modules/classrooms/catalog/infrastructure/brujula-search.ts:28-47` (13 por página) [leído] | `BrujulaSearchPage` (`src/core/domain/classrooms/brujula-search.ts:9,35-43`) | `apps/shared-ui/brujula-search-client.ts:3-7` ← `account-navbar.tsx:28`, `ClassroomsApp.tsx:91` [leído] |
| GET `/classrooms/teacher-support?page=&classroomId=&roster=` | `modules/grading/progress/presentation/teacher-support-routes.ts:8-27`; servicio `modules/grading/progress/application/teacher-support.ts:83-99` [leído] | `TeacherSupportList` (`src/core/contracts/teacher-support.ts:18-25`) | `application/transport/teacher-support-client.ts:6-11` ← `ClassroomsApp.tsx:89` → `TeacherSupportWidget` (`:276`) [leído] |
| GET `/classrooms/{aula}/members/{est}/support[/evidence/{intento}]` | `teacher-support-routes.ts:13-24` [leído] | `TeacherSupportRecord`, `TeacherSupportEvidence` (`teacher-support.ts:37-58`) | `teacher-support-client.ts:12-30` ← `TeacherSupportDialog` (ficha) [inferido] |
| GET/POST `/classrooms/{aula}/members/{est}/support/writing[/evidence/{intento}]` | `modules/grading/student-analysis/presentation/teacher-writing-routes.ts:9-11`; `academic-http.ts:16` [leído] | `TeacherWritingAnalysis` (`src/core/contracts/teacher-writing.ts`) | `TeacherWritingPanel.tsx` dentro de la ficha [inferido] |
| GET `/classrooms` (listado teach/study) | catálogo [inferido] | `Classroom` | «Tus aulas» del menú: `account-navbar.tsx:31-37`, `ClassroomsApp.tsx:204` [leído] |
| GET `/classrooms/notifications/page` (contadores) | `modules/home/notifications/presentation/academic-routes.ts:11-14` [leído] | `unreadCount` (`docs/engineering/home/README.md:33`) | `features/notifications` en la barra [inferido] — dominio Notificaciones |

---

## 3. Contratos frente a la maqueta

| Dato o acción de la maqueta | Endpoint / contrato / proxy / módulo | Estado | Detalle |
|---|---|---|---|
| Iniciar sesión con correo y contraseña | `POST /auth/login`, `identity-proxy`, `identity/accounts` | **SE MANTIENE** | «Recordarme» no tiene soporte (sesión fija 30 min/12 h, `session-policy.ts:4-5`): decisión abierta (§5). |
| Mostrar/ocultar contraseña | UI | SE MANTIENE | Sin contrato. |
| «Olvidé mi contraseña» como diálogo | `POST /auth/password-recovery/request` | **SE MANTIENE** (UI cambia) | El aviso de la maqueta dice «Vence en 30 minutos» (`acceso.js:54`); la regla es 15 min (`session-policy.ts:7`). Texto a corregir, no contrato. |
| Fijar contraseña nueva desde el correo | `POST /auth/password-recovery/confirm`, `/recover-password` | **SE MANTIENE** | La maqueta no la dibuja; hay que diseñarla con el armazón de acceso nuevo. |
| Crear cuenta en una pantalla | `POST /auth/register` | SE MANTIENE si se conservan nombre y apellido separados | La maqueta usa un solo campo «Nombre y apellido» (`acceso.js:21`) y el contrato exige `firstName` y `lastName` (`register-steps.tsx:87`). Separarlo en la UI evita tocar el contrato. Casilla «13 años o más»: **SE CREA** sólo si se decide (§5); propuesta: campo booleano `ageConfirmed` obligatorio para `student`, rechazo 400 `VALIDATION_ERROR`, persistido en `users` con fecha. |
| Verificar con código de 6 dígitos | `POST /auth/email-verification/confirm` (hoy `{token}` de 43 chars) | **SE MODIFICA / SE CREA** (sólo si se decide) | Propuesta: `POST /auth/email-verification/code` `{email, code}` con sesión opcional; código de 6 dígitos con hash en `account_tokens`, 15 min, intentos limitados por `account_action_controls`; correo con código además del enlace. Choca con spec `:13` (1 h, enlace). Hoy el registro no abre sesión: para llegar a `#/verificar` con el correo cargado alcanza el estado del cliente, pero después de verificar hace falta iniciar sesión (spec `:11`). |
| «Reenviar el código en 0:30» | `POST /auth/email-verification/resend` | SE MANTIENE (texto) | Regla vigente 60 s (`session-policy.ts:8`). |
| «Cambiar el correo» | — | **SE CREA** sólo si se decide | No hay cambio de correo (spec `:17` «No se infieren … cambio de email»). Alternativa sin contrato: volver a registro con otro correo (la cuenta anterior queda sin verificar). |
| Bienvenida por rol | `GET /auth/session` (`accountRole`, `firstName`) | SE MANTIENE | Pantalla nueva sin contrato nuevo. |
| Menú por rol + «Tus aulas» | `GET /auth/session`, `GET /classrooms` | SE MANTIENE | La maqueta lista todas las aulas; hoy se cortan en 3 (`AppNavbar.tsx:66`). Decisión de UI. |
| Contador de notificaciones en el menú | `GET /classrooms/notifications/page` (`unreadCount`) | SE MANTIENE | Pasa de panel a ítem; dominio Notificaciones. |
| Buscador Ctrl+K: aulas, temas, actividades, materiales | `GET /classrooms/search` | SE MANTIENE | Respuesta paginada de servidor; la maqueta filtra local. |
| Buscador: Estudiantes (docente) y Carpetas de estudio (estudiante) | `BrujulaSearchItem.kind` | **SE MODIFICA** | Agregar `kind: 'student'` (sólo docente dueño, inscripciones vigentes; destino ficha en aula) y `kind: 'study-folder'` (sólo dueño). Cambia `src/core/domain/classrooms/brujula-search.ts:9,35-43`, la consulta `brujula-search.ts` de la API, `brujulaSearchHref` y las pruebas `brujula-search-*`. Alternativa: dejarlo para después. |
| Buscador: destinos de navegación y Mi perfil/Configuración | UI (`NavigationSearch.tsx:61-62`) | Decisión abierta | La maqueta no los muestra. |
| Saldo de IA en % usado con barra | `AiQuotaSnapshot` (`ai-quota.ts:33-43`) | **SE MANTIENE** (cálculo en cliente) | `% usado = (consumed + reserved) / limit`. Hoy se muestra **% disponible** (`ai-quota-indicator.tsx:50-52`): se invierte. |
| Desglose «En qué lo usaste» en % | `tools[]` (`ai-quota.ts:25-31`) | SE MANTIENE | % por herramienta = `consumed/limit`; la maqueta agrupa usos con otros nombres (`data.js:118-119`) que no coinciden con las capacidades reales (`ai-quota-indicator.tsx:12-41`): hace falta una tabla de agrupación. |
| «Se renueva el …» | `renewsAt` | SE MANTIENE | |
| Sin dólares en la UI | `*Microusd` | SE MANTIENE (contrato) / UI cambia | El contrato puede seguir en microdólares; sólo deja de mostrarse. `features-by-role.md:9` dice «Consultar USD 5/USD 3»: hay que actualizar la matriz. |
| Aviso emergente al 80 % | SSE `/ai-quota/events` | SE MANTIENE + estado de cliente | Derivable en cliente. «Avisar una sola vez por período» necesita marca persistida (navegador o servidor): decisión abierta. |
| Ventana al 100 % y Foxy bloqueado | `AI_MONTHLY_BUDGET_EXCEEDED` (`monthly-budget.ts:138`; `ai-quota.ts:4-23`) | SE MANTIENE | Hoy cada pantalla de IA muestra su propio texto (≈10 archivos, ver §6). |
| «No hay tope por día» | Tope diario por actor: `platform/ai/text-budget.ts:49-60` (`AI_BUDGET_EXCEEDED`), configuración `platform/ai/configuration.ts:27-33`; tabla `ai_usage_daily` | **SE MODIFICA** (API) | Quitar el tope diario **por usuario** en dólares y por solicitudes; conservar o no el global (`AI_GLOBAL_DAILY_BUDGET_EXCEEDED`) está explícitamente sin decidir (`docs/engineering/ai/README.md:93`). Cruza dominios (Foxy, Estudio, actividades, plan, corrección). |
| Inicio docente: banda con entregas que esperan, curso y la más antigua | `modules.review` (`ReviewItem.needsReview`, `oldestSubmittedAt`, `classroom.division`) | SE MANTIENE | `home.ts:30-34`. |
| Inicio docente: «Hoy tenés clase a las 8» | `modules.agenda` | SE MANTIENE | Requiere `category: 'class'` en eventos (`AgendaItem.category`, `home.ts:44-46`) [inferido]. |
| Inicio docente: «Corregir» a la entrega más antigua sin nota | `ReviewItem.target` (`submissions` con `attemptId?`) | SE MANTIENE [inferido] | Verificar que el target lleve el intento más antiguo. |
| Semáforo: 4 segmentos con «Sin evidencia» | `TeacherSupportList.counts {high,medium,low}` (`teacher-support.ts:20`; servicio `teacher-support.ts:90-92`) | **SE MODIFICA** sólo si se decide | Agregar `counts.insufficient`. Contradice spec `:29` y la propuesta (`docs/product/acompanamiento-docente-propuesta.md:9`): «Sin evidencia suficiente se consulta desde Estudiantes». |
| Semáforo: motivos por notas («Bajó en las dos últimas notas», «Promedio por debajo de 5») | `supportReason` (`SupportPriority.tsx:20-38`) basado en entregas vencidas | Decisión abierta (no SE MODIFICA) | La regla vigente excluye la tendencia del color (`acompanamiento-docente-propuesta.md:19-24`). |
| Semáforo: «Para mirar primero» abre la ficha en el aula | `/classrooms/{aula}/members/{est}/support` | SE MANTIENE | Hoy la ficha se abre como diálogo en Inicio (`TeacherSupportWidget.tsx:52`); la maqueta navega a `#/aula/mat/estudiantes/e2`. |
| Por acompañar: Entregas / Consultas con contador | `modules.review`, `modules.queries` | SE MANTIENE | La maqueta no muestra el orden asc/desc que exige spec `:31`. |
| Estudiante: Lo que tenés abierto con progreso | `modules.pending` (`PendingItem.questionProgress`, `state`, `attemptId`) | SE MANTIENE / **SE MODIFICA** parcial | Falta la cantidad de archivos del borrador de un trabajo práctico («Borrador guardado · 2 archivos»): agregar `draftAttachments?: number` a `PendingItem` (`home.ts:24-29`) y a `queries-pending.ts`. |
| Estudiante: Devoluciones nuevas | `modules.feedback` (`FeedbackItem`, `home.ts:35-39`) | SE MANTIENE (contrato) | Ya lo calcula la API y nadie lo muestra. Contradice spec `:27` («sin bloques adicionales en Inicio»): decisión abierta. |
| Estudiante: Seguí donde dejaste (estudio) | — | **SE CREA** sólo si se decide | Propuesta: módulo `study` en `/home` (sólo estudiante): última carpeta con actividad, tema, aciertos de la última práctica y sugerencia; lectura desde el dominio Estudio, sin IA en la lectura. |
| Estudiante: Lo que viene (4 próximos) | `modules.agenda` (+ `preview`) | SE MANTIENE | |
| Tus aulas con avance | `modules.classrooms` (`planProgress`) | SE MANTIENE | Muestra todas vs. 3 (`docs/engineering/home/README.md:23`). |
| Crear actividad desde Inicio | `HomeRoomPicker` + `modules.classrooms` | SE MANTIENE | La maqueta salta al aula 1; spec `:31` exige confirmar destino. |
| Primera vez (docente/estudiante) | `participation`, `memberships`, `setup` (`home.ts:64-67`) | SE MANTIENE | Para ofrecer «Crear carpeta» en la primera vez del estudiante hace falta saber si tiene carpetas: hoy no está en `/home` (sí en `/study-folders`). |
| Módulos `materials`, `drafts`, `submitted` | `service.ts:16-18` los calcula siempre | Decisión abierta | Ninguna pantalla nueva ni vigente los consume (§4). La maqueta no decide retirarlos. |

---

## 4. Candidatos a retiro

Ninguna fila es SE ELIMINA decidido por la maqueta: la maqueta y su registro no deciden retirar nada de este dominio (`docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md:13,20`; `odd/tasks/foxmind-rediseno-maqueta.md:34` excluye cambios en `apps/`). Son candidatos **si** se migra como la maqueta. Certeza: **alta** = ya hoy sin consumidor de producción (sólo pruebas) o reemplazo 1:1; **media** = queda huérfano si se adopta la pantalla nueva tal cual; **baja** = depende de una decisión abierta de §5.

### 4.1 Código web

| Candidato | Consumidores hoy | Certeza | Nota |
|---|---|---|---|
| `features/home/dashboard/HomeShortcuts.tsx` (+ `HomeTeacherTools`, `ClassroomActions`) | sólo pruebas (búsqueda `HomeShortcuts\|HomeTeacherTools\|ClassroomActions` en `apps/` sin importadores de producción) [leído] | **alta** (ya huérfano) | |
| `HomeFocus`, `HomeModulePanel`, `HomeWorkList`, `HomeModule` | sólo pruebas / entre sí [leído] | **alta** (ya huérfano) | `HomeModule` sólo lo usa `HomeFocus`. |
| `homeFoxySuggestion`, `homeActivityStats`, `homeSetupSummary` (`home-presentation.ts`) | sólo pruebas [leído] | **alta** | |
| `HomeGreeting` (`Home.tsx:165-265`) | `Home.tsx` | media | Reemplazado por la banda (`inicio.js:12-15`). |
| `HomePriorities`, `HomeMiniagenda`, `HomeClassCards`, `HomeRoomPicker` (`Home.tsx:104-161`) | `Home.tsx` | media / baja | `HomeRoomPicker` sólo si se acepta crear actividad sin confirmar aula (contradice spec `:31`): **baja**. |
| `TeacherSupportWidget.tsx` (forma actual: diálogo de filtro, 3 contadores) | `ClassroomsApp.tsx:276` [leído] | media | Se rehace como semáforo; `SupportPriority.tsx` sigue vivo en Estudiantes. |
| `apps/shared-ui/AppNavbar.tsx`, `NavbarParts.tsx` (`ShellLinks`, `ShellAccount`, `NavbarDrawer`, `ShellHelp`) | `account-navbar.tsx`, `ClassroomsApp.tsx:202-227` [leído] | media | El armazón nuevo reemplaza ambos montajes. `ShellHelp` sin equivalente en maqueta → **baja** (§5). |
| `navigation/ai-quota-indicator.tsx` (forma: «% disponible», diálogo en USD) | `account-navbar.tsx:49`, `ClassroomsApp.tsx:203` [leído] | media | El cliente `ai-quota-client.ts` se mantiene. |
| `NavigationSearch.tsx` (forma actual) | `AppNavbar.tsx:81` [leído] | media | La paleta nueva consume el mismo cliente. |
| `features/identity/authentication/register-steps.tsx` (pasos, avatares por rol) | `identity-screen.tsx` [leído] | media | Registro de una pantalla (`acceso.js:19-27`). |
| `ForgotPasswordForm` + página `/forgot-password` | `account-flow-forms.tsx:55-64`; `pages/forgot-password.tsx:3` [leído] | baja | Pasa a diálogo; conviene conservar la ruta como redirección porque la citan pruebas y documentos (§6). |
| `/recover-password`, `/verify-email`, `/cancel-account-deletion` | enlaces de correo (`templates.ts:20`) | **no retirar** | Son destinos de correo; sólo cambia su presentación. |
| `identity-screen.tsx` diseño de entrada (`188-208`: logo horizontal, cambio arriba, `foxy-saludo`) | — | media | |
| `AiProgress.tsx`, `AsyncFeedback` | muchos dominios | **no retirar** | `foxyCarga` (`ui.js:179-192`) usa pasos temporizados y choca con «never an invented timer» (`AiProgress.tsx:4`): §5. |

### 4.2 Estilos

| Candidato | Certeza | Nota |
|---|---|---|
| `parity-home.css`, `expedition-home.css` (vía `product.css`); `home-warm*`, `home-reference*`, `sky-home`, `teacher-home`, `workspace-home` (vía `workspace.css`) | media | Inicio nuevo con `ui.css`/`base.css`. Verificar selectores compartidos con aulas antes de retirar. |
| Estilos de la barra en `expedition-navigation*`/`parity-*` y `foxmind-3d-tokens.css` (`.fm3d-theme`) | baja | Capa global con especificidad `#foxmind-product.fm3d-theme`; afecta a todos los dominios. |
| `foxmind-typography.css` (Fredoka) | baja | Lo siguen usando ~12 hojas fuera de este dominio. |
| `apps/shared-ui/design-tokens.css` | baja | Capa base de todo el producto; el retiro va al final, cuando ningún dominio dependa. |

### 4.3 Imágenes de `apps/web/public`

| Archivo | Uso hoy | Certeza |
|---|---|---|
| `brujula/avatars/foxy-classic.webp`, `foxy-explorer.webp` | `register-steps.tsx:8-11` | media (si el registro deja de mostrar avatares por rol; ojo: `account-avatar-selection` en perfil) |
| `foxmind-logo-horizontal.webp` | `identity-screen.tsx`, `foxmind-assets.ts` | baja (otros usos) |
| `foxy-saludo-640` | `Home.tsx:253-261`, `identity-screen.tsx:205` | media |
| `public/fonts/fredoka-variable.woff2` | `foxmind-typography.css` | baja |
| `public/foxmind/nunito.ttf` | `parity-foundation.css:2` | baja (la maqueta trae woff2 propias, `base.css:8-10`) |
| **Faltan** (no existen): `foxy-sillon`, `foxy-celu`, `foxy-puf`, `foxy-libros`, `foxy-exito`, `foxy-pensando` | — | Hay que exportarlas de la maqueta. |

### 4.4 Servidor, contratos y datos

| Candidato | Consumidores | Certeza | Columna prisma (sólo listar) |
|---|---|---|---|
| Módulos `materials`, `drafts`, `submitted` de `/home` (`service.ts:16-18`, `HOME_MODULES` `home.ts:5`) | ninguna pantalla los muestra; `drafts` sólo `HomeFocus` huérfano [leído] | baja (§5) | — |
| Módulo `feedback` | ninguna pantalla hoy; la maqueta lo usaría | **no retirar** | — |
| Tope diario por actor (`text-budget.ts:49-60`, `AI_DAILY_ACTOR_BUDGET_USD`) | todos los servicios de IA | baja (decisión §5) | `ai_usage_daily` (~`prisma/schema.prisma:1005-1017`): **no** queda sin uso mientras siga el tope global. |
| Mensajes de tope diario en web (≈10 archivos, §6) | IA en varios dominios | baja | — |
| `docs/api/accounts-sessions.openapi.json` | CI | **no retirar** (`AGENTS.md`) | — |
| Tablas de cuenta | — | — | `users` (`deletion_requested_at`, `deleted_at`), `sessions`, `account_tokens`, `account_action_controls`, `ai_monthly_reservations`, `ai_monthly_budget_movements`: todas siguen en uso. |

### 4.5 Pruebas, inventario de suite y documentación

| Candidato | Certeza | Nota |
|---|---|---|
| Pruebas de componentes huérfanos de Inicio: `home-polish-presentation`, `home-refinement-copy`, `home-reference-dashboard`, `home-reference-summary`, `teacher-home-polish`, `home-warm-navigation`, `home-parity-navigation`, `expedition-home`, `brujula-home-complete` | media | Se reescriben, no se borran sin reemplazo; cada una tiene entrada en `scripts/complete-suite-inventory.json`. |
| Pruebas de la barra: `expedition-navigation`, `p6-mobile-navigation`, `auth-reference-navigation`, `brujula-search-ui` | media | Reescribir sobre el armazón nuevo. |
| Pruebas de acceso visual: `entry-glass-{browser,client,polish}`, `expedition-access`, `brujula-auth-parity`, `foxmind-3d-flows-account` | media | |
| Pruebas que citan `/forgot-password`: `brujula-browser`, `entry-glass-browser`, `folder-platform`, `helpers/auth-reference`, `platform-polish`, `p3-browser` | baja | Si `/forgot-password` redirige, siguen valiendo. |
| `tests/brand-foundation.test.mjs` | **no retirar** | Fija valores de tokens: se actualiza junto con la decisión de tokens. |
| Capturas `docs/design/current/`: `vigente-acceso-publico-1440`, `registro-publico-1440`, `registro-datos-publico-390`, `inicio-{docente,estudiante}-{1440,390}`, `busqueda-docente-{1440,390}`, `cuota-ia-{docente,estudiante}-{1440,390}`, `menu-{docente,estudiante}-390` | media | Se reemplazan al cerrar cada corte. |
| Docs: `docs/engineering/home/README.md` (3 aulas, orden), `docs/design/README.md` (Nunito, foco #2463c9), `docs/product/features-by-role.md:9` (USD), `docs/engineering/ai/README.md:3-15,91-95` | — | Actualizar, no retirar. |

---

## 5. Decisiones abiertas

| # | Tema | Maqueta | Producto / especificación | Recomendación |
|---|---|---|---|---|
| D1 | Largo de contraseña | 12 caracteres con letras y números (`acceso.js:23`) | 16–128 (`docs/foxmind-v1-functional-spec.md:13`; `account-client.ts:69`) | Mantener la regla vigente y corregir el texto de la maqueta. |
| D2 | Verificación | código de 6 dígitos, 15 min, reenvío 30 s, «Cambiar el correo» (`acceso.js:30-39`) | enlace de un uso, 1 h, reenvío 60 s; sin cambio de correo (spec `:11,13,17`) | Mantener enlace; pantalla «revisá tu correo» con el estilo nuevo. El código es un cambio de seguridad (R2 + C). |
| D3 | Registro → verificar con sesión | pasa directo a `#/verificar` (`acceso.js:58-61`) | registro 202 genérico sin sesión (`transport.ts:73-75`); tras verificar, «Ir a Inicio» exige login (spec `:11`) | Mostrar «revisá tu correo» sin sesión. |
| D4 | Recuperación | «Vence en 30 minutos» (`acceso.js:54`) | 15 min (`session-policy.ts:7`; spec `:13`) | Corregir texto. |
| D5 | Nombre | un campo (`acceso.js:21`) | `firstName` + `lastName` | Dos campos o separar en cliente (frágil). |
| D6 | Edad 13+ | casilla obligatoria (`acceso.js:24`) | no existe en registro; sólo `age_confirmed` en estudio compartido | Requiere decisión legal/producto. |
| D7 | Recordarme | casilla (`acceso.js:14`) | sesión fija 30 min inactividad / 12 h (`session-policy.ts:4-5`) | Quitar de la maqueta o diseñar sesión extendida (C: seguridad). |
| D8 | Términos | enlace a términos (`acceso.js:25`) | no hay páginas de términos [inferido por búsqueda de rutas en `apps/web/pages`] | Decidir contenido. |
| D9 | Bienvenida | `#/bienvenida` por rol (`acceso.js:41-44`) | no existe; primera vez = bloque `participation === 'none'` (`Home.tsx:69-101`) | Pantalla nueva sin contrato; decidir si se muestra una sola vez (requiere marca). |
| D10 | Primera vez del estudiante con «Crear carpeta» y camino de 3 pasos | `inicio.js:60,83-84` | `/home` no sabe si hay carpetas | Agregar dato o consultar `/study-folders`. |
| D11 | Semáforo con 4 segmentos y motivos por notas | `inicio.js:39-49` | 3 niveles por entregas; «Sin evidencia» va a Estudiantes; tendencia fuera del color (spec `:29`; `acompanamiento-docente-propuesta.md:9,19-24`) | Mantener la regla vigente; ajustar la maqueta. |
| D12 | Devoluciones nuevas en Inicio del estudiante | `inicio.js:92` | spec `:27` sin bloques extra | Decidir; el dato ya existe. |
| D13 | Seguí donde dejaste | `inicio.js:100-102` | sin dato | Nuevo módulo (§3). |
| D14 | Crear actividad sin elegir aula | `inicio.js:71` → `actividades.js:40` | spec `:31` exige confirmar | Mantener selector. |
| D15 | Orden asc/desc en Entregas/Consultas | no se ve | spec `:31`; `home/README.md:21` | Mantener control. |
| D16 | Saldo sin dólares, % usado, aviso 80 % una vez, ventana 100 % | `shell.js:37-56`; README `:63` | UI en USD y «% disponible» (`ai-quota-indicator.tsx:52,60-68`); `features-by-role.md:9` | Contrato alcanza; decidir dónde persiste «ya avisé». |
| D17 | Sin tope diario | «No hay tope por día» (`shell.js:39-51`) | tope diario por actor vigente (`text-budget.ts:49-60`); global sin decidir (`ai/README.md:93`); el registro de la maqueta lo deja pendiente (`2026-12-05…:20`; README `:65-68`) | Decisión de producto y costo; cruza dominios. |
| D18 | Armazón: sin Ayuda ni Configuración, todas las aulas, quiebre 860 px, Notificaciones como ítem | `shell.js:96-118`; `base.css:151-160` | Ayuda (`NavbarParts.tsx:161-207`), 3 aulas (`AppNavbar.tsx:66`), quiebre 1001 px (`AppNavbar.tsx:55`), spec `:21` (>1000 px) | Decidir cada uno. |
| D19 | Buscador amplía alcance (Estudiantes, Carpetas) y quita destinos de navegación | `shell.js:58-93` | `brujula-search.ts:9`; `NavigationSearch.tsx:61` | SE MODIFICA si se adopta. |
| D20 | Tipografía Bricolage | opcional (`base.css:63`; `varios.js:209`) | Nunito única (`docs/design/README.md:15-20`) | Decidir. |
| D21 | Tokens | `--brasa #B8420A`, foco blanco+lago (`base.css:58`), `--linea #E6D9C8`, `--error #A8261B`, radios 10/14/20 | `--xp-focus #2463c9`, `--xp-line #d3dee6`, `--xp-danger #b3261e`, hover `#9a3708`; capas `design-tokens`/`brand-tokens`/`.fm3d-theme`/`parity-foundation`/`expedition-tokens` | Una capa nueva única; verificar contraste del foco y actualizar `brand-foundation.test.mjs`. |
| D22 | Eliminar cuenta: «si volvés a entrar, la cuenta se conserva» | `varios.js:154` | cancelación por enlace de correo, bandera apagada (`settings.tsx`; `transport.ts:18`) | Corregir texto; decidir si iniciar sesión cancela (cambio de contrato). |
| D23 | Componentes nuevos sin equivalente | toast con Deshacer, panel lateral, alerta, desplegable propio, menú, zona de subida, check/radio dibujados (`ui.js:15-177`) | no existen (sin toast, sin `role=menu`, 21 `<select>` nativos, 7 entradas de archivo ad hoc) | Construir primero como base compartida. |
| D24 | Código de aula de 8 caracteres | `inicio.js:125-135` | 6 dígitos en la app (dominio aulas) | Corregir maqueta; fuera de este dominio. |

---

## 6. Riesgos para el corte

| Riesgo | Evidencia | Mitigación |
|---|---|---|
| Inicio vive dentro de `ClassroomsApp` | `inicio.tsx:3` → `HomeScreen` → `ClassroomsScreen initialPresentation="home"` (`home-screen.tsx:3`; `classrooms-screen.tsx:17,26,36`) | Separar Inicio en su propia pantalla antes o junto con Mis aulas. |
| Armazón montado dos veces con enlaces duplicados | `account-navbar.tsx:15-60` y `ClassroomsApp.tsx:202-227` | Un único `AppShell` montado por todas las pantallas; corte del armazón **antes** que cualquier otro dominio. |
| Componentes compartidos | `Dialog` en 56 archivos, `Notice` en 64, `primitives/button` | Base de componentes (D23) primero, sin cambiar la API pública de `Dialog`/`Notice` o con adaptador. |
| Capas CSS globales | `#foxmind-product.fm3d-theme`; orden en `product.css:2-40` | Introducir tokens nuevos como capa superior y retirar capas al final. |
| Contrato de CI | `docs/api/accounts-sessions.openapi.json` (AGENTS.md) | Si cambia verificación (D2) o borrado (D22), actualizar OpenAPI en el mismo corte. |
| Mensajes de tope diario dispersos | `generation-feedback.ts:26-28`, `extraction-messages.ts:7-9`, `foxy-client.ts:185-187`, `foxy-chat-controller.ts:119-122`, `foxy-transcript.tsx:20-22`, `foxy-visual-workspace.tsx:224-228`, `GradingAiReview.tsx:9-11`, `StudentAiSummary.tsx:19`, `study-error.ts`, `study-http.ts`, `TeacherWritingPanel.tsx` | Unificar la ventana 100 % en un solo componente; tocar estos archivos sólo si se decide D17. |
| Orden de cortes | tokens/base → armazón → acceso → Inicio (requiere separar de aulas) → saldo | |
| Tamaño estimado [inferido] | Base de componentes ~800-1200 líneas; armazón ~400-600; acceso ~500-700; Inicio ~600-900 + separación de `ClassroomsApp`; saldo ~200-300 web (+API si D17). Más pruebas reescritas. | Supera 400 líneas por corte: dividir base, armazón, acceso e Inicio en cortes separados. |

Pruebas que cubren el dominio (todas en `scripts/complete-suite-inventory.json`): `account-avatar-selection`, `account-deletion-web`, `account-erasure-database`, `ai-quota-completion-race`, `ai-quota-simulation`, `auth-reference-navigation`, `brand-banners`, `brand-foundation`, `brujula-auth-parity`, `brujula-home-complete`, `brujula-search-{contract,database,transport,ui}`, `entry-glass-{browser,client,polish}`, `exclusive-account-role`, `expedition-{access,home,navigation,profile}`, `foxmind-3d-flows-account`, `home-*` (by-role, daily-agenda, diagnostics, miniagenda-reference, order, order-database, parity-navigation, polish-presentation, query-author, queue-complete, reference-dashboard, reference-summary, refinement-copy, warm-navigation), `identity-composition`, `identity-feature`, `login-inicio-integration`, `monthly-ai-quota-{client,database,errors,transport}`, `p33-*` (account-deletion, account-mail-outbox, identity-http, identity-security, password-change, recovery, verification), `p4/p5-session-bridge`, `p6-mobile-navigation`, `p9-home-{client,integration,recovery-integration}`, `teacher-home-polish`, `teacher-support-{backend-db,backend-http,backend-policy,extension-ui,flow,postgres-options,shared-study,sharing-flow,transport,ui}`; pruebas unitarias de la API de identidad y notificaciones de Inicio; `foxy-navigation(-bridge).test` en web.

Límites del informe: no se corrió ninguna prueba ni la app; los tamaños son estimaciones; los números de línea de `transport.ts` para rutas individuales y los de prisma son aproximados (±3); las filas **[inferido]** no se abrieron.
