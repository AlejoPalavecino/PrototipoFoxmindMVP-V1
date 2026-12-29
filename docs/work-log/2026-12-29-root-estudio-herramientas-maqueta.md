# Maqueta de las herramientas de Mi estudio

- **Fecha:** 2026-12-29. **Rol:** coordinador, único escritor. **Rama:** `claude/upbeat-turing-ww41nt`, base `1c104bc6`, sin worktree propio.
- **Pedido:** «Sí, arrancá con la maqueta de Mi estudio». Es la fase 1 de la issue [#233](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/233): llevar a las herramientas del estudiante el diseño y los flujos de las herramientas docentes de Foxy.
- **Alcance:** `design/estudio-herramientas/` y este registro. No hizo falta una entrada nueva en `.claude/launch.json`: `foxy-herramientas` ya sirve toda la carpeta `design/`. No incluye `apps/`, `src/`, contratos, IA real, pull request, integración en `main` ni despliegue.
- **Publicación:** el usuario autorizó después el commit y el push a esta rama («Sí, hacé el commit y subilo a la rama»). No concede tocar `main`.
- **Publicación del ajuste del repaso:** el usuario aprobó ese commit y su push a la misma rama cuando el sistema pidió permiso para el comando.
- **Aprobación:** el 2026-12-29 el usuario pidió pasar la maqueta a la aplicación («Sí, empezá a pasar la maqueta a la aplicación»). Sigue en [su registro](2026-12-29-root-estudio-herramientas-app.md).

## Decisiones del usuario sobre la maqueta

El 2026-12-29, sobre la maqueta ya publicada en la rama: «Sí, deja la opción nueva. También la creación de mapa conceptual, también eso déjalo. Y deja la pantalla actual de realizar mi repaso.» Se interpretó así:

- quedan las opciones nuevas (cómo venís con el tema, extensión y contenido del apunte, estilo de la imagen);
- quedan los ajustes rápidos debajo de cada creación, que usan saldo;
- «Organizar mi repaso» conserva la pantalla de la aplicación y no pasa a la ventana común. «Momento del día» era de esa ventana y se va con ella: la pantalla actual ya pide el horario.

Después pidió pasarla a la aplicación: ver «Aprobación», arriba.

## Criterios

1. Siete herramientas se configuran en la misma ventana que las docentes. «Organizar mi repaso» conserva su pantalla actual, por decisión del usuario. La ventana tiene partes que se tocan en cualquier orden, opciones con dibujo y «Así va a quedar», que cambia con cada elección.
2. Se conservan las reglas vigentes de Mi estudio: sin nota académica, simulacro corregido al final, practicar exige temas, las herramientas que usan materiales no se envían sin ellos, sólo etapas reales en la espera y nada llega a Agenda sin confirmarlo.
3. Una práctica se puede preparar, resolver y revisar completa, con las dos formas de corrección y los cinco tipos de pregunta.
4. Sin `<select>` ni `<details>`. Las opciones hermanas miden lo mismo y se separan con espacio.
5. Se usa con teclado y en 375, 1024 y 1440 px, sin desborde horizontal, y con movimiento reducido.

## Qué cambió

- Maqueta nueva en `design/estudio-herramientas/`, en HTML, CSS y JavaScript sin compilación. Reutiliza sin modificarlos los estilos y dibujos de `design/foxy-herramientas/` y los esquemas, tipografías e imágenes de `design/foxmind-rediseno/`.
- Incluye bienvenida, chat, las ocho herramientas, creación terminada, resolución, informe, plan de repaso y los paneles de temas, materiales, historial, saldo, opciones y qué ve el docente.
- Después de las decisiones: `js/repaso.js` y `css/repaso.css` reproducen la pantalla actual, a partir de `apps/web/src/features/study/practice/exam-planning/` (sólo lectura): tres pasos con sus validaciones, tarjeta del chat, recorrido, edición de una sesión y confirmación. Se quitaron la versión en la ventana común, su calendario y sus dibujos.
- [README](../../design/estudio-herramientas/README.md) con direcciones, mejoras, lo que se conserva, decisiones, supuestos y límites.

## Comprobaciones

Con Chromium y Playwright, sobre un servidor local propio. Los guiones quedaron fuera del repositorio.

| Qué | Resultado |
| --- | --- |
| Recorridos: práctica, simulacro, ejercicios, repaso, chat, paneles, sin materiales, fallo, detener, seis esquemas, teclado y movimiento reducido | 92 comprobaciones, sin fallas (68 antes del cambio del repaso) |
| Contraste, tamaño táctil mínimo de 24 px, nombres accesibles, símbolos sueltos y desborde, en 46 vistas a 375, 1024 y 1440 px | 138 vistas, sin hallazgos |
| Práctica completa en 375 px | Termina con el informe |
| Apertura con doble clic (`file://`) | Carga tipografías e imágenes |
| `npm run docs:check` | 279 archivos y 1473 enlaces, sin errores |

La primera pasada encontró fallas que se corrigieron: la barra de partes con un fondo celeste heredado, el cuadro comparativo y la línea de tiempo más anchos que su recuadro, el gris de los días fuera del período con contraste 3,80, las partes atenuadas del mapa que dejaban ver las líneas de atrás y el dibujo de la mañana cortado. Una falla más era de la prueba: el selector del historial apuntaba a una tarjeta detrás del panel.

Al pasar el repaso a su pantalla actual, la prueba encontró dos fallas que se corrigieron: la tarjeta de espera no se dibujaba para el repaso y el botón para volver a un paso medía 20 px de alto.

## Hallazgo en la aplicación, sin corregir

En el segundo paso del repaso, «Elegir toda la carpeta» se superpone con el «Elegir todos» de la primera unidad. Se reprodujo en Chromium con las hojas de estilo de la aplicación y el mismo marcado en una página suelta, no en la aplicación abierta. La regla es `.fmr-estudio-s-plan-all` en `apps/web/src/features/study/styles/rediseno/carpeta.css`: `top: 0` cuenta desde abajo de la leyenda del grupo. Corregirlo necesita autorización.

## Omisiones y límites

- El contraste sobre fondos con degradado (los esquemas) se revisó a la vista, no con la medición.
- No se probó con lector de pantalla, ni en Firefox o Safari.
- No se corrieron las pruebas de la aplicación: no cambió nada en `apps/` ni en `src/`.
- `origin/main` avanzó a `34bf35e` durante el trabajo (una prueba y la línea base de tamaños). No se integró a la rama; no toca estos archivos.

## Primer paso pendiente

Ninguno en este registro. La fase 2 sigue en [2026-12-29-root-estudio-herramientas-app.md](2026-12-29-root-estudio-herramientas-app.md).
