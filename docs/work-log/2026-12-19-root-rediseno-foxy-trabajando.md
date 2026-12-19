# Rediseño: cargador «Foxy trabajando»

## Alcance

El 2026-12-19 el usuario autorizó el segundo corte del orden propuesto en la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md) («Sí, seguí con el corte del cargador «Foxy trabajando»»). El corte crea un solo cargador y reemplaza con él a `AsyncFeedback` y `AiProgress`.

No cambia contratos, reglas ni datos. Conserva FX-5: el cargador sólo muestra etapas que informa el servidor y nunca las avanza con un reloj. Después el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`). No concede despliegue.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`.
- Commit inicial: `da8448f` (la capa común).
- Sesión: nube, sin exponer.

## Cambios

- **Componente nuevo:** [`FoxyTrabajando`](../../apps/shared-ui/rediseno/foxy-trabajando.tsx), exportado desde `apps/shared-ui/rediseno`.
  - Dibuja la escena `pensando` de Foxy, que se balancea, con un título y el paso actual.
  - Sin etapas, espera con tres puntos.
  - Con etapas, dibuja el sendero de la maqueta: paradas hechas en naranja y la actual en sol, que late. Una etapa fuera de rango se acota y no inventa avance.
  - `nota` es el pie de la versión grande; la versión `compacta` no lo lleva.
  - `demora` cambia el texto a «Está tardando más de lo habitual…» a los 12 s, como hacía `AsyncFeedback`.
- **`AiProgress`:** queda como un adaptador que traduce el estado del servidor (`SENDING`, `QUEUED`, `RUNNING`) a los mismos textos de antes y los dibuja con `FoxyTrabajando`. Las clases `fmr-espera-ia` del corte anterior se reemplazan por las del cargador.
- **`AsyncFeedback`:** se retira junto con `interaction-feedback.module.css`, que tenía los colores lavanda y la mascota del tema anterior. Sus 9 usos pasan a `FoxyTrabajando` con el mismo título, detalle, versión compacta y aviso de demora:
  - la carga del aula;
  - Progreso;
  - el documento y la subida de Mi estudio;
  - la espera del chat de la carpeta;
  - la carga de Foxy;
  - las dos cargas de la pantalla de Mi estudio;
  - la carga de adjuntos del chat.
- **Carga del aula:** la envoltura `.classroom-loading` ya no le pone fondo blanco ni borde; sólo la centra.
- **Pruebas:**
  - `rediseno-components` suma la prueba del cargador (puntos, sendero, etapa actual, pie, compacta y rango) y la del retiro de la espera anterior;
  - `education-experience` comprueba que la espera de IA usa el cargador único, con los mismos textos;
  - la galería suma el cargador y `verificar.mjs` comprueba que Foxy se balancea, la parada actual late y la compacta lleva puntos.
- **Límites:** sale `AiProgress.tsx` de las excepciones de tamaño y baja la de `Progress.tsx` de 678 a 677 líneas.
- **Guía de diseño:** la fila «Herramientas y espera» de `docs/design/README.md` describe el cargador nuevo.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa (antes pidió achicar la línea base) |
| `npm run test:complete -- --group fast` | 3867 pasan, 0 fallan |
| `node tests/helpers/rediseno/verificar.mjs` | 206 de 206 |
| Captura de la galería a 900 y 375 px | Igual a `.foxy-carga` de la maqueta: Foxy, título, etapa y sendero; la compacta con puntos |

Una corrida intermedia de `verificar.mjs` dio 205 de 206: el cargador agregado empujó el botón de prueba de avisos fuera de la pantalla y el foco desplazaba la página. Se movió el cargador al final de la galería.

## Fallos, límites y omisiones

- No se miró el cargador dentro de la app real: aparece sólo mientras espera una respuesta. La galería usa el mismo componente y los mismos estilos.
- Quedan fuera dos esperas de hilo de chat, que la revisión asigna a otros cortes:
  - `FoxyWait`, la espera del chat de Foxy;
  - la espera «Foxy está trabajando en tu idea» de la carpeta de Mi estudio, que es del corte 4.

  Las dos siguen usando el logo redondo.
- `EsperaChat` (chat común) tampoco cambia.
- La suite owned-db no se corrió: el corte no toca la API ni la base.

## Primer paso pendiente

El tercer corte, los avisos emergentes.
