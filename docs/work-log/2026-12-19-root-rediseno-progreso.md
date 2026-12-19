# Rediseño: Ficha, Mi progreso y Progreso docente

## Alcance

Este es el corte 8 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

El corte rediseña tres vistas:

- «Mi progreso» del estudiante: notas con gráfico y una tabla con «Ver devolución»;
- el Progreso del docente: indicadores, gráficos, próximo acompañamiento y recorridos;
- la ficha del estudiante: indicadores, gráfico de notas, tira de entregas y «Lectura de Foxy» como sección propia.

No cambian contratos, reglas ni datos. Cada vista muestra los mismos datos que antes, leídos de `ProgressData` y del registro de apoyo.

Reglas que rigen:

- AU-6: la pestaña Progreso existe; sólo cambia su aspecto.
- AU-10: la lectura de Foxy se pide a pedido del docente, con cupo y saldo. Cuándo y cómo se pide no cambia.
- AU-14: «Para reforzar» y «Lo que mejor te sale» salen sólo de correcciones publicadas.
- AT-12: una actividad sin nota publica su devolución, pero no cuenta para promedios.
- La especificación no fija un umbral de aprobación.

Datos del trabajo:

- Rol: un agente escribió el corte en un worktree aparte; el coordinador lo integró, lo verificó y lo publicó.
- Árbol: rama `claude/gifted-ritchie-kcszsn`, sobre main con los cortes 1 a 7.
- Sesión: nube, sin exponer.

## Cambios

- **Piezas compartidas.** `apps/shared-ui/rediseno/grafico-notas.tsx` es nuevo y se exporta en `index.ts`. Tiene dos piezas, con sus estilos en `componentes.css`.
  - `GraficoNotas` dibuja las notas en una escala de 0 a 10 con una línea SVG. Dibuja el eje y la guía de 10, sin línea de aprobación, porque no hay umbral.
    - Por defecto, el SVG es una imagen con el texto completo para lectores de pantalla.
    - Con `leyenda`, debajo va la lista numerada de actividades con su nota y un `meter` oculto por nota, y el SVG queda decorativo.
  - `TiraEntregas` dibuja una celda por entrega (hecha o faltante), con «Entregada» y «Falta» escritos cuando se pide. Con más de 12 entregas pasa a ser una barra.
- **Mi progreso** (`MiProgreso.tsx`, nuevo):
  - `StudentOverview` y `UnitProgress` salen de `Progress.tsx`, y `decimal`, `bounded` y `progressType` pasan a `progreso-formato.ts`;
  - el anillo de entregas y el promedio publicado se conservan, con las mismas clases y textos;
  - la sección nueva «Tus notas y devoluciones» lleva el gráfico de las notas publicadas;
  - debajo del gráfico va una tabla: actividad, tipo, nota («Sin nota» si no tiene) y «Ver devolución» como enlace de texto;
  - «Para reforzar» y «Lo que mejor te sale» (`TemasDelEstudiante.tsx`) van al costado de la tabla en escritorio y debajo en el teléfono.
- **Progreso docente** (`ProgresoDocente.tsx`, nuevo):
  - `TeacherOverview` sale de `Progress.tsx` con el mismo contenido;
  - «Cada estudiante, su recorrido» pasa a ser una tabla con avatar, tira de entregas, promedio publicado y «Ver recorrido»;
  - los indicadores, «Cómo vienen las entregas», «Resultados publicados» y el próximo acompañamiento usan los estilos de la maqueta: fichas de indicador sobre fondo hundido, barras, histograma y la tarjeta de acción.
- **Ficha** (`TeacherSupportDialog.tsx`):
  - dos indicadores: «Promedio publicado» y «Entregas al cierre»;
  - «Notas publicadas» con el gráfico y su leyenda (región «Notas por actividad», con dos notas o más);
  - la tira de «Entregas»;
  - las observaciones con «Leer entrega» y las dos listas lado a lado;
  - la estrategia compartida y «Qué podés probar».
  - «Lectura de Foxy» deja de ser un panel aparte detrás del botón «Análisis con IA» y pasa a ser una sección de la ficha. Tiene «Pedir lectura» como botón primario, que se muestra sólo si se puede pedir, y «Volver a consultar».
  - El pie queda con «Ver progreso individual», «Análisis de escritura», «Dar de baja del aula» y «Cerrar ficha», con 44 px de alto.
- **Lectura de Foxy** (`StudentAiSummary.tsx`):
  - usa `Nota` del rediseño para los estados y el error con «Reintentar»;
  - la explicación dice que pedir una lectura usa parte del saldo mensual de IA;
  - la lógica de consulta y pedido no cambia.
- **Hojas:**
  - `progreso.css` se reescribe sin depender de la hoja heredada;
  - `teacher-support/styles/rediseno/ficha.css` es nueva y se importa en `product.css`;
  - se retira `apps/shared-ui/rediseno/heredado-progreso.css`;
  - se borran de `grading.module.css` y `teacher-support.module.css` las reglas que quedaron sin uso.
  - Ninguna regla escribe `outline: 0` ni `outline: none`, y no hay animaciones.
- **Línea base de tamaño:** salen las excepciones de `Progress.tsx` (677 líneas, ahora 250) y de `TeacherSupportDialog.tsx` (renglón de 232).
- **Pruebas:**
  - `tests/rediseno-progreso-fidelidad.test.mjs`: 7 pruebas nuevas, sumadas al inventario y a las rutas de la suite.
  - `tests/rediseno-aulas-progreso.test.mjs`: la prueba de clases lee también `MiProgreso.tsx` y `ProgresoDocente.tsx`, porque los componentes cambiaron de archivo. Las clases no cambian.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa; se achicó la línea base de `Progress.tsx` y `TeacherSupportDialog.tsx` |
| `node --test` en 21 archivos de progreso, ficha, Inicio, aulas, fundación, retiro del tema y suite | 143 de 144; falla «ningún selector alcanza…» de `rediseno-foundation`, por `crear.css` del corte 7 (ver abajo) |
| `tests/rediseno-estilos-compartidos.test.mjs` con un índice de git temporal que refleja el retiro y los archivos nuevos | Pasa; con el índice real falla hasta que el commit retire `heredado-progreso.css` |
| `npm run api:build` y `teacher-support-shared-study` | Pasan (6 de 6) |
| `teacher-support-flow` y `teacher-support-sharing-flow` (navegador con base propia) | No corren en esta sesión: `initdb` no se ejecuta como root |
| Capturas de las tres vistas a 1100 y 390 px en una página descartable | Sin desborde horizontal; se ven como la maqueta, con las diferencias de abajo |
| `npm run test:complete -- --group fast` | 3901 pasan, 0 fallan (corrida única con los cortes 8, 9 y 10 juntos) |

## Fallos, límites y omisiones

- **Prueba que fallaba mientras se escribía el corte.** «Ningún selector alcanza a una pantalla que no adoptó la capa», de `tests/rediseno-foundation.test.mjs`, fallaba por `crear.css:149`, del corte 7. El corte 7 lo arregló antes de su merge.
- **Pruebas de integración en navegador.** Los localizadores que usan siguen en el código:
  - región «Notas por actividad» con dos `meter`;
  - «Análisis de sombras»;
  - el alto de 44 px de «Volver a la ficha» y «Cerrar ficha»;
  - las clases `.fmr-h-*` de Mi progreso y del Progreso docente.

  Esas pruebas no se pudieron correr acá, así que quedan para CI.
- **Diferencias con la maqueta en Mi progreso:**
  - la tabla se llama «Tus notas y devoluciones» y no «Tus notas publicadas», porque incluye devoluciones sin nota (AT-12);
  - la columna de estado muestra el tipo de actividad y no «A término» o «Sin entregar», porque ese dato no está en `ProgressData`;
  - se conservan el anillo de entregas, el promedio y «El camino de la clase», que la maqueta no tiene.
- **Diferencias con la maqueta en la ficha:**
  - no hay tercer indicador «Estudio propio»; se conserva el bloque de estudio compartido;
  - la tira de entregas sale de los totales del registro y no nombra cada actividad;
  - no entran «Escribirle», «Ver sus entregas» ni el menú de más acciones, porque no existen en el producto.
- **Comportamiento nuevo de la ficha.** Al abrirse, la ficha consulta el estado de la lectura de Foxy (`GET`), porque la sección ahora está a la vista. No pide lecturas ni gasta saldo: pedir sigue siendo «Pedir lectura».
- **Ficha desde Inicio.** No recibe `analysis`, así que no muestra la sección de lectura, como antes.
- **Historial.** `StudentRecord` conserva su diálogo «Análisis con IA».
- **Progreso docente.** No tiene una pantalla equivalente en la maqueta; usa su lenguaje visual (fichas de indicador, barras, tablas sin líneas).
- **Íconos.** En las capturas descartables, los íconos del sprite no cargan desde `file://`. En la app sí.
- **Commit.** El commit retira `apps/shared-ui/rediseno/heredado-progreso.css` y suma los archivos nuevos (`grafico-notas.tsx`, `MiProgreso.tsx`, `ProgresoDocente.tsx`, `progreso-formato.ts`, `ficha.css` y la prueba nueva).

## Primer paso pendiente

Abrir el pull request de este corte y esperar las pruebas de navegador en CI, que acá no corren sin Docker. Después sigue el corte 9: Asistente.
