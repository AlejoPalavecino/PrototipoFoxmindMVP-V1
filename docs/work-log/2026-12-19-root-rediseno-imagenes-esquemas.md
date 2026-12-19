# Rediseño: imágenes y esquemas de Foxy

## Alcance

Corte 5 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

La revisión marcaba dos diferencias:

1. «Imágenes y esquemas» de Foxy seguía con el flujo anterior: formulario con radios, espera con giro y un renglón «Explorar esquema».
2. El dibujo y «Explorar» de los esquemas eran los de antes: SVG genérico con la paleta anterior, y sólo seleccionar y leer el detalle.

No cambia contratos, reglas ni datos. Se conservan:
- el texto obligatorio del pedido;
- FX-5 (sólo las etapas que el servidor confirma);
- la geometría del esquema, que es la misma del PNG y del PDF.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre los cortes 2 a 4.
- Sesión: nube, sin exponer.

## Cambios

- **Hilo de visuales** (`foxy-visual-workspace.tsx`, `FoxyVisualTimeline`):
  - el pedido se muestra en una línea con `MensajePropio`: la herramienta («Esquema · Mapa conceptual» o «Ilustración») y la descripción, sin la línea técnica del tipo;
  - la espera es `EsperaChat` con las tres etapas reales («Pedido recibido», «En cola», «Preparando la propuesta») y «Detener»;
  - el resultado listo es una `TarjetaResultado` con su acción para abrirlo; un pedido que no terminó muestra su mensaje dentro de `MensajeFoxy`.
- **Formulario de «Imágenes y esquemas»:**
  - «¿Cómo querés mostrarlo?» y «Tipo de esquema» son tarjetas con título y descripción;
  - siguen siendo radios nativos, cada uno con su deshabilitado cuando el formato no está disponible.
- **Dibujo del esquema** (`typed-diagram-canvas.tsx` y `typed-diagram.module.css`), con los colores de la maqueta:
  - fondo crema;
  - conceptos en tarjetas blancas con sombra;
  - trazos punteados color sendero y etiquetas de relación en píldora;
  - el centro del mapa conceptual (el concepto más conectado) y la raíz del árbol en azul lago;
  - las columnas del cuadro comparativo en azul y el detalle en naranja suave.
- **«Explorar»:**
  - al elegir un concepto, se resaltan sus relaciones y se atenúa lo que no es vecino; al elegir una relación, quedan sus dos extremos;
  - «‹ n de N ›» recorre el esquema paso a paso, por conceptos o por filas del cuadro;
  - el cuadro comparativo tiene «Resaltar diferencias»: marca las filas con valores distintos y apaga las iguales;
  - las transiciones respetan `prefers-reduced-motion`.
- **Pruebas:**
  - `foxy-visual-workspace` busca la espera común con sus etapas;
  - `foxy-diagram-reader` suma el centro, el atenuado, el paso a paso y las diferencias;
  - «Ponete a prueba» guarda si ya se comprobó junto con lo elegido, para no pasar el tope de `useState`.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa |
| Pruebas de Foxy visual y de esquemas | Pasan |
| `node tests/helpers/rediseno/verificar.mjs` | 207 de 207 |
| Capturas del mapa, la línea de tiempo y el cuadro en una página descartable | Sin errores en la consola; se ven como la maqueta |
| `npm run test:complete -- --group fast` | 3870 pasan, 0 fallan (la primera corrida falló en `rediseno-foxy-cascara` por un selector sin el prefijo `.fmr .fmr-foxy`; se acotó) |

## Fallos, límites y omisiones

- La línea de tiempo sigue vertical. Su geometría es la del PNG del servidor y la del PDF, y cambiarla cambiaría lo que se descarga.
- La imagen y el PDF que se descargan conservan los colores anteriores: el corte sólo cambia la pantalla.
- La ventana de «Imágenes y esquemas» sigue siendo un diálogo propio, no la `VentanaHerramienta` común: el borrador de visuales, sus temas del aula y la revisión antes de publicar viven en ese flujo.
- La tarjeta del hilo abre el esquema. Presentar, la imagen y el PDF están en el lector, porque el hilo no tiene el esquema cargado.
- No entran el árbol que abre y cierra ramas ni la cadena completa de causa y consecuencia.

- En el pull request #210, `integration-owned` falló en `p7-authoring-integration`: al publicar la segunda actividad, «Actividad asignada a …» estaba dos veces en la región de avisos (el aviso de la primera publicación seguía visible o saliendo). No es de este corte, sino de los avisos del corte 3, y depende de los tiempos. Se corrigió en la causa: `conAviso` reemplaza un aviso igual (mismo tipo y texto, sin acción ni `alCerrar`) en vez de apilarlo. `tests/rediseno-components.test.mjs` cubre el reemplazo y que uno con «Deshacer» no se descarte.

## Primer paso pendiente

Abrir el pull request de este corte cuando el del corte 4 esté en main. Después sigue el corte 6, el cuerpo de las tarjetas y el lector del apunte.
