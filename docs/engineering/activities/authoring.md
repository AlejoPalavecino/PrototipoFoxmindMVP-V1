# Preparar y asignar actividades

«Crear actividad» abre el diálogo «Nueva actividad», con dos caminos: «Crear con Foxy» y «Crear a mano» (corte 7, 7a.3b). También lo abren el Plan, la biblioteca e Inicio, y desde el Plan los dos caminos conservan el tema elegido. Ambos terminan en contenido privado revisable antes de asignarlo al aula.

## A mano: dos pasos

[El editor](../../../apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx) tiene dos pasos y se dibuja fuera de la isla del tema anterior:

1. **La actividad** ([`PasoActividad`](../../../apps/web/src/features/activity-authoring/drafting/PasoActividad.tsx)): tipo, temas individuales o unidades completas, título, objetivo, consignas, preguntas según el tipo, materiales y comentario docente.
2. **Corrección y entrega** ([`PasoEntrega`](../../../apps/web/src/features/activity-authoring/drafting/PasoEntrega.tsx)): «Cómo se corrige», la rúbrica con criterios ponderados que sumen 100 %, el plazo y la recepción, y un resumen «Antes de publicar» con la vista previa.

- **Avanzar.** «Continuar» pide tipo, temas, título, objetivo y consignas. En preguntas comprueba la consigna, los puntos y, en las de selección, las opciones, claves y regla de puntuación. Si hay un error, vuelve al paso que lo tiene y abre la primera pregunta afectada. La rúbrica se pide al publicar, porque vive en el segundo paso. Las preguntas se editan en una lista, una debajo de la otra.
- **Guardar.** «Guardar borrador» está en los dos pasos y no publica (AT-22). Salir con cambios sin guardar pregunta si guardarlos o descartarlos.
- **Publicar.** «Publicar actividad» está en el segundo paso, comprueba todo, rúbrica incluida, y pide confirmar en un diálogo.
- **Archivo de consigna.** En un trabajo práctico, la consigna puede ir escrita, en un archivo aprobado o de las dos formas, como ya aceptaba la API. El archivo se sube con el borrador guardado.
- **Vista previa.** Es un diálogo que separa lo que va a ver el grupo de las preguntas con su clave, que sólo ve el docente.

## Con Foxy

«Crear con Foxy» tiene tres etapas a la vista: «Pedido a Foxy», «Revisá la propuesta» y «Corrección y entrega». Abrirlo no genera nada; «Generar con Foxy» es la acción explícita y avisa que usa saldo de IA.

- **Pedido a Foxy** ([`ActivityGenerationForm`](../../../apps/web/src/features/activity-authoring/generation/ActivityGenerationForm.tsx)): tipo, temas, materiales (hasta 6), instrucciones para Foxy, dificultad, duración y cantidades, todo a la vista. «Sobre tu grupo» suma datos opcionales.
- **Espera:** Foxy trabajando junto al progreso real del trabajo, sin porcentajes inventados.
- **Revisá la propuesta** ([`ActivityGenerationProposal`](../../../apps/web/src/features/activity-authoring/generation/ActivityGenerationProposal.tsx)): una sola hoja con la consigna, las preguntas y la rúbrica, que se editan ahí mismo. Debajo de cada consigna o pregunta dice en qué se apoyó, con la página (AT-9). «Ver cómo la va a ver tu grupo» muestra la vista del estudiante sin claves.
- **Siguiente paso:** «Usar como borrador» la guarda como borrador privado y abre el editor en «Corrección y entrega». «Pedir otra versión» genera de nuevo. Si cambia el alcance o las instrucciones, hay que generar otra versión antes de usarla.
- **Siempre a mano:** «Generaciones recientes» y «Actualizar materiales».

Las ventanas usan el diálogo del rediseño. No cambia el contrato ni la regla de cuándo se puede usar una propuesta.

La ficha de actividad separa «Qué tenés que hacer», contexto, materiales y plazo, y muestra las entregas por intento. [Regresión del editor](../../work-log/2026-11-17-root-classroom-audit-fixes.md).

## Contrato y compatibilidad

El transporte del aula usa POST /classrooms/:id/activities con revisión y operación create/save/publish/withdraw/metadata/deadline/gradingMode. La UI envía `unitIds`, `topicIds`, `objective`, `teacherComment` y `evaluationRubric` además del contenido, archivos, materiales, preguntas y plazo. El servicio valida forma/revisión/permisos; el proxy no los sustituye.

GET /classrooms/:id/activities devuelve `{ revision, activities }` con todas las actividades, como siempre. Con `?limit` (1 a 50, 50 por defecto) o `?cursor` devuelve una página y suma `nextCursor` (P4). El orden sigue siendo `created_at` descendente y, ante un empate, `id`. El cursor va firmado y sólo sirve para la misma persona, aula y rol; cualquier otro parámetro responde `INVALID_INPUT`.

En escrituras con `unitIds`, cada unidad se expande a sus temas actuales dentro de la transacción. `topicIds` agrega temas individuales de la misma aula; se deduplican los cruces entre ambas selecciones. El orden empieza por temas explícitos, seguido por los temas de cada unidad en orden curricular. El alcance confirmado admite hasta 100 temas. Dos ids que difieren sólo en mayúsculas son el mismo (Postgres compara uuid sin distinguirlas): repetidos así en `unitIds` o `topicIds` se rechazan con 400 `INVALID_INPUT`. Los DTO devuelven `topicIds` ya expandidos y `unitIds` derivados de los temas guardados. `unitId` y `topicId` conservan la referencia al primer tema. Si se edita una selección ya confirmada, enviar sus temas explícitos con `unitIds: []` para conservar el alcance.

La API conserva compatibilidad con escrituras `unitId` + `topicId` o `topicIds` de una sola unidad, y con actividades existentes sin objetivo/rúbrica. `teacherBrief` es la idea privada de generación, de hasta 1200 caracteres, disponible en el detalle docente y separada de `objective`. Omitirla al guardar conserva el valor existente. En un TP puede aceptar instrucciones escritas o archivo aprobado. Los requisitos del editor nuevo no son una migración retroactiva ni permiso para endurecer contratos sin aprobación.

Desarrollo no tiene opciones. Selección simple requiere al menos dos opciones y una correcta; múltiple, dos o más correctas y regla EXACT/PARTIAL admitida. El estudiante no recibe claves ni reglas privadas de puntuación.

## Cómo se corrige

Cada actividad guarda `gradingMode` (corte 7, AT-12): `RUBRIC` (con rúbrica), `GRADE` (con nota) o `UNGRADED` (sin nota). La columna `activities.grading_mode` llega con la migración aditiva `202612090004_activity_grading_mode`. Las actividades que ya tenían rúbrica quedaron con rúbrica y las demás, con nota.

- **Elegirlo.** Se elige al crear (`create` con `gradingMode` opcional; sin él, con nota) o al guardar el contenido (`save` con `gradingMode` en el contenido). Una propuesta de Foxy o de la generación nace con rúbrica si trae rúbrica; si no, con nota.
- **Cambiarlo.** El guardado del contenido se rechaza desde el primer intento. Por eso, entre el primer intento y la primera entrega, el modo se cambia con su propio comando, `gradingMode`.
- **Cuándo queda fijo.** Desde la primera entrega el comando responde CONFLICT. El disparador `preserve_grading_mode_after_submission` lo impide también escribiendo directo en la base. Sólo rechaza cambiar el modo, nunca borrados.
- **Rúbrica.** Es obligatoria sólo con rúbrica: publicar con rúbrica sin criterios responde INVALID_INPUT. Una actividad publicada pasa a «con rúbrica» sólo si ya tiene rúbrica.
- **Qué ve cada uno.** El resumen y el detalle traen `gradingMode`. Sólo el detalle docente trae `gradingModeLocked`.
- **En el editor.** El paso «Corrección y entrega» tiene el selector ([`GradingModeChoice`](../../../apps/web/src/features/activity-authoring/drafting/GradingModeChoice.tsx)). Una actividad nueva arranca con rúbrica, como en la maqueta. El editor de rúbrica aparece sólo con rúbrica, y el borrador envía la rúbrica sólo en ese modo; cambiar de modo no borra la que estaba escrita hasta guardar. Con la actividad iniciada, «Guardar organización» manda el modo con su comando aparte, y con `gradingModeLocked` el selector queda deshabilitado. Con el contenido bloqueado y sin rúbrica, «Con rúbrica» no se ofrece.

## Verdadero o falso

Es un atajo del editor, no un tipo nuevo (AT-2). «Agregar verdadero o falso» crea una pregunta de selección simple con las opciones «Verdadero» (correcta) y «Falso». El docente puede cambiar cuál es la correcta, como en cualquier selección simple. La API y el estudiante la ven como una selección simple más.

Publicar una devolución sin nota es la parte 7a.2.

## Bloqueo y plazos

Antes de participar se puede editar/retirar según reglas. Tras el primer intento, se bloquean contenido y recursos; los cambios admitidos de título/organización o extensión de plazo no reconstruyen preguntas ni historia. La zona horaria es del aula; huecos DST se rechazan y ambigüedades requieren elección. No eliminar ni acortar una fecha ya bloqueada ni reclasificar recepciones históricas.

Fuentes: [editor](../../../apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx), [generación](../../../apps/web/src/features/activity-authoring/generation/GenerationSetup.tsx), [políticas](../../../apps/api/src/modules/activities/domain/activity-policy.ts). [Flujos comprobados](../../verification/flows.md).
