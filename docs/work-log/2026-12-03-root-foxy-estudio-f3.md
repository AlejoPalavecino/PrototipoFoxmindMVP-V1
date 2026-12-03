# F3: compartir en varias aulas, material teórico docente y quiz docente

**Sesión:** coordinador en la raíz, 3 de diciembre de 2026, sobre la rama `claude/exciting-ptolemy-7fjliu` después de F2 (`89e00f8`).

## Alcance autorizado

El usuario pidió seguir con F3 de la [propuesta](../product/foxy-estudio-herramientas-propuesta.md). F3 cubre:
- compartir una creación en varias aulas en un paso, con revisión final (D3, sección 8);
- material teórico para el docente con el formato FoxMind (sección 4.2);
- quiz docente con selección múltiple y desarrollo con criterios (sección 3).

La autorización de F0 sigue vigente: commit y push a esta rama, e integración en `main` al terminar todo, con su confirmación. No concede despliegue ni proveedor real.

## Plan

Tres cortes, cada uno con su commit:
1. **Quiz docente:** selección múltiple y desarrollo con criterios.
2. **Material teórico docente:** formatos y salida con el formato FoxMind.
3. **Compartir en varias aulas:** revisión final (D3), aulas de cada creación en Creaciones con filtro, y aviso al editar algo publicado.

## Qué cambió

### Corte 1: quiz docente con selección múltiple y desarrollo con criterios

- **Dominio** (`src/core/domain/foxy/foxy-quiz.ts`):
  - formatos nuevos `MULTIPLE` y `DEVELOPMENT`, con su línea en el pedido;
  - las preguntas pueden llevar `type`. Sin `type` son de opción única, así que los quizzes guardados antes se leen igual;
  - selección múltiple: de tres a cinco opciones, dos correctas o más y al menos una incorrecta;
  - desarrollo: sin opciones, con uno a cinco criterios distintos de hasta 300 caracteres;
  - con el formato pedido, todas las preguntas tienen que ser de ese tipo;
  - `foxyQuizGradingCriteria` arma la guía de corrección («Pregunta N:» y los criterios), y el quiz se rechaza si pasa de 5000 caracteres;
  - `foxyQuizComposition` describe la mezcla («1 pregunta de opción única, 1 de selección múltiple y 1 de desarrollo»).
- **Proveedor** (`foxy-prompt.ts`, `foxy-response.ts`):
  - un esquema JSON por formato;
  - instrucciones propias para selección múltiple y desarrollo; desarrollo no pide respuesta modelo;
  - las instrucciones de opción única, verdadero o falso y mixto quedan idénticas, por eso no cambia el perfil `foxy-chat-v8`;
  - la respuesta se valida contra el formato pedido.
- **Traspaso a Actividades:**
  - opción única pasa a `SINGLE_CHOICE` con puntaje exacto, selección múltiple a `MULTIPLE_CHOICE` con puntaje parcial y desarrollo a `DEVELOPMENT`;
  - `activity-handoff.ts` envía los criterios como `aiGradingRubric`;
  - `createActivityDraftInTransaction` ahora guarda `ai_grading_rubric` al crear el borrador. Antes sólo lo guardaba la edición; los demás que llaman siguen guardando una cadena vacía.
  - Sigue creando un borrador privado.
- **Web:**
  - el formulario ofrece «Opción única», «Selección múltiple», «Verdadero o falso», «Desarrollo con criterios» y «Mixto». «Opción múltiple» pasó a llamarse «Opción única», que es lo que siempre fue;
  - la revisión muestra el tipo y los criterios;
  - la vista estudiante (`foxy-quiz-preview.tsx`) usa casillas para selección múltiple y un campo de texto para desarrollo, sin mostrar los criterios;
  - el panel de traspaso describe la mezcla de preguntas y avisa dónde quedan los criterios;
  - la etiqueta del pedido en la conversación incluye los formatos nuevos.
- **Documentación:** `docs/engineering/ai/foxy.md` y la especificación funcional.

## Comprobaciones

### Corte 1

- **Prueba nueva:** `tests/foxy-quiz-types.test.mjs` (5 pruebas). Queda registrada en el inventario, las rutas y `ci-suites`.
- **Pruebas ampliadas:** una prueba en `foxy-text-adapter.test.mjs` con los esquemas y el rechazo por formato. `foxy-workbench.test.mjs` ahora espera los cinco formatos.
- **En verde:**
  - `npx tsc -p apps/web/tsconfig.json --noEmit`;
  - `npm run api:build`;
  - `npm run lint:boundaries`;
  - `npm run docs:check`;
  - `complexity-guard`, `audit-complete-suite`, `foxy-quiz-format`, `foxy-quiz-handoff` y `ai-generation-snapshots`.
- **Barrido de 226 archivos de Foxy y Actividades** (752 pruebas en verde). Los fallos que quedan no vienen de este corte:
  - los de Docker o `initdb` son del entorno;
  - `activity-ai-budget`, `activity-ai-lifecycle` y `activity-ai-source-limits` fallan igual en la base;
  - `foxy-text-adapter.test.mjs` cancela a veces sus cinco últimas pruebas («Promise resolution is still pending»). Pasa igual en la base sin estos cambios: de tres corridas, falló en las tres. La causa es el plazo de la prueba de cancelación.

## Límites y omisiones

_En curso._

## Primer paso pendiente

_En curso._
