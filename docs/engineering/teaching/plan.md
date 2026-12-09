# Plan de estudio

El plan presenta unidades y temas, con materiales/actividades asociados al tema seleccionado. El estudiante consulta; el docente marca como dado y puede deshacer el avance.

El plan publicado proviene de la estructura revisada al crear el aula. La extracción IA propone unidades/temas, no publica ni reemplaza cambios sin confirmación. Cargar un documento no inicia por sí solo el análisis. El modo manual permite editar y revisar antes de confirmar.

Los estados PENDING, NEXT y TAUGHT pertenecen al modelo; el frontend actual prioriza Pendiente/Dado y el siguiente tema en Inicio. No inventar controles de reestructuración del plan publicado por la existencia de contratos anteriores. Zona horaria, contenido/historia y permisos del aula se conservan.

El avance de temas dados/total es una medida distinta del cumplimiento y del rendimiento. La consulta no crea obligaciones ni calificaciones.

La UI presenta el plan como recorrido (rediseño, 2026-12). Arriba, una tarjeta dice dónde va el grupo («Tu grupo va por» para el docente, «Ahora están viendo» para el estudiante) con el avance y «Ir a ese tema»; con todo dado, «Plan completo». El tema actual («Estamos acá») es el que quedó como siguiente (NEXT) o, si no hay, el primero sin dar; se calcula en el cliente. Las unidades se pliegan y cada tema se abre en su lugar con sus materiales (listos, sin borrar ni reemplazar, del tema o de su unidad sin tema) y sus actividades (las que nombran el tema). Al entrar se abre el tema actual, o el elegido desde afuera, como desde Inicio. Sólo el docente de un aula activa marca un tema como dado o pendiente, sube un archivo o crea una actividad para el tema; se hace un cambio a la vez. Al confirmar en el servidor se muestra el éxito, y «Deshacer avance» restaura el estado anterior (incluido NEXT). Si el avance se guardó y el aula no se pudo volver a leer, «Actualizar Plan» recupera sin reenviar. Elegir, abrir o plegar no escribe. El estudiante consulta y puede crear una carpeta de estudio del aula. El lector de un recurso se abre sobre el plan. El desplazamiento a un tema respeta la preferencia de movimiento reducido.

Fuentes: [recorrido](../../../apps/web/src/features/curriculum/plan/PlanRecorrido.tsx), [reglas](../../../apps/web/src/features/curriculum/plan/recorrido.ts), [avance](../../../apps/web/src/features/curriculum/plan/use-plan-progress.ts), [Plan](../../../apps/web/src/application/workflows/classroom-workspace/ClassroomPlan.tsx), [modelo](../data-model.md). [Evidencia actual](../../verification/flows.md).
