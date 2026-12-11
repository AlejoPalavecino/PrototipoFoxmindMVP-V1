# Progreso: tres medidas independientes

| Medida | Regla |
|---|---|
| Cumplimiento | Actividades publicadas y obligaciones persistidas; una primera entrega confirmada cuenta como entregada, no un borrador |
| Rendimiento | Notas efectivas publicadas; ausencia/privado/pendiente no equivale a cero |
| Avance del plan | Temas dados sobre temas totales; no cambia notas ni entregas |

A tiempo/tarde usa la primera recepción confirmada y su plazo aplicado; no el plazo actual o la última reentrega. Reabrir no borra el cumplimiento anterior.

El promedio individual pesa por igual actividades con calificación efectiva publicada. El promedio de clase es la media de los promedios individuales exactos de alumnos actuales con nota; no agrupar filas de notas ni promediar valores ya redondeados. Redondear sólo al presentar.

En una actividad sin nota (AT-12), la entrega cuenta para el cumplimiento como cualquier otra, y la devolución publicada aparece entre las devoluciones de Mi progreso con «Sin nota». No entra en el rendimiento, el promedio, «Para reforzar», lo que mejor sale ni la distribución de notas: no tiene nota efectiva y no se trata como cero.

Sin denominador aplicable se informa ausencia, no un porcentaje inventado. Un publicado0 es distinto de no tener nota.

El docente ve clase/alumnos actuales e historia preservada separada; el estudiante sólo su progreso. Reingreso no multiplica obligaciones por cada período de membresía. Lecturas no crean intentos, obligaciones o notas.

## Presentación y acompañamiento

Progreso docente muestra entregas recibidas, plan trabajado, barras por actividad, distribución de notas publicadas y recorridos individuales. El promedio del gráfico mantiene la regla de clase: media de promedios individuales exactos. La distribución cuenta las notas efectivas por actividad y estudiante; una nota cero participa del rango correspondiente.

Cada barra separa la última entrega confirmada en por revisar, revisión privada guardada o devolución publicada; los estudiantes sin entrega ocupan un cuarto estado. `review` contiene únicamente `attemptId` y `state` y sólo se incluye para el docente. Guardar una revisión no publica la nota. Una reentrega puede estar por revisar mientras el rendimiento conserva una nota efectiva anterior. El próximo acompañamiento abre el intento concreto; abrir una barra lleva a las entregas de esa actividad.

Ver recorrido abre un diálogo con entregas, promedio publicado y actividades del estudiante, incluyendo el estado de su última revisión y acceso directo a ella. Volver al progreso conserva el destino de entrada. La ficha desde Estudiantes sigue disponible como recorrido separado.

Mi progreso muestra el cumplimiento propio, promedio publicado, devoluciones y El camino de la clase. La acción Seguir con mis actividades abre Actividades; Ver devolución abre el intento que produjo la nota efectiva publicada mediante `publishedAttemptId`, incluso cuando existe una reentrega posterior sin publicar. Su identidad procede de la misma calificación publicada y autorizada que la nota; no del último intento privado. El progreso por unidad se consulta desde `units` y `topics`, independientemente de actividades retiradas o notas. Unidades sin temas indican ausencia de denominador y no presentan un porcentaje inventado. La proyección propia y la evidencia para análisis individual omiten el campo docente `review`, sin notas privadas ni datos de compañeros.

La orientación de Mi progreso prioriza una reentrega habilitada e indica la actividad por nombre. Si quedan entregas obligatorias y el aula admite cambios, identifica una que puede consultar. Cuando corresponde sólo consultar, sugiere usar una devolución publicada para elegir un ajuste que aplicar en la próxima actividad. El criterio se deriva de los registros que recibe el estudiante. El [análisis individual](../ai/student-analysis.md) es una vista orientativa para docentes.

«Para reforzar» y «Lo que mejor te sale» (AU-14) salen de `topics`, que sólo viaja en la proyección propia del estudiante (`scope: 'self'`); ni el docente ni la ficha la reciben. Cada actividad con nota efectiva publicada aporta su nota a cada tema con el que está relacionada (`activity_topics`, o el tema de origen de la actividad); una corrección guardada sin publicar no cuenta. Por tema se promedia con la misma regla exacta de rendimiento y se redondea half-up al presentar. «Lo que mejor te sale» lista los temas con promedio de 8 o más, de mayor a menor; «Para reforzar», los de menos de 6, de menor a mayor; los empates siguen el orden del plan y cada lista muestra hasta tres. Los cortes son orientativos: no definen aprobación ni se muestran como nota del tema.

La verificación de paridad actual se registra en [el trabajo de Progreso](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/blob/2ed07b6794cbe5b296ad3b65b7f8a91a4ce91d81/docs/work-log/2026-11-16-classroom-progress-exact.md); las pruebas de componentes no sustituyen la comparación visual del coordinador.

Fuentes: [servicio](../../../apps/api/src/bootstrap/academic-grading-composition.ts), [esquema](../../../prisma/schema.prisma). [Flujos actuales](../../verification/flows.md).

## Semáforo de acompañamiento docente

El listado reúne inscripciones vigentes de aulas activas propias. Aplica el filtro de aula antes de calcular los totales de prioridad y devuelve páginas de 20 inscripciones. La consulta del roster admite también estudiantes sin evidencia suficiente. Al abrir la ficha se revalidan docente, aula y alumno; al leer una producción se valida además el intento y su calificación efectiva publicada.

La prioridad usa obligaciones y recepciones confirmadas. Una pendiente genera prioridad media, dos pendientes o una con diez días de atraso generan alta. Dos entregas con vencimiento en la ventana de 30 días y ningún pendiente generan baja. En los demás casos la ficha explicita que falta evidencia. La fecha del aula gobierna días de atraso y ventana. Las calificaciones publicadas se presentan por separado, incluido el cero.

El estudio que el estudiante comparte (D5) es la única práctica privada que cambia el color (D5.1):
- `domain/shared-study-signal.ts` cuenta un tema que sigue en «Te está costando» en prácticas separadas por siete días o más;
- `supportPriority` sube un nivel como máximo: «sin evidencia» o baja pasan a media, media pasa a alta, y por sí solo nunca llega a alta;
- la entrada lleva `sharedStudySignal` y la ficha, `sharedStudy` con las carpetas y la evidencia de la señal.

El lector de Estudio (`readSharedStudy`, compuesto en bootstrap) sólo devuelve carpetas con permiso vigente: carpeta activa y vinculada, aula sin archivar y membresía abierta. Calcula el estado de cada tema en el momento, sin copiar la carpeta. Progreso del aula agrega `studyGroup` para el docente («Temas que le cuestan al grupo»), nulo con menos de tres estudiantes que comparten.

Las observaciones de una entrega reutilizan el comentario de su devolución y los puntajes publicados por criterio. La ficha identifica el criterio con puntaje máximo y, cuando hay diferencia entre criterios evaluados, el de menor puntaje relativo. Los textos de entregas prácticas y respuestas de desarrollo se leen al abrir la fuente. Los adjuntos y las prácticas privadas de Mi Estudio no forman parte de esa consulta. El análisis individual con IA existente conserva su acceso desde el aula. [Contrato del recorrido](../../product/acompanamiento-docente-propuesta.md).
