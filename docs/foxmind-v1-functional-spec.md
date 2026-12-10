# Especificación funcional vigente de FoxMind

Reglas vigentes en la revisión del 18 de noviembre de 2026. La [matriz por rol](product/features-by-role.md) resume quién puede hacer qué, las [guías por dominio](engineering/README.md) explican su implementación y el [estado de FoxMind](implementation-roadmap.md) reúne las verificaciones y decisiones pendientes.

## 1. Cuenta, identidad y permisos

Cada cuenta selecciona un rol global exclusivo durante el registro: docente o estudiante. No se cambia desde perfil. El docente crea aulas propias sin aprobación administrativa; el estudiante ingresa a aulas mediante código/invitación. Propiedad y membresía son condiciones adicionales al rol. No hay co-docencia o transferencia de titularidad en este alcance.

Correo verificado es necesario para usar aulas y capacidades privadas. Quitar botones no sustituye autorización en servidor. Un alumno no puede consultar intentos/notas de un compañero ni operaciones administrativas; el docente no administra aulas ajenas.

Registro y recuperación responden genéricamente sin revelar existencia de cuenta. Aceptar una solicitud de correo no demuestra entrega, inicia sesión o inscribe. Login verificado ordinario lleva a Inicio; una continuación explícita permitida conserva validación. La verificación del enlace requiere confirmación y ofrece Ir a Inicio.

Contraseñas 16–128 puntos de código Unicode; nombres 1–80 cada uno, sin caracteres de control ni de control bidireccional. Sesión: 30 minutos de inactividad y 12 horas absolutas. Verificación 1 hora, recuperación 15 minutos, enlaces de un uso y mínimo 60 segundos de reenvío con controles de abuso. Cambiar contraseña conserva/renueva la sesión actual sin extender su vida absoluta y revoca otras; recuperar revoca anteriores sin login automático.

Dominios de correo deben venir en minúsculas; conservar local part válido, incluidos entrecomillados/internacionales, sin normalización silenciosa o reglas de alias de proveedores. [OpenAPI y políticas](api/accounts-sessions.openapi.json).

Mi perfil permite editar nombres y seleccionar Foxy clásico, lector, explorador o creativo, o conservar/restaurar iniciales. Seleccionar muestra vista previa; Guardar cambios persiste nombres y avatar para la cuenta, visible en perfil y Mi cuenta. Disponible para docentes y estudiantes verificados. Correo es sólo lectura. Configuración permite contraseña y cierre de sesión. No se infieren avatar subido, cambio de email, eliminación de cuenta, preferencias nuevas o cambio de rol.

## 2. Navegación y experiencia por rol

La navegación privada muestra una barra lateral plegable por encima de 1000 px y un menú compacto en anchos menores. El plegado se guarda en el navegador; los accesos rápidos a aulas sólo se muestran al expandir. Ambos roles tienen Inicio, Mis aulas, Agenda, Notificaciones, búsqueda y acceso directo a Mi perfil. Foxy AI es el espacio privado docente y Mi estudio, el del estudiante. Los contadores de las colecciones reflejan sus recursos autorizados.

El estudiante dispone además de Carpetas de estudio: espacios privados propios con plan, materiales, Foxy estudiantil, prácticas y repasos. No concede acceso al espacio Foxy del docente.

Docente dentro del aula: Plan, Muro, Biblioteca, Actividades, Progreso, Estudiantes, Historial, Ajustes. Estudiante: Plan, Muro, Biblioteca, Actividades, Mi progreso, Compañeros.

Inicio saluda por nombre y fecha local y ofrece acciones por rol. El docente ve entregas agrupadas por actividad con acceso al intento y consultas. El estudiante ve sus pendientes ordenados por cierre, sin la cantidad de archivos del borrador, las devoluciones publicadas nuevas y dónde dejó su estudio en Mi estudio: cuántas preguntas practicó, nunca cuántas acertó, y el tema que le sugiere Foxy. Los borradores se consultan dentro de las aulas. La búsqueda y los destinos de notificaciones se autorizan en servidor. La bandeja filtra por origen y estado de lectura, con conteos globales de la cuenta, marcado reversible y opción de marcar todas como leídas. [UX/UI vigente](design/README.md) · [Reglas de la bandeja](engineering/home/README.md#bandeja-unificada).

El semáforo de Inicio docente reúne prioridades altas, medias y bajas por inscripción actual en aulas activas propias. El filtro aplica tanto al total por nivel como al listado. Una inscripción sin evidencia suficiente se consulta desde Estudiantes. Dentro del aula, Estudiantes une el plantel con el semáforo, el promedio publicado y las entregas a término en una tabla; la ficha de cada estudiante es una página con su propia dirección. Desde la ficha el docente pide la lectura de Foxy con su saldo de IA. En ambos accesos la ficha muestra las métricas y observaciones disponibles en esa aula, con consulta explícita de la producción que las respalda. El docente puede pedir un análisis de escritura con su cuota de IA y consultar los intentos citados. La ficha también presenta el texto que el estudiante haya confirmado compartir desde una carpeta vinculada. Si el estudiante comparte su estudio (D5), la ficha muestra el estado de sus temas. Un tema que le sigue costando sube el color un nivel como máximo y nunca lo lleva a alto por sí solo. Progreso del aula muestra los temas que le cuestan al grupo cuando comparten tres estudiantes o más. Los chats, respuestas y archivos privados siguen en Mi Estudio. [Política de privacidad](product/politica-de-privacidad.md). [Reglas de acompañamiento](product/acompanamiento-docente-propuesta.md).

Seguimiento docente permite ordenar Entregas por recepción y Consultas por última actividad, en ambas direcciones y con elección independiente para todo el listado paginado. Tus aulas reúne una muestra de aulas activas y enlaza al catálogo. Crear actividad abre un selector paginado de aulas activas propias y requiere confirmar el destino, incluso cuando hay una sola preseleccionada. [Reglas y recuperación](engineering/home/README.md#inicio-docente-orden-y-selección-de-aulas).

Ambos roles comparten la presentación de la mini agenda del día local, con horarios, duración, color y acceso a Agenda. La lectura diaria incluye eventos del día aunque su horario ya haya pasado. En móvil, las próximas entregas estudiantiles ubican el plazo debajo del título. [Guía de Inicio](engineering/home/README.md)

## 3. Aulas, borradores e ingreso

Crear aula tiene cuatro pasos:
1. Datos del aula: nombre, materia, división, ciclo lectivo, zona y portada predefinida.
2. Subir el documento del plan, esperar aprobación y elegir IA o manual; subir archivo no inicia IA.
3. Revisar/editar unidades y temas.
4. Revisión editable y Confirmar y crear aula.

Al confirmar se publica y se abre el aula en Ajustes, con su código para invitar. El riel deja ir a un paso ya alcanzado; saltar hacia adelante exige que los pasos intermedios sigan siendo válidos. Guardar borrador conserva una creación privada recuperable, sin crear aula visible a alumnos. El auxiliar manual de texto prepara estructura editable; no es una llamada al proveedor.

Aulas y Carpetas de estudio comparten presentación de cuatro pasos, selector de portadas y estados de colección. Conservan sus campos y reglas independientes. Hasta el corte de Mi estudio, sólo el asistente de aula usa el diseño nuevo. El plan se edita en tarjetas visibles de unidades y temas y la revisión presenta el resumen antes de confirmar. La extracción IA muestra la espera y presenta un único editor de propuesta antes de aplicarla. [Asistentes vigentes](design/README.md#crear-y-entrar)

Mis aulas docente separa Activas, Archivadas y Borradores con contador. Cada borrador sin publicar aparece en Borradores, incluso sin nombre. Permite continuar o eliminar con confirmación de pérdida de datos. Sólo el dueño puede eliminar; una revisión desactualizada o un borrador ya publicado impide la operación. La baja lógica retira el acceso y conserva referencias internas, sin restauración disponible. Las invitaciones permanecen separadas. Al confirmar creación, pasa a Activas.

El asistente exige un documento aprobado PDF, DOC, DOCX, PPT o PPTX de hasta 20 MB en ambos métodos y al menos una unidad con un tema. La API conserva la compatibilidad con currículos manuales completos sin archivo. Materia/división son texto libre; ciclo lectivo es año académico. Portada es predefinida, sin subida de imagen. La zona del aula queda fija tras crear.

Código: Ver aula presenta el destino y Confirmar inscripción incorpora/abre. Los nuevos códigos tienen seis dígitos, incluidos ceros iniciales, y siguen vigentes hasta regeneración. Se aceptan códigos anteriores hasta que el docente los regenere; una reserva fallida conserva el vigente. La revocación no permite reutilización histórica. Un error conserva formulario con respuesta genérica. La invitación vence a los siete días y la cuenta destinataria verificada decide si acepta o rechaza. Rechazar conserva la decisión en el historial docente y retira la invitación pendiente y su aviso, sin crear ni reabrir una inscripción. El docente puede invitar hasta 50 destinatarios únicos por lote recuperable, con resultados individuales y reintento sin duplicar emisiones confirmadas. Entregar correo o abrir un enlace no confirma membresía. El docente consulta el código, lo regenera y gestiona las invitaciones desde Ajustes del aula. [Contrato, protección y límites](engineering/classrooms/README.md).

Salida voluntaria o remoción revoca acceso actual, conserva registros y requiere invitación nueva para reingresar. Código no readmite a quien salió/fue removido. El docente ve historia de exalumnos separada de alumnos actuales; reingreso no duplica obligaciones por períodos anteriores.

Archivar conserva datos y bloquea inscripciones/mutaciones académicas; mantiene consulta autorizada. El estudiante sale del aula desde el menú de la cabecera («Salir del aula») y puede confirmar la salida aún archivada. Reactivar no borra historia ni extiende plazos; readmitir exige invitación nueva. No hay eliminación permanente del aula.

## 4. Plan, materiales y conversaciones

Plan organiza unidades y temas, con acceso a sus recursos y actividades autorizados. El docente marca dado o pendiente y puede deshacer. El estudiante consulta. Estados internos PENDING/NEXT/TAUGHT no prometen botones o reestructuración del plan publicado que la UI actual no expone.

Biblioteca admite archivos aprobados y recursos escritos. Ambos tienen título, descripción opcional, organización por unidad o tema, uso y vínculos opcionales (`activityIds`) a actividades elegibles de la misma aula. El estudiante sólo ve vínculos a actividades publicadas. Los cambios de metadatos y vínculos comparten la revisión del aula. Además de su tema de origen, el docente puede relacionar un material con otros temas del plan, de cualquier unidad del aula (AU-5); ambos roles ven esos temas. Desde un tema del plan, el docente relaciona con él materiales y actividades que ya existen en el aula; el tema donde nace cada uno no cambia.

TEXT genera un DOCX validado y escaneado. Revisar título o cuerpo crea material y archivo nuevos. Una actividad con participación iniciada conserva su vínculo al material original y rechaza pedidos de quitar o agregar ese vínculo. Al enviar una selección de actividades, los vínculos elegibles pueden pasar a la nueva revisión. FILE conserva los bytes y admite edición de metadatos. [Reglas de Biblioteca](engineering/teaching/library.md).

La colección oculta versiones reemplazadas. Eliminar exige confirmación, ausencia de vínculos/compartición impeditivos y borrado confirmado de bytes para liberar espacio. El estudiante lee y descarga recursos disponibles; no administra materiales.

Muro: avisos docentes, consultas estudiantiles y respuestas autorizadas. Son conversaciones de aula, no mensajería privada. Autoría/moderación controlan editar/eliminar y conservación; archivo de aula restringe mutaciones. Avisos y consultas alimentan Inicio/notificaciones. El docente puede fijar una publicación (AU-7): una por aula, fijar otra desfija la anterior, borrarla la desfija y no genera aviso. Cada mensaje dice si lo escribió el docente; una respuesta puede contestar a otra del mismo hilo y nombra a su autor.

## 5. Archivos, límites y conservación

PDF, DOC, DOCX, PPT y PPTX admiten hasta 20 MB por archivo en planes, instrucciones, materiales y adjuntos de TP. Materiales y adjuntos de TP también admiten XLSX, JPG/JPEG, PNG y ZIP de hasta 50 MB por archivo. El TP admite hasta cinco adjuntos dentro del espacio disponible, sin un límite agregado adicional.

Los chats privados de Foxy docente y Carpetas de estudio admiten hasta seis PDF, DOC, DOCX, PPT o PPTX aprobados. El límite individual y el acumulado por conversación son de 20 MB. Sólo el dueño puede adjuntarlos o quitarlos. El estudiante puede optar por guardarlos además como material de la carpeta. Nuevo chat comienza sin adjuntos; cambiar el contexto de Foxy docente conserva sus adjuntos privados mediante vínculos al mismo archivo, sin duplicar bytes. Quitar un vínculo no elimina el archivo mientras otra conversación autorizada lo conserve. El docente puede abrir PDF o descargar Office mediante una ruta privada con permisos revalidados. Las reglas de archivos de aula y de TP se mantienen independientes.

Selección local, subida, aprobación y asociación son estados distintos. Publicar/entregar requiere validación estructural y escaneo limpio de los mismos bytes. Un archivo no listo/cuarentenado no puede descargarse o vincularse como aprobado.

PDF e imágenes pueden ofrecer vista previa del navegador. En Carpetas de estudio, abrir un DOCX aprobado muestra una vista previa de texto y descargar entrega el original. Los archivos sin visor se descargan. Ambas acciones requieren permiso actual. No hay bucket público, enlace presigned de usuario o claves de almacenamiento en cliente.

Cupo por aula es configurable y suma planes, materiales, borradores confirmados e historia de intentos. Cupo agotado bloquea cargas nuevas, no borra historia ni deniega consulta autorizada. La cifra productiva queda pendiente de presupuesto/hosting.

Sólo uploads incompletos abandonados pueden limpiarse tras 24 horas de inactividad. No expirar adjuntos de borradores confirmados o historia con ese mecanismo. Quitar del borrador no libera automáticamente bytes.

## 6. Actividades: autoría y compatibilidad

Tipos: TP, cuestionario y evaluación. Los dos últimos admiten desarrollo, selección simple y múltiple. Opciones: al menos dos; simple una correcta; múltiple al menos dos correctas y regla EXACT/PARTIAL admitida.

Manual tiene dos etapas: Preparar actividad → Revisar y asignar. El editor actual exige tipo, temas de una o más unidades de la misma aula, título, objetivo y consignas. «Cómo se corrige» es con rúbrica, con nota o sin nota (AT-12). Se elige al crear y se puede cambiar hasta la primera entrega. La rúbrica válida, con pesos enteros que suman 100 %, se exige sólo con rúbrica. Pide preguntas cuando corresponda. Permite comentario, materiales y plazo/configuración de entrega. Guardar borrador no asigna; Asignar al aula es explícito.

La generación con IA parte de una idea docente privada y del contexto temático elegido. La propuesta es editable y sólo crea un borrador privado al aplicarla. El docente revisa claves, puntajes y evidencia antes de asignar. La idea se conserva en la autoría docente y queda fuera de las vistas del estudiante.

La API conserva compatibilidad con topicId/topicIds, actividades anteriores sin objetivo/rúbrica y TP con consigna escrita o archivo aprobado. No endurecer esos contratos por documentar el editor actual. [Guía y fuentes](engineering/activities/authoring.md).

Antes de la primera participación, el contenido admite edición/retirada conforme a reglas. Después se bloquean consignas, preguntas y recursos; cambios admitidos de metadatos/plazos no reconstruyen contenido ni borran historia. Mantener material/archivo e identidades vinculadas.

## 7. Participación, recepción y plazos

El estudiante trabaja sobre su obligación e intento. TP permite comentario/adjuntos según consigna; cuestionario/evaluación respuestas por pregunta con autoguardado y confirmación visible. Ver consigna en TP abre instrucciones explícitamente y puede establecer contexto/intento; no asumir consulta sin efectos académicos sólo por el nombre de un botón.

Guardar o subir no entrega. Revisar entrega muestra respuestas/archivos; confirmar crea recepción y bloquea el intento. Preguntas vacías requieren advertencia de cantidad/cero puntos y confirmación de incompleta; cancelar conserva edición. Una actividad nunca entregada no se convierte en cero para promedios.

Recepción completa del servidor define plazo, no inicio de upload ni reloj de navegador. La primera confirmada fija a tiempo/tarde; los intentos posteriores conservan historia. Reentrega requiere habilitación docente, con plazo individual cuando corresponda.

Usar zona horaria del aula; huecos DST se rechazan y horas ambiguas requieren ocurrencia. Después del bloqueo no acortar/quitar plazo existente; extensión/permisividad no reescriben puntualidad previa. Actividad inicialmente sin fecha conserva esa condición según contrato.

Hay un único editor autorizado por intento. Transferir edición exige confirmación y rota capacidad/revisión sin crear otro intento; no traslada cambios locales no guardados. Consulta, propiedad de edición y entrega son capacidades distintas.

Las obligaciones se determinan por publicación/ingreso y reglas de elegibilidad, no por un polling que reclasifique desde el reloj actual. Reingreso conserva obligaciones y calificaciones; las actividades ya vencidas durante ausencia pueden requerir habilitación expresa para primera entrega.

## 8. Calificación, publicación y progreso

El docente corrige privadamente. Rúbrica orienta nota sugerida; Usar nota sugerida y editar nota final son decisiones independientes. Guardar no publica ni notifica. Publicar requiere confirmar la versión guardada y reemplaza la calificación efectiva, incluso si es menor.

El estudiante sólo ve resultados propios publicados, criterios/devolución autorizados y archivos entregados. No accede a propuestas IA, correcciones/auditoría privadas, claves de selección ni reglas privadas de puntuación. La proyección publicada sí conserva el cálculo y la rúbrica autorizados, incluidos suggestedGrade, finalGradeOverride y calculatedGrade; la UI no los presenta como una propuesta IA. Publicación y lectura revalidan estado y permisos.

Puntos disponibles positivos; cero ganado o nota final cero válidos. Entradas manuales admiten como máximo dos decimales. Conservar fracciones exactas y redondear half-up sólo al resultado/presentación final; no validar entradas redondeándolas. Notas numéricas0–10, sin umbral automático aprobado de aprobación/reprobación.

Una actividad sin nota (AT-12) se corrige con devolución escrita y sin nota: guardar rechaza nota, nota a mano y rúbrica, y publicar exige la devolución. El resultado publicado dice «Sin nota»; cuenta para el cumplimiento, pero no para promedios, «Para reforzar», lo que mejor sale ni la distribución de notas, y nunca como cero.

Rectificación publicada exige motivo y auditoría; no borra respuestas, recepción o historia. Reentrega publicada puede reemplazar la nota efectiva sin borrar anteriores.

Tres medidas independientes: cumplimiento de entregas, rendimiento y avance de temas. Promedio individual: igual peso de actividades con nota efectiva publicada. Promedio de clase: media de promedios individuales exactos de alumnos actuales con nota. Pendiente/privado/ausente se excluye, no es cero. No promediar cifras ya redondeadas ni mezclar intentos como actividades distintas. Sin denominador, informar ausencia. En Mi progreso, el estudiante ve los temas que mejor le salen y los que conviene reforzar, calculados sólo con sus notas publicadas; son una orientación, no un umbral de aprobación.

## 9. Asistencias con IA

Las familias son extracción de plan, generación de actividad, análisis individual, corrección asistida, Foxy docente y Estudio privado. Cada familia conserva sus reglas de privacidad, contexto y autorización.

El chat de Estudio ofrece explicación o ayuda gradual según el pedido. Las prácticas ejercitan aplicación y las devoluciones se apoyan en el intento entregado. En actividades, el borrador docente pide un desafío acorde al objetivo y al material, con criterios observables y revisión en el editor.

Análisis individual: métricas anónimas, orientación docente; no corrección de respuestas ni diagnóstico/predicción personal. Se genera sólo cuando el docente pide la lectura, con su saldo; la última lectura generada se sigue mostrando como desactualizada. Corrección asistida: entrega/archivos autorizados y rúbrica opcional; minimizar datos no garantiza texto libre anónimo. Propuesta privada, docente usa/edita/descarta y publica por separado; motor objetivo permanece determinista.

Foxy es privado del docente verificado, con contexto/fuentes explícitos. Conversación/recursos preparados no son material público. Texto/imagen/esquema necesitan destino, preparación, revisión y confirmación para Biblioteca. Un texto, una imagen o un esquema puede compartirse en varias aulas a la vez, con unidad y tema por aula y una revisión final que las lista todas antes de confirmar. Una actividad puede crearse como borrador privado en varias aulas, con la misma revisión final. Un texto compartido avisa en cuántas aulas está; editarlo no cambia lo compartido, y actualizarlo pide otra revisión por aula. Preparar un apunte ofrece apunte, material teórico por secciones, guía de lectura o ficha, con el formato FoxMind. «Crear una actividad» no se arma en Foxy: pide el aula, entre las no archivadas, y abre «Crear con Foxy» en Actividades de esa aula, donde rigen sus temas, objetivo y forma de corrección; «Volver a preparar» un trabajo práctico anterior hace lo mismo. «Hacer un quiz» queda en Foxy: un cuestionario revisable de opción única, selección múltiple, verdadero o falso, desarrollo con criterios o mixto, que combina los cuatro formatos en un mismo quiz; el texto del docente es opcional; los criterios de desarrollo quedan como guía de corrección privada del docente. Llevarlo al aula crea un borrador privado. Fallo/cuota/obsolescencia no debe duplicar publicación ni sustituir cambios docentes.

Los esquemas se exploran por concepto y por flecha, con la explicación de cada vínculo disponible dentro de FoxMind. Los lectores conservan una presentación legible para creaciones históricas. En Foxy AI, el docente puede revisar el título y texto del visual, descargar el archivo autorizado y preparar su publicación en Biblioteca. El material publicado conserva su versión. [Condiciones de las ilustraciones y los esquemas](engineering/ai/foxy.md#consultas-privadas).

La tarjeta Imágenes y esquemas permite iniciar un trabajo visual desde un chat nuevo. Un esquema puede ser mapa conceptual, árbol desplegable, proceso o ciclo, línea de tiempo, cuadro comparativo o causa y consecuencia; el docente lo elige o deja que Foxy elija. Conectar ideas, en Mi Estudio, ofrece el mismo catálogo. En ambos roles, un esquema de este catálogo se explora por caja, flecha o fila, se practica completando casilleros ocultos (se toca el casillero, en el dibujo o en la lista, y después la opción del banco; tocar uno lleno lo vacía y cada opción se usa tantas veces como casilleros la piden), se descarga como imagen y se ve en PDF en la hoja FoxMind (la figura numerada con su leyenda y, después, el texto del esquema), con «Imprimir» y «Descargar PDF»; el docente además lo presenta paso a paso en pantalla completa. El botón Generar guarda la conversación en el contexto elegido y encola el visual. Los turnos de texto activan el procesador al confirmarse y se despachan cuando hay capacidad global y por docente. [Reglas de Foxy](engineering/ai/foxy.md)

Cada creación lista se abre desde su tarjeta en el chat y desde Creaciones. En Foxy docente, la tarjeta muestra el resultado dentro del hilo, con «Ver en grande», las fuentes numeradas con su extracto, «Copiar» y «Otra versión». «Otra versión» repite el pedido con los temas y fuentes con que se creó y consume saldo; si esos temas ya no valen, abre la herramienta para elegirlos. Leer, ampliar o copiar no crea el recurso editable: se crea con «Editar y guardar» o al llevarlo a Actividades. El plan de clase se puede sumar a la agenda: Foxy pide la fecha y la hora, toma la duración del plan y crea una clase privada con el alta de Agenda; después se cambia en Agenda. Volver a preparar recupera la herramienta en su ventana, con lo elegido. Las herramientas de Foxy docente (apunte, plan, rúbrica y quiz) se abren en la ventana del chat común: temas del plan, o el tema escrito sin plan, y un texto opcional. El plan pide duración (40, 60 u 80 minutos), cómo trabaja el grupo y qué incluir; la rúbrica, qué se evalúa, 3 o 4 niveles de logro y de 3 a 5 criterios. Esos campos viajan en una línea al principio del pedido, sin cambiar el contrato del turno. Abrir, editar y descargar un recurso ya guardado no consume IA. Los textos editables ofrecen PDF y Word con la revisión guardada. El PDF en formato FoxMind usa la hoja del rediseño: franja con el color de la materia (el de la portada del aula, si lo preparado tiene contexto de aula, o el de la carpeta en Mi estudio, oscurecido hasta leerse sobre blanco; pino sin aula ni carpeta), «Hoja n de N», bloques que no se parten entre hojas y notas al margen junto al texto que las usa. «Ver el PDF» abre «Así queda el PDF»: muestra el mismo archivo que se imprime y se descarga, siempre de la versión guardada. El PDF del plan de clase y de la rúbrica también usa la hoja: el plan muestra la tabla de momentos y tiempos con el total, y cada momento lleva sus minutos junto al título; la rúbrica muestra una tabla de criterios y niveles. Si la rúbrica no se puede leer como tabla, conserva la plantilla anterior, igual que los demás recursos guardados en otros formatos. El Word de esos recursos no cambia. En Mi Estudio, Entender un tema genera una explicación con ejemplo y comprobación de comprensión. Practicar conserva los intentos privados. Preparar una evaluación reserva la corrección para el cierre del simulacro. Organizar mi repaso genera las actividades de cada sesión y el estudiante elige cuáles confirmar en Agenda. El plan de repaso y la práctica se pueden ver e imprimir en la hoja FoxMind, sólo en PDF. El plan lleva una fila por sesión con su casilla, cuándo, temas, actividad y minutos. La práctica lleva casillas para elegir, renglones para desarrollar y, en una hoja aparte, las respuestas que ya se conocen. [Estudio privado](engineering/study/README.md).

En Foxy docente, el Historial reúne Conversaciones y Creaciones con una búsqueda y filtros por contexto general o aula propia, tipo y estado, sobre el conjunto autorizado. Cada conversación se puede renombrar, con revisión, y borrar tras confirmar: deja de verse en el Historial con lo creado en ella, lo que ya se llevó a un aula sigue en su Biblioteca o en Actividades, y lo que estaba en preparación no se termina. Elegir aula prepara contexto sin IA antes del primer envío y cambiarlo inicia otra conversación. Las Creaciones son un catálogo privado con los resultados listos de todas las conversaciones (excluye avisos de información insuficiente), con apertura directa y «Volver a preparar». Cada creación muestra las aulas donde está, y el filtro por aula incluye lo compartido en ella desde otra conversación. Distingue contexto de origen y destinos efectivos: privado, preparación, borrador de actividad o publicado/asignado. Encontrar y abrir elementos comunes requiere hasta tres acciones de navegación; publicar conserva revisiones explícitas. Planificaciones y rúbricas son textos revisables, sin modificación automática del Plan o conversión automática a criterios estructurados.

Foxy docente usa la barra del chat común, con Herramientas, Historial y Nueva conversación, y elige las fuentes desde el redactor, en el panel «Fuentes de Foxy». El espacio de estudio conserva su barra compacta de contexto, historial, herramientas, creaciones, biblioteca y Nuevo chat. Abrir esos paneles conserva el borrador. En un aula propia, el docente puede usar el aula completa o acotar temas y fuentes, hasta 20 fuentes y 6 documentos por pedido, contando los archivos privados de la conversación. Esos archivos se suman en cualquier contexto y, en contexto general, son las únicas fuentes. El servidor guarda la revisión y el conjunto autorizado para cada generación. Si excede las cuotas, solicita una selección menor. El mensaje saliente se muestra de inmediato; la bienvenida se retira y el historial conserva la posición de lectura. El chat acompaña mensajes y cambios de tamaño sólo si se estaba al final; permite volver explícitamente a mensajes nuevos. La carga distingue envío, cola y procesamiento. Detener registra la cancelación por dueño y descarta las respuestas tardías. El estado respeta movimiento reducido. Error estudiantil conserva la entrada; envío docente incierto conserva la solicitud para reintento explícito sin duplicación. En Foxy docente, una consulta general sin adjuntos puede mostrar texto progresivo de Gemini mientras se procesa. La vista parcial es privada y transitoria: el turno definitivo se valida antes de guardarse y publicar un recurso sigue siendo una acción separada. Las fuentes de cada respuesta muestran, cuando Foxy lo citó, el fragmento exacto que usó, con la advertencia de quitar el material y volver a preguntar si no coincide. El fragmento de una fuente de texto se muestra sólo si aparece en lo que Foxy leyó; el de una página de PDF, tal como Foxy lo citó. Una fuente que dejó de estar disponible no muestra su fragmento.

El backend controla la cuota mensual por cuenta, de USD 3 para estudiantes y USD 5 para docentes. Ambos roles pueden generar imágenes y esquemas dentro de su espacio privado. La cabecera permite consultar el saldo propio, reservas vigentes, consumo por herramienta y fecha de renovación. El mes se renueva a medianoche de Buenos Aires. La cuenta conserva su saldo ante consumo incierto sin confirmar al vencer la reserva de 24 horas. Tarifas, claves y conciliación quedan en backend. [Guía de contabilidad y operación](engineering/ai/README.md) y [contrato de corrección](../odd/tasks/grading-ai-issue-2.md).

## 10. Agenda

Carpetas de estudio puede proponer y, tras revisión explícita, crear sesiones personales de repaso con avisos privados configurables. La propuesta indica coincidencias con ocurrencias propias de Agenda. El evento de repaso lleva a la carpeta y al examen exactos. Un evento modificado independientemente no se sobrescribe; archivo/eliminación de carpeta cancela avisos y conserva eventos confirmados. [Reglas de estudio](engineering/study/README.md).

Los eventos personales son privados y admiten tipo, fecha, horario o día completo, color, notas y repetición. Al crearlos o editarlos se puede dejar Sin aviso o elegir uno al momento o 5, 15, 30, 60 o 1440 minutos antes. En un evento de día completo se toma la medianoche en la zona indicada. El aviso aparece en Notificaciones y abre la ocurrencia autorizada. Los eventos personales no asignan actividades ni cambian plazos o notas de aula.

Mes, Semana y Día conservan la fecha al cambiar de vista. Al elegir un día, Agenda muestra sus eventos en el panel lateral de escritorio o en un panel inferior en pantallas angostas. Crear desde ese panel usa la fecha elegida. [Diseño y límites](engineering/agenda/README.md)

Series diarias/semanales/mensuales con final y máximo 53 ocurrencias. La mensual conserva día original y omite meses sin ese día. Editar serie explicita alcance, incluidas fechas pasadas. Eliminar permite ocurrencia o serie; el modelo conserva excepciones. La evidencia actual ensayó repetición semanal y borrado de serie, no todas las variantes de calendario.

## 11. Validación y límites transversales

| Campo | Máximo |
|---|---|
| Nombre/apellido |80cada uno |
| Aula/materia/unidad/tema |120cada uno |
| División |60 |
| Título actividad/material |200 |
| Objetivo del editor manual |1400 |
| Comentario docente, feedback, cuerpo Muro/respuesta |5000 |
| Desarrollo de respuesta |20000 |

Rechazar errores, texto vacío requerido y exceso sin truncamiento silencioso. Los límites por contrato pueden ser más específicos que esta tabla; consultar validadores del dominio. No normalizar datos privados por una regla visual.

Carga, vacío, permisos, conflictos y errores tienen feedback y recuperación adecuados. Comprobar responsive, etiquetas, foco/teclado, contraste y movimiento según pantalla; no afirmar accesibilidad universal a partir de capturas.

## 12. Frontera vigente

Sin administración institucional, pagos, ranking, certificados, Google login, tutores estudiantiles generales fuera del contexto privado de Carpetas de estudio, cambio de rol/email o personalización fuera del catálogo de avatares aprobado. Rúbrica por criterios no autoriza ponderaciones globales por tipo de actividad o umbrales de aprobación.

Carpetas de estudio admite una estructura revisada con documento aprobado o una copia editable del plan de un aula vinculada. Cambiar el vínculo conserva el plan, los materiales propios y el historial. La biblioteca combina materiales privados con referencias vivas de una única aula autorizada, incluida la consulta de un aula archivada mientras la pertenencia siga vigente. Conversaciones, creaciones y prácticas permanecen privadas. La devolución es orientativa y usa evidencia de la propia carpeta. Revocar una fuente impide usarla en nuevas respuestas, incluso mediante historia derivada; conserva creaciones previas con aviso. No publica resultados académicos. [Contrato funcional aprobado](product/study-folders-proposal.md), [guía](engineering/study/README.md) y [evidencia con límites](verification/study-folders.json).

Crear carpeta sigue cuatro pasos con datos propios de Estudio y la misma estructura visual que Crear aula. Se eligen nombre, materia, año y portada; en El programa se elige un aula opcional y su plan o se carga un documento aprobado. Después se editan unidades y temas y se confirma la revisión. La copia del plan de un aula permite continuar sin otro archivo. Al elegir la ruta documental, el asistente requiere un archivo aprobado. Confirmar activa una carpeta privada. Guardar y salir conserva el paso y permite retomarla desde «Carpetas a medio crear». Las carpetas anteriores sin materia o paso explícito siguen siendo compatibles. Renombrar una conversación propia conserva su contenido y requiere revisión e idempotencia.

Mi estudio ordena la colección en secciones, sin pestañas. Arriba van las carpetas activas: cada tarjeta muestra la portada, la materia (con «de tu aula» si está vinculada), el nombre, los temas practicados, «Compartida con tu docente» o «Sólo vos» y la última actividad («Hoy», «Ayer», «Hace 5 días»). La grilla termina con «Crear carpeta». Siguen «Carpetas a medio crear», con el paso donde quedó cada borrador y cuándo se guardó, «Retomar» y eliminar con confirmación; «Aulas que todavía no estudiás acá», con las aulas vigentes sin una carpeta activa ni a medio crear, su materia y la cantidad de temas del plan; y las carpetas archivadas, plegadas al final. La búsqueda por nombre o materia recorre todas las secciones y despliega las archivadas. «Estudiar esta aula» muestra el plan del aula en una vista previa de sólo lectura; la carpeta se crea recién al confirmar, con el asistente y el aula ya elegida. «Seguí donde dejaste» vive en Inicio, no en la colección.

Las propuestas de apunte, esquema, práctica y simulacro pueden quedar asociadas a una conversación propia. Al recargar, el chat recupera la indicación real, el estado confirmado y el recurso exacto creado. Cancelar conserva la solicitud sin aplicar respuestas tardías; un reintento terminal usa una identidad nueva y una entrega incierta reutiliza la identidad original. Las tarjetas no exponen claves de corrección ni inventan respuestas o etapas de procesamiento. La extracción del plan conserva su flujo de creación de carpeta.

Quitar material, eliminar carpeta y agregar repasos a Agenda requieren confirmación en un diálogo de FoxMind. Cancelar o pulsar Escape conserva el estado anterior. Eliminar una carpeta cancela sus avisos futuros y conserva las sesiones ya incorporadas a Agenda. [Guía de Estudio](engineering/study/README.md)

El hosting, el presupuesto global y el cupo productivo de almacenamiento siguen pendientes. El piloto con participantes está preparado para coordinar la medición de aprendizaje, utilidad y tiempo docente. Los ensayos técnicos y las lecturas de muestras respaldan recorridos concretos. [Guion del piloto](verification/piloto-con-participantes.md) · [Evidencia del arnés](work-log/2026-11-17-root-cierre-arnes.md).

La [matriz de flujos](verification/flows.md) explicita PASS, alcance limitado y no ensayado. No es una certificación de seguridad/rendimiento o cobertura exhaustiva de todas las combinaciones.
