# F1: práctica con tipos de pregunta, corrección por niveles e informe

**Sesión:** coordinador en la raíz, 2 de diciembre de 2026, sobre la rama `claude/exciting-ptolemy-7fjliu` después de F0 y S0 (`103f54f`).

## Alcance autorizado

El usuario pidió seguir con F1 de la [propuesta](../product/foxy-estudio-herramientas-propuesta.md) (sección 4.1 y D4). Autorizó commit y push a esta rama; la integración en `main` será al terminar todo, con su confirmación. No concede despliegue ni proveedor real.

## Plan

1. Dominio y generación: verdadero o falso justificado, desarrollo corto y extenso con criterios ocultos, tipos elegibles, 20 preguntas, dificultad adaptativa, modo de corrección, marca «no estoy seguro» y devolución de desarrollo por niveles (Logrado, Parcial, Para revisar) con tipo de error.
2. Interfaz de configuración, resolución y devolución.
3. Informe de la práctica en pantalla y documento FoxMind, armado sin IA.

Las prácticas viven en `study_folders.state` (JSONB): no hace falta migración.

## Qué cambió

### Corte 1: dominio, generación y comandos

- **Dominio (`src/core/domain/study/engine.ts`).**
  - Nuevos tipos de pregunta y opciones: `TRUE_FALSE` con opciones fijas, desarrollo con `length` y `criteria`, `StudyQuestionKind`, `ADAPTIVE` y `StudyCorrectionMode`.
  - `parsePractice` respeta los tipos pedidos.
  - `publicPractice` oculta los criterios hasta finalizar.
  - Nuevas funciones: `checkPracticeMarks` (justificación y «no estoy seguro») y `parseDevelopmentEvaluations` (niveles, tipo de error y cita de la fuente de esa pregunta).
- **Motor (`study-engine.ts`).**
  - Valida tipos y dificultad.
  - Suma al contexto del prompt los tipos pedidos y la instrucción adaptativa.
  - La devolución envía identificador, extensión, criterios y justificaciones, y pide `evaluations`. Sin `evaluations`, conserva la devolución en texto.
- **Esquema (`study-response-schema.ts`).** Agrega `TRUE_FALSE`, `length` y `criteria` a la práctica, y `evaluations` cuando hay `feedbackQuestionIds`.
- **Instrucciones.** Se reescribieron en `pedagogy.ts` y en el system prompt. La versión sube a `study-v7` y `study-v6` pasa al histórico.
- **Servicio.**
  - `GENERATE` acepta `questionTypes` y `correctionMode`.
  - Las preferencias recuerdan tipos y modo.
  - La práctica guarda `settings`, que heredan los intentos.
  - `CONFIRM_PRACTICE_ANSWER` sigue el modo de corrección.
  - `SAVE_ANSWERS` guarda `justification` y `unsure`.
  - La devolución recibe las justificaciones.
- **Regresión de F0 corregida.** `study-creation-editor.tsx` pasaba `meta: undefined` a las descargas y rompía `tests/study-ui-audit-regressions.test.mjs`. Esa prueba no estaba en la tanda que corrí para F0.
- **Pruebas.** Dos casos nuevos en el motor, uno en el esquema y uno de servicio. Se actualizaron las expectativas de la entrada de devolución y de las preferencias.

### Corte 2: panel de herramientas y resolución

- **Servicio.** `SAVE_ANSWERS` con respuestas en forma de objeto (la que usa la web) acepta `justifications` y `unsureQuestionIds` de primer nivel. Si las respuestas vienen como lista, esos campos se rechazan con `INVALID_INPUT`. La política de comandos los permite.
- **Opciones compartidas (`study-practice-options.ts`).** Tipos de pregunta, dificultades (Inicial, Intermedia, Desafiante, Adaptativa), modo de corrección, cantidades 5/10/15/20, etiquetas de nivel y de tipo de error, y lectura tolerante de `evaluations`.
- **Panel de herramientas.**
  - Elige los tipos de pregunta. Sin ninguno elegido, Foxy combina los de siempre.
  - Elige el modo de corrección. El simulacro muestra una nota: corrige siempre al final.
  - «Avanzada» pasa a llamarse «Desafiante».
  - `studyGenerationData` envía tipos y modo sólo en prácticas y convierte Adaptativa en Intermedia para los demás recursos.
- **Resolución.**
  - Verdadero o falso suma «Justificá tu elección».
  - Toda pregunta tiene «No estoy seguro».
  - El guardado automático incluye justificaciones y marcas.
  - La corrección al momento sigue `settings.correctionMode`.
  - Si hay desarrollo o justificaciones, finalizar pide la devolución.
- **Devolución.** Muestra el nivel, el tipo de error, lo que estuvo bien, lo que faltó, la cita de la fuente y la próxima vez. También muestra la justificación, los criterios y la marca «no estoy seguro». Si hay evaluaciones, oculta el texto orientativo general.
- **Tamaño.** `study-workspace.tsx` unifica la dificultad, los tipos y el modo en un solo estado, y su línea base queda en 759 líneas.
- **Pruebas.** Un caso de servicio, uno del panel y `studyGenerationData`, y dos de resolución y devolución.

_Corte 3 (informe) en curso._

## Comprobaciones

- Corte 1:
  - `npm run api:build` y `npx tsc -p apps/web/tsconfig.json --noEmit` pasan sin errores.
  - `npm run lint:boundaries` pasa.
  - Motor, esquema y servicio: 58/58.
  - Tanda amplia de Estudio (exactas de Estudio, frontend de Estudio, motor, esquema, protocolo, runtime y regresiones de UI): 280/280, después de corregir la regresión de F0.
- Corte 2:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit` y `npm run lint:boundaries` pasan.
  - Tanda amplia de Estudio, con servicio, pruebas exactas de práctica y regresiones de UI: 308/308.

## Límites y omisiones

_En curso._

## Primer paso pendiente

_En curso._
