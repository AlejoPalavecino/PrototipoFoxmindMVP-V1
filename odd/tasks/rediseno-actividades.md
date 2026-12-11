# Feature: Actividades con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 7 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-09 («Sí, autorizo el corte 7»). Un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-09-root-rediseno-actividades.md).

## Especificacion

- **REQ-001:** Cada actividad tiene su dirección dentro del aula: `/aulas/<id>/actividades/<actividad>` (AT-1). Las direcciones viejas `/mis-aulas?aula=<id>&actividad=<actividad>` y `/aulas/<id>/actividades?actividad=<actividad>` redirigen del lado del servidor, sin caché. Una actividad con id inválido cae en Actividades del aula. La agenda abre la actividad con la dirección nueva.
- **REQ-002:** «Cómo se corrige» (AT-12): con rúbrica, con nota o sin nota, guardado en la actividad con una migración aditiva. Se elige al crear y se puede cambiar hasta la primera entrega. Sin nota, la devolución se publica sin nota y cuenta para el cumplimiento, pero no para promedios, «Para reforzar» ni la distribución de notas, y nunca cuenta como cero. La rúbrica es obligatoria sólo con rúbrica. Se detalla al abrir su parte.
- **REQ-003:** Crear con Foxy o a mano con el diseño nuevo, con los tres tipos de pregunta y el atajo de verdadero o falso (AT-2), guardado explícito (AT-22) y las reglas vigentes (AT-5, AT-9). Va en tres partes: 7a.3a lleva «Cómo se corrige» y el atajo al editor actual; 7a.3b, el diseño nuevo de «Crear a mano»; 7a.4, el de «Crear con Foxy». El guardado ya es explícito: el editor no autoguarda.
- **REQ-004:** Ver la actividad y sus entregas, resolverla como estudiante y corregirla con el diseño nuevo, con la rúbrica por niveles (AT-13) y las reglas vigentes (AT-7, AT-14, AT-15, AT-17, AT-18, D-P4). Se detalla al abrir cada parte.
- **REQ-005:** Al terminar, se retiran la isla de estilos anteriores, `ClassroomWorkspace` y los estilos de actividades que queden sin uso.

## Diseno tecnico

La parte 7.0 sólo mueve la dirección. `aula-rutas.ts` acepta un detalle en Actividades, igual que la ficha de Estudiantes, y su forma vieja es `/mis-aulas?aula=<id>&actividad=<actividad>`: la pantalla se la pasa a `useAgendaTarget`, que ya abre la actividad, así que `Activities.tsx` no cambia. `aulaDesdeVieja` y `aulaPageProps` mandan las formas viejas a la nueva. Cambiar a la misma pestaña conserva la actividad de la dirección. Que la dirección siga a la actividad que se abre o se cierra dentro de la lista va con la parte que rehace esa vista (7b), porque ahí cambia el estado que la abre.

## Tasks

### TASK-001 — Una dirección por actividad, con redirección
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-actividades-rutas.test.mjs
- **Acceptance:** `aulaHref` y `rutaAula` leen y arman `/aulas/<id>/actividades/<actividad>` con su forma vieja; rechazan ids inválidos, consultas y segmentos de más; `safeDestination` la admite; `/mis-aulas?aula=…&actividad=…` y `/aulas/<id>/actividades?actividad=…` redirigen del lado del servidor sin caché; la agenda usa la dirección nueva; quedarse en Actividades no descarta la actividad de la dirección.
- **Scope:** ["tests/rediseno-actividades-rutas.test.mjs", "tests/rediseno-aulas-rutas.test.mjs", "apps/web/src/application/navigation/aula-rutas.ts", "apps/web/src/application/navigation/destinations.ts", "apps/web/src/application/server/account-page.ts", "apps/web/src/screens/classrooms-screen.tsx", "apps/web/src/screens/agenda-screen.tsx"]
- **Evidence:** {"command": "node --test tests/rediseno-actividades-rutas.test.mjs tests/rediseno-aulas-rutas.test.mjs; tsc apps/web; lint:boundaries; run-complete-suite --group fast; navegador p7-authoring-integration, rediseno-aulas-rutas-browser, p7-notifications-integration, brujula-browser", "result": "unitarias 12 de 12; tsc y límites sin errores; suite rápida 3573 pasan, 0 fallan; navegador 4 de 4 en verde (el primer intento falló porque el demonio de Docker del contenedor estaba detenido; se reinició y se repitió sin cambios)", "candidate": "sha256:795fb314e5366c01af62ef4587489864fa93fa12a2fe1cb0421e8f434135ce37"}
- **Blocker:** none

### TASK-002 — «Cómo se corrige» en la actividad
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-actividades-correccion-database.test.mjs
- **Acceptance:** parte 7a.1. La migración aditiva `202612090004_activity_grading_mode` agrega `activities.grading_mode` (`RUBRIC`, `GRADE`, `UNGRADED`). Lo que ya tenía rúbrica queda con rúbrica y lo demás, con nota. Se elige al crear (sin elegir, con nota) o al guardar. Entre el primer intento y la primera entrega se cambia con el comando `gradingMode`; desde la primera entrega responde CONFLICT y un disparador lo impide también en la base. Publicar con rúbrica exige rúbrica; una publicada pasa a con rúbrica sólo si la tiene. Las propuestas de Foxy y de la generación nacen con rúbrica si la traen. El resumen y el detalle traen `gradingMode`; sólo el detalle docente trae `gradingModeLocked`.
- **Scope:** ["prisma/migrations/202612090004_activity_grading_mode/migration.sql", "prisma/schema.prisma", "apps/api/src/platform/database/rows.generated.ts", "apps/api/src/modules/activities/domain/activity-policy.ts", "apps/api/src/modules/activities/authoring/application/activity-authoring.ts", "apps/api/src/modules/activities/authoring/application/authoring-records.ts", "apps/api/src/modules/activities/authoring/application/authoring-repository.ts", "apps/api/src/modules/activities/authoring/infrastructure/authoring-repository.ts", "apps/api/src/modules/activities/generation/infrastructure/activity-draft.ts", "src/core/contracts/activities.ts", "src/core/domain/grading/grading-types.ts", "src/core/domain/grading/grading-output.ts", "apps/web/src/features/activity-authoring/drafting/local-activity-draft.ts", "tests/rediseno-actividades-correccion-database.test.mjs", "tests/backend-authoring-repository.test.mjs", "tests/helpers/migration-inventory.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-actividades-correccion-database.test.mjs; tsc apps/api y apps/web; run-complete-suite --group fast; owned-db completo; wrappers desde el árbol principal en 2f7844f", "result": "base de datos 2 de 2; tsc sin errores; suite rápida en verde; owned-db: los 181 archivos pasan en tres tramos (297, 138 y 596 pruebas), con las dos pruebas de Foxy corregidas por la regresión del corte 5; wrappers 20 de 20 (wrapper-p3-browser falló primero porque el entorno limpio del runner no ve los navegadores del contenedor; con el enlace local a /opt/pw-browsers pasa, sin cambios en el repositorio)", "candidate": "sha256:f4b478b39f3974eac70cd667f592ce1f1d1957f855ff9b61cabbbf6aaad4f39a"}
- **Blocker:** none

### TASK-003 — Publicar sin nota
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-actividades-sin-nota-database.test.mjs
- **Acceptance:** parte 7a.2. La migración aditiva `202612090005_ungraded_feedback` agrega `attempt_grades.ungraded` y las restricciones que lo sostienen. En una actividad sin nota, guardar rechaza nota, nota a mano y rúbrica; la corrección queda pendiente sin devolución; publicar exige la devolución y deja la nota final nula. El resultado, «Devoluciones nuevas» y Mi progreso dicen «Sin nota». La devolución sin nota no entra en promedios, «Para reforzar», lo que mejor sale ni la distribución, y nunca cuenta como cero. La corrección con IA no se encola.
- **Scope:** ["prisma/migrations/202612090005_ungraded_feedback/migration.sql", "prisma/schema.prisma", "apps/api/src/platform/database/rows.generated.ts", "apps/api/src/modules/grading/review/application/grading.ts", "apps/api/src/modules/grading/publication/application/grade-publication.ts", "apps/api/src/modules/grading/publication/infrastructure/grade-publication-repository.ts", "apps/api/src/modules/grading/progress/application/progress.ts", "apps/api/src/modules/grading/progress/infrastructure/progress-repository.ts", "apps/api/src/modules/grading/assistance/infrastructure/grading-ai/enqueue.ts", "apps/api/src/modules/home/dashboard/infrastructure/queries-review.ts", "src/core/contracts/grading.ts", "src/core/domain/grading/grading-types.ts", "src/core/domain/grading/grading-output.ts", "src/core/domain/home/home.ts", "src/core/domain/home/rows-validation.ts", "apps/web/src/features/grading/ui/FeedbackDisplay.tsx", "apps/web/src/features/home/inicio/DevolucionesNuevas.tsx", "apps/web/src/features/grading/progress/Progress.tsx", "tests/rediseno-actividades-sin-nota-database.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-actividades-sin-nota-database.test.mjs tests/rediseno-actividades-correccion-database.test.mjs; run-complete-suite --group fast; owned-db de corrección, progreso, Inicio, publicación y retención (52 archivos); navegador p8-progress-integration, brujula-responsive-browser, rediseno-aulas-cabecera-browser, p9-teaching-remainder-integration", "result": "base de datos 3 de 3; suite rápida 3575 pasan, 0 fallan; owned-db 305 pasan, 0 fallan; navegador 4 de 4 en verde. Los wrappers de identidad no se corrieron localmente porque esta parte no toca identidad; los corre el CI (critical).", "candidate": "sha256:9fef9f3b7f7955f83383f5fb5a684e16763de466addcf1ea0ee7f9edcf75d3e3"}
- **Blocker:** none

### TASK-004 — «Cómo se corrige» y verdadero o falso en el editor
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003
- **Verification:** tests/rediseno-actividades-editor-correccion.test.mjs
- **Acceptance:** parte 7a.3a. La pestaña «Corrección» del editor elige con rúbrica, con nota o sin nota; una actividad nueva arranca con rúbrica. La rúbrica se exige y se envía sólo con rúbrica, sin perder la escrita al cambiar de modo. Con la actividad iniciada, «Guardar organización» cambia el modo con el comando `gradingMode`; con `gradingModeLocked` no se puede cambiar. «Agregar verdadero o falso» crea una selección simple con «Verdadero» y «Falso». Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx", "apps/web/src/features/activity-authoring/drafting/GradingModeChoice.tsx", "apps/web/src/features/activity-authoring/drafting/QuestionsWorkspace.tsx", "apps/web/src/features/activity-authoring/drafting/draft-rules.ts", "apps/web/src/features/activity-authoring/drafting/use-activity-draft.ts", "apps/web/src/features/activity-authoring/drafting/local-activity-draft.ts", "apps/web/src/features/activity-authoring/model/authoring-operations.ts", "apps/web/src/features/activity-authoring/publication/authoring-persistence.ts", "apps/web/src/features/activity-authoring/api.ts", "tests/rediseno-actividades-editor-correccion.test.mjs"]
- **Evidence:** {"command": "node --test tests/rediseno-actividades-editor-correccion.test.mjs tests/frontend-authoring-cases.test.mjs tests/activity-question-review.test.mjs tests/brujula-authoring-complete.test.mjs; tsc apps/web y apps/api; run-complete-suite --group fast; navegador p7-authoring-integration, brujula-browser, brujula-complete-browser, brujula-integration, p7-participation-integration, brujula-fidelity-navigation", "result": "unitarias en verde (6 nuevas); tsc sin errores; suite rápida 3581 pasan, 0 fallan; navegador 6 de 6 en verde (el primer intento falló porque el demonio de Docker del contenedor se había detenido; se reinició y se repitió sin cambios)", "candidate": "sha256:fd65f930a72e0d9f970a99ff01112c32b376343cf4bdf9a5ece347615f284965"}
- **Blocker:** none

### TASK-005 — «Crear a mano» con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-actividades-crear-a-mano.test.mjs
- **Acceptance:** parte 7a.3b. «Crear actividad», el Plan, la biblioteca e Inicio abren el diálogo «Nueva actividad» con «Crear con Foxy» y «Crear a mano»; los dos conservan el tema que trae el Plan, y elegir Foxy no genera nada. El editor tiene dos pasos, «La actividad» (tipo, temas, consigna, preguntas y materiales) y «Corrección y entrega» («Cómo se corrige», rúbrica, plazo y un resumen con vista previa), y se dibuja fuera de la isla del tema anterior. «Continuar» pide lo mismo que antes pedía la revisión, salvo la rúbrica, que se pide al publicar. «Guardar borrador» sigue siendo explícito en los dos pasos y «Publicar actividad» pide confirmación. La vista previa separa lo que ve el grupo de la clave docente. Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx", "apps/web/src/features/activity-authoring/drafting/NuevaActividad.tsx", "apps/web/src/features/activity-authoring/drafting/PasoActividad.tsx", "apps/web/src/features/activity-authoring/drafting/PasoEntrega.tsx", "apps/web/src/features/activity-authoring/drafting/AuthoringDialogs.tsx", "apps/web/src/features/activity-authoring/styles/rediseno/crear.css", "apps/web/src/application/workflows/activity-session/Activities.tsx", "apps/web/src/application/workflows/activity-session/use-activity-editor-state.ts", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/application/workflows/classroom-workspace/aula-rediseno.tsx", "tests/rediseno-actividades-crear-a-mano.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; navegador: p7-authoring-integration, brujula-browser, brujula-complete-browser, rediseno-aulas-cabecera-browser, brujula-integration, brujula-fidelity-navigation", "result": "fast 3585 pass / 0 fail; tsc sin errores; las seis pruebas de navegador en verde", "candidate": "sha256:6a2f2e5f443976f36c2830d1081360ef10604937d417656b8719a6665e9f47ee"}
- **Blocker:** none

### TASK-006 — «Crear con Foxy» con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-actividades-crear-con-foxy.test.mjs
- **Acceptance:** parte 7a.4. «Crear con Foxy» se dibuja con el diseño nuevo, en dos pasos: «Pedido a Foxy» (alcance, tipo, idea, material, fuentes y extensión) y «Revisá la propuesta». La espera muestra a Foxy con el progreso real. La revisión dice cuántos materiales leyó Foxy, deja editar consigna, preguntas y rúbrica, y conserva las fuentes de cada ítem y la vista del estudiante antes de usarla (AT-9). «Generaciones recientes», regenerar con confirmación de cargo, reemplazar ediciones y la regla que impide usar una propuesta desactualizada no cambian. Las ventanas usan el diálogo del rediseño. Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGenerationForm.tsx", "apps/web/src/features/activity-authoring/generation/ActivityGenerationProposal.tsx", "apps/web/src/features/activity-authoring/generation/GenerationSetup.tsx", "apps/web/src/features/activity-authoring/styles/rediseno/crear.css", "tests/rediseno-actividades-crear-con-foxy.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; navegador: brujula-browser, p7-authoring-integration, brujula-complete-browser, rediseno-aulas-cabecera-browser, brujula-integration, brujula-fidelity-navigation", "result": "fast 3588 pass / 0 fail; tsc sin errores; las seis pruebas de navegador en verde, con brujula-browser recorriendo el primer paso de «Crear con Foxy»", "candidate": "sha256:57363190cc775c6b5763e920cff0002075a4da9db2eb22c27b80a430c1239064"}
- **Blocker:** none

### TASK-007 — Lista de actividades y vista con consigna y entregas
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-actividades-ver.test.mjs
- **Acceptance:** parte 7b. La lista del aula y la vista de una actividad se dibujan con el diseño nuevo, fuera de la isla del tema anterior. La lista conserva los filtros del docente (compartidas, borradores privados, retiradas), y cada fila dice su estado: «N sin corregir» o «Compartida» para el docente, y la situación del estudiante. La vista tiene pestañas «Consigna» y «Entregas» (o «Mis intentos»). La consigna dice qué se va a valorar según cómo se corrige: rúbrica, nota o sin nota. Las entregas muestran el semáforo de tres niveles y los filtros vigentes. La dirección del aula sigue a la actividad abierta (`/aulas/<id>/actividades/<actividad>`), y atrás y adelante la abren o la cierran. Resolver, consultar un intento y corregir siguen con su estilo hasta 7c y 7d. Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/application/workflows/activity-session/Activities.tsx", "apps/web/src/application/workflows/activity-session/ListaActividades.tsx", "apps/web/src/application/workflows/activity-session/destino-por-ruta.ts", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "apps/web/src/application/workflows/activity-session/ActivityPreview.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx", "apps/web/src/screens/classrooms-screen.tsx", "apps/web/src/features/activity-authoring/styles/rediseno/actividades.css", "tests/rediseno-actividades-ver.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; navegador: p7-authoring-integration, brujula-browser, brujula-complete-browser, rediseno-aulas-cabecera-browser, p7-history-integration, p7-consultation-integration, p7-participation-integration, p7-questionnaire-overview-integration, p8-grading-integration, p8-publication-integration, p7-practical-integration, brujula-integration", "result": "fast 3593 pass / 0 fail; tsc sin errores; las doce pruebas de navegador en verde, con p7-authoring-integration recorriendo atrás y adelante entre la lista y la actividad", "candidate": "sha256:23e6f74d72d66f23a93360265dbd60d64561a1e1ffaceb8eed3a7ec20e715269"}
- **Blocker:** none

### TASK-008 — Resolver una actividad como estudiante con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-actividades-resolver.test.mjs
- **Acceptance:** parte 7c. La pantalla para resolver se dibuja con el diseño nuevo, fuera de la isla del tema anterior. Tiene una barra con volver, el título, el aula y las herramientas (consigna y criterios, materiales, actualizar). El trabajo práctico tiene la zona para subir archivos, la lista de archivos con su estado y la respuesta escrita. El cuestionario tiene la navegación por preguntas, opciones que se marcan al elegirlas y el texto para desarrollar. El pie de trabajo muestra el estado del guardado y las acciones, siempre a mano. La revisión antes de entregar, la respuesta escrita, «Ver lo que entregué» y la salida con cambios sin guardar usan el diálogo del rediseño. El comprobante confirma la entrega. Se conservan el guardado explícito, la transferencia entre pestañas, el límite de caracteres, la confirmación de entrega incompleta y la hora del servidor (AT-7, AT-17, AT-18). Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/application/workflows/activity-session/AttemptSession.tsx", "apps/web/src/application/workflows/activity-session/ActivityPreview.tsx", "apps/web/src/features/participation/practical/PracticalAttempt.tsx", "apps/web/src/features/participation/questionnaire/QuestionnaireAttempt.tsx", "apps/web/src/features/participation/receipts/AttemptReceipt.tsx", "apps/web/src/features/participation/review/AttemptAnswers.tsx", "apps/web/src/features/participation/styles/rediseno/resolver.css", "tests/rediseno-actividades-resolver.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; navegador: p7-participation, p7-practical, p7-questionnaire, p7-questionnaire-recovery, p7-practical-timing, p7-consultation, p7-history, p7-questionnaire-overview, brujula-browser, brujula-complete-browser, p8-publication, p8-grading", "result": "fast 3596 pass / 0 fail; tsc sin errores; las 12 pruebas de navegador pasan, tres después de ajustar el cierre y la confirmación al diálogo nuevo", "candidate": "sha256:a19843bf2a6ded0ba5f44e1b4c89e203d0165410539c783ffe06e9e6fe2c08c5"}
- **Blocker:** none

### TASK-009 — Corregir con la rúbrica por niveles y publicar sin nota
- **State:** DONE
- **Depends on:** TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-004
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Acceptance:** parte 7d. La corrección, el intento consultado y el resultado publicado se dibujan con el diseño nuevo, fuera de la isla del tema anterior, y se retira la pantalla anterior (`ActivityScreen`). Cada criterio de la rúbrica se califica con un nivel: Logrado, En proceso o Inicial, que se guardan como 10, 6,5 y 3 en `rubricMarks` sin cambiar el contrato (AT-13). Un puntaje anterior que no coincide con un nivel se muestra como número y se reemplaza al elegir un nivel. La nota final sigue de 0 a 10 (AT-14), la sugerencia ponderada no se aplica sola y publicar pide confirmación; una nota publicada se corrige con motivo y no se despublica (AT-15). Una actividad sin nota se corrige sólo con la devolución: no muestra rúbrica ni nota, no manda nota, rúbrica ni nota a mano, y se publica con la devolución guardada, que pasa a ser obligatoria; la confirmación dice «Sin nota» (AT-12). «Habilitar primera entrega» y «Confirmar nuevo intento» usan el diálogo del rediseño. Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/features/grading/editing/GradingEditor.tsx", "apps/web/src/features/grading/ui/brujula-grading-rubric.tsx", "apps/web/src/features/grading/results/PublishedResult.tsx", "apps/web/src/features/grading/styles/rediseno/corregir.css", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "apps/web/src/application/workflows/activity-session/AttemptSession.tsx", "tests/rediseno-actividades-corregir.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; navegador: brujula-browser, brujula-complete-browser, p8-grading, p8-publication, p8-publication-tp, p7-history, p8-corrections, p8-corrections-remaining, p8-corrections-e-final", "result": "fast 3600 pass / 0 fail; tsc sin errores; las 9 pruebas de navegador pasan", "candidate": "sha256:accb393277fec054434a0f2440928f2ae6df1942d91871c3c9fe20aac2e17ff3"}
- **Blocker:** none

### TASK-010 — Retirar la isla, ClassroomWorkspace y los estilos sin uso
- **State:** DONE
- **Depends on:** TASK-009
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-actividades-isla.test.mjs
- **Acceptance:** parte 7e. El aula ya no tiene la isla del tema anterior: no se reproducen `#foxmind-product` ni `#classroom-main` dentro del aula. `ClassroomWorkspace` pasa a llamarse `Aula`, y Actividades se dibuja directamente en su lugar, sin portal. Lo que todavía se abría dentro de la isla pasa al diálogo y los botones del rediseño: el lector de un material del plan (el mismo de la Biblioteca nueva), subir un material, el registro de un estudiante, invitar estudiantes, «Preparar otra actividad» y «Publicar actividad» o «Retirar actividad». Salen de la cascada `activity-session.module.css` y las cuatro hojas que sólo alcanzaban el interior de la isla (`expedition-room`, `expedition-library`, `expedition-settings` y `expedition-activities`). Sin cambios de contrato ni de API.
- **Scope:** ["apps/web/src/application/workflows/classroom-workspace/Aula.tsx", "apps/web/src/application/workflows/classroom-workspace/aula-rediseno.tsx", "apps/web/src/application/workflows/classroom-workspace/ClassroomDialogs.tsx", "apps/web/src/application/workflows/activity-session/Activities.tsx", "apps/web/src/application/workflows/activity-session/AttemptHistory.tsx", "apps/web/src/features/materials/publishing/MaterialPublishing.tsx", "apps/web/src/features/materials/reader/MaterialReaderWorkspace.tsx", "apps/web/src/features/grading/progress/StudentRecord.tsx", "apps/web/src/features/classrooms/enrollment/InvitationBatchDialog.tsx", "apps/web/src/application/shell/styles/product.css", "tests/rediseno-actividades-isla.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; node scripts/check-frontend-architecture.mjs; navegador: rediseno-aulas-cabecera, -rutas, -coleccion, p5-integration, p6-library, student-summary-scroll, p8-progress, p7-history, p7-participation, p7-practical, brujula-browser, brujula-complete-browser, p8-grading, p8-publication, p8-corrections", "result": "fast 3600 pass / 0 fail; tsc sin errores; límites del frontend pasan; las 15 pruebas de navegador pasan, dos después de ajustar lo que dependía de la isla", "candidate": "sha256:025ac7c2e47123cc0be218adf15298dc9f1946c6dcb1088148d54dac9c823251"}
- **Blocker:** none

### TASK-011 — El pie de la corrección no flota
- **State:** DONE
- **Depends on:** TASK-009
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Acceptance:** Arreglo autorizado por el usuario el 2026-12-11 («Seguí con la barra flotante de Corregir»), en su propio pull request. En la corrección, el pie con el estado, «Guardar corrección privada» y «Publicar» queda al final de la página, sin flotar, como pide la maqueta. El pie fijo de 7c («siempre a mano») sigue sólo en resolver. Ninguna regla de las hojas de `product.css` da `position: sticky` o `fixed` a las clases del pie de la corrección. Los textos, el orden de los botones y el lugar de la devolución no cambian.
- **Scope:** ["apps/web/src/features/grading/editing/GradingEditor.tsx", "apps/web/src/features/grading/styles/rediseno/corregir.css", "tests/rediseno-actividades-corregir.test.mjs", "odd/tasks/rediseno-actividades.md", "docs/work-log/2026-12-11-root-rediseno-corregir-pie.md"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; resto con executeFastFile", "result": "fast: 2366 pasan; 3 fallan sólo en Windows (rutas C:\\C:\\ en tests/rediseno-estudio-retiro.test.mjs); los 280 archivos restantes: 1394 pasan, 0 fallan", "candidate": "sha256:f7ec6073fcffdec7988dfb574ad01d2496c9c057f46e776c92e858ddd058004c"}
- **Blocker:** none
