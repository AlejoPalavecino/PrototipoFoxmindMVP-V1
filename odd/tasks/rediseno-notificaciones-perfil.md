# Feature: Notificaciones y perfil con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 13 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Sí, autorizo el corte 13 con las recomendaciones del mapa»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-notificaciones-perfil.md). Corre en paralelo con el corte 10, que avanza con otro agente y no comparte archivos con este.

## Especificacion

- **REQ-001:** Notificaciones adopta la presentación de la maqueta dentro del armazón, con el contrato actual (13a):
  - cabecera «Notificaciones» con «Tenés N sin leer» o «Estás al día» y «Marcar todas como leídas»;
  - pestañas «Todas» y «Sin leer» con los conteos de toda la cuenta, y el filtro por tipo: todos, actividades, aulas y agenda (NO-1);
  - los avisos se agrupan en Hoy, Ayer, Esta semana y Anteriores; cada uno muestra un sello por tipo, título, detalle, origen, hora y el punto de sin leer, su acción y «marcar leída» o «marcar no leída» (NO-1);
  - «Cargar más» trae la página siguiente sin perder las ya abiertas (NO-1);
  - los vacíos dicen qué falta según el filtro; un error muestra «Actualizar notificaciones»;
  - se conservan los destinos autorizados, el diálogo de evento o invitación encima de la bandeja, el aviso de contenido que ya no está disponible, el foco al cerrar y el contador del menú.
- **REQ-002:** No entran las piezas de la maqueta que no tienen regla vigente:
  - «Deshacer» después de marcar todas (NO-2), porque no hay operación inversa;
  - tipos nuevos de aviso ni la agrupación «N entregas nuevas» (NO-3): cada entrega sigue siendo un aviso;
  - el enlace a los avisos por correo (PE-4), que quedan fuera de alcance.
- **REQ-003:** Los diálogos de la bandeja usan el diseño nuevo y la bandeja anterior sale de la cascada (13a):
  - la invitación muestra la vista previa del aula de Mis aulas, con «Ahora no» y «Sumarme a esta aula»; el evento usa el detalle y el editor de Agenda sin la capa propia;
  - se retiran el centro anterior, su módulo de estilos, la hoja Expedición de Notificaciones, la del diálogo de avisos que ya no se usa, el banner con su escena y las reglas de la bandeja en hojas compartidas;
  - el acceso con contador del menú anterior se conserva mientras haya pantallas sin migrar.
- **REQ-004:** Mi perfil reúne perfil y configuración en una sola pantalla (PE-3), dentro del armazón (13b):
  - tarjeta con el avatar, el nombre, el rol y el correo; «Cambiar avatar» abre el catálogo vigente con vista previa (PE-2);
  - «Tus datos» con nombre y apellido en dos campos de hasta 80 caracteres (AC-4, PE-5) y el correo sólo de lectura (PE-1); guardar persiste nombres y avatar, y descartar los vuelve a lo guardado;
  - «Saldo de IA» con el porcentaje usado, la barra y la renovación, leído de la consulta vigente de cuota, sin tocar el tope (D-P7);
  - «Contraseña» con contraseña actual, nueva y repetida, de 16 a 128; renueva la sesión y cierra las demás;
  - «Cerrar sesión» y, con la bandera encendida, «Eliminar mi cuenta» con contraseña y ELIMINAR, con sus reglas y textos vigentes (PE-6);
  - no hay foto subida ni avisos por correo (PE-2, PE-4).
- **REQ-005:** `/settings` redirige a `/profile` y la cuenta anterior sale de la cascada (13b):
  - la redirección es del servidor y conserva la bandera del borrado de cuenta en `/profile`;
  - se retiran el perfil y la configuración anteriores, sus módulos y hojas, y el banner de perfil.

Se excluye: la agrupación y los tipos nuevos de aviso (NO-3), «Deshacer» (NO-2), los avisos por correo y el resumen semanal (PE-4), el correo editable (PE-1), la foto subida (PE-2), el tope diario de IA (AR-7, corte 15) y cambiar las reglas del borrado de cuenta (PE-6).

## Diseno tecnico

El centro nuevo vive en `apps/web/src/features/notifications/rediseno/` y sus estilos en `features/notifications/styles/rediseno/notificaciones.css`, con todas las reglas bajo `.fmr`. `Notifications.tsx` conserva el estado, la paginación, la lectura y los destinos; sólo cambia la vista que recibe sus datos. La pantalla deja de envolver el contenido en `#foxmind-product.fm3d-theme`, así que el detalle y el editor de Agenda se dibujan en su lugar, sin la capa `.fmr` propia. La invitación reusa `VistaPrevia` de Mis aulas.

El perfil nuevo vive en `apps/web/src/features/identity/rediseno/` y se arma con `Campo`, `Boton`, `Dialogo` y el saldo compartido (`porcentajeUsado`, `subscribeAiQuota`). Usa los mismos envíos que hoy (`PATCH /account`, `POST /account/password`, `POST /account/deletion`, `POST /auth/logout`), sin cambios de contrato.

## Tasks

### TASK-001 — Centro de avisos con el diseño nuevo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003
- **Verification:** tests/rediseno-notificaciones.test.mjs, tests/rediseno-notificaciones-browser.test.mjs
- **Acceptance:** parte 13a. Lo que piden REQ-001 a REQ-003, sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/features/notifications/", "apps/web/src/screens/notifications-screen.tsx", "apps/web/src/application/workflows/notification-review/", "apps/web/src/application/shell/styles/", "tests/rediseno-notificaciones.test.mjs", "tests/rediseno-notificaciones-browser.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/home/README.md"]
- **Evidence:** {"command":"node --test tests/rediseno-notificaciones.test.mjs tests/rediseno-notificaciones-browser.test.mjs; node scripts/run-complete-suite.mjs --group fast","result":"unit 6/6, browser 1/1 plus 12 affected browser files green, fast 3607 passed 0 failed","candidate":"sha256:cf29b4a6d7891da56166c06b010c3201a23a859fdc2e4e67b075853c7f7c3845"}
- **Blocker:** none

### TASK-002 — Perfil unificado
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004, REQ-005
- **Verification:** tests/rediseno-perfil.test.mjs, tests/rediseno-perfil-browser.test.mjs
- **Acceptance:** parte 13b. Lo que piden REQ-004 y REQ-005, sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/features/identity/", "apps/web/src/screens/identity-screen.tsx", "apps/web/pages/profile.tsx", "apps/web/pages/settings.tsx", "apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/application/shell/styles/", "tests/rediseno-perfil.test.mjs", "tests/rediseno-perfil-browser.test.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json", "docs/foxmind-v1-functional-spec.md", "docs/engineering/identity/README.md"]
- **Evidence:** {"command":"node --test tests/rediseno-perfil.test.mjs tests/rediseno-perfil-browser.test.mjs; node scripts/run-complete-suite.mjs --group fast","result":"unit 6/6, browser 1/1 plus 8 affected browser files green, fast 3608 passed 0 failed","candidate":"sha256:b35472531b9d76de1f4bb1dadf4436a397ff15eda229cb47a62a9c5c54fd0a41"}
- **Blocker:** none
