# 2026-12-10 · Cierre del rediseño

- **Alcance autorizado:** corte 16 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El 2026-12-10 el usuario respondió «Sí, autorizo el corte 16»: commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-cierre.md](../../odd/tasks/rediseno-cierre.md).
- **Punto de partida:** los cortes 8 a 11 (otros agentes) y 12 a 15 (esta sesión) salieron en dos cadenas desde el 7e (`0d5e29f`). El cierre necesita las dos.

## 16.0 · Una sola rama

- **Rama:** `claude/rediseno-integracion`, merge de `claude/rediseno-estudio-retiro` (`3914f43`) sobre `claude/rediseno-tope-ia` (`17a4760`). Pull request contra `claude/rediseno-tope-ia`: su diferencia es la cadena de los cortes 8 a 11 más la resolución.
- **Conflictos resueltos:**
  - `AGENTS.md`: se conservan los párrafos de los cortes 8 a 11 y de los 12 a 15;
  - `apps/shared-ui/rediseno/index.ts` y `saldo.tsx`: se exportan `DetalleSaldoIA` y `fechaRenovacion` (Mi perfil) junto con `PanelSaldo` y el chat común;
  - `armazon-rediseno.tsx`: un solo contexto de saldo. `useSaldoArmazon` (Mi perfil) lee `ContextoSaldo` (Foxy y Mi estudio);
  - `destinations.ts`: `/profile`, la redirección de `/settings` y las conversaciones `/foxy-ai/<id>`;
  - `rediseno-routes.ts`: la unión de las rutas migradas de las dos cadenas;
  - `product.css`: las hojas de Agenda, avisos, perfil y Foxy;
  - `tests/agenda-ui-helpers.test.mjs`: se quitan de la lista los componentes que retiraron las dos cadenas.
- **Conflicto de comportamiento:** `tests/rediseno-foxy-agenda.test.mjs` (9f.2) esperaba `color: 'GREEN'` al sumar el plan a la agenda. Desde 12c (AG-5) un evento sin color propio toma el de su tipo, y el alta ya no lo manda. Se ajusta la expectativa; el evento sigue siendo una Clase.
- **Resultados:** `tsc` de API y web, `eslint`, `lint:boundaries` (después de partir una exportación que superaba 200 columnas) y `docs:check` sin errores; fast 3782/0, pure 1183/0, transport 153/0. La suite con base y la de navegador quedan para la CI.

## Hallazgo: el tema anterior sigue vivo en islas

Todas las páginas ya pasan por el armazón nuevo, pero tres pantallas envuelven parte de su contenido en `#foxmind-product.fm3d-theme`:
- el espacio de Foxy (`foxy-screen.tsx`): todo el contenido del chat;
- la carpeta de Mi estudio (`study-screen.tsx`): diálogos y respuestas que no migraron;
- Inicio (`home-screen.tsx`): los avisos de error, los diálogos y la ficha del semáforo docente.

Esas islas todavía usan las hojas y variables de Brújula, Paridad, Expedición y 3D. Por la regla del mapa, el cierre retira sólo lo que no tiene consumidores. Retirar las capas enteras necesita antes migrar lo que queda en las islas, y eso es trabajo de pantalla, no de cierre. Se informa al usuario.

**Decisión del usuario (2026-12-11):** «Retirar sólo lo huérfano». El corte 16 retira las hojas, reglas, variables e imágenes que ninguna isla usa, comprobado con búsquedas. Las islas y lo que usan quedan pendientes para un corte de pantallas aparte.

## 16a · Un solo armazón

- **Rama:** `claude/rediseno-cierre-armazon`, pull request contra `claude/rediseno-integracion`.
- `ApplicationShell` envuelve toda página en `<div class="fmr">`, incluidas las de error. Se retira `rediseno-routes.ts`.
- **Pruebas:**
  - `tests/rediseno-cierre.test.mjs` (nueva) comprueba el armazón único y que cada página monta una pantalla o redirige;
  - se quitan de diez pruebas `rediseno-*` las afirmaciones sobre la lista de rutas;
  - `rediseno-access` y `identity-composition` esperan `.fmr` en toda ruta.
- **Documentación:** `docs/design/README.md` describe el armazón único y las islas.
- **Resultados:** `tsc` de web, `eslint`, `lint:boundaries` y `docs:check` sin errores; fast 3784/0, pure 1183/0, transport 153/0.

## 16b · Menú anterior

- **Rama:** `claude/rediseno-cierre-componentes`, pull request contra `claude/rediseno-cierre-armazon`.
- **Se retira**, porque ninguna página lo monta desde la 16a:
  - de `apps/shared-ui`: `AppNavbar`, `NavbarParts`, `NavigationSearch`, `FoxmindBrand`, `EntryIcon`, `class-names.ts` y `primitives/`;
  - de `application/navigation`: `account-navbar.tsx` y `ai-quota-indicator` con su hoja.
- **Se conservan:**
  - `navbar-types.ts`, `brujula-search-client.ts` y `ai-quota-labels.ts`, que usa el armazón nuevo;
  - el cliente de archivos (AU-15);
  - las hojas de la barra anterior, que se revisan en la parte de hojas.
- **Pruebas:**
  - se borran `auth-reference-navigation`, `home-warm-navigation` y `entry-glass-client`, que sólo probaban la barra anterior;
  - se quitan los casos de la barra anterior de `foxy-navigation`, `brand-foundation`, `brujula-agenda-account-complete`, `brujula-search-ui`, `expedition-navigation`, `folder-platform` y `foxmind-3d-regressions`;
  - `identity-composition`, `rediseno-aulas-rutas` y `rediseno-perfil` dejan de leer los archivos retirados;
  - los arneses manuales de `tests/helpers` y las vistas de `tests/fixtures` ya no montan `AppNavbar`.
- **Configuración:** inventario y rutas de la suite, línea base de tamaños y supresiones de eslint, sin las entradas de archivos que ya no existen.
- **Documentación:** `architecture-migration.md`, `frontend/README.md` y `docs/design/README.md` nombran el armazón nuevo.
- **Resultados:** `tsc` de api y web, `eslint`, `lint:boundaries` y `docs:check` sin errores; fast 3760/0, pure 1181/0, transport 153/0. Se dejan de correr 24 casos de la barra anterior.

## 16c · Hojas sin reglas vivas

- **Rama:** `claude/rediseno-cierre-hojas`, pull request contra `claude/rediseno-cierre-componentes`.
- **Método:**
  - se recorre la cascada desde `product.css`, sin las hojas del rediseño;
  - una regla está muerta si cada selector de su lista (cortada sólo en comas de primer nivel) necesita al menos una clase que no aparece como palabra en el código de producción de `apps/web/src`, `apps/web/pages` y `apps/shared-ui`;
  - dentro de `:is`, `:where` y `:has` alcanza con una alternativa viva para que la regla siga viva, y lo que está dentro de `:not` no cuenta;
  - las clases armadas con plantilla (`prefijo-${…}`) cuentan como usadas por su prefijo;
  - las reglas sin clases (elementos, ids, `:root`) cuentan como vivas;
  - se revisó a mano la única concatenación (`'is-' + estado`): las reglas con `.is-selected` y `.is-taught` dependían además de clases sin uso.
- **Corrección del método:** la primera pasada exigía todas las clases de un `:is(...)` y tomaba en cuenta las de `:not(...)`. Con el criterio corregido, de las 23 hojas sólo `workspace-learning` tenía una regla viva: `.fm3d-theme :is(.p7-activity, .p7-question, …)`. Probablemente no aplica, porque el editor de preguntas ya no está dentro de una isla, pero la búsqueda no lo demuestra. Por eso la hoja queda con esa única regla, en su mismo lugar de la cascada.
- **Se retiran 22 hojas sin ninguna regla viva**, con sus `@import`, y se reduce `workspace-learning` a su única regla viva:
  - `folders-account`, `folders-tabs`, `foxmind-3d-account`, `foxmind-3d-files`, `foxmind-3d-shell`;
  - `workspace-account`, `brujula-fidelity`, `brujula-auth`, `brujula-grading`, `brujula-authoring`, `brujula-account-menu`;
  - `classroom-workspace`, `classroom-curriculum-workspace`, `classroom-collection-workspace`, `classroom-content-workspace`, `classroom-activity-redesign`, `classroom-sections-redesign`, `classroom-interior-redesign`;
  - `parity-catalog-fidelity`, `parity-agenda-account-fidelity`, `expedition-navigation` y `expedition-wizard`.
- **Pruebas:**
  - `expedition-navigation` y `expedition-classrooms` comprueban que sus hojas salieron de la cascada, en lugar de leer sus reglas;
  - `brand-banners` y `rediseno-agenda-evento` dejan de leer las hojas retiradas.
- **Resultados:**
  - `tsc`, `eslint`, `lint:boundaries` y `docs:check` sin errores;
  - fast 3760/0;
  - pure 1181/0 y transport 153/0;
  - en navegador pasan `brujula-complete-browser`, `brujula-responsive-browser`, `entry-glass-browser` y `rediseno-estudio-coleccion-browser`.
- **Queda para la parte siguiente:** las reglas muertas dentro de hojas que todavía tienen alguna regla viva, las variables, Fredoka y las imágenes.

## 16d · Reglas muertas dentro de las hojas que siguen

- **Rama:** `claude/rediseno-cierre-reglas`, pull request contra `claude/rediseno-cierre-hojas`.
- **Método:** el mismo criterio corregido de la 16c, aplicado regla por regla en las 33 hojas del tema anterior que todavía tienen alguna regla viva:
  - se borra cada regla muerta y cada bloque `@media` o `@supports` que queda vacío;
  - los `@keyframes` y `@font-face` no se tocan;
  - se comprobó con un analizador propio que, en cada hoja, la lista de reglas vivas (con su bloque `@` y su texto) es idéntica antes y después.
- **Se retiran 2655 reglas y 90 bloques `@` vacíos**, unas 2950 líneas. Entre ellas están todas las de `:has(.fm-navbar-private)`, la barra que salió en la 16b, y las del banner y el sendero de la colección anterior de Mi estudio.
- **Pruebas:**
  - `brand-foundation` comprueba que `parity-foundation.css` ya no menciona la barra privada anterior;
  - `expedition-desk` comprueba que la hoja de la colección ya no tiene el banner ni el sendero anteriores;
  - `platform-glass` deja de exigir `.p5-tabs` y `.folder-row`, que ningún componente usa.
- **Resultados:**
  - `next build`, `lint:boundaries` y `docs:check` sin errores;
  - fast 3760/0, pure 1181/0 y transport 153/0;
  - en navegador pasan `brujula-browser`, `brujula-complete-browser`, `brujula-responsive-browser`, `entry-glass-browser` y `rediseno-estudio-coleccion-browser`.
- **Queda:** las variables sin uso, Fredoka, las imágenes `*-reference` y la galería.

## 16e · Variables, imágenes y Fredoka

- **Rama:** `claude/rediseno-cierre-recursos`, pull request contra `claude/rediseno-cierre-reglas`.
- **Variables:**
  - se retiran 56 declaraciones de 70 propiedades `--x` que nada lee, ni con `var()` en ninguna hoja (módulos y rediseño incluidos) ni como texto en el código;
  - están en las hojas del tema anterior (`--bb-*`, `--brujula-*`, `--fm-desk-*`, `--fm-space-*`, parte de `--xp-*` y otras);
  - salen también los dos bloques `.fm3d-theme {}` que quedaron vacíos;
  - no se tocan `brand-tokens.css` ni `design-tokens.css`, que son los tokens de la guía de marca y de `apps/shared-ui`, no capas del tema anterior.
- **Imágenes:**
  - se retiran 25 archivos de `apps/web/public` (unos 4 MB) que no nombra nadie: ni el código, ni las maquetas de `design/`, ni `scripts/`, ni `docs/`;
  - son el fondo y cuatro íconos de `entry-glass`, las portadas, marcos y la lectura de Foxy de `folders`, escenas de `foxmind-3d/hero`, `auth-reference`, `classrooms-reference` y `classroom-interior`;
  - quedan las que todavía nombran las maquetas de `design/` (logo y zorro de `foxmind-3d/brand`, íconos sueltos), las licencias y `public/brujula/`.
- **Fredoka queda:** `--fm-font-heading` de `.fm3d-theme` la aplica a los títulos de las islas (Foxy, la carpeta de Mi estudio y los avisos de Inicio). Sale cuando migren las islas.
- **Pruebas:** `brand-foundation` y `expedition-access` dejan de exigir `--xp-orange` y `--xp-canvas`.
- **Resultados:**
  - `next build`, `lint:boundaries` y `docs:check` sin errores;
  - fast 3760/0, pure 1181/0 y transport 153/0;
  - en navegador pasan `brujula-browser`, `brujula-complete-browser`, `brujula-responsive-browser`, `entry-glass-browser` y `rediseno-estudio-coleccion-browser`.
- **Queda:** la galería nueva (16z). Las islas (Foxy, la carpeta de Mi estudio y los avisos de Inicio) y lo que todavía usan, Fredoka incluida, quedan para un corte de pantallas aparte.

## 16z · Galería nueva

- **Rama:** `claude/rediseno-cierre-galeria`, pull request contra `claude/rediseno-cierre-recursos`.
- **Captura:**
  - con `scripts/study-preview.mjs` sobre la build de producción de 16e (`1b60b5c4`, build `khlFF5HDxQSufYD8cCLHe`): PostgreSQL, almacenamiento, escáner y correo descartables, cuentas sintéticas y proveedores de IA sintéticos;
  - Chromium de Playwright, a 1440×1000 y 390×844;
  - 41 vistas de ambos roles: acceso, Inicio, Notificaciones, Mi perfil, Mis aulas, las pestañas del aula, Foxy, Mi estudio y Agenda.
- **Controles:**
  - ninguna vista tiene alertas ni errores de página;
  - ningún documento es más ancho que la ventana;
  - el sha256 de cada archivo coincide con el catálogo.
- **Repetición:** la primera pasada seguida dio «Se alcanzó el límite de intentos» en Agenda, Notificaciones y Mi perfil de la docente en escritorio. Se repitieron esas tres con pausa, y quedaron las capturas sin el aviso.
- **Archivos:**
  - salen las 60 capturas anteriores (Brújula y Expedición); su catálogo queda fijado en Git en `1b60b5c4`;
  - se reescriben `docs/design/current/README.md` y `catalog.json`;
  - los anclajes que nombraban secciones que ya no existen apuntan a las nuevas: `docs/design/README.md`, la propuesta de Foxy, `engineering/ai/foxy.md`, `engineering/classrooms`, `engineering/study` y `verification/flows.md`.
- **Límites:**
  - las cuentas son nuevas, así que la mayoría de las pantallas muestran su estado vacío;
  - el texto de `docs/design/README.md` todavía describe en partes el lenguaje Brújula y Expedición, y queda para una revisión de la guía;
  - las capturas no prueban permisos, persistencia ni accesibilidad.
- **Resultados:** `docs:check` revisó 272 archivos y 1426 enlaces, sin errores.
