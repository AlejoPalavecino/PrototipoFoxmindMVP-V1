# Rediseño: cuerpo de las tarjetas de Foxy

## Alcance

Corte 6 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

La revisión marcaba que el cuerpo de las tarjetas de Foxy era Markdown corrido. La maqueta muestra cada tipo con su forma:
- el plan, con la barra de tiempos y los momentos;
- la rúbrica, en grilla;
- el quiz, con «Revisión docente / Vista estudiante»;
- el apunte, en bloques.

No cambia lo que se pide a la IA ni lo que devuelve: se lee el mismo Markdown guardado. Si no tiene la forma esperada, se muestra como texto, como antes. No cambia contratos, reglas ni datos.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre los cortes 4 y 5.
- Sesión: nube, sin exponer.

## Cambios

- **`foxy-resultado-cuerpo.tsx`** (nuevo):
  - `PlanCuerpo`: barra de tiempos cuando al menos dos momentos dicen sus minutos, momentos con su píldora («10 min») y las demás secciones en bloques de a dos;
  - `RubricaCuerpo`: tabla de criterios por niveles cuando todos los criterios usan los mismos niveles; si no, el texto;
  - `QuizCuerpo`: el segmentado «Revisión docente / Vista estudiante». La vista estudiante oculta las correctas y los criterios, y muestra el renglón para responder;
  - `ApunteCuerpo`: cada subtítulo en un bloque con el título al costado (en celular, arriba).
- **`foxy-resultado.tsx`:** elige el cuerpo según el propósito del turno (plan de clase, rúbrica, apunte, material, resumen o repaso), y quita el título repetido del cuerpo. La explicación y el resto siguen como texto.
- **Falla corregida:** el PDF y el Word del plan desde la tarjeta usaban la plantilla común. `teacherPlanningSheet` sólo reconocía `PLAN`, el propósito del editor, y la tarjeta le pasa `LESSON_PLAN`. Ahora reconoce los dos.
- **`foxy.css`:** las reglas `.fmr .fmr-foxy-plan-*`, `-rubrica`, `-apunte-*` y `-quiz-*`, tomadas de `flujos.css` de la maqueta, con su versión para celular.
- **Pruebas:** `tests/rediseno-foxy-resultado-cuerpo.test.mjs` (5 pruebas).

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa |
| Pruebas de la tarjeta, la cáscara y la base | Pasan |
| Capturas de las cuatro tarjetas a 1100 y 390 px en una página descartable | Sin desborde a 390 px |
| `npm run test:complete -- --group fast` | 3875 pasan, 0 fallan (la primera corrida se detuvo porque la prueba nueva no estaba en el inventario de la suite; se sumó) |
| `node tests/helpers/rediseno/verificar.mjs` | 207 de 207 |

## Fallos, límites y omisiones

- La primera captura en celular desbordaba: la rúbrica tenía un ancho mínimo. Se quitó y la tabla se ajusta.
- El segmentado del quiz no tenía estilo: usaba una clase que no existe. Ahora tiene la suya.
- El lector del apunte («Ver en grande» y el editor) no cambió: sigue con el Markdown completo, porque es el texto que se edita.
- Los bloques del apunte no llevan los colores por tipo de la maqueta («Ojo», «Idea», «Definición»): eso pediría que la IA etiquete los bloques, y la salida no cambia en este corte.
- El quiz no lleva el círculo azul con el número de la maqueta: conserva la numeración en texto.

## Primer paso pendiente

Abrir el pull request de este corte cuando el del corte 5 esté en main. Después sigue el corte 7, Actividades por dentro.
