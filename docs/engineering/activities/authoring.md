# Preparar y asignar actividades

Crear actividad ofrece dos caminos: manual y con IA. Ambos terminan en contenido privado revisable antes de asignarlo al aula.

## Manual: tres etapas

Alcance → Contenido (Consigna, Preguntas y Rúbrica) → Revisión → Confirmar la publicación. El editor pide tipo y alcance curricular con temas individuales o unidades completas, título, objetivo, consignas, materiales y rúbrica con criterios ponderados que sumen 100 %. Permite comentario docente, configuración de entrega/plazo y preguntas según tipo. Guardar borrador no publica; Asignar al aula es la decisión explícita.

El recorrido IA pide alcance e idea docente en la primera etapa. «Ajustes y fuentes» permite ajustar la generación sin iniciar una solicitud. «Generar propuesta» es la acción explícita; al terminar, la propuesta se aplica una sola vez como borrador privado y abre Contenido. El docente revisa consigna, preguntas y rúbrica en el mismo editor, pasa por Revisión y confirma la publicación. Si cambia el alcance o la idea, hace falta generar una propuesta actualizada. Las claves y los puntos se conservan privados.

Ambos caminos comparten jerarquía, editor de consignas y revisión final. Materiales/comentario y rúbrica se despliegan cuando se necesitan; los errores conducen al campo correspondiente. La ficha de actividad separa «Qué tenés que hacer», contexto, materiales y plazo, y muestra las entregas por intento. Antes de abrir Revisión, el editor identifica la primera pregunta inválida y la abre para corregirla. El modo IA agrega selección de fuentes y progreso del trabajo. La asignación requiere confirmación docente. [Regresión del editor](../../work-log/2026-11-17-root-classroom-audit-fixes.md).

En Alcance, «Guardar borrador» y la acción para continuar quedan después de la selección de temas y del resto de los campos. Al desplazarse, toda la altura de la pantalla queda disponible para seleccionar los temas.

Al pasar a Revisión, el editor comprueba la consigna, los puntos y, en preguntas de selección, las opciones, claves y regla de puntuación. Si hay un error abre la primera pregunta afectada e indica qué corregir. Se aplica también al editar una propuesta de IA.

## Contrato y compatibilidad

El transporte del aula usa POST /classrooms/:id/activities con revisión y operación create/save/publish/withdraw/metadata/deadline/gradingMode. La UI envía `unitIds`, `topicIds`, `objective`, `teacherComment` y `evaluationRubric` además del contenido, archivos, materiales, preguntas y plazo. El servicio valida forma/revisión/permisos; el proxy no los sustituye.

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
- **En el editor.** La pestaña «Corrección» tiene el selector ([`GradingModeChoice`](../../../apps/web/src/features/activity-authoring/drafting/GradingModeChoice.tsx)). Una actividad nueva arranca con rúbrica, como en la maqueta. El editor de rúbrica aparece sólo con rúbrica, y el borrador envía la rúbrica sólo en ese modo; cambiar de modo no borra la que estaba escrita hasta guardar. Con la actividad iniciada, «Guardar organización» manda el modo con su comando aparte, y con `gradingModeLocked` el selector queda deshabilitado. Con el contenido bloqueado y sin rúbrica, «Con rúbrica» no se ofrece.

## Verdadero o falso

Es un atajo del editor, no un tipo nuevo (AT-2). «Agregar verdadero o falso» crea una pregunta de selección simple con las opciones «Verdadero» (correcta) y «Falso». El docente puede cambiar cuál es la correcta, como en cualquier selección simple. La API y el estudiante la ven como una selección simple más.

Publicar una devolución sin nota es la parte 7a.2.

## Bloqueo y plazos

Antes de participar se puede editar/retirar según reglas. Tras el primer intento, se bloquean contenido y recursos; los cambios admitidos de título/organización o extensión de plazo no reconstruyen preguntas ni historia. La zona horaria es del aula; huecos DST se rechazan y ambigüedades requieren elección. No eliminar ni acortar una fecha ya bloqueada ni reclasificar recepciones históricas.

Fuentes: [editor](../../../apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx), [generación](../../../apps/web/src/features/activity-authoring/generation/GenerationSetup.tsx), [políticas](../../../apps/api/src/modules/activities/domain/activity-policy.ts). [Flujos comprobados](../../verification/flows.md).
