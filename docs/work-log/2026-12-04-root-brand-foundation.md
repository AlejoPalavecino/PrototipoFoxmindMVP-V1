# 2026-12-04 · Base de marca en la app

- **Alcance autorizado:** corte base de la guía de marca (`FoxMind/brand`, v0.3): assets copiados al repo, logo oficial, naranjas Foxy/Brasa y fondo crema. Sin commits, push ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id de sesión no expuesto).
- **Rama y worktree:** `claude/platform-visual-improvements-72b8f4` en `.claude/worktrees/audit-backend-security-a863ab`.
- **Commit inicial:** `854d114f721a017e6d7af65d8054bb84ba37b9ba`.
- **Tablero:** [odd/tasks/brand-foundation.md](../../odd/tasks/brand-foundation.md).

## Hallazgos previos

- El fondo privado lo pinta `parity-foundation.css` (`#edf0f4`), no `--xp-canvas` (`#edf3f0`, sólo usado en el acceso).
- La barra privada escribía «Fox<em>Mind</em>» en Nunito junto a `/foxmind/logo.webp` (ZorroH); la guía pide no reescribir el wordmark.
- Naranjas: `#b74710` (94 usos, 22 archivos) y `#b8490c` (74 usos, 15 archivos) concentran el naranja con texto; quedan ~20 variantes menores fuera de este corte.
- No había favicons declarados.

## Cambios

- **Assets (TASK-001):** `apps/web/public/brand/` con wordmark normal y crema (SVG), marca clay en WebP 128/256, logo horizontal y de fondo oscuro en WebP 960 px, favicons «cara» 16/32, favicon 48 y apple-touch 180, más un README de origen. `brand-tokens.css` (copia de `brand/tokens.css` sin fuentes) se importa en `product.css` antes de los estilos globales.
- **Logo (TASK-002):** la barra privada muestra marca + wordmark crema como imágenes en lugar del texto «Fox<em>Mind</em>» en Nunito. Plegada, la regla existente oculta el wordmark. `FoxmindBrand` (acceso y vistas públicas) usa el logo horizontal oficial. `_document.tsx` declara favicons y apple-touch (antes no había ninguno).
- **Naranjas (TASK-003):** `--xp-orange` `#e8590c` → `#ff782d`; `--xp-orange-button` `#c4490a` → `#b8420a` (hover `#9a3708`). Los literales `#b74710` y `#b8490c` pasan a `#b8420a` en 37 hojas. En el documento FoxMind, los números de sección, los marcadores y el círculo con número blanco pasan de `--orange` a `--orange-ink`, porque el Naranja Foxy no alcanza para texto (2,63:1).
- **Fondo (TASK-004):** `--xp-canvas`, `--fm-canvas`, `--fm-pearl`, el fondo de `.p5-app` en `parity-foundation.css` y `--ground` de Inicio y Mis aulas pasan a crema `#fdf6ee`.
- **Prueba:** `tests/brand-foundation.test.mjs` (8 casos), registrada en las rutas e inventario de la suite rápida.
- **Docs:** `docs/design/README.md` describe marca, logo, colores y fondo vigentes.

## Comandos y resultados

- `node --test tests/brand-foundation.test.mjs`: RED con 1 pass y 7 fail antes de implementar; GREEN con 8 pass después.
- `node scripts/run-complete-suite.mjs --group fast` y los archivos que salteó al frenar, en tandas con `runFastGroup` (el runner se detiene en la primera falla): todos los archivos del grupo corrieron.
  - Fallas previas, que también se reproducen sin estos cambios (aparté los cambios con `git stash` etiquetado y los volví a aplicar):
    - `tests/study-upload-deadline.test.mjs` caso 3: `ECONNRESET` en vez de 408.
    - `tests/json-body-reader.test.mjs` caso 3 y `tests/shared-primitives-guard.test.mjs` casos 1 y 3: rutas con `\` de Windows.
  - Fallas causadas por este cambio y corregidas:
    - `tests/folder-platform.test.mjs` fijaba `/foxmind/logo.webp`; ahora verifica la marca nueva.
    - `tests/frontend-boundaries.test.mjs`: una línea de `AppNavbar.tsx` superaba el límite de largo, así que el logo pasó a un componente `SidebarBrand`.
  - Última tanda (194 archivos, incluidos los anteriores): 1004 pass, 0 fail.
- `owned-db` y wrappers: no corridos (sin cambios de backend ni de base).

### Verificación en la app real

- **Entorno:** `npm run local:up` en este worktree, con entorno propio. Del `.env` copiado por el usuario se quitaron las líneas de la base, porque apuntaban a la base del checkout principal. Después se corrió `npm run local:restart` tras el arreglo del acceso.
- **Cuenta:** sintética de docente.
- **Acceso:** el botón mide Brasa `rgb(184, 66, 10)` y el logo horizontal oficial ocupa 144 × 40 px. La revisión encontró que el acceso Expedición (`identity-screen.tsx`) tenía su propio logo, con zorro redondo y «FoxMind» escrito con fuente; se cambió y se sumó un caso a la prueba. La pestaña sirve los favicons `/brand/`.
- **Barra privada:** marca de 38 px y wordmark de 91 × 26 px. Plegada, el wordmark queda en `display: none` y se ve sólo la marca.
- **Fondo:** `rgb(253, 246, 238)` medido en Inicio, Mis aulas, interior de aula, Agenda y Foxy AI.
- **Contraste:** el escaneo de texto visible no dio fallas reales. Los cuatro avisos del banner del aula son chips semitransparentes sobre una imagen oscura, que el script no compone; la captura los muestra legibles.
- **390 px:** la cabecera compacta muestra marca y wordmark, y no hay desplazamiento horizontal.

## Límites y pendientes

- **Sin revisar:** las vistas del rol estudiante (Mi estudio, práctica) y Notificaciones. Comparten tokens y barra, pero no se recorrieron.
- **Galería:** no se regeneraron las capturas de `docs/design/current/`.
- **Contraste límite previo:** el texto Brasa sobre durazno `#ffe3d1` da 4,49:1 y sobre `#ffe2be`, 4,42:1, apenas por debajo de 4,5:1. Ya fallaba antes y con valores peores.
- **Fuera del corte:**
  - ~20 variantes menores de naranja;
  - los vocabularios `--fm-*`, `--xp-*` y Brújula;
  - las ilustraciones planas del banner (en Mis aulas Foxy aparece con mochila, accesorio que la guía excluye para piezas nuevas).
- **Fallas previas de la suite rápida, ajenas a este cambio:** `study-upload-deadline` caso 3, `json-body-reader` caso 3 y `shared-primitives-guard` casos 1 y 3.
- **Git:** commit local en `claude/platform-visual-improvements-72b8f4` autorizado por el usuario el 2026-12-05; sin push ni integración en main.
- **Entorno local de este worktree:** queda corriendo; se detiene con `npm run local:stop`.
- **Primer paso pendiente:** decidir push e integración, y recorrer las vistas de estudiante.
