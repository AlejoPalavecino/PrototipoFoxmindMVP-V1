# Maqueta de las herramientas de Mi estudio

- **Fecha:** 2026-12-29. **Rol:** coordinador, único escritor. **Rama:** `claude/upbeat-turing-ww41nt`, base `1c104bc6`, sin worktree propio.
- **Pedido:** «Sí, arrancá con la maqueta de Mi estudio». Es la fase 1 de la issue [#233](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/233): llevar a las herramientas del estudiante el diseño y los flujos de las herramientas docentes de Foxy.
- **Alcance:** `design/estudio-herramientas/` y este registro. No hizo falta una entrada nueva en `.claude/launch.json`: `foxy-herramientas` ya sirve toda la carpeta `design/`. No incluye `apps/`, `src/`, contratos, IA real, pull request, integración en `main` ni despliegue.
- **Publicación:** el usuario autorizó después el commit y el push a esta rama («Sí, hacé el commit y subilo a la rama»). No concede tocar `main`.

## Criterios

1. Las ocho herramientas se configuran en la misma ventana que las docentes: partes que se tocan en cualquier orden, opciones con dibujo y «Así va a quedar», que cambia con cada elección.
2. Se conservan las reglas vigentes de Mi estudio: sin nota académica, simulacro corregido al final, practicar exige temas, las herramientas que usan materiales no se envían sin ellos, sólo etapas reales en la espera y nada llega a Agenda sin confirmarlo.
3. Una práctica se puede preparar, resolver y revisar completa, con las dos formas de corrección y los cinco tipos de pregunta.
4. Sin `<select>` ni `<details>`. Las opciones hermanas miden lo mismo y se separan con espacio.
5. Se usa con teclado y en 375, 1024 y 1440 px, sin desborde horizontal, y con movimiento reducido.

## Qué cambió

- Maqueta nueva en `design/estudio-herramientas/`, en HTML, CSS y JavaScript sin compilación. Reutiliza sin modificarlos los estilos y dibujos de `design/foxy-herramientas/` y los esquemas, tipografías e imágenes de `design/foxmind-rediseno/`.
- Incluye bienvenida, chat, las ocho herramientas, creación terminada, resolución, informe, plan de repaso y los paneles de temas, materiales, historial, saldo, opciones y qué ve el docente.
- [README](../../design/estudio-herramientas/README.md) con direcciones, mejoras, lo que se conserva, supuestos y límites.

## Comprobaciones

Con Chromium y Playwright, sobre un servidor local propio. Los guiones quedaron fuera del repositorio.

| Qué | Resultado |
| --- | --- |
| Recorridos: práctica, simulacro, ejercicios, repaso, chat, paneles, sin materiales, fallo, detener, seis esquemas, teclado y movimiento reducido | 68 comprobaciones, sin fallas |
| Contraste, tamaño táctil mínimo de 24 px, nombres accesibles, símbolos sueltos y desborde, en 39 vistas a 375, 1024 y 1440 px | 117 vistas, sin hallazgos |
| Práctica completa en 375 px | Termina con el informe |
| Apertura con doble clic (`file://`) | Carga tipografías e imágenes |
| `npm run docs:check` | 279 archivos y 1473 enlaces, sin errores |

La primera pasada encontró fallas que se corrigieron: la barra de partes con un fondo celeste heredado, el cuadro comparativo y la línea de tiempo más anchos que su recuadro, el gris de los días fuera del período con contraste 3,80, las partes atenuadas del mapa que dejaban ver las líneas de atrás y el dibujo de la mañana cortado. Una falla más era de la prueba: el selector del historial apuntaba a una tarjeta detrás del panel.

## Omisiones y límites

- El contraste sobre fondos con degradado (los esquemas) se revisó a la vista, no con la medición.
- No se probó con lector de pantalla, ni en Firefox o Safari.
- No se corrieron las pruebas de la aplicación: no cambió nada en `apps/` ni en `src/`.
- `origin/main` avanzó a `34bf35e` durante el trabajo (una prueba y la línea base de tamaños). No se integró a la rama; no toca estos archivos.
- La maqueta sigue pendiente de aprobación: publicarla en la rama no la aprueba.

## Primer paso pendiente

Que el usuario revise la maqueta y decida los supuestos del README. Con su aprobación sigue la fase 2 de la issue #233, que necesita autorización propia.
