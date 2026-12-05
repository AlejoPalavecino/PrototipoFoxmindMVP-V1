# 2026-12-05 · Banners clay de Foxy

- **Alcance autorizado:** regenerar los banners con AI Studio (Nano Banana 2.1, 4K) y el Foxy clay oficial, compu y celular; actualizar la guía de marca. Íconos y SVG fuera de alcance. Rama y PR nuevos; sin commits, push ni despliegue hasta pedido explícito.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Rama y worktree:** `claude/brand-clay-banners` en `.claude/worktrees/audit-backend-security-a863ab`.
- **Commit inicial:** `95068c1c1644b72e02873153f56f30750b99700b`.
- **Tablero:** [odd/tasks/brand-clay-banners.md](../../odd/tasks/brand-clay-banners.md).

## Generación

- AI Studio en el panel del navegador, con la sesión del usuario. Modelo `gemini-nano-banana-2.1`, «Images only», 4K, sin búsqueda. 21:9 sale a 6336×2688 y 9:16 a 3072×5504.
- Un mismo chat, con dos referencias adjuntadas por el usuario (marca clay y `foxy-warm`) para fijar al personaje. Prompts en `FoxMind/brand/redes/prompts-foxy.md`, sección «Banners de la app».
- Nueve escenas: inicio docente, inicio estudiante, agenda, aulas, notificaciones, estudio, perfil, configuración y el riel del asistente. Maestros en `FoxMind/brand/escenas/app/`.
- Límites del panel encontrados: la CSP de AI Studio bloquea cargar archivos locales, no hay subida de archivos desde las herramientas y las descargas sólo terminan con el panel visible.

## Cambios

- `apps/web/public/brand/banners/`: WebP a 2400 y 1200 px de ancho por escena (15–53 KB) y `asistente-720.webp`. Borde izquierdo fundido a transparente en el 38 % del ancho.
- `apps/web/public/brand/foxy-saludo-640.webp`: el Foxy clay que saluda, en Inicio y en el acceso.
- `brand-banners.css`, importada al final de `product.css`: imagen, `auto 100%`, `right center` y crema por banner; 1200 px por debajo de 760 px.
- `tests/brand-banners.test.mjs` (8 casos), registrada en rutas e inventario de la suite. `expedition-access` y `expedition-home` apuntan al Foxy nuevo.
- `docs/design/README.md`: fila «Ilustración» y descripción de cada banner.
- **Retiro de lo pisado** (pedido del usuario, después del primer commit):
  - **Reglas:** las hojas Expedición de Inicio, acceso, Agenda, Mis aulas, Mi estudio, Notificaciones, Perfil y Configuración, la tarjeta de cuenta y el riel del asistente ya no declaran fondo, color ni `--wash` que `brand-banners.css` pisaba entero. Se borraron las reglas que sólo hacían eso (estudiante de Inicio, río del acceso, Configuración). Conservan el armado del banner (relleno, altura, bordes) y su velo `::before` claro.
  - **Imágenes:** se borró `foxmind-3d/agenda-reference/agenda-hero-1600.webp`, que no tenía otro uso. Se conservan las que todavía usan otros: `brujula/banner-docente`, `banner-alumno` y `foxy-bienvenida` (maquetas aprobadas de `design/auth-home-refresh/`, `brujula-auth.css` y la verificación de avatares), `hero-wide-1600` y `ambient-960` (maqueta de `design/mis-aulas/`), y `welcome-learn`, `welcome-sky` y `scenes/profile|security` (`raster-catalog.ts`).
  - **Pruebas:** `expedition-desk` y `expedition-profile` exigían las imágenes viejas y ahora sólo comprueban el armado del banner. La escena la cubre `brand-banners`, que suma un caso en contra: las hojas Expedición no pintan esas escenas y la imagen de Agenda ya no existe (RED y después GREEN).
  - **Verificado** en la app recompilada: ninguna pantalla pide las imágenes viejas, cada banner conserva su escena clay sobre crema, y el riel y la Agenda en celular quedan igual.
  - **Huérfanos de Agenda** (pedido aparte del usuario): se borraron `agenda-reference/agenda-banner-1600`, `agenda-banner-800` y `agenda-foxy-note-640` (148 KB). No tenían ninguna referencia: `agenda-banner` sólo aparece como nombre de clase CSS. Queda `agenda-hero-960`, que usa la maqueta de `design/maqueta-demo/`. `brand-banners` comprueba que no vuelvan (RED y después GREEN).

## Comandos y resultados

- `node --test tests/brand-banners.test.mjs`: RED con 5 fail antes de implementar; GREEN después.
- `node --test tests/brand-banners.test.mjs tests/expedition-access.test.mjs tests/expedition-home.test.mjs tests/brand-foundation.test.mjs`: 51 pass, 0 fail.
- `node scripts/run-complete-suite.mjs --group fast`: 1456 pass y 1 fail. Es la falla previa `study-upload-deadline` caso 3 (`ECONNRESET` en vez de 408, Windows). El runner se frena ahí, así que los 358 archivos restantes se corrieron uno por uno con `executeFastFile`: 1982 pass y 3 fail, todas previas (`json-body-reader` caso 3 y `shared-primitives-guard` casos 1 y 3, rutas con `\` de Windows, ya anotadas el 2026-12-04). `brand-banners` corrió con sus 6 casos en verde.
- `owned-db` y wrappers: no corridos, porque no hay cambios de backend ni de base.

### Verificación en la app real

- **Entorno:** `npm run local:up` en este worktree. El estado propio decía READY, pero los cuatro procesos anotados no existían y los puertos 3000/3001 estaban libres (quedó de un reinicio), así que se marcó `status.json` como STOPPED y se volvió a levantar. Después, `local:restart` para cada ajuste de CSS.
- **Cuentas:** sintéticas de docente y estudiante.
- **1440 px:** acceso, registro, Inicio docente y estudiante, Agenda, Mis aulas, Notificaciones, Mi estudio, Mi perfil (y su tarjeta de cuenta) y Configuración muestran su escena clay entera, con Foxy a la derecha y sin costura con el crema. Los títulos son oscuros sobre la zona crema.
- **390 px, hallazgo 1:** en Agenda, Mis aulas, Notificaciones, Mi estudio y Perfil, el velo Expedición (`::before`, crema al 95 %) dejaba la escena lavada detrás del texto. Se cambió a lo mismo que Inicio: la escena como franja de 150 px arriba y el texto debajo, sin velo. Prueba RED y después GREEN.
- **390 px, hallazgo 2:** Configuración no tomaba la franja, porque `.entry-profile:has(.password-section) .page-heading` de la regla base pesaba más. Se sumó ese selector a la regla de celular. Prueba RED y después GREEN, y verificado en la app.
- **Riel del asistente:** en la primera versión, la escena (`cover`, anclada abajo) quedaba tapada casi entera por el velo lago al 94 % y por la tarjeta de vista previa, y Foxy quedaba detrás de la tarjeta. Por pedido del usuario se rehizo:
  - la escena ocupa el ancho del riel desde 24 px (`100% auto`), así Foxy y el sendero caen en el hueco entre los pasos y la vista previa;
  - el velo cubre los pasos hasta 385 px, se abre hasta 435 px y vuelve al lago donde termina la imagen;
  - contraste medido píxel a píxel sobre la escena compuesta: de 6,22:1 («Una última mirada antes de crear») a 11,59:1. Un primer intento con el velo abierto antes daba 3,13:1 y se descartó;
  - a 1440×900, Foxy queda a la vista. A 1280×720 la tarjeta sube a 423 px y lo vuelve a tapar, sin romper nada. En celular el riel es una cabecera de 136 px bajo el velo, como antes.

## Límites

- No se midió el contraste con un script sobre la imagen compuesta: los títulos caen sobre la zona crema o debajo de la franja, y se revisaron en captura.
- En celular, el Inicio estudiante muestra el paisaje del río algo lavado por el velo propio de Inicio; se lee bien.

## Integración

- **Suite rápida completa** sobre el retiro, archivo por archivo (566 archivos): 3440 pass y 4 fail, las mismas fallas previas de Windows (`study-upload-deadline` 3, `json-body-reader` 3 y `shared-primitives-guard` 1 y 3).
- **PR #35:** CI 6 de 6 en verde sobre `d0ed8a5b`.
  - Antes hubo dos fallas, ninguna del código del PR. `owned-services` falló por la prueba `p5-runtime`, ya rota, y se arregló trayendo `ee54272e` del #34 con un merge. `integration-owned` falló por un corte de red del runner (`net::ERR_NETWORK_CHANGED`) y pasó al reintentar.
- **Integración en `main`:** commit de merge `5f577d4c`, fijado al commit verificado, con autorización explícita del usuario. No se desplegó.

## Pendiente

- Mejoras posibles, sin autorizar: llevar a clay los estados vacíos y las portadas.
