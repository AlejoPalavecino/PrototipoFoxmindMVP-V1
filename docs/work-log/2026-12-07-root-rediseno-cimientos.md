# 2026-12-07 · Cimientos del rediseño

- **Alcance autorizado:** corte 1 del [mapa de migración](../verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-07: capa de variables del rediseño acotada a pantallas nuevas, componentes compartidos en `apps/shared-ui/` con sus pruebas e imágenes de Foxy que faltan. No cambia ninguna pantalla existente. Commit, push de rama y un pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Sin delegación en la parte 1a.
- **Rama y worktree:** `claude/rediseno-cimientos-variables`, en el árbol principal, creada desde la punta de `claude/rediseno-migracion-mapa` (`c9c3a892`). Se apila sobre la rama del mapa porque la autorización de este corte está en el `AGENTS.md` de esa rama, que todavía no se integró. Los otros worktrees no se tocaron.
- **Tablero:** [odd/tasks/rediseno-cimientos.md](../../odd/tasks/rediseno-cimientos.md).

## Parte 1a · Variables, fuente e imágenes

### Qué se hizo

- `apps/shared-ui/rediseno/tokens.css` (nuevo): variables de la maqueta con prefijo `--fmr-`, base de tipografía y foco. Todo cuelga de la clase `fmr`.
- `apps/shared-ui/rediseno/assets.ts` (nuevo): catálogo de las siete escenas de Foxy con su tamaño.
- `apps/web/public/rediseno/foxy-*.webp` (7, copiadas sin cambios de la maqueta) y `apps/web/public/fonts/` (Bricolage Grotesque variable, subconjunto latino, con su licencia OFL).
- `apps/web/src/application/shell/styles/product.css`: importa la hoja nueva justo antes de `brand-banners.css`, que sigue última.
- `tests/rediseno-foundation.test.mjs` (nuevo, 8 pruebas), registrado en el inventario y en el grupo `fast`.
- `docs/design/README.md`: sección «Rediseño: capa nueva (en migración)». `apps/web/public/brand/README.md`: la frase sobre fuentes.

No se cambió ningún valor ni prueba de Expedición, ningún componente ni ninguna pantalla. No se tocó `design/foxmind-rediseno/`.

### Decisiones técnicas

- **Alcance por clase y no por `:root`.** La maqueta declara sus variables en `:root` con nombres genéricos. Acá conviven tres capas anteriores, así que la nueva sólo existe dentro de `.fmr` y con prefijo propio.
- **Base con `:where(.fmr)`.** Pesa lo mismo que una regla de elemento de `globals.css` y le gana por orden de carga, sin obligar a los componentes a subir la especificidad.
- **Foco.** Aro con `box-shadow` (lago en claro, sol dentro de `fmr-oscuro`) y contorno transparente, que se vuelve visible con colores forzados. La maqueta usaba un solo color de aro; sobre el menú lago no llegaba a 3:1.
- **La fuente no va en `brand-tokens.css`**, que por contrato no declara fuentes.

### Evidencia

| Comando | Resultado |
| --- | --- |
| `node --test tests/rediseno-foundation.test.mjs` antes de crear la hoja | Falla por la causa esperada: la hoja no está en la cascada |
| `node --test tests/rediseno-foundation.test.mjs` | 8 pruebas, 8 pasan |
| Mutación: `body ::selection` en la hoja | 1 falla en la prueba de alcance; se restauró |
| `npm run test:complete -- --group fast` | `Fast tests: 3455 passed, 0 failed, 0 skipped` |
| `npx tsc --noEmit -p apps/web/tsconfig.json` | Sin errores |
| `npm run web:build` | Compila; el CSS generado conserva `:where(.fmr)`, el foco con contorno transparente y el `@font-face` |
| `node scripts/check-boundaries.mjs` | `Architecture AST boundaries passed (0 frozen exceptions)` |
| `node scripts/check-frontend-architecture.mjs` | `Frontend ownership boundaries passed` |
| `npm run docs:check` | `Checked 272 files and 1414 links; 0 issues.` |
| `taskboard.py check odd/tasks/rediseno-cimientos.md` | `OK: 2 tareas válidas` |

### Fallos y omisiones

- `npm run lint:boundaries` no corre en este equipo: ESLint no encuentra `eslint-plugin-react-hooks`, que está en `package.json` y en el lockfile pero falta en `node_modules`. Es previo a este corte. No se reinstalaron dependencias. Se corrieron por separado los dos chequeos de arquitectura que no dependen de ESLint; la parte de ESLint la corre el trabajo `verify` de la integración continua, que se dispara en todo pull request, también en los apilados.
- La primera versión de la prueba de alcance partía los selectores por cualquier coma y rompía `:is(a, b)`. Se corrigió para partir sólo por comas de primer nivel.
- No hay comprobación en navegador: ninguna pantalla usa todavía la capa, así que no hay nada que mirar. La evidencia de 375, 1024 y 1440 px y de teclado corresponde a la parte 1b y al primer corte de pantalla.
- No se levantó la aplicación (`local:up` usa Gemini real) ni se corrieron los grupos `critical`, `owned-db` ni los wrappers: el cambio es una hoja de estilos sin consumidores, una prueba y archivos estáticos.

- Después de publicar se corrigió el foco: el radio de 10 px estaba en una regla con peso de dos clases y le habría cambiado la forma a un botón redondo o a una píldora al recibir el foco. Pasó a una regla `:where` y la prueba lo vigila.
- `tsc -p apps/web` sólo revisa lo que la web importa, y `assets.ts` todavía no tiene consumidor. La prueba lo carga y lo ejecuta.

### Límites

- La capa todavía no le gana a las hojas anteriores dentro de `#foxmind-product.fm3d-theme`. Sacar de ahí a una pantalla migrada es trabajo del primer corte de pantalla (Acceso), que necesita su autorización.
- La fuente incluye sólo el subconjunto latino, que cubre el español.
- Implementado y verificado localmente. No integrado en `main` ni desplegado. La publicación de la rama y su pull request se informan en la conversación.

## Parte 1b · Casilla y opción, pestañas, estados y avisos

- **Rama:** `claude/rediseno-cimientos-componentes`, apilada sobre la de la parte 1a.

### Qué se hizo

- `apps/shared-ui/rediseno/teclado.ts`: movimiento con flechas, Inicio y Fin, y búsqueda por primera letra. Lo van a compartir pestañas, menú y desplegable.
- `apps/shared-ui/rediseno/controles.tsx`: `Marca` (casilla y opción sobre el control nativo), `Pestanas` y `PanelPestana`, `EstadoVacio`, `EstadoCarga` y `EstadoError`.
- `apps/shared-ui/rediseno/Avisos.tsx`: `ProveedorAvisos`, `useAvisos` y `Aviso`, con la cola como funciones puras.
- `apps/shared-ui/rediseno/componentes.css`, importada después de `tokens.css`, y `index.ts` como entrada propia.
- `tests/rediseno-components.test.mjs` (8 pruebas, grupo `fast`). La prueba de la parte 1a ahora revisa todas las hojas de la capa y suma tres reglas: clases y animaciones con prefijo `fmr-`, y ninguna variable de otra capa.
- `tests/helpers/rediseno/`: galería, arnés y verificación en navegador.

### Decisiones técnicas

- **Estilos globales con prefijo, no módulos CSS.** Un módulo volvería local la clase `fmr` y obligaría a escribir `:global` en cada regla. Además el cargador de pruebas reemplaza los módulos por un objeto vacío. Con clases `fmr-` la hoja se prueba dentro de la cascada real.
- **Los avisos se dibujan en su lugar.** La maqueta los cuelga de `body`; ahí no llegan las variables ni el aro de foco.
- **El aviso se pausa también con el foco.** En la maqueta sólo se pausaba con el puntero y «Deshacer» podía cerrarse antes de llegar con el teclado.
- **En pantallas angostas el aviso entra desde abajo.** De costado se salía 6 px del ancho durante la entrada; lo encontró la verificación en navegador.
- **Pestañas con activación automática:** la flecha mueve el foco y elige. Sólo la pestaña activa recibe el Tab.

### Evidencia

| Comando | Resultado |
| --- | --- |
| `node --test tests/rediseno-components.test.mjs` antes de implementar | 7 de 8 fallan porque no existe `apps/shared-ui/rediseno/index.ts` |
| `node --test tests/rediseno-foundation.test.mjs tests/rediseno-components.test.mjs` | 16 pruebas, 16 pasan |
| `node tests/helpers/rediseno/verificar.mjs` (primera corrida) | 28 de 30: dos fallas, ver «Fallos» |
| `node tests/helpers/rediseno/verificar.mjs` (versión final, con las fuentes cargadas) | 32 de 32 comprobaciones pasan: sin desborde a 375, 1024 y 1440 px, fuente de títulos cargada, casilla y opción con teclado, pestañas con flechas, Inicio y Fin, aviso que no desplaza el contenido, pausa con foco, «Deshacer», tope de tres, cierre solo y consola sin errores |
| `tsc --noEmit` sobre `apps/shared-ui/rediseno` y la galería (configuración temporal que extiende la de la web) | Sin errores, después de corregir uno |
| `npx tsc --noEmit -p apps/web/tsconfig.json` | Sin errores |
| `node scripts/check-frontend-architecture.mjs` y `node scripts/check-boundaries.mjs` | Pasan |
| `npm run test:complete -- --group fast` | `Fast tests: 3463 passed, 0 failed, 0 skipped` |
| `npm run docs:check` | `Checked 272 files and 1415 links; 0 issues.` |

### Fallos y omisiones

- El chequeo de tipos encontró que la cola de avisos devolvía una lista de sólo lectura donde el estado esperaba una mutable. Se corrigió el tipo del estado. `tsc -p apps/web` no lo habría visto: sólo revisa lo que la web importa, y estos archivos todavía no tienen consumidor.
- Primera corrida en navegador, dos fallas. Una era de la verificación: leía el color de la casilla en mitad de la transición. La otra era real: el aviso se salía del ancho a 375 px mientras entraba.
- **Corrección después de publicar.** La verificación en navegador medía el ancho apenas terminaba la carga, todavía con la fuente de reserva, que es más angosta. Con Nunito ya cargada, la barra de pestañas ensanchaba la página 81 px a 375 px: el resultado «sin desborde» publicado en la primera versión de esta parte era falso. Se corrigió la verificación para que espere las fuentes (falló por esa causa: 30 de 32) y después la barra, con `contain: inline-size`, para que se desplace por dentro (32 de 32).
- `npm run lint:boundaries` sigue sin correr en este equipo, por la misma dependencia faltante. ESLint queda para el trabajo `verify` del pull request.
- La verificación en navegador no está en ninguna suite: se corre a mano. Levanta un servidor de desarrollo y tarda cerca de un minuto.
- La galería usa botones sin estilo: el botón del rediseño no está en este corte.

### Límites

- Ninguna pantalla usa todavía estos componentes. La evidencia de uso real, con ambos roles, llega con el primer corte de pantalla.
- No se probó con un lector de pantalla; se comprobaron roles, nombres y foco.
- Implementado y verificado localmente. No integrado ni desplegado.

## Parte 1c · Panel lateral, menú, desplegable y zona para subir

- **Rama:** `claude/rediseno-cimientos-capas`, apilada sobre la de la parte 1b.

### Qué se hizo

- `apps/shared-ui/rediseno/capas.tsx`: `Panel`, `Menu`, `Desplegable` y `teclaDesplegable` (qué hace cada tecla, como función pura).
- `apps/shared-ui/rediseno/Subida.tsx`: `ZonaSubida` y `filtrarArchivos`.
- Estilos sumados a `componentes.css`; exportaciones en `index.ts`.
- `tests/rediseno-overlays.test.mjs` (6 pruebas, grupo `fast`). La galería y la verificación en navegador cubren los cuatro componentes.

### Decisiones técnicas

- **El panel usa `<dialog>` nativo con `openDialog`.** El navegador atrapa el foco y cierra con Escape; el diálogo sigue siendo descendiente de `.fmr`, así que recibe las variables. No se portó la trampa de foco a mano de la maqueta ni se reutilizó `Dialog`, que trae las clases anteriores.
- **Menú y desplegable se dibujan junto a su botón**, no en `body`.
- **Escape en un desplegable abierto no cierra el panel que lo contiene.**
- **El desplegable deja el foco en el botón** y anuncia la opción con `aria-activedescendant`. Abre hacia arriba cuando abajo no hay lugar.
- **La zona para subir no trae reglas de la maqueta.** Los 20 MB, el progreso simulado y el paso «comprobando que sea seguro» eran ficción de la maqueta. Tamaño, tipos y ayuda son parámetros obligatorios; el progreso y la lista de archivos son de cada pantalla. `filtrarArchivos` es un primer filtro para avisar rápido: la API valida de nuevo.

### Evidencia

| Comando | Resultado |
| --- | --- |
| `node --test tests/rediseno-overlays.test.mjs` antes de implementar | 6 de 6 fallan: los componentes no existen |
| `node --test` de las tres pruebas de la capa | 22 pruebas, 22 pasan |
| `node tests/helpers/rediseno/verificar.mjs` (versión final) | 61 de 61: panel (foco adentro, Tab atrapado, Escape, foco de vuelta, ancho completo a 375 px y a la derecha a 1440 px), menú (flechas, letra, Escape, clic afuera, dentro de `.fmr`), desplegable (flechas sin dar la vuelta, letra, Enter, puntero) y subida (archivo válido, rechazo por tamaño, arrastre que llega una sola vez, foco visible) |
| `tsc --noEmit` sobre `apps/shared-ui/rediseno` y la galería | Sin errores |
| `node scripts/check-frontend-architecture.mjs` y `node scripts/check-boundaries.mjs` | Pasan |
| `npm run test:complete -- --group fast` | `Fast tests: 3469 passed, 0 failed, 0 skipped` (repetida tras la corrección: 3469 pasan, 0 fallan) |
| `npm run web:build` | Compila |
| `npm run docs:check` | `Checked 272 files and 1415 links; 0 issues.` |

### Fallos y omisiones

- Al sumar estos componentes a la galería apareció el desborde de las pestañas de la parte 1b. Se corrigió en su rama; el detalle está en esa parte.
- La galería tenía un bloque dentro de un párrafo, que React marcó como error de consola. Era de la galería, no de un componente.
- **Corrección después de publicar esta parte.** Una revisión marcó cuatro huecos y se cerraron en un segundo commit:
  - Un aviso disparado con el panel abierto quedaba fuera del diálogo modal, que deja inerte todo lo de afuera: «Deshacer» no se podía tocar. Ahora el panel se registra y los avisos se dibujan dentro de la última capa modal abierta. La comprobación falla sin el arreglo (se probó desactivándolo) y pasa con él.
  - Espacio en el desplegable sólo estaba probado como función pura. Se sumó la comprobación en navegador y se cancela el `keyup`, para que al soltar la tecla el botón no reciba además un clic.
  - Sacar el puntero de un aviso reiniciaba su reloj aunque el foco siguiera adentro. Ya no.
  - La verificación apagaba el servidor con `kill()`, que en Windows sólo termina el proceso padre. Ahora termina el árbol de procesos y se niega a correr si el puerto ya responde. Se revisó el puerto 53191 después de las corridas y estaba libre.
- El arrastre se probó con un evento sintético, no arrastrando un archivo real desde el sistema.
- `npm run lint:boundaries` sigue sin correr en este equipo; ESLint queda para el trabajo `verify` del pull request.
- No se probó con lector de pantalla ni en Safari o Firefox: la verificación usa Chromium. El caso de Espacio en el desplegable es justamente uno donde Firefox puede comportarse distinto.

### Límites

- El menú no reacomoda su posición si su botón está pegado al borde izquierdo: se alinea a la derecha del botón. El desplegable sólo elige entre abrir hacia abajo o hacia arriba.
- `contain: inline-size` y `:has()` necesitan navegadores de 2022 en adelante.
- Ninguna pantalla usa todavía estos componentes. Implementado y verificado localmente; no integrado ni desplegado.

## Primer paso pendiente

Con las partes 1a, 1b y 1c termina el corte 1. Falta el botón del rediseño, que no estaba en la lista del corte: conviene sumarlo al corte 2 (Acceso), que es la primera pantalla que lo usa. El corte 2 necesita la autorización del usuario.
