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

## Primer paso pendiente

Parte 3b: saldo de IA en porcentaje (TASK-002).
