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

### Corte 3a: consentimiento del estudiante para compartir (D5)

- **Base.** La migración `202612030001_study_progress_sharing` crea `study_progress_shares`.
  - Hay una fila por carpeta, atada al aula vinculada y al periodo de inscripción vigente.
  - Guarda la declaración de edad (sólo `true`), la versión del texto (`study-sharing-v1`) y la fecha.
  - Los disparadores copian los de la estrategia compartida: exigen la audiencia al escribir y borran la fila cuando la carpeta deja de estar activa o cambia de vínculo, cuando se archiva el aula y cuando termina la inscripción.
  - El borrado de cuenta la elimina. Los tipos de fila (`rows.generated.ts`) se escribieron a mano porque acá no hay Docker para regenerarlos.
- **Dominio.** `src/core/domain/study/progress-sharing.ts` tiene el texto versionado del consentimiento y el lector del pedido. Rechaza el pedido sin «Tengo 13 años o más», con una versión vieja o con campos de más.
- **API.**
  - `modules/study/sharing` expone consultar, compartir y dejar de compartir en `/study-folders/{id}/progress-sharing` (GET, PUT, DELETE).
  - Compartir exige que la carpeta sea propia, esté activa, esté vinculada a esa aula y que el estudiante siga inscripto.
  - `sharedStudyProgress` arma lo que verá el docente en el momento, desde la carpeta. Sólo incluye el estado de cada tema, los tipos de error, cuántas prácticas finalizadas hay y la fecha de la última.
  - El lector para el docente (`readSharedStudyFolders`) ya está, pero todavía no lo usa ninguna pantalla: llega en el corte 3b.
- **Web.**
  - El proxy deja pasar la ruta.
  - En las opciones de la carpeta vinculada aparece «Compartir mi estudio con el docente». Abre el diálogo con qué se comparte, qué queda privado, con quién, el efecto en el semáforo y la casilla de edad.
  - Cuando ya se comparte, el diálogo muestra desde cuándo y ofrece «Dejar de compartir» con confirmación.
  - El panel «Qué me está costando» lo recuerda una sola vez por carpeta y por dispositivo, y sólo si todavía no se comparte.
- **Complejidad (D8).** La prueba de complejidad, que no estaba en la tanda de los cortes anteriores, marcó cinco funciones de F1 y F2 por encima del tope o de su línea base. Se dividieron sin cambiar el comportamiento:
  - el lector de preguntas de `engine.ts`;
  - `parseStudyAnswer`;
  - el guardado de respuestas de `runPracticesCommand`;
  - los ajustes de `prepareStudyGeneration`;
  - las rutas de consentimiento del manejador HTTP de Estudio.
  La línea base baja: el manejador de 48 a 38, `prepareStudyGeneration` de 67 a 58, y `runPracticesCommand` sale de la lista.
- **Inventario de pruebas.** `study-practice-report`, `study-topic-map` y `study-progress-sharing` se sumaron al inventario completo, a sus rutas y a la suite `pure`. Las dos primeras habían quedado sin clasificar en F1 y en el corte 1.
- **Pruebas.** `tests/study-progress-sharing.test.mjs` tiene 5 casos: el lector del consentimiento, las reglas del servicio, los campos que ve el docente sin chats ni respuestas, la ruta de la API y el proxy.

### Corte 3b: lo que ve el docente y el semáforo (D5, D5.1)

- **Lector.** `readSharedStudyFolders` acepta varias aulas. `readSharedStudy`, compuesto en `bootstrap/study-composition.ts`, devuelve por carpeta el aula, el estudiante y lo calculado por `sharedStudyProgress`. Grading lo recibe inyectado y no importa Estudio.
- **Dominio de grading.**
  - `domain/shared-study-signal.ts` tiene tres funciones:
    - `sharedStudySignal`: los temas en «Te está costando» con persistencia de siete días o más, con la fecha más temprana;
    - `sharedStudyGroup`: «Temas que le cuestan al grupo», nulo con menos de tres estudiantes; cuenta a cada estudiante una vez y muestra hasta cinco temas;
    - `sharedStudyByStudent`.
  - Los tipos compartidos pasaron a `src/core/domain/study/progress-sharing.ts`, porque el dominio de un módulo sólo puede importar dominio de `src/core`. El contrato los reexporta.
- **Semáforo (D5.1).**
  - `supportPriority` recibe `persistentStudy`: «sin evidencia» y baja pasan a media, media pasa a alta, y alta queda igual. Por sí solo nunca llega a alta.
  - **Confirmado por el usuario el 3 de diciembre:** «como máximo un nivel» se aplica así, con «sin evidencia» al mismo nivel que baja, porque el estudio compartido ya es un dato.
  - La entrada lleva `sharedStudySignal: true` sólo cuando hay señal, y el motivo del listado lo menciona.
- **Ficha.**
  - `sharedStudy: { folders, signal }`.
  - El bloque «Estudio compartido» muestra por carpeta los temas que le cuestan o tiene que repasar, con los tipos de error, cantidad de prácticas, la última y desde cuándo comparte. Aclara que es práctica privada y no evaluación.
  - Debajo del color, una nota explica la señal con los temas y la fecha desde la que cuestan.
- **Progreso del aula.** Para el docente, la respuesta suma `studyGroup`, y el panel «Temas que le cuestan al grupo» muestra «N de M». El estudiante no recibe el campo.
- **Documentación.**
  - Se reemplazó la regla anterior en `acompanamiento-docente-propuesta.md`, `engineering/grading/progress.md` y la especificación funcional.
  - La guía de Estudio suma «Compartir el estudio con el docente (D5)».
  - La propuesta registra el reemplazo.
  - Se creó `docs/product/politica-de-privacidad.md`. FoxMind no tenía una política escrita, y esta cubre sólo el estudio compartido.
- **Pruebas.** `tests/teacher-support-shared-study.test.mjs` tiene 6 casos:
  - el tope del semáforo;
  - la persistencia y el retiro de la señal;
  - el mínimo del grupo;
  - el servicio de acompañamiento con y sin lector;
  - Progreso para el docente y para el estudiante;
  - el bloque, la nota, el motivo y el panel.

### Corte 3c: compartir al crear la carpeta

El usuario confirmó que la regla de D5.1 queda como está y pidió el paso de consentimiento al crear la carpeta.

- **Asistente.**
  - En «Todo listo», con un aula vinculada sin archivar, `StudyFolderSharing` pregunta si quiere compartir. Explica qué se comparte y qué queda privado, viene desmarcado y, al marcarlo, pide «Tengo 13 años o más».
  - La elección vive en el componente y el asistente la lee de una referencia. Así no suma un `useState`: el asistente está congelado en 17.
- **Creación.**
  - Sin la declaración de edad no se crea la carpeta.
  - Después de activar la carpeta se envía el permiso. Si falla, el asistente queda abierto con el aviso, y reintentar sólo repite el permiso, porque la carpeta ya está activa.
- **Tamaño.** Se quitaron líneas vacías antes de cierres en `study-folder-wizard.tsx`, que bajó de 527 a 473 líneas y salió del límite congelado de líneas por archivo.
- **Pruebas.** `tests/study-folder-sharing-wizard.test.mjs` tiene 4 casos:
  - por defecto no se comparte, y marcado se comparte;
  - sin edad no se crea, y si el permiso falla, al reintentar no se vuelve a crear la carpeta;
  - sin aula vinculada, o con el aula archivada, no se ofrece;
  - el texto del paso.

## Comprobaciones

- Corte 1:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit`, `npm run lint:boundaries` y `npm run docs:check` pasan.
  - Tanda amplia de Estudio, con mapa de temas, avance de carpeta y límites de arquitectura: 319/319.
- Corte 2:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit`, `npm run lint:boundaries` y `npm run docs:check` pasan.
  - Tanda amplia de Estudio, con las pruebas de repaso de la API y las instantáneas de IA: 348/348.
- Corte 3a:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit`, `npm run lint:boundaries` y `npm run docs:check` pasan.
  - `tests/complexity-guard.test.mjs` y `tests/audit-complete-suite.test.mjs` pasan.
  - Tanda amplia (3082 casos): fallan 19 casos de 7 archivos que no tocan Estudio: `ai-text-execution`, `api-build-pipeline`, `classroom-ai-adapter`, `p33-d2-runner-options`, `p33-recovery-runner`, `p33-verification-runner` y `p6-integration-controls`. Fallan igual en el commit base de la propuesta (78e7f3c) con Node 22.23 (por ejemplo, falta `RegExp.escape`).
  - `teacher-support-sharing-flow` necesita un Postgres propio y no corre acá (`initdb` no acepta root).
- Corte 3b:
  - `npm run api:build`, `npx tsc -p apps/web/tsconfig.json --noEmit`, `npm run lint:boundaries` y `npm run docs:check` pasan. El límite de tamaño de `Progress.tsx` bajó de 693 a 689 líneas.
  - `complexity-guard`, `audit-complete-suite` y `frontend-boundaries` pasan.
  - Tanda amplia con todas las pruebas de acompañamiento y progreso (3094 casos): además de los archivos del corte 3a, fallan por entorno los que necesitan Docker (`classroom-progress-data`, `p8-progress`, `p8-progress-integration`: «P5 owned Docker run failed») o Postgres local (`teacher-support-backend-db`, `teacher-support-flow`: `initdb` como root).
  - `activity-ai-adapter` falló en la tanda por el mismo problema de tiempos que `classroom-ai-adapter`, y pasa solo dos veces seguidas (11/11).
- Corte 3c: tipos, lint y documentación pasan. La tanda de Estudio, con las pruebas del asistente, del acompañamiento, de complejidad, del inventario y de límites del frontend, pasa 198/198.

## Límites y omisiones

- Corte 3a:
  - La migración, sus disparadores, los tipos de fila y el SQL del repositorio no se probaron contra una base: el entorno no tiene Docker. Falta correr `owned-db`, la verificación con `PREPARE` y la regeneración de `rows.generated.ts`.
  - El recordatorio único se guarda en el dispositivo (`localStorage`): en otro navegador puede volver a aparecer una vez.
  - Los diálogos web se comprobaron con tipos y lint, no con una prueba de pantalla.
- Corte 3b:
  - El lector del docente, la vista del grupo y el semáforo no se probaron contra una base ni en el navegador. Las pruebas usan lectores falsos y renderizado estático.
  - La regla de D5.1 («sin evidencia» y baja pasan a media, media pasa a alta) la confirmó el usuario el 3 de diciembre.
  - La política de privacidad no tiene revisión legal (riesgo asumido en D5.2) y no se publica en la aplicación.
  - Sin despliegue, sin integración en main y sin migración aplicada a ningún entorno.

## Primer paso pendiente

1. Correr en un entorno con Docker:
   - `owned-db`;
   - la regeneración de `rows.generated.ts` y la verificación con `PREPARE`, para la migración `202612030001_study_progress_sharing` y el SQL de `modules/study/sharing`;
   - las pruebas de acompañamiento y progreso con base (`teacher-support-backend-db`, `teacher-support-flow`, `p8-progress`).
2. Después, F3 con su propia autorización.
