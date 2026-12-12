# 2026-12-10 · Notificaciones y perfil con el rediseño

- **Alcance autorizado:** corte 13 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El 2026-12-10 el usuario respondió «Sí, autorizo el corte 13 con las recomendaciones del mapa»: commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-notificaciones-perfil.md](../../odd/tasks/rediseno-notificaciones-perfil.md).
- **Trabajo en paralelo:** el corte 10 avanza con otro agente. Este corte no toca sus pantallas.
- **Decisiones (recomendaciones del mapa):**
  - NO-1: se conservan el filtro por tipo, «marcar no leída», la agrupación por fecha y «Cargar más».
  - PE-1: el correo es sólo de lectura. PE-2: la foto sale del catálogo de avatares, sin subir imágenes.
  - PE-3: Perfil y Configuración pasan a una sola pantalla.
  - PE-6: el borrado de cuenta conserva sus reglas y su bandera; sólo cambia la presentación.
  - AC-4 y PE-5: el nombre sigue en dos campos.
  - PE-4: los avisos por correo y el resumen semanal quedan fuera de alcance.
  - D-P7: el saldo de IA del perfil usa la consulta vigente de cuota, sin tocar el tope.
- **NO-2 y NO-3:** el mapa decía «Decidir». Rige la regla general del 2026-12-07: se conservan las reglas vigentes y se ajusta el diseño. No entra «Deshacer» al marcar todas, porque no hay operación inversa, y no entran tipos nuevos ni la agrupación «N entregas nuevas».
- **Partes previstas:**
  - 13a: el centro de avisos y el retiro de la bandeja anterior;
  - 13b: el perfil unificado y el retiro de la cuenta anterior.
- **Base:** la rama `claude/rediseno-notificaciones` sale de la 12d (`claude/rediseno-agenda-repeticiones`, `ababfc3`), porque Notificaciones abre el detalle y el editor de Agenda.

## Parte 13a · El centro de avisos con el diseño nuevo

Rama `claude/rediseno-notificaciones`, apilada sobre la 12d. Tarea TASK-001. Sin cambios de contrato ni de API.

### Qué cambió

- `/notificaciones` deja de envolver el contenido en `#foxmind-product.fm3d-theme`: toda la pantalla es del rediseño.
- El centro nuevo es `apps/web/src/features/notifications/rediseno/CentroAvisos.tsx`, con su hoja `features/notifications/styles/rediseno/notificaciones.css`.
  - Cabecera con «Tenés N sin leer» o «Estás al día.» y «Marcar todas como leídas».
  - «Todas» y «Sin leer» (antes «No leídas») con los conteos de la cuenta, y los chips de tipo.
  - Grupos Hoy, Ayer, Esta semana y Anteriores; cada fila con su sello, título, detalle, aula, hora, punto de sin leer, acción y «marcar leída» o «no leída».
  - «Cargar más», los vacíos con Foxy según el filtro, el error con «Actualizar notificaciones» y el diálogo de contenido que ya no está.
- `Notifications.tsx` conserva el estado, las páginas, las lecturas y los destinos; sólo cambia la vista. El acceso con contador del menú anterior sigue para las pantallas sin migrar.
- La revisión de avisos (`NotificationReview`) usa `Dialogo`:
  - la invitación muestra `VistaPrevia` de Mis aulas, con «Ahora no» y «Sumarme a esta aula» (antes «Aceptar y unirme»);
  - el detalle y el editor de Agenda se abren en su lugar, sin la capa `.fmr` propia que necesitaban mientras la pantalla tenía el tema anterior.
- No entran «Deshacer» (NO-2), la agrupación de entregas ni tipos nuevos (NO-3), ni el enlace a los avisos por correo (PE-4).

### Lo que se retiró

- El centro anterior (`NotificationCenter.tsx` y su módulo de 673 líneas), la hoja Expedición de Notificaciones y su prueba (`tests/expedition-notifications.test.mjs`).
- La hoja del diálogo de avisos `entry-notifications`, que ya no se usaba, y `parity-classroom-collection.css`, cuyas reglas sólo alcanzaban al diálogo de invitación anterior.
- `InvitationPreview.tsx`: la invitación usa la vista previa de Mis aulas.
- Las reglas de la bandeja anterior en hojas compartidas (`.nt-*`, `.parity-notifications`, `.entry-notifications`, `.p6-notifications` y `#notifications-main`). Se quitaron con un script que borra sólo las partes retiradas de cada selector agrupado; un comentario que el script partió se restauró a mano.
- El banner de Notificaciones (`notificaciones-1200.webp` y `notificaciones-2400.webp`) y su entrada en `brand-banners.css`.
- La excepción de tamaño de `NotificationCenter.tsx` en `scripts/frontend-size-baseline.json`.

### Pruebas que se ajustaron

- «No leídas» pasó a «Sin leer» y «Aceptar y unirme» a «Sumarme a esta aula» en `brujula-notifications-complete`, `notifications-presentation`, `agenda-notification-parity-ui` y `notification-projected-dialogs`. Esta última busca ahora `Dialogo`, la alerta y el nombre del aula en lugar de `Dialog`, `Notice` e `InvitationPreview`.
- Las de navegador cambiaron `.nt-list` y `.nt-row` por `.fmr-nt-lista` y `.fmr-nt-fila` (`p9-home-integration`, `p9-home-recovery-integration`). `entry-glass-browser` busca el punto «Sin leer» por su rol de imagen, y `brujula-complete-browser` busca «Estás al día.» con punto.
- `brand-banners` ya no espera el banner de Notificaciones y comprueba que sus escenas no estén.
- `brujula-complete-browser` busca «Marcar todas como leídas» en la pantalla (`#notifications-main`), porque ahora está en la cabecera y no dentro de la región de la bandeja.
- `rediseno-menu` ya no espera el tema anterior alrededor del contenido de Notificaciones.

### Verificación

Todo local, sobre el candidato de la 13a; nada se integró en main ni se desplegó.

- Unitarias de la parte: `rediseno-notificaciones` 6/6, `notification-projected-dialogs` 7/7, `brujula-notifications-complete` 3/3, `notifications-presentation` 4/4, `notifications-ui-lab-parity` 4/4, `brand-banners` 7/7, `agenda-notification-parity-ui` 2/2, `brujula-notifications-batch` 2/2, `rediseno-aulas-coleccion` 10/10 y `rediseno-menu` 7/7.
- `npx tsc -p apps/web --noEmit`, ESLint de los archivos tocados, `lint:boundaries`, `check-frontend-architecture` y `docs:check` (272 archivos, 1442 enlaces, 0 problemas): sin errores.
- Compilación de la API y de la web: correctas.
- Navegador, con la web compilada y cuentas sintéticas: `rediseno-notificaciones-browser` 1/1, `entry-glass-browser` 7/7, `p9-home-integration` 13/13, `p9-home-recovery-integration` 6/6, `p6-wall-integration` 8/8, `p9-teaching-remainder-integration` 1/1, `p7-notifications-integration` 5/5, `p6-mobile-navigation` 1/1, `brujula-browser` 1/1, `p8-publication-integration` 5/5, `p5-integration` 13/13 y `rediseno-agenda-browser` 1/1. `brujula-complete-browser` falló la primera vez porque buscaba «Marcar todas» dentro de la bandeja; con la prueba ajustada pasó 1/1.
- Capturas a 390, 768 y 1280 px del estudiante y del docente, la bandeja al día y la invitación a 390 px, revisadas: sin desborde. En el celular las acciones de cada fila bajan a la segunda columna.
- Suite rápida completa (`run-complete-suite --group fast`): la primera corrida se cortó en `rediseno-menu`. Ya ajustada, terminó con 3607 pasadas y 0 fallas.
- CI del pull request: `verify` falló porque `scripts/ci-suites.mjs` todavía nombraba `tests/expedition-notifications.test.mjs`, que esta parte retiró. Se quitó de la lista; con eso las suites `pure` (1188 pasadas, 0 fallas) y `transport` (153 pasadas, 0 fallas) y las pruebas de las listas de suites (25/25) pasan localmente.
- Límites: el navegador corre con `scripts/p4-services.mjs` modificado sólo en el entorno (sin `FailIfCvdOlderThan 7`) y restaurado después; ese cambio no entra al candidato. No se probó con datos reales ni con el proveedor de IA real.

## Parte 13b · El perfil unificado

Rama `claude/rediseno-perfil`, sobre la 13a. Sin cambios de contrato, API ni migraciones.

### Qué cambió

- Perfil y Configuración son una sola pantalla, `/profile`, dentro del armazón del rediseño (PE-3). `/profile` se sumó a las rutas migradas.
- `/settings` redirige a `/profile` desde el servidor, y un destino `next=/settings` se lee como `/profile`. El menú anterior, que sigue en las pantallas sin migrar, ya no ofrece «Configuración» aparte.
- La pantalla es una columna de tarjetas, como `#/perfil` de la maqueta:
  - la presentación de la cuenta (avatar, nombre, rol y correo) con «Cambiar avatar»;
  - «Tus datos», con nombre y apellido separados (AC-4, PE-5) y el correo de sólo lectura (PE-1);
  - «Saldo de IA», con el mismo detalle que el panel del menú (D-P7);
  - «Contraseña», con las reglas vigentes (16 a 128 caracteres, repetirla);
  - «Tu cuenta», con cerrar sesión y, sólo con `ACCOUNT_DELETION_ENABLED=true`, el pedido de eliminación.
- El avatar se elige en un `Dialogo` con el catálogo: iniciales y cuatro Foxy, sin subir fotos (PE-2).
- La eliminación conserva sus reglas, sus textos y su bandera; sólo cambia la presentación (PE-6). Se pide desde un diálogo, que muestra adentro la respuesta de la API. Un pedido aceptado deja una página propia, sin menú.
- El saldo es el que ya sigue el menú: el armazón lo comparte por contexto (`useSaldoArmazon`), sin otra suscripción. `DetalleSaldoIA` y `fechaRenovacion` salen de `saldo.tsx`. No dice nada del tope diario: eso es del corte 15 (AR-7).
- Sin sesión, `/profile` lleva a iniciarla y después vuelve. Sin el correo verificado, lleva a `/verify-email` sin guardar un destino, como el enlace del aviso que mostraba antes.
- `Campo` acepta `ref`, que React 19 pasa como una prop más.
- No entran los avisos por correo ni el resumen semanal (PE-4).

### Lo que se retiró

- La vista `settings` de `AccountScreen` y su contenido.
- `AccountField`, que ya nada usaba: acceso y perfil usan `Campo`.
- La superficie de cuenta anterior (`account-surface.module.css`), el módulo de estilos del perfil (`account-profile.module.css`), la hoja Expedición de cuenta (`expedition-account.css`) y su prueba (`tests/expedition-profile.test.mjs`).
- Las reglas de perfil y configuración de las hojas compartidas: `.entry-profile`, `.profile-main`, `.profile-account`, `.parity-account*`, `.br-account-*`, `.br-avatar-*`, `.pf-*`, `.password-section`, `.fm3d-account-card` y `.fm-profile-actions`. Se quitaron con el mismo script de la 13a; los restos dentro de `:is()` y el bloque `@media` de `parity-agenda-account-fidelity.css` se quitaron a mano.
- Los banners de Mi perfil y Configuración (`perfil-*.webp` y `configuracion-*.webp`) y la escena de la tarjeta de cuenta en `brand-banners.css`.
- La excepción de tamaño de `account-field.tsx`. `identity-screen.tsx` ya no necesita la de largo de línea.

### Pruebas que se ajustaron

- `account-deletion-web` abre el diálogo antes de buscar los campos y comprueba que el botón del pie envía el formulario del diálogo.
- `foxmind-3d-flows-account` y `brujula-auth-parity` buscan datos y seguridad en la misma pantalla (`view: 'profile'`).
- `brujula-agenda-account-complete` encuentra contraseña y sesión en `AccountSettings`, sin enlace a `/settings`.
- `foxmind-3d-flows` acepta `/profile` como destino y lee `/settings` como `/profile`.
- `p9-home-client` usa `/files` en lugar de `/profile` como destino rechazado.
- `p5-web-client` acepta `/profile` como destino y lee `/settings` como `/profile`; usa `/files`, página retirada, como ejemplo de destino rechazado.
- `scripts/ci-suites.mjs` deja de nombrar `tests/expedition-profile.test.mjs`, retirada en esta parte.
- `rediseno-access` y `rediseno-menu` cuentan `/profile` entre las rutas migradas y usan `/foxy-ai` como ejemplo de las que no.
- `identity-feature` ya no espera `AccountField` ni `accountSurface`, y comprueba que sus archivos no estén.
- `brand-banners` deja sólo el banner de estudio y comprueba que los de perfil y configuración no estén.
- Se quitaron de `folder-platform` y `entry-glass-client` las pruebas del campo retirado. El botón para mostrar la contraseña lo cubren las pruebas de `Campo`.
- Navegador:
  - `p3-browser`: espera la redirección a verificar el correo (sin destino), lee el rol en la tarjeta y abre `/settings` para comprobar la redirección antes de cambiar la contraseña;
  - `entry-glass-browser` y `p5-integration`: usan el menú nuevo y la región «Tu cuenta»;
  - `p9-home-integration` y `p9-home-recovery-integration`: buscan `#profile-main`, `.fmr-pf-error` y el formulario «Tus datos».
  - `entry-glass-browser-helpers`: espera a que termine de entrar el menú del celular antes de medirlo, porque se desliza desde el costado. Sin eso, a 320 px medía los enlaces fuera de la pantalla.

### Verificación

Todo local, sobre el candidato de la 13b apoyado en la 13a con su arreglo de CI (456d17d); nada se integró en main ni se desplegó.

- Unitarias de la parte: `rediseno-perfil` 6/6, `rediseno-menu` 7/7, `rediseno-access` 15/15, `identity-feature` 2/2, `brand-banners` 7/7, `folder-platform` 6/6, `entry-glass-client` 3/3, `account-avatar-selection` 2/2, `product-parity-profile-ui` 1/1, `account-deletion-web` 3/3, `foxmind-3d-flows-account` 1/1, `brujula-auth-parity` 2/2, `brujula-agenda-account-complete` 4/4, `foxmind-3d-flows` 10/10, `foxmind-3d-regressions` 9/9, `rediseno-notificaciones` 6/6, `rediseno-shell` 15/15, `p5-web-client` 12/12 y `p9-home-client` con `home-warm-navigation` 10/10.
- `npx tsc -p apps/web --noEmit`, ESLint de los archivos tocados, `lint:boundaries`, `check-frontend-architecture` y `docs:check` (272 archivos, 1442 enlaces, 0 problemas): sin errores.
- Compilación de la API y de la web: correctas.
- Navegador, con la web compilada y cuentas sintéticas:
  - `rediseno-perfil-browser` 1/1, `p5-integration` 13/13, `p9-membership-journey-integration` 1/1 y `login-inicio-integration` 6/6;
  - la primera corrida de `p3-browser`, `entry-glass-browser`, `p9-home-integration` y `p9-home-recovery-integration` falló:
    - `p3-browser`: el desvío a verificar el correo guardaba `next=/profile` en el almacenamiento de la sesión;
    - `entry-glass-browser`: el nombre accesible del ítem separa el contador con un espacio;
    - las dos de `p9`: medían el menú del celular mientras entraba deslizándose;
  - con el desvío sin destino y las pruebas ajustadas pasaron 10/10, 7/7, 13/13 y 6/6.
- Capturas a 390, 768 y 1280 px del estudiante y del docente, el diálogo del avatar a 390 px y el menú a 320 px, revisadas: sin desborde.
- Suite rápida completa (`run-complete-suite --group fast`):
  - la primera corrida se cortó en `p5-web-client` y la segunda en `p9-home-client`, que listaban `/profile` como destino rechazado;
  - ya ajustadas, terminó con 3608 pasadas y 0 fallas.
- Límites: el navegador corre con `scripts/p4-services.mjs` modificado sólo en el entorno (sin `FailIfCvdOlderThan 7`) y restaurado después; ese cambio no entra al candidato. El borrado de cuenta se probó con la bandera encendida sólo en las pruebas; sigue apagado. No se probó con datos reales ni con el proveedor de IA real.

## Primer paso pendiente

El corte 13 (Notificaciones y perfil) quedó completo en dos pull requests apilados: #118 (13a) y #127 (13b), ambos con CI en verde. Sigue la revisión y la integración de esos pull requests por parte del usuario. El próximo corte necesita su propia autorización.
