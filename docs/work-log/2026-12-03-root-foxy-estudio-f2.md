# F2: progreso de la carpeta, sugerencias de Foxy y estudio compartido con el docente

**Sesión:** coordinador en la raíz, 3 de diciembre de 2026, sobre la rama `claude/exciting-ptolemy-7fjliu` después de F1 (`3a56e97`).

## Alcance autorizado

El usuario pidió seguir con F2 de la [propuesta](../product/foxy-estudio-herramientas-propuesta.md), que cubre:

- la sección 7: Mapa de temas, «Qué me está costando» y Foxy en el chat;
- D2;
- D5, D5.1, D5.2 y D5.2a.

La autorización de F0 sigue vigente: commit y push a esta rama, e integración en `main` al terminar todo, con su confirmación. No concede despliegue ni proveedor real.

## Plan

1. Mapa de temas con cinco estados y el panel «Qué me está costando», con su circuito de recuperación. Se calcula sin IA desde la carpeta.
2. Sugerencia de Foxy al abrir la carpeta (D2), cambio de la regla del chat y repaso priorizado por estado.
3. Estudio compartido con el docente (D5):
   - consentimiento con «Tengo 13 años o más», versión y fecha;
   - lector para el docente con membresía vigente;
   - bloque en la ficha;
   - temas del grupo con un mínimo de tres estudiantes;
   - semáforo con persistencia y tope de un nivel (D5.1);
   - documentación y política de privacidad.

## Qué cambió

### Corte 1: Mapa de temas y «Qué me está costando»

- **Dominio (`src/core/domain/study/topic-map.ts`).**
  - `studyTopicMap` da a cada tema uno de cinco estados: Sin practicar, En camino, Lo tenés, Para repasar y Te está costando.
  - Usa los resultados de las prácticas finalizadas, los niveles y tipos de error de la devolución de desarrollo, las marcas «no estoy seguro» y la fecha de cierre (`finalizedAt`).
  - Los umbrales están en `studyTopicMapRules`.
  - También calcula:
    - hasta tres temas que cuestan, con el patrón en palabras (`studyStrugglePattern`) y las preguntas recientes que lo muestran;
    - los temas recuperados en la última semana;
    - para D5.1, desde cuándo cuesta un tema y si la dificultad ya persiste siete días o más.
- **Interfaz.**
  - El riel suma el estado en palabras junto al medidor de dominio.
  - Arriba del riel aparece «Qué me está costando» con el circuito de recuperación:
    - Explicar de otra forma abre *Entender un tema*;
    - Practicar sólo este punto abre *Crear ejercicios*;
    - Comprobar con preguntas nuevas abre *Practicar*;
    - Agendar un repaso abre el plan.
  - El panel celebra el tema recuperado durante una semana y después lo retira.
  - Las acciones reutilizan `studyPracticeNextSteps`. El contrato web de la práctica suma `finalizedAt`.
- **Pruebas.** `tests/study-topic-map.test.mjs` tiene 5 casos: los estados, la duda y el desarrollo sin devolución, el panel y su orden, la recuperación y la persistencia, y el riel con el circuito.

### Corte 2: sugerencias de Foxy (D2) y repaso priorizado

- **Dominio.** `prioritizeStudyTopics` ordena los temas por estado y conserva el orden del plan entre iguales. `studySuggestedTopic` elige el tema que más cuesta y, si no hay ninguno, el tema para repasar que lleva más tiempo sin práctica.
- **API.**
  - `domain/topic-evidence.ts` adapta las prácticas guardadas al Mapa de temas.
  - `PLAN_EXAM` y la generación de `REVIEW_PLAN` reparten las sesiones con el orden priorizado.
  - La evidencia de chat y prácticas suma `state`, que el motor valida.
- **Regla del chat (D2).**
  - La instrucción deja que Foxy sugiera por su cuenta retomar un tema que cuesta o que conviene repasar.
  - Lo hace una sola vez por conversación, como propuesta que se puede ignorar y nunca como nota.
  - Reemplaza la regla anterior, que mencionaba el desempeño sólo si el estudiante preguntaba.
  - La versión de instrucciones pasa a `study-v8`, y `study-v7` queda en el histórico.
- **Web.** La bienvenida del chat muestra la sugerencia sin IA con «Ahora no». Aceptarla abre *Entender un tema* si el tema cuesta, o *Practicar* si hay que repasarlo.
- **Pruebas.**
  - Un caso nuevo en `tests/study-topic-map.test.mjs` cubre la prioridad, la sugerencia y la tarjeta.
  - Se extendió el caso de evidencia del motor (estado válido e inválido) y se ajustó la expectativa de la instrucción del chat.
  - Se agregó la fila v7→v8 en las instantáneas de IA.

## Comprobaciones

- Corte 1:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit`, `npm run lint:boundaries` y `npm run docs:check` pasan.
  - Tanda amplia de Estudio, con mapa de temas, avance de carpeta y límites de arquitectura: 319/319.
- Corte 2:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit`, `npm run lint:boundaries` y `npm run docs:check` pasan.
  - Tanda amplia de Estudio, con las pruebas de repaso de la API y las instantáneas de IA: 348/348.

## Límites y omisiones

_En curso._

## Primer paso pendiente

_En curso._
