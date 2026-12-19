# Rediseño: Asistente del aula

## Alcance

Corte 9 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

La revisión marcaba dos diferencias altas en el asistente para crear un aula:
- el editor del recorrido (paso 3) era una lista plana de áreas de texto, sin plegar, sin teclado y sin reordenar;
- el análisis del programa se abría en una ventana chica aparte, con una barra y botones sin estilo.

No cambia contratos, reglas ni datos. Rigen AU-3 (archivo, división y año obligatorios) y los límites de 100 temas por unidad y 500 en total.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre los cortes 4 a 8.
- Sesión: nube, sin exponer.

## Cambios

- **Editor del recorrido** (`WizardPlan.tsx`, como `.ed-*` de la maqueta):
  - una barra arriba cuenta unidades y temas, con «Deshacer» (si hay algo que deshacer) y «Contraer o desplegar todo»;
  - cada unidad lleva su número en un círculo que la pliega, el nombre editable en línea, cuántos temas tiene y los botones para subirla, bajarla o quitarla;
  - los temas siguen un sendero punteado, con su número («1.2»); la cruz para quitar aparece al pasar o al enfocar;
  - Enter en un tema agrega el siguiente debajo y lo enfoca; Mayús + Enter no hace nada distinto;
  - plegar es una casilla nativa con su rótulo («Contraer unidad n»), así que el componente sigue sin estado propio y el arnés de pruebas lo puede expandir;
  - se conservan los rótulos y `data-edit-field` que usan las pruebas y los límites de temas y unidades.
- **Paso 2 con Foxy** (`ClassroomWizard.tsx`): «Preparar con Foxy» va en una franja de Foxy con una línea que explica qué hace, como botón primario; «Continuar manualmente» es un botón plano.
- **Análisis del programa** (`asistente.css`): la pantalla de procesamiento ocupa el lugar del asistente con su mismo riel. Foxy va a la izquierda, sobre el fondo del aula, y las etapas siguen el sendero: las hechas con tilde verde, la actual con el giro. En celular Foxy pasa arriba. Su marca no cambia: sigue sin formulario, con la barra sin valor y un solo paso actual.
- **Pruebas:** `tests/rediseno-asistente-fidelidad.test.mjs` (4 pruebas, sumada al inventario de la suite).

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `tsc --noEmit -p apps/web` | Sin errores |
| `npm run lint:boundaries` | Pasa; se achicó la línea base de `ClassroomWizard.tsx` |
| Pruebas del asistente (`classroom-processing`, `classroom-creation-four-steps`, `wizard-reference-*`, `brujula-wizard-parity`, `classroom-wizard-file-step`, `classroom-draft-wizard-state`, `rediseno-aulas-asistente`) | Pasan |
| Capturas del editor y del análisis (en curso y con error) a 1100 y 390 px en una página descartable | Se ven como la maqueta |
| `npm run test:complete -- --group fast` | 3901 pasan, 0 fallan (corrida única con los cortes 8, 9 y 10 juntos) |

## Fallos, límites y omisiones

- La primera versión de `enfocar` tocaba `document` dentro de un `setTimeout`. En las pruebas sin navegador eso fallaba después de terminar la prueba; ahora sale antes si no hay `document`.
- `brujula-wizard-database` necesita la API compilada y una base propia; la corre la suite, no se corrió suelta.
- No se arrastran unidades ni temas: se suben y bajan con botones, que también sirven con el teclado.
- El análisis sigue siendo una pantalla que reemplaza al asistente, no un paso dentro de su formulario. Varias pruebas fijan esa forma (sin formulario, barra sin valor, un paso actual).

## Primer paso pendiente

Abrir el pull request de este corte cuando el del corte 8 esté en main. Después sigue el corte 10: Detalles y retiro del CSS sin uso.
