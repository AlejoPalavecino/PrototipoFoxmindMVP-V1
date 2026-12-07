# 2026-12-07 · Armazón con el rediseño

- **Alcance autorizado:** corte 3 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, corte 3» el 2026-12-07. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Sin delegación.
- **Tablero:** [odd/tasks/rediseno-armazon.md](../../odd/tasks/rediseno-armazon.md).
- **Decisiones del usuario (2026-12-07):** se quita Ayuda del menú nuevo (AR-1); «Tus aulas» muestra todas, con desplazamiento (AR-2); Notificaciones es un ítem con contador (AR-4); el menú se estrena en Notificaciones.
- **Decisiones que se aplican por las reglas del mapa, sin volver a preguntar:** el quiebre sigue en 1000 px y los accesos a aulas sólo se ven con el menú expandido, como dice la especificación; la búsqueda usa la consulta vigente, porque sumar estudiantes y carpetas (AR-5) cambia el contrato; el aviso del 80 % se recuerda en el navegador (AR-6); el tope de IA no se toca (AR-7).
- **Partes:** 3a paleta de búsqueda; 3b saldo en porcentaje; 3c menú estrenado en Notificaciones. Las dos primeras no se montan: el buscador y el saldo vigentes usan estilos anteriores y no pueden ir tal cual dentro del menú nuevo.

## Parte 3a · Paleta de búsqueda

Rama `claude/rediseno-armazon-busqueda`, apilada sobre la 2c. Tarea TASK-001.

### Qué se hizo

- `apps/shared-ui/rediseno/busqueda.tsx`:
  - `BotonBuscar`: el botón «Buscar» y el atajo Ctrl K o ⌘ K.
  - `PaletaBusqueda`: un diálogo nativo con un combobox que controla la lista de resultados.
  - `agruparResultados` y `resaltar`: lógica pura, probada sin navegador.
- La consulta y sus reglas son las de `NavigationSearch`:
  - espera 180 ms mientras se escribe y cancela la consulta anterior;
  - trae los resultados de a 12, con «Ver más resultados» y sin repetir;
  - suma los destinos de navegación cuando hay texto;
  - arma los enlaces sólo con `brujulaSearchHref`.
- Lo nuevo es la forma: resultados agrupados por tipo, opción activa con flechas, Enter para abrir, coincidencias resaltadas, error con reintento y un vacío que explica qué se busca.
- `apps/shared-ui/rediseno/armazon.css`, importada desde `product.css` antes de los banners. A 560 px o menos, el lugar del resultado baja debajo del título y se ocultan los atajos de teclado.
- Galería y recorrido en navegador: una búsqueda sin red con error, vacío y segunda página.
- `tests/rediseno-shell.test.mjs`, registrada en el inventario y en la ruta `fast`.
- Guía de diseño (tabla de cortes), mapa (decisiones AR) y `AGENTS.md` (autorización del corte).

### Decisiones

- Sin texto, la paleta muestra lo que devuelve la consulta vacía, como hoy. Los destinos de navegación aparecen al escribir. Quitarlos es parte de AR-5, que no se decidió.
- Al abrir, el foco va al campo. Antes, el botón llevaba el foco al título y sólo Ctrl K lo ponía en el campo. En una paleta lo que se hace primero es escribir.
- Las opciones no son enlaces: el combobox las controla con `aria-activedescendant` y la pantalla navega con `onNavigate`.

### Evidencia

| Comando | Resultado |
|---|---|
| `node --test tests/rediseno-shell.test.mjs` (antes de implementar) | 0 de 8: el componente no existe |
| `node --test tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs` | 16 de 16 |
| `node tests/helpers/rediseno/verificar.mjs` | 88 de 88, con 14 de la paleta: botón, Ctrl K, foco en el campo, más resultados, resaltado, flechas, Enter con destino y vuelta del foco, error, vacío, destinos, 375 px y Escape |
| `node scripts/run-complete-suite.mjs --group fast` | `Fast tests: 3492 passed, 0 failed, 0 skipped` |
| `npx tsc --noEmit -p apps/web/tsconfig.json` y sobre `apps/shared-ui/rediseno` con la galería (configuración temporal, borrada) | Sin errores |
| `node scripts/check-frontend-architecture.mjs` y `check-boundaries.mjs` | Pasan |
| `npm run docs:check` | `0 issues` |

### Fallos, omisiones y límites

- La paleta no se usa en ninguna pantalla todavía: se monta en la parte 3c.
- En CI, `lint:boundaries` falló en la primera versión: la paleta cambiaba el estado de forma sincrónica dentro del efecto de búsqueda (`react-hooks/set-state-in-effect`). Se corrigió: la carga ahora se deriva de la consulta actual, la opción activa vuelve a la primera al escribir y «Reintentar» muestra la carga desde el evento. Después, ESLint pasó limpio sobre `apps/shared-ui/rediseno` con el plugin instalado fuera del repositorio, las pruebas dieron 8 de 8 y la galería, 88 de 88.
- Sólo Chromium, sin lector de pantalla.
- Implementado y verificado localmente; no integrado ni desplegado.

## Parte 3b · Saldo de IA en porcentaje

Rama `claude/rediseno-armazon-saldo`, apilada sobre la 3a. Tarea TASK-002.

### Qué se hizo

- `apps/shared-ui/rediseno/saldo.tsx`:
  - `SaldoIA`: el botón del pie del menú («Saldo de IA · N % usado», con barra), el panel «Tu saldo de IA», el aviso del 80 % y la ventana del 100 %.
  - `porcentajeUsado`, `nivelSaldo`, `fraseSaldo`, `usoPorHerramienta` y `tomarAviso`: lógica pura, probada sin navegador.
- El componente recibe el mismo estado que publica `subscribeAiQuota` y no conoce Next ni la red. El contrato no cambia: los montos siguen en microdólares y el porcentaje se calcula en el cliente.
- El panel muestra:
  - el porcentaje usado y una frase según lo que queda;
  - la parte reservada, porque la especificación pide ver las reservas vigentes;
  - la fecha de renovación;
  - el uso por herramienta en porcentaje del mes;
  - qué pasa al llegar al 100 %.
- Avisos (AR-6): se recuerdan en el navegador por cuenta y por período, con la clave `foxmind.saldo-ia.aviso.<cuenta>`. Al 100 % se abre la ventana y no se suma el aviso del 80 %. Si el navegador no deja guardar, no avisa, para no repetirlo en cada pantalla; la barra igual cambia de color.
- Estilos en `armazon.css`. El botón está pensado para el lago del menú; el detalle, para el panel claro.
- Galería con estados al 31, 82 y 100 %, sin uso, sin conexión y no disponible. El recorrido en navegador suma 15 comprobaciones.

### Decisiones

- Se muestra 100 % sólo cuando no queda saldo. Con algo de saldo, el máximo es 99 %, para no anunciar el tope antes de tiempo.
- El aviso y la ventana llegan por props (`avisar`), no por contexto: así el menú de la 3c decide dónde se dibujan y la lógica se prueba sin montar el proveedor.
- La ventana del 100 % se decide al dibujar, con una lectura que no escribe. El efecto sólo la recuerda en el navegador y avisa al 80 %. Abrirla desde el efecto cambiaba el estado de forma sincrónica, y `react-hooks/set-state-in-effect` lo rechaza.

### Diferencias con la maqueta (se conservan las reglas vigentes)

- La maqueta dice «No hay tope por día: usalo cuando lo necesites». Hoy hay tope diario por persona; quitarlo es AR-7, en el corte 15. La frase no se usa.
- La maqueta dice «A este ritmo te alcanza para todo el mes», pero eso es una proyección que FoxMind no calcula. Queda «Te queda el N % para este mes».
- La maqueta dice que al 100 % «Foxy deja de responder». En realidad el saldo mensual es uno solo para todas las funciones con IA (Foxy, Mi estudio, análisis y correcciones), así que el texto habla de «las funciones con IA».
- Entre herramientas no hay rayas: las separa el espacio.

### Evidencia

| Comando | Resultado |
|---|---|
| `node --test tests/rediseno-shell.test.mjs` (antes de implementar) | 8 pasan (paleta), 7 fallan: el saldo no existe |
| `node --test tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs` | 23 de 23 |
| `npx eslint apps/shared-ui/rediseno` (plugin fuera del repositorio) | Sin problemas |
| `node tests/helpers/rediseno/verificar.mjs` | 103 de 103, con 15 del saldo: porcentaje, panel con foco y sin montos, vuelta del foco, aviso al 82 % que no se repite, color de la barra, «Ver detalle», 375 px, ventana al 100 % y «Ver en qué lo usé», sin conexión, sin uso y no disponible |
| `npx tsc --noEmit -p apps/web/tsconfig.json` y sobre `apps/shared-ui/rediseno` con la galería (configuración temporal, borrada) | Sin errores |
| `node scripts/check-frontend-architecture.mjs` y `check-boundaries.mjs` | Pasan |
| `node scripts/run-complete-suite.mjs --group fast` | `Fast tests: 3499 passed, 0 failed, 0 skipped` |
| `npm run docs:check` | `0 issues` |

### Fallos, omisiones y límites

- El saldo no se usa en ninguna pantalla todavía: se monta en la parte 3c, que también le pasa los nombres de las herramientas.
- El proyecto no tiene `eslint-plugin-react-hooks` instalado en esta máquina. Se instaló fuera del repositorio, en el directorio temporal de la sesión, y `npx eslint apps/shared-ui/rediseno` pasó limpio. La primera versión del saldo no lo pasaba: corregida antes de publicar.
- Sólo Chromium, sin lector de pantalla.
- Implementado y verificado localmente; no integrado ni desplegado.

## Parte 3c · Menú único estrenado en Notificaciones

Rama `claude/rediseno-armazon-menu`, apilada sobre la 3b. Tarea TASK-003.

### Qué se hizo

- `apps/shared-ui/rediseno/menu.tsx`:
  - `MenuPrincipal`: marca, plegar, búsqueda, ítems por rol con la parada color sol, «Tus aulas», saldo, perfil y cerrar sesión. No tiene estado propio.
  - `Armazon`: la pantalla con el menú. Por encima de 1000 px, el menú va al costado y se puede plegar; por debajo, una barra superior abre el menú en un diálogo nativo.
  - `leerPlegado` y `guardarPlegado`: usan la misma clave que el menú anterior (`foxmind.navigation.collapsed`), así plegar vale para las dos versiones mientras convivan.
- `apps/web/src/application/navigation/`:
  - `armazon-rediseno.tsx`: conecta el menú con las mismas fuentes que `AccountNavbar`:
    - aulas;
    - contador de no leídas: consulta inicial y el evento que publica la bandeja;
    - búsqueda;
    - saldo, con `subscribeAiQuota`.
  - `menu-rediseno-datos.ts`: ítems por rol, aulas activas y destinos de la búsqueda.
  - `ai-quota-labels.ts`: los nombres de las herramientas, que salen del indicador anterior para compartirlos.
- `/notificaciones` entra en `MIGRADAS`. Su pantalla usa `ArmazonRediseno` en lugar de `AccountNavbar`. El contenido va dentro de `#foxmind-product.fm3d-theme` y conserva el tema anterior hasta el corte 13.
- `SaldoIA` suma `boton={false}`. En el celular, un saldo sin botón vive en la barra superior: con el menú cerrado, el aviso del 80 % y la ventana del 100 % también llegan.
- Galería: la página `/armazon` arma el armazón completo con diez aulas, la búsqueda sin red y el saldo al 82 %. El recorrido suma 20 comprobaciones.

### Decisiones

- **Un solo menú montado.** El escritorio y el celular nunca están montados a la vez. Así Ctrl K abre una sola paleta y el saldo no avisa dos veces. El ancho se lee con `useSyncExternalStore`, sin cambiar estado dentro de un efecto.
- **Menú del celular.** Es un diálogo nativo: atrapa el foco, cierra con Escape o tocando afuera y devuelve el foco al botón. También recibe los avisos, porque mientras está abierto lo de afuera queda inerte.
- **Plegado en el celular.** No se ofrece: el menú ya ocupa su propio panel.
- **Cerrar sesión.** La maqueta no lo muestra en el menú, pero la especificación lo pide (REQ-004). Va como botón de icono junto al perfil.
- **Color de cada aula.** Sale de su portada. La maqueta usa colores inventados por aula.
- **Ctrl K en el celular.** Con el menú cerrado no hay búsqueda montada, así que el atajo no funciona en anchos de celular o tableta chica.

### Evidencia

| Comando | Resultado |
|---|---|
| `node --test tests/rediseno-menu.test.mjs` (antes de implementar) | 0 de 7 |
| `node --test tests/rediseno-menu.test.mjs tests/rediseno-shell.test.mjs tests/rediseno-foundation.test.mjs` | 30 de 30 |
| `npx eslint apps/shared-ui/rediseno apps/web/src/application/navigation apps/web/src/screens/notifications-screen.tsx` (plugin fuera del repositorio) | Sin problemas |
| `node tests/helpers/rediseno/verificar.mjs` | 123 de 123, con 20 del armazón |
| `npx tsc --noEmit -p apps/web/tsconfig.json` y sobre el rediseño con las dos páginas de la galería (configuración temporal, borrada) | Sin errores |
| `node scripts/check-frontend-architecture.mjs` y `check-boundaries.mjs` | Pasan |
| `node scripts/run-complete-suite.mjs --group fast` | `Fast tests: 3506 passed, 0 failed, 0 skipped` |
| `npm run docs:check` | `0 issues` |

Lo que comprueba el recorrido del armazón:

- ítems por rol, Notificaciones marcada y su contador;
- las diez aulas, con desplazamiento;
- el pie a la vista;
- saltar al contenido;
- una sola paleta;
- plegar y que el plegado siga después de recargar;
- que los ítems naveguen;
- sin desborde a 1440, 1024 y 375 px;
- el menú del celular: foco, Escape, cierre al navegar y avisos adentro;
- el aviso del saldo con el menú cerrado.

### Fallos, omisiones y límites

- **Pantalla real:** no se recorrió `/notificaciones` con sesión. Docker está apagado y no se levanta la aplicación con Gemini real (`local:up`). La pantalla real está cubierta por pruebas de código, y el armazón, por la galería.
- **Mezcla de estilos:** el contenido de Notificaciones vive dentro de `.fmr`. Las reglas de base del rediseño (márgenes, títulos y foco) pueden alcanzarlo donde el tema anterior no define nada. Se corrige en su corte.
- **Navegador y accesibilidad:** sólo Chromium, sin lector de pantalla.
- **Estado:** implementado y verificado localmente; no integrado ni desplegado.

## Primer paso pendiente

El corte 3 queda en pull requests (#45, #46 y el de la 3c). El siguiente corte necesita su propia autorización.
