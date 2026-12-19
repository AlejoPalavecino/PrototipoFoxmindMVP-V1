# Rediseño: capa común

## Alcance

El 2026-12-18 el usuario pidió arrancar con el primer corte del orden propuesto en la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md) («Sí, arrancá con el corte de la capa común»). El corte incluye:

- las dos clases duplicadas;
- los estilos de `AiProgress`;
- el diálogo de 1080 px;
- la salida y el reloj del aviso;
- el fundido del velo;
- la flecha del desplegable;
- las pestañas con subrayado y el selector en píldora.

No cambia contratos, reglas ni datos. Después el usuario autorizó commit y push a la rama («Sí, hacé commit y push a la rama»). No concede pull request, merge, push a main ni despliegue.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`.
- Commit inicial: `1aac55d` (la revisión de fidelidad).
- Sesión: nube, sin exponer.

## Cambios

- **Clases duplicadas:**
  - la tarjeta de opción pasa de `.fmr-tarjeta` a `.fmr-opcion` (también `.fmr-opcion-ic`), y la tarjeta de contenido conserva `.fmr-tarjeta`;
  - la ficha de estado de `EstadoVista` pasa de `.fmr-estado` a `.fmr-situacion`, y el estado vacío conserva `.fmr-estado`.
- **`AiProgress`:**
  - usa la escena `pensando` de Foxy y las clases nuevas `fmr-espera-ia` (franja en cielo, Foxy que respira y barra que avanza);
  - conserva textos, `role=status` y `aria-live`;
  - «Crear con Foxy» deja de envolverlo con una segunda Foxy;
  - se retiran las reglas `.fmr-foxy-carga`.
- **Diálogo muy grande:**
  - `Dialogo` suma `muy`, que da 1080 × 760 px y se ajusta a la ventana;
  - lo usan «Ver en grande» y «Así queda el PDF».
- **Aviso:**
  - al cerrarse sale con una animación de 200 ms; mientras sale no tiene rol, queda `aria-hidden` e `inert`;
  - una barra de reloj muestra el tiempo que le queda y se pausa con el puntero o el foco;
  - el estado de cierre vive en `ProveedorAvisos`, porque los avisos se vuelven a montar dentro del diálogo abierto: así un aviso que está saliendo no revive ni llama dos veces a `alCerrar`.
- **Velo:** el fondo de diálogos y paneles aparece con un fundido de 0,18 s.
- **Desplegable:** la flecha gira 180° en 0,18 s al abrirse.
- **Pestañas:**
  - por defecto van subrayadas en naranja, sin caja, como `.pest` de la maqueta;
  - la variante `selector` las dibuja como píldora blanca sobre fondo hundido, como `.seg`;
  - Agenda (Mes/Semana/Día) e Inicio («Por acompañar») usan el selector, como en la maqueta;
  - Mis aulas usa el subrayado.
- **Movimiento reducido:** la regla global de `tokens.css` acorta todas las animaciones nuevas.
- **Pruebas:**
  - `verificar.mjs` suma comprobaciones de reloj, pausa, salida, flecha, velo y subrayado, y espera a que el aviso salga antes de contar;
  - se actualizan las expectativas de `rediseno-actividades-ver` y `rediseno-estudio-acciones`;
  - el arnés del rediseño y `acceso.mjs` usan `lstat` para no fallar con un enlace roto que dejó una corrida anterior.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa (antes falló por una línea de 231 caracteres en `capas.tsx`, que se partió) |
| `npm run test:complete -- --group fast` | 3865 pasan, 0 fallan, con todo el corte |
| `node tests/helpers/rediseno/verificar.mjs` | 204 de 204 |
| `node tests/helpers/rediseno/acceso.mjs` | 50 de 51 |
| `npm run docs:check` | 0 problemas |
| Vista previa sintética (`scripts/documentation-preview.mjs`) con el web recompilado | Mis aulas con subrayado; Agenda e Inicio con selector en píldora; el estado vacío de Mi estudio se ve bien. Se detuvo con su archivo de parada y quedaron 0 contenedores. |

La falla de `acceso.mjs` es «Mi perfil conserva el tema anterior». Es anterior a este corte: espera `#foxmind-product.fm3d-theme`, que no existe en `apps/` desde el corte 13. No corre en CI.

## Fallos, límites y omisiones

- Para el navegador se usaron, fuera del repositorio:
  - una copia del Chromium instalado bajo el número de compilación que pide el Playwright del proyecto;
  - un envoltorio de `docker` que quita `FailIfCvdOlderThan` de la configuración de ClamAV, porque el contenedor no tiene red para actualizar firmas.
- La suite owned-db no se corrió: el corte no toca la API ni la base.
- Siguen con el mismo enlace roto, sin arreglar, los arneses `tests/helpers/{agenda-polish,classrooms-reference,home-polish}/harness.mjs`.
- `.fmr-estado` en `foxy.css` corresponde a `EstadoError` y `EstadoVacio`, así que se conserva.

## Primer paso pendiente

El segundo corte de la revisión de fidelidad, con su propia autorización.
