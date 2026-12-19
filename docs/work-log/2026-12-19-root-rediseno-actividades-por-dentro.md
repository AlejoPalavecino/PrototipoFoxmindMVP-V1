# Rediseño: Actividades por dentro

## Alcance

Corte 7 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

La revisión marcaba seis diferencias en Actividades y Corregir:
- tarjetas de tipo y «Cómo se corrige»;
- selector de temas;
- editor de preguntas;
- subida del estudiante;
- encabezado de Corregir;
- nota de Corregir.

No cambia contratos, reglas ni datos. Rigen AT-12 (forma de corregir fija desde la primera entrega), AT-14 (nota de 0 a 10), AT-15 (publicar con confirmación) y la regla de la especificación que separa la selección local, la subida y la aprobación de un archivo.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre los cortes 4 a 6.
- Sesión: nube, sin exponer.

## Cambios

- **Tarjetas de opción con tilde:**
  - `TildeOpcion` (nuevo, en `apps/shared-ui/rediseno/formulario.tsx`) dibuja el tilde de la opción elegida (`.opcion-ok` de la maqueta);
  - lo usan `TarjetasOpcion` y las tarjetas de «Imágenes y esquemas»;
  - una opción deshabilitada se ve apagada en todas las tarjetas comunes.
- **«Tipo de actividad» y «Cómo se corrige»:**
  - pasan a las tarjetas comunes con ícono, descripción y tilde;
  - siguen siendo radios nativos;
  - «Con rúbrica» sigue bloqueada cuando el contenido está bloqueado.
- **Temas** (`activity-Assignment.tsx`):
  - el bloque muestra el resumen («2 temas de Números») y los temas elegidos como fichas;
  - «Elegir temas» o «Cambiar temas» abre el panel «Elegí los temas», con búsqueda (sin tildes ni mayúsculas), las unidades con su casilla y la cuenta «n de N», «Quitar todos» y «Confirmar temas»;
  - el panel trabaja sobre una copia y no cambia nada hasta confirmar. Una unidad entera sigue marcando sus temas como incluidos y bloqueados.
  - Se retira el selector «Temas / Unidades completas»: elegir una unidad entera es ahora la casilla de la unidad.
- **Editor de preguntas** (`QuestionEditor.tsx`):
  - cada pregunta es una tarjeta, con el tipo, los puntos y «Quitar pregunta» arriba;
  - cada opción es un renglón con su marca de correcta, el texto y un botón para quitarla;
  - los rótulos que usan las pruebas y los lectores de pantalla se conservan («Tipo de pregunta», «Puntos disponibles», «Opción n», «Regla de puntuación»).
- **Subida del estudiante** (`PracticalAttempt.tsx`):
  - el trabajo se puede arrastrar a la zona, que se marca mientras se arrastra;
  - un tipo que no se entrega avisa enseguida;
  - el archivo elegido se muestra en una fila con su estado, y mientras sube, con una barra.
  - La subida sigue siendo un paso explícito («Subir archivo privado»).
- **Corregir** (`GradingEditor.tsx`):
  - arriba van «Entrega i de N» y Anterior y Siguiente con flechas;
  - «Recargar corrección», «Habilitar otro intento» y «Ver intentos» quedan en un grupo aparte;
  - la nota final va en un bloque oscuro arriba de la rúbrica, con la cifra en grande y el ajuste al lado;
  - `AttemptHistory.tsx` calcula la posición con las mismas entregas que recorren Anterior y Siguiente, y lee de ese recorrido la anterior y la siguiente.
- **Pruebas:**
  - `tests/rediseno-actividades-por-dentro.test.mjs` (5 pruebas, sumada al inventario de la suite);
  - `tests/classroom-activity-redesign.test.mjs`: el selector y el panel de temas.
  - `tests/activity-ai-ui.test.mjs` (D1): abre «Elegí los temas» para encontrar el control múltiple, que ya no está en el bloque.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa; se achicó la línea base de `QuestionEditor.tsx` y `AttemptHistory.tsx` |
| Pruebas de actividades, corrección y resolver | Pasan |
| Capturas de las tarjetas, el selector, el panel y el editor a 1100 y 390 px en una página descartable | Se ven como la maqueta |
| `npm run test:complete -- --group fast` | 3881 pasan, 0 fallan (después de los arreglos que se cuentan abajo) |
| `tests/helpers/rediseno/verificar.mjs` | 207 de 207 |

## Fallos, límites y omisiones

- La subida no arranca sola al soltar el archivo, como en la maqueta. La especificación separa la selección local de la subida, y cinco pruebas de integración recorren ese paso explícito. La barra es indeterminada: el transporte no informa el avance.
- No entran:
  - la vista previa del documento en Corregir;
  - la espera de «Corregir con Foxy»;
  - la tarjeta de la nota del estudiante;
  - el cuestionario del estudiante;
  - el adjunto al crear «a mano»;
  - el pedido a Foxy;
  - los textos del tema anterior.
  Son las filas medianas y bajas de la sección 3.4 de la revisión, fuera de lo que nombra el corte 7.
- La primera corrida de la suite rápida falló en `activity-ai-ui` (D1): buscaba las casillas de los temas en el bloque, y ahora están en el panel. La prueba abre el panel y sigue exigiendo los dos temas marcados.
- La segunda corrida falló en `rediseno-foundation`: su lector separa los selectores por comas, también dentro de `:is(...)`, y la regla de los campos de la pregunta quedaba partida. La regla pasó a tres selectores comunes.
- La tercera corrida falló en `rediseno-botones`: dos botones del editor de preguntas tenían las clases escritas a mano. Ahora usan `claseBoton`.
- La cuarta corrida falló en `brujula-fidelity-navigation`: buscaba las unidades en el bloque. La prueba abre el panel y sigue exigiendo el tema del Plan marcado y su vecino sin marcar. Los archivos que esa corrida no llegó a correr se corrieron sueltos, con las opciones de la suite, y pasan.
- Con el arreglo de avisos del corte 5 (un aviso igual reemplaza al anterior), `verificar.mjs` daba 206 de 207: «se ven tres avisos como máximo» apilaba cuatro avisos idénticos. La galería ahora numera cada falla, así el tope se mide con avisos distintos; vuelve a dar 207 de 207.
- En el pull request #212, `integration-owned` falló en `p7-authoring-integration`: dos pruebas de navegador marcaban los temas en el editor, y ahora están en el panel. Las dos abren «Elegir temas», marcan el tema, confirman y esperan verlo en «Temas elegidos». La del borde inferior en pantalla baja sigue midiendo lo mismo con el botón que abre el panel. `brujula-complete-browser` tenía el mismo paso y se ajustó igual. Esas pruebas necesitan Docker, que este entorno no tiene, así que las verifica el CI. En la misma corrida, `complete-suite (critical)` falló antes de correr pruebas: Docker Hub respondió 502 al bajar la imagen de mailpit.
- `.fmr-res-barra` y `.fmr-res-progreso` ya existían. La barra de subida se llama `fmr-res-subiendo` para no pisarlas.

## Primer paso pendiente

Abrir el pull request de este corte cuando el del corte 6 esté en main. Después sigue el corte 8: Ficha, Mi progreso y Progreso docente.
