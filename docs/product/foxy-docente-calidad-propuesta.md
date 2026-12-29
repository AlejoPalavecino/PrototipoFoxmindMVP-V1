# Herramientas docentes de Foxy: auditoría y propuesta de calidad

**Estado:** propuesta del 28 de diciembre de 2026, pendiente de aprobación. El usuario aprobó ese mismo día el diseño de la maqueta (chat, ventanas y «Llevar al aula»); el resto de la propuesta sigue sin decidir. No autoriza implementar, gastar en IA ni desplegar. Continúa la [propuesta de herramientas del 2 de diciembre](foxy-estudio-herramientas-propuesta.md); las reglas vigentes siguen en la [especificación](../foxmind-v1-functional-spec.md) y en la [guía de Foxy](../engineering/ai/foxy.md).

La [maqueta navegable](../../design/foxy-herramientas/README.md) muestra las secciones 3.1 a 3.3 y las dos herramientas nuevas de la 3.6.

## 1. Qué se revisó

- El código de las ventanas, las instrucciones que recibe la IA, las fuentes, la conversión a actividad y el paso a Biblioteca, sobre `884df495` más los cambios sin commit de la comparación de modelos.
- La aplicación local con la cuenta docente sintética, en escritorio.
- Las tres creaciones ya guardadas en esa cuenta: dos planes y un quiz.

**Límites.** No se generó nada nuevo con IA. La rúbrica, el apunte y el chat se evaluaron por sus instrucciones, no por respuestas reales. No se revisó en celular.

## 2. Qué se encontró

### 2.1 Convertir en actividad

| # | Hallazgo | Evidencia |
|---|---|---|
| C1 | **El plan del docente se copia entero en la consigna del alumno.** Incluye «Cómo interviene el docente», la dificultad prevista y las respuestas esperadas. En el plan de Ecosistemas fueron 4.550 caracteres. | `FoxyActivityHandoffPanel.tsx:44`, visto en pantalla |
| C2 | El texto llega con los `###` a la vista, y el alumno lo vería así: la consigna se muestra como texto simple. | `ActivityPreview.tsx:46` |
| C3 | El objetivo queda vacío aunque el plan lo trae escrito. | `FoxyActivityHandoffPanel.tsx:43`, visto en pantalla |
| C4 | «Usar rúbrica en una actividad» abre un criterio en blanco y pide transcribir a mano la rúbrica que Foxy acaba de crear. FoxMind ya sabe leerla para dibujar la tabla. | `FoxyActivityHandoffPanel.tsx:48`, `teacher-planning-model.ts:8` |
| C5 | Las devoluciones por opción que Foxy escribe en el quiz se pierden al pasarlo a Actividades: sólo viajan el texto y cuál es la correcta. | `foxy-quiz.ts`, `foxyQuizActivityQuestions` |
| C6 | Todo pasa en un panel angosto: tres desplegables apilados en Biblioteca, un formulario largo y el bloque «Crear el borrador en varias aulas a la vez», que es el desplegable del navegador con su triángulo. | `FoxyActivityHandoffPanel.tsx:202`, `foxy-resource-multi-share.tsx:31`, `foxy-visual-publication-panel.tsx:29` |
| C7 | El contador de caracteres sale siempre en rojo de error, aunque esté dentro del límite, y el «%» del peso se superpone con el número. | `foxy.css:99`, visto en pantalla |
| C8 | La misma acción tiene dos nombres: «Convertir en actividad» en la tarjeta y «Preparar en Actividades» en el panel. | `foxy-resultado.tsx`, `FoxyResourceFooter.tsx` |

La prohibición del desplegable genérico no está escrita en `docs/design`. Conviene agregarla para que no vuelva a aparecer.

### 2.2 Calidad de las respuestas

| # | Hallazgo | Evidencia |
|---|---|---|
| R1 | **Foxy no sabe a quién le habla.** Recibe los nombres de unidades y temas, pero no la materia, el año ni el nombre del aula, que FoxMind ya tiene. | `foxy-prompt.ts`, `foxyMessages` |
| R2 | Recibe qué temas ya se dieron y cuáles siguen, pero ninguna instrucción le pide usarlo. | `foxy-prompt.ts:155` |
| R3 | La base es una frase en inglés, «You are a teacher assistant», seguida de reglas de formato y seguridad. No define rol pedagógico, contexto escolar argentino ni qué hace buena a una respuesta. | `foxy-prompt.ts:10` |
| R4 | El chat libre sólo suma una instrucción para hacer resúmenes. No hay guía para «¿cómo explico esto?», que es una de las dos sugerencias de la bienvenida. | `foxy-prompt.ts`, `teacherResources` |
| R5 | En plan y rúbrica, lo que se elige en la ventana llega como una frase dentro del pedido. No hay instrucciones propias para cada opción ni control del resultado: nadie comprueba que los minutos sumen ni que la rúbrica tenga los criterios pedidos. El quiz y el apunte sí tienen las dos cosas. | `foxy-tool-lines.ts`; sin usos en `apps/api` |
| R6 | **Los dos planes guardados piden materiales que Foxy no entrega:** una ficha impresa y tarjetas en uno; un set de tarjetas por pareja en el otro. El docente termina armando a mano lo que más tiempo lleva. | Planes de Ecosistemas y Mitosis |
| R7 | En un aula, Foxy sólo puede usar las fuentes elegidas y el plan. Si el aula no tiene materiales, la instrucción lo lleva a responder que falta información. No se probó con IA real. | `foxy-prompt.ts:10` |
| R8 | Si un apunte incumple la guía de redacción, se rechaza completo y el docente ve un error. El texto para pedir una corrección está escrito, pero la aplicación no lo usa. | `foxy-response.ts`, `writing-guide.ts:76` |

Lo que ya está bien: los planes traen objetivo observable, conocimientos previos, tiempos que cierran, una dificultad prevista correcta y un ajuste. El problema principal es que son genéricos y quedan a mitad de camino, no que estén mal.

### 2.3 Ventanas y fuentes

| # | Hallazgo |
|---|---|
| V1 | Las fuentes no se eligen en la herramienta. El pie sólo dice «0 fuentes», sin nombres ni forma de cambiarlo; hay que cerrar, ir a «Fuentes» y volver. |
| V2 | El contexto general dice «tu biblioteca», pero en ese contexto Foxy sólo lee los archivos adjuntos. Promete algo que no hace. |
| V3 | Faltan datos que Actividades ya pide con «Crear con Foxy»: nivel del grupo, objetivo, dificultad y qué trabajaron en clase. |
| V4 | La duración sólo admite 40, 60 u 80 minutos. Actividades permite otra. |
| V5 | Todas las opciones de «Qué querés que traiga el plan» vienen marcadas y sus nombres son vagos: «Dinámica» no dice qué agrega. |
| V6 | Las cuatro ventanas son el mismo formulario blanco con cajas iguales. Nada muestra qué se va a obtener. |
| V7 | «Crear una actividad» pide el aula y manda a otra pantalla, donde se empieza de cero. |
| V8 | «Retomá» muestra creaciones de otras aulas: con Fotografía elegida aparecen Mitosis y Ecosistemas. |

Las ventanas actuales siguen la maqueta aprobada en diciembre. Mejorarlas es una ronda nueva de diseño, no una corrección.

## 3. Propuesta

### 3.1 Ventana de herramienta nueva

Una ventana ancha con dos columnas:

- **Izquierda, el pedido,** en tres bloques a la vista: *Qué y para quién* (temas, nivel del grupo, qué ya vieron), *En qué se basa Foxy* (fuentes) y *Cómo lo querés* (las opciones propias).
- **Derecha, «Así va a quedar»:** una miniatura del resultado que cambia con cada elección, dibujada por FoxMind y sin gastar IA. El plan muestra la barra de tiempos y sus momentos; la rúbrica, la grilla vacía con sus niveles y criterios; el quiz, las tarjetas por tipo; el apunte, la hoja con sus secciones.

Cada herramienta usa su color e ícono en la cabecera y en la miniatura. Las opciones van en grillas del mismo tamaño, sin desplegables ni líneas de corte. En celular la miniatura pasa arriba, reducida.

| Herramienta | Qué se agrega a lo que ya pide |
|---|---|
| Planificar una clase | Duración libre. Momento del tema: presentar, practicar, repasar o cerrar. Recursos del aula: pizarrón, proyector, celulares, fotocopias. «Qué querés que traiga» pasa a cosas concretas: ficha para el alumno, preguntas para la puesta en común, ticket de salida, adaptación para quien se traba. |
| Crear un quiz | Dificultad. Para qué se usa: diagnóstico, repaso o evaluación. Confusiones típicas que querés detectar. |
| Pensar una rúbrica | La consigna o actividad que se va a evaluar, elegida del aula o pegada. Con tres niveles, los nombres que ya usa la corrección: Logrado, En proceso e Inicial. |
| Preparar un apunte | Extensión, profundidad y si lleva preguntas para comprobar. |
| Crear una actividad | Se completa en la misma ventana y llega a Actividades con el aula, los temas, las fuentes y la idea ya cargados. |

### 3.2 Fuentes a la vista

- **Antes de crear:** tarjetas con el nombre de cada material de los temas elegidos, ya marcadas, y un lugar para sumar un archivo. El docente ve y cambia ahí mismo en qué se apoya Foxy.
- **Criterio explícito,** con dos opciones: *Sólo mis fuentes* o *Mis fuentes y lo que sabe Foxy* (decisión 1).
- **Después de crear:** cada parte marca de qué fuente salió, y lo que aportó Foxy por su cuenta queda señalado.
- Corregir el texto «tu biblioteca» del contexto general.

### 3.3 «Llevar al aula»

Una sola acción, con el mismo nombre en todos lados, reemplaza a «Convertir», «Preparar» y «Llevar a Biblioteca». Abre una ventana ancha de tres pasos:

1. **Qué va a ser:** dos tarjetas iguales, *Actividad para entregar* o *Material de estudio*.
2. **En qué aulas:** tarjetas con la portada de cada aula, para elegir una o varias. No hay un camino aparte para «varias aulas». La unidad y el tema se proponen por coincidencia con el plan y se ajustan con botones.
3. **Así lo ven tus alumnos:** la vista previa real, editable, con objetivo y criterios completos.

**Ajuste aprobado por el usuario el 2026-12-28, sólo como diseño:** la maqueta reordena estos pasos. Ahora son qué llevás, aulas y fecha, y la consigna, con la vista del alumno al lado. Rige el [README de la maqueta](../../design/foxy-herramientas/README.md).

Qué viaja en cada caso:

| Creación | Como actividad | Como material |
|---|---|---|
| Plan de clase | Foxy escribe la consigna **para el alumno** a partir del plan, con el generador de Actividades. Usa saldo y lo avisa. Las notas del docente no viajan. | Avisa que es una guía docente y propone llevar la ficha del alumno. |
| Rúbrica | Los criterios y pesos llegan cargados (decisión 3). | Igual que hoy. |
| Quiz | Igual que hoy. Conservar las devoluciones por opción exige ampliar el contrato de Actividades. | No corresponde, como hoy. |
| Apunte o respuesta del chat | Foxy propone una consigna basada en el texto. | Igual que hoy, en PDF. |

### 3.4 Instrucciones nuevas para la IA

Una versión nueva, `foxy-chat-v10`, que conserva las anteriores para los pedidos ya guardados. Tiene cuatro capas:

1. **Rol y criterio,** en español.
2. **Contexto del aula:** materia, año, tema, qué se dio, qué sigue y nivel del grupo.
3. **Reglas de cada herramienta** y de cada opción elegida.
4. **Revisión antes de entregar.**

Borrador de la capa 1:

> Sos Foxy, colega de docentes de escuela en Argentina. Quien te escribe conoce a su grupo mejor que vos: tu trabajo es ahorrarle preparación, no explicarle cómo enseñar. Entregá cosas que se puedan usar mañana: consignas escritas, ejemplos resueltos, preguntas textuales con la respuesta esperada. No describas un material que haga falta: escribilo. Usá la materia, el año y lo que el grupo ya vio para elegir vocabulario, ejemplos y dificultad. Si falta un dato que cambia la propuesta, elegí un supuesto razonable y decilo en una línea.

Borrador para el plan:

> Cada momento dice qué hace el grupo, qué dice o pregunta el docente, textual, y cuántos minutos lleva. Los minutos suman exactamente la duración pedida. Todo material nombrado aparece completo al final, listo para copiar. Prevé el error más probable de este tema en este año, con la pregunta que lo detecta y qué hacer si aparece. No uses «se fomentará» ni «se trabajará sobre»: decí la acción.

Borrador para el chat:

> Respondé primero lo que preguntó. Si pide cómo explicar algo, dale una explicación que pueda decir en voz alta, un ejemplo del año que enseña y la confusión que suele aparecer. Si conviene convertirlo en un material, ofrecé una sola herramienta al final.

Además:

- **Plan y rúbrica con estructura propia,** como ya tienen el quiz y el apunte, para que FoxMind compruebe minutos, criterios y pesos.
- **Una corrección automática** cuando el resultado no cumple (decisión 4).
- **Siguiente paso:** cada resultado ofrece dos o tres ajustes de un toque, como «Más corto», «Más fácil» o «Sumá una ficha». Cada uno consume saldo.

### 3.5 Cómo se comprueba que mejoró

Se arman 12 casos sintéticos, dos por herramienta y dos de chat, y se comparan la versión actual y la nueva a ciegas, como en los [pilotos pedagógicos](../verification/pedagogical-pilots.md). Se puntúa: se usa sin retoques, está ajustado al año, respeta lo elegido, respeta las fuentes, y no menciona nada que no entregue. La herramienta de comparación de modelos que está en curso sirve de base. Necesita IA real, con un tope en dólares que fija el usuario.

### 3.6 Herramientas nuevas

| Herramienta | Qué problema resuelve | Recomendación |
|---|---|---|
| **Materiales para la clase** | Ficha del alumno, tarjetas para recortar y ticket de salida, listos para imprimir. Resuelve R6. Sale sola o desde un plan. | Primera |
| **Adaptar un material** | Toma un apunte o actividad y arma versiones: más guiada, estándar y con desafío. | Segunda |
| Secuencia de clases | Reparte una unidad en varias clases encadenadas y las suma a la agenda. | Después |
| Reforzar lo que costó | Propone una clase de repaso con los resultados ya corregidos del aula, sin nombres. | Idea: requiere definir qué datos usa |

Los esquemas para docentes ya existen y están apagados en la configuración. Encenderlos es una decisión aparte.

## 4. Decisiones pendientes

| # | Decisión | Recomendación |
|---|---|---|
| 1 | En un aula, ¿Foxy puede sumar lo que sabe además de las fuentes? Hoy no puede. | Sí, a elección del docente y siempre señalado. Por defecto, *Mis fuentes y lo que sabe Foxy*. |
| 2 | ¿Qué significa «anclar en el aula»? Hoy se crea un borrador privado y se asigna desde Actividades. | Una sola ventana con vista previa y dos salidas: *Guardar borrador* o *Asignar ahora*, con fecha. |
| 3 | ¿La rúbrica llega cargada? La especificación hoy excluye la conversión automática a criterios. | Sí, cargada para revisar antes de confirmar. |
| 4 | ¿Un intento automático de corrección? El 2 de diciembre se decidió rechazar el apunte que incumple la guía. | Sí, uno solo. Suma costo y espera únicamente cuando falla. |
| 5 | ¿Qué herramientas nuevas entran? | Materiales para la clase y Adaptar un material. |

## 5. Orden sugerido

| Etapa | Contenido | Depende de |
|---|---|---|
| 0 · hecha | Arreglos chicos sin IA: que la conversión no copie las notas del docente, completar el objetivo, el contador, el «%», el nombre único y «tu biblioteca». | Nada |
| 1 | Maqueta navegable de la ventana nueva, las fuentes y «Llevar al aula». | Decisiones 1, 2 y 3 |
| 2 | Instrucciones v10, contexto del aula, estructura de plan y rúbrica, y la comparación a ciegas. | Cerrar antes la comparación de modelos, que toca los mismos archivos; decisiones 1 y 4; tope de gasto |
| 3 | Ventanas y fuentes en la aplicación. | Maqueta aprobada |
| 4 | «Llevar al aula» en la aplicación. | Maqueta aprobada y decisiones 2 y 3 |
| 5 | Herramientas nuevas. | Etapas 2 a 4 y decisión 5 |

Las etapas 2 y 4 pueden cambiar contratos. Cada cambio de contrato iría en su propia parte, como en el rediseño.
