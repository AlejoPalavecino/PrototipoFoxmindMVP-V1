# Pestañas del aula con Atrás y Adelante

Coordinador, 2026-12-11. El usuario pidió: «Corregí la carrera de las pestañas del aula en un corte aparte». La rama es `claude/aulas-pestanas-carrera`, con un pull request contra `claude/rediseno-cierre-galeria`. No hay merge ni despliegue. [Tablero](../../odd/tasks/aulas-pestanas-historial.md)

## Síntoma

La integración de #144, #145 y #150 falló en `tests/rediseno-aulas-rutas-browser.test.mjs`, en «cambiar de pestaña cambia la dirección sin volver a cargar el aula»:

1. El docente pasa de Muro a Biblioteca.
2. Vuelve con Atrás.
3. La dirección es `/muro`, pero la pestaña Muro nunca queda marcada.

En una corrida local de 5 veces, la prueba no había fallado.

## Reproducción y causa

- **Reproducción:** un script de Playwright repite el recorrido de la prueba sobre `scripts/study-preview.mjs`, con una página recién cargada en cada vuelta y la build de producción.
- **Frecuencia:** falla en cerca de 1 de cada 6 vueltas, aun sin estrangular la CPU.
- **Instrumentación:** registros temporales en la pantalla, el aula y el hook, más los eventos del router de Next. Se quitaron antes del commit.
- **Secuencia de una falla:**
  - el clic en Biblioteca empieza la navegación a `/biblioteca`;
  - unos 15 ms después, Atrás dispara el `popstate` y Next empieza la navegación a `/muro`;
  - Next emite `routeChangeError` («Cancel rendering route») para las dos navegaciones, y ninguna `routeChangeComplete`;
  - el aula vuelve a dibujarse con la sección `wall`, igual a la que ya tenía, así que el efecto que seguía el valor no corre.
- **Comparación con el mismo script (30 vueltas, con pausa entre vueltas):**

  | Build | Vueltas con la doble cancelación | Vueltas sin ella |
  |---|---|---|
  | Sin corrección | 5, todas fallan | 24, todas pasan |
  | Con corrección | 4, todas pasan | 24, todas pasan |

- **Primer intento descartado:** contar las `routeChangeComplete` y pasarlas al aula. Siguió fallando, porque con la doble cancelación Next no emite ninguna.

## Cambio

- `classrooms-screen.tsx`:
  - escucha `popstate`;
  - lee la pestaña de `window.location` y se la pasa al aula como `historySection`, con un contador;
  - `cambiarPestana` compara contra la dirección real, no contra `router.asPath`.
- `ClassroomsApp.tsx` y `Aula.tsx` pasan `historySection` al hook.
- `usePestanaEnDireccion` adopta esa pestaña en cada `popstate` y sigue tomando `seccion` como antes.
- `tests/rediseno-aulas-rutas-browser.test.mjs` suma una prueba determinística:
  - deja la dirección real en `/muro` sin que Next la procese (`replaceState` y un `popstate` sin estado);
  - exige la pestaña Muro;
  - exige que el largo del historial no cambie.
- Contra la build sin corrección, esa prueba falló dos de dos veces; con la corrección pasó dos de dos.
- `tests/rediseno-aulas-rutas.test.mjs` suma una prueba unitaria del hook, en la suite rápida, con el ejecutor de hooks de las pruebas de Agenda:
  - la pestaña pasa a Biblioteca mientras la sección sigue en Muro;
  - un redibujo con la misma sección no la mueve;
  - el `popstate` la devuelve a Muro;
  - un cambio de sección se sigue como antes.
  Sin la línea que atiende el `popstate`, falla en «el popstate devuelve la pestaña de la dirección».
- El efecto del `popstate` no corre si no existe `window`. `tests/p5-web-client.test.mjs` monta la pantalla en Node y fallaba sin esa guarda.

## Resultados

- `tsc`, `eslint`, `lint:boundaries`, `docs:check` y `next build` pasaron.
- Suite rápida: 3761 pasaron, ninguna falló. Pure: 1181/0. Transport: 153/0.
- `tests/rediseno-aulas-rutas-browser.test.mjs` pasó 8 de 8 en cuatro corridas: tres antes de la guarda de `window` y una con el candidato final.

## Límites

- La prueba nueva simula el resultado de la cancelación de Next, no la carrera misma. La carrera real queda cubierta por el recorrido que ya tenía la prueba, que no es determinístico.
- El script de reproducción hacía muchos ingresos seguidos, y la API sintética cortó algunas vueltas con «Se alcanzó el límite de intentos». Esas vueltas no se cuentan en la tabla.
- La integración de `#145` y `#150` ya había usado su único reintento y seguía en rojo por la misma carrera.

## Adelanto a la cadena del corte 16

El usuario pidió después: «Asegurate que den en verde».

- **Qué se llevó:** el código y las pruebas de este corte se llevaron a `claude/rediseno-integracion` (#145) en un commit propio, sin el tablero ni este registro.
- **Cómo se propagó:** se pasaron por merge, sin reescribir historia, a #146, #147, #148, #149, #150, #151 y esta rama.
- **Qué queda en este pull request:** el árbol de esta rama no cambió con el merge. Contra su base, este pull request ahora sólo muestra el tablero, este registro y `AGENTS.md`. La evidencia del tablero se tomó contra la base anterior.
- **Verificación en la rama de #145:**
  - `tsc` y `eslint` pasaron;
  - suite rápida: 3783 pasaron, ninguna falló;
  - la prueba de navegador de las pestañas pasó 8 de 8 en tres corridas.
- **Verificación en cada rama intermedia:** `tsc` y la prueba unitaria de las pestañas pasaron.

## Llegada a main

El código y las pruebas de este corte llegaron a main con la integración del rediseño (merge `8110dc2f`). El 2026-12-12 el usuario autorizó llevar a main este registro, el tablero y el párrafo de `AGENTS.md` en un commit sólo de documentación, y cerrar #152 y los demás pull requests del rediseño, cuyo contenido ya estaba en main.
