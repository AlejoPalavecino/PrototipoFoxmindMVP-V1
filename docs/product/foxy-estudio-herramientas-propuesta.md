# Herramientas de Foxy y Mi Estudio: propuesta

**Estado:** propuesta redactada el 2 de diciembre de 2026. Ese mismo día el usuario resolvió las decisiones D1 a D8 ([sección 10](#10-decisiones)), incluida la tipografía. D5.1, D5.2 y la edad mínima (D5.2a) también quedaron decididas. No quedan decisiones abiertas. Las decisiones fijan la dirección pero no autorizan implementación: cada fase necesita su propia autorización. Las reglas vigentes siguen en la [especificación](../foxmind-v1-functional-spec.md), la [guía de Foxy](../engineering/ai/foxy.md) y la [guía de Estudio](../engineering/study/README.md).

La propuesta ordena qué herramientas tiene cada rol, cómo se usan, cómo se ven sus resultados y cómo la carpeta acompaña el progreso del estudiante. También define un formato propio para los documentos que genera FoxMind.

## 1. Punto de partida

Buena parte de las piezas ya existe. La propuesta las ordena, completa lo que falta y les da una identidad común.

| Rol | Ya disponible en `main` | Falta o es parcial |
|---|---|---|
| Estudiante (carpeta) | Entender un tema, Practicar (temas, cantidad y dificultad), Crear ejercicios, Preparar una evaluación, Preparar un apunte, Conectar ideas (esquema explorable por concepto y flecha), Crear una imagen, Organizar mi repaso con Agenda. Dominio de 0 a 3 por tema calculado con prácticas finalizadas. | Pocos tipos de pregunta en el quiz. La devolución de desarrollo no clasifica el error. No hay una vista de progreso de la carpeta ni un circuito de recuperación de temas difíciles. Los esquemas tienen un solo tipo. |
| Docente (Foxy AI) | Preparar un apunte, Imágenes y esquemas, Crear una actividad (TP o quiz), Planificar una clase, Pensar una rúbrica. Llevar a Biblioteca con preparación y confirmación. PDF etiquetado y Word. | La publicación es de a un aula por vez. No hay material teórico extenso con estructura propia. El quiz generado admite opción única, verdadero o falso y mixto, pero no selección múltiple ni desarrollo, aunque el editor manual sí los admite. |
| Ambos | Nunito, PDF v2 y Word editable. | Los documentos todavía se leen como texto generado: falta un formato reconocible de FoxMind y una guía de redacción. |

## 2. Principios

1. **Las fuentes mandan.** Toda herramienta que explica o evalúa se apoya en los materiales de la carpeta o del aula y los cita. Si no alcanzan, lo dice en lugar de inventar.
2. **La IA escribe el contenido; FoxMind decide la forma.** La IA devuelve estructura (secciones, bloques, nodos, preguntas). FoxMind la valida y la compone con sus propios componentes. Así se logra un formato propio, seguro y accesible.
3. **Privado por defecto, compartir es explícito.** Lo que crea el docente es suyo hasta que lo lleva a un aula. Lo que hace el estudiante en su carpeta no lo ve nadie, salvo lo que elija compartir.
4. **Cada uso deja evidencia de aprendizaje.** Practicar, corregir y explorar alimentan el mapa de temas de la carpeta.
5. **Nada debe parecer «hecho con IA».** Sin saludos, relleno ni cierres genéricos. Ver [sección 6](#6-formato-foxmind-para-documentos).

## 3. Mapa de herramientas

Las herramientas se agrupan por lo que la persona quiere hacer, no por el tipo de archivo que sale.

### Estudiante, dentro de cada carpeta

| Intención | Herramienta | Estado | Qué cambia |
|---|---|---|---|
| Entender | Entender un tema | Existe | Agrega «Explicámelo de otra forma» (analogía, esquema o ejemplo resuelto) cuando la primera explicación no alcanzó. |
| Entender | Material de estudio (hoy Preparar un apunte) | Ampliar | Formatos: resumen, guía teórica, ficha de repaso y glosario. Sale con el formato FoxMind. |
| Entender | Esquemas interactivos (hoy Conectar ideas) | Ampliar | Catálogo de tipos y modo «Ponete a prueba». Ver [sección 5](#5-esquemas-interactivos). |
| Entender | Crear una imagen | Existe | Sin cambios. |
| Practicar | Practicar | Ampliar | Tipos de pregunta, corrección de desarrollo con diagnóstico e informe final. |
| Practicar | Crear ejercicios | Existe | Comparte configuración e informe con Practicar. |
| Practicar | Simulacro (hoy Preparar una evaluación) | Ampliar | Mismo motor que Practicar, con tiempo opcional y corrección al final. |
| Avanzar | Mapa de temas | Nueva | Estado de cada tema de la carpeta y qué hacer después. Ver [sección 7](#7-progreso-de-la-carpeta). |
| Avanzar | Qué me está costando | Nueva | Diagnóstico de errores recurrentes con un plan corto de recuperación. |
| Avanzar | Organizar mi repaso | Ampliar | Prioriza temas débiles y repasos espaciados antes del examen. |

### Docente, en Foxy AI

| Intención | Herramienta | Estado | Qué cambia |
|---|---|---|---|
| Preparar material | Material teórico (hoy Preparar un apunte) | Ampliar | Formatos: apunte, material teórico por secciones, guía de lectura y ficha. Sale con el formato FoxMind. |
| Preparar material | Esquemas interactivos | Ampliar | Mismo motor que el estudiante, con modo Presentar para proyectar en clase. |
| Preparar material | Imágenes | Existe | Sin cambios. |
| Evaluar | Crear una actividad | Ampliar | El quiz generado suma selección múltiple y desarrollo con criterios a la opción única, el verdadero o falso y el mixto que ya existen. Sigue creando un borrador privado. |
| Evaluar | Pensar una rúbrica | Existe | Puede adjuntarse a la actividad que se está creando. |
| Planificar | Planificar una clase | Existe | Puede incluir enlaces a materiales y esquemas ya creados. |
| Llevar al aula | Compartir en aulas | Ampliar | Disponible en toda creación. Una o varias aulas activas en un mismo paso. Ver [sección 8](#8-compartir-creaciones-en-las-aulas). |

## 4. Cómo se usa una herramienta

Todas siguen el mismo recorrido, para que aprender una sirva para todas:

1. **Elegir** la herramienta desde Herramientas, desde un tema del Mapa de temas o desde una sugerencia de Foxy.
2. **Configurar** en un panel corto: temas (chips del plan, con los débiles marcados), cantidad, dificultad, formato. La carpeta recuerda la última configuración.
3. **Generar.** El chat muestra la tarjeta con el estado (en cola, preparando, listo, falló) y el costo estimado de cuota.
4. **Usar** en una pantalla de foco: responder, explorar el esquema o leer y editar el material.
5. **Cerrar con un siguiente paso.** Cada resultado termina con dos o tres acciones concretas: repasar un tema, practicar lo fallado, agendar o compartir.

### 4.1 Práctica con corrección y diagnóstico (estudiante)

**Configurar.** Temas; cantidad (5, 10, 15 o 20); dificultad (inicial, intermedia, desafiante o adaptativa); tipos de pregunta (opción única, selección múltiple, verdadero o falso justificado, desarrollo corto, desarrollo extenso); modo (devolución al momento o corrección al final).

**Resolver.** Una pregunta por pantalla, barra de avance por tema, autoguardado y posibilidad de marcar «no estoy seguro». Esa marca distingue un acierto con duda de uno firme.

**Corregir.**
- Las preguntas cerradas las corrige FoxMind de forma determinista, como hoy.
- Las de desarrollo las corrige la IA con criterios que se generan junto con la pregunta y quedan ocultos hasta corregir. La devolución dice qué estuvo bien, qué faltó y qué tipo de error hubo. Los tipos son: concepto, procedimiento, lectura de la consigna, vocabulario o respuesta incompleta. Cita el pasaje de la fuente que lo resuelve y propone cómo encararlo la próxima vez.
- La devolución de desarrollo usa niveles (Logrado, Parcial, Para revisar) y no una nota. Así se mantiene que la carpeta no produce resultados académicos.

**Informe de la práctica.** Una pantalla y un documento con formato FoxMind: resultado por tema, errores agrupados por tipo, las preguntas falladas con su explicación y tres acciones: *Repasar este tema*, *Practicar sólo lo que fallé* y *Agendar un repaso*.

### 4.2 Material de estudio y material teórico (ambos roles)

**Configurar.** Temas, formato (resumen, guía teórica, ficha de repaso, glosario, guía de lectura), destinatario y profundidad, extensión aproximada y si incluye esquema o preguntas para comprobar.

**Resultado.** Se abre en el lector con el formato FoxMind. Se puede editar por bloques, descargar en PDF o Word y, en el docente, compartir en aulas. El estudiante puede pedir «Convertilo en práctica» para obtener preguntas sobre ese mismo material.

### 4.3 Esquemas (ambos roles)

**Configurar.** Temas, tipo de esquema (o «elegilo vos») y nivel de detalle.

**Resultado.** Esquema interactivo en el lector: tocar un nodo despliega su explicación, un ejemplo y la fuente. Tiene tres modos: Explorar, Ponete a prueba (oculta nodos para que el estudiante los complete) y Presentar (pantalla completa para proyectar). Se descarga como imagen o PDF y se puede insertar en un material.

### 4.4 Docente: crear y llevar al aula

Cualquier creación lista muestra **Compartir en aulas**. Una actividad se convierte en borrador privado del aula, como hoy. Un material o esquema va a la Biblioteca del aula elegida, en la unidad y el tema que el docente confirma.

## 5. Esquemas interactivos

### Decisión técnica recomendada

**La IA devuelve un esquema estructurado (JSON validado) y FoxMind lo dibuja con componentes propios en HTML y SVG.** Desde ahí se exporta la imagen o el PDF.

Se logra lo que buscás: el estudiante ve un esquema prolijo que por detrás es HTML y responde a clics. La diferencia es quién escribe ese HTML.

| Alternativa | A favor | En contra |
|---|---|---|
| **A. Estructura de la IA y dibujo de FoxMind (recomendada)** | Seguro: no se ejecuta código generado. Identidad visual siempre igual. Accesible con teclado y lector de pantalla. Editable nodo por nodo y versionable. Usa menos tokens. Extiende el esquema actual de conceptos y flechas. | Cada tipo de esquema nuevo requiere un componente. |
| B. HTML libre generado por la IA, aislado en un iframe con sandbox | Flexibilidad total de diseño. | Cada esquema se ve distinto y rompe la marca. Ejecutar HTML generado frente a alumnos es un riesgo de seguridad aunque esté aislado. No es editable ni accesible de forma confiable. Cuesta más tokens. |

### Catálogo inicial

| Tipo | Sirve para | Interacción |
|---|---|---|
| Mapa conceptual | Relaciones entre ideas (ya existe) | Nodo y flecha con explicación. |
| Árbol desplegable | Jerarquías: tema, subtemas y detalle | Se expande por niveles. |
| Proceso o ciclo | Pasos ordenados o circulares | Avanzar paso por paso. |
| Línea de tiempo | Hechos y períodos | Desplazamiento y detalle por hito. |
| Cuadro comparativo | Semejanzas y diferencias | Filas que se despliegan y resaltado por criterio. |
| Causa y consecuencia | Explicaciones causales | Seguir una cadena causal. |

Cada nodo tiene título corto, explicación, ejemplo opcional y referencia a la fuente. Los esquemas publicados en Biblioteca se ven interactivos también para el estudiante, que puede guardarlos en su carpeta vinculada.

## 6. Formato FoxMind para documentos

La idea es que un apunte de FoxMind se reconozca a la distancia, como un cuaderno de la expedición, y no como una respuesta de chat pegada en un PDF. Se apoya en la identidad Brújula vigente: lago, pino, sol, naranja de marca y Nunito.

### Estructura

- **Cabecera:** franja con el color de la materia y una línea de marca con el logo de FoxMind y el tipo y número de documento (por ejemplo, «Guía teórica · material 03»). Debajo: ruta en el plan (materia, unidad, tema), título con un subrayado naranja corto, bajada en la fuente de lectura y una fila de datos (preparado para, fecha, nivel, lectura). Al fondo, curvas de nivel suaves del color de la materia, que remiten a la expedición de Brújula y se desvanecen antes del texto.
- **Marca de agua:** el trazo del logo real de FoxMind, extraído del contorno de la ilustración y pasado a una sola tinta (lago) al 6 % de opacidad. Cae sobre el margen derecho y se repite una vez por alto de página. En PDF va fija en cada hoja. Los bloques y el esquema la tapan, así que nunca queda debajo de algo que haya que leer. Para producción conviene una versión vectorial de línea del logo hecha por diseño.
- **Ruta:** al inicio, de tres a cinco líneas que empiezan con «Al terminar vas a poder…», más el tiempo estimado de lectura.
- **Bloques con significado,** cada uno con su ícono y color de la app y sin emojis:
  - *Idea clave*
  - *Definición*
  - *Ejemplo*
  - *Ojo con esto*, para errores frecuentes
  - *Conexión* con otro tema
  - *Para comprobar*, con la respuesta al final o plegada en el lector
  - *Fuente*
- **Margen** (en PDF y lector ancho): glosario y notas breves junto al párrafo que las usa.
- **Esquemas insertos** dibujados por el mismo motor de la [sección 5](#5-esquemas-interactivos).
- **Cierre:** preguntas para comprobar y fuentes usadas, con cita del material exacto. Sin «En conclusión».
- **Pie:** zorro de FoxMind, tema y número de página.

El mismo esqueleto cambia de acento según el tipo: material de estudio, material teórico, informe de práctica, plan de clase o rúbrica.

### Guía de redacción

- Sin saludos, sin «¡Claro!», sin anunciar lo que se va a hacer ni resumir lo que se acaba de decir.
- Títulos que afirman algo («Por qué la célula necesita membrana») en vez de rótulos («Introducción»).
- Párrafos antes que viñetas. Las listas se usan para pasos o enumeraciones reales.
- Negrita sólo para el término que se define, como máximo uno por párrafo.
- Ejemplos situados en el contexto del curso y marcados como hipotéticos cuando lo son (ya rige en el perfil vigente).
- Nada de emojis, tríadas de adjetivos ni rayas encadenadas.

### Cómo se garantiza

La IA devuelve bloques tipados, no Markdown libre. FoxMind valida la estructura, pasa un control de frases de relleno y rechaza o pide corregir lo que no cumpla. Por último, compone el lector, el PDF etiquetado y el Word con la misma plantilla. Es el principio 2 aplicado a los documentos.

## 7. Progreso de la carpeta

### Mapa de temas

Una vista de la carpeta que muestra cada tema del plan con un estado en palabras:

| Estado | Cuándo |
|---|---|
| Sin practicar | No hay evidencia. |
| En camino | Hay aciertos parciales o poca evidencia. |
| Lo tenés | Rendimiento alto y reciente. |
| Para repasar | Lo tenías, pero pasó tiempo sin practicarlo. |
| Te está costando | Errores repetidos en varias prácticas. |

**Evidencia que usa.**
- Resultados de prácticas, ejercicios y simulacros, que hoy ya alimentan el dominio de 0 a 3.
- Niveles y tipos de error de las correcciones de desarrollo.
- Las marcas de «no estoy seguro».
- El tiempo desde la última práctica de cada tema.

Todo sale de la propia carpeta, sin comparar con otros estudiantes ni hacer diagnósticos personales.

### Qué me está costando

Un panel con hasta tres temas. Cada uno muestra el patrón en lenguaje simple (por ejemplo, «confundís mitosis y meiosis cuando la consigna pide comparar») y las preguntas que lo muestran.

Ofrece un circuito de recuperación:

1. Explicar de otra forma.
2. Practicar sólo ese punto.
3. Comprobar con preguntas nuevas.
4. Agendar un repaso espaciado.

Cuando el tema vuelve a «Lo tenés», el panel lo celebra brevemente y lo retira.

### Foxy en el chat

Al abrir la carpeta, Foxy puede sugerir por dónde seguir («La última vez te costó X. ¿Arrancamos por ahí?»). **Esto cambia una regla vigente:** hoy el chat menciona el desempeño sólo si el estudiante lo pregunta. Con D2 aprobada, Foxy puede sugerirlo por su cuenta. Siempre es una sugerencia que se puede ignorar y nunca aparece como nota. La especificación y la guía de Estudio se actualizan cuando se implemente F2.

## 8. Compartir creaciones en las aulas

- **Un solo botón, Compartir en aulas,** en toda creación del docente: material, esquema, imagen, plan de clase, rúbrica o actividad.
- **Varias aulas en un paso.** Se eligen las aulas activas propias y, en cada una, la unidad y el tema (sugeridos por coincidencia con el plan). Hay una opción para vincular la creación a una actividad. Una revisión final lista todo antes de confirmar. Cada aula conserva su propia publicación, revisión e historial, como hoy.
- **Destino según el tipo.** Los materiales y esquemas van a Biblioteca. Las actividades se convierten en borrador privado del aula y se asignan aparte.
- **Versiones.** Editar una creación ya compartida no cambia lo publicado. Foxy avisa «Esta creación está en 2 aulas» y ofrece actualizarlas con una nueva confirmación.
- **Creaciones** muestra en qué aulas está cada recurso y permite filtrar por aula.

## 9. Orden de implementación

Cada fase es un corte entregable con sus pruebas. El orden quedó aprobado (D8). La simulación de consumo (S0) no toca el producto y puede hacerse en paralelo con F0.

| Fase | Contenido | Por qué en este orden |
|---|---|---|
| S0 | Simulación de consumo de cuota por perfil de uso (D6). | Muestra si USD 3 alcanzan para un buen uso antes de sumar correcciones de desarrollo. |
| F0 | Formato FoxMind: bloques tipados, guía de redacción, lector, PDF y Word con la plantilla. El [prototipo](../../design/documentos-foxmind/index.html) es la referencia visual: Nunito y Literata, encabezado, marca de agua y esquema (D7). | Es la base de todo lo que se genera después. |
| F1 | Práctica: tipos de pregunta, corrección de desarrollo por niveles con diagnóstico e informe. | Es el mayor valor directo para el estudiante. |
| F2 | Mapa de temas, Qué me está costando, sugerencias de Foxy (D2), repaso priorizado y datos compartidos con el docente (D5). | Usa la evidencia que produce F1. |
| F3 | Compartir en varias aulas con revisión final (D3), material teórico docente y quiz docente con más tipos de pregunta. | Reutiliza la publicación existente. |
| F4 | Esquemas interactivos dibujados por FoxMind (D1): catálogo, modo de prueba, Presentar y exportación. | Es lo más grande. Conviene hacerlo con el formato y la evidencia ya listos. |

## 10. Decisiones

Resueltas por el usuario el 2 de diciembre de 2026.

| # | Decisión |
|---|---|
| D1 | Los esquemas los devuelve la IA como estructura (nodos, relaciones y explicaciones) y FoxMind los dibuja con sus propios componentes. No se muestra HTML generado por la IA. |
| D2 | Foxy puede sugerir temas débiles sin que el estudiante pregunte, como sugerencia que se puede ignorar y nunca como nota. |
| D3 | Se publica en varias aulas en un solo paso, con una revisión final que lista cada aula, unidad y tema. |
| D4 | La corrección de desarrollo en la carpeta usa niveles: Logrado, Parcial y Para revisar. |
| D5 | El docente puede ver las dificultades de estudio que el estudiante elija compartir, y esa información alimenta el semáforo. El estudiante decide si comparte al crear la carpeta o desde su configuración, con una explicación de para qué sirve. Ver [sección 11](#11-datos-de-estudio-compartidos-con-el-docente-d5). |
| D6 | La cuota mensual no cambia. Se simula cuánto consume un buen uso de Foxy y de las carpetas para orientar al estudiante (S0). |
| D7 | Cada documento usa dos familias: Nunito para títulos, etiquetas e interfaz, y **Literata** para el texto corrido (elegida por el usuario el 2 de diciembre de 2026, con el [prototipo](../../design/documentos-foxmind/index.html)). La composición incluye sangría de primera línea entre párrafos, rayas y comillas angulares, espacios de no separación entre número y unidad, y división silábica (con justificado en la hoja A4). Literata se alojará en FoxMind, como Nunito, bajo su licencia libre (OFL). |
| D8 | Orden: F0, F1, F2, F3 y F4. |

## 11. Datos de estudio compartidos con el docente (D5)

**Esto cambia una regla aprobada.** La [propuesta de acompañamiento](acompanamiento-docente-propuesta.md) establece que la práctica privada no influye en el semáforo. Con D5, lo que el estudiante comparta sí lo alimenta. La regla se reemplazó al implementar F2, el 3 de diciembre de 2026 ([acompañamiento docente](acompanamiento-docente-propuesta.md#estudio-compartido-d5-implementado-en-f2-el-3-de-diciembre)).

### Qué se comparte y con quién

- **Sólo carpetas vinculadas a un aula.** Lo ve únicamente el docente de esa aula, mientras la inscripción siga vigente.
- **Se comparte:**
  - el estado de cada tema del plan del aula (los cinco estados del Mapa de temas);
  - los tipos de error frecuentes por tema;
  - cuántas prácticas hizo y cuándo fue la última.
- **No se comparte nunca:**
  - chats;
  - respuestas escritas;
  - archivos y materiales propios;
  - imágenes ni creaciones.

### Cómo decide el estudiante

- **Al crear la carpeta**, si elige un aula, un paso le explica qué se comparte, con quién, para qué y qué queda privado. También podrá hacerlo después desde **Configuración de la carpeta**.
- **Por defecto no se comparte.** El estudiante tiene que activarlo.
- **La explicación cuenta el beneficio con hechos.** Tu docente puede reforzar en clase el tema que te cuesta, ajustar los tiempos o acercarte material. No usa presión ni promesas de nota.
- **No compartir no tiene consecuencias.** No cambia notas, acceso ni semáforo. Se le recuerda una sola vez, cuando aparece el primer tema en «Te está costando».
- **Retirar es inmediato.** El docente deja de verlo al instante. Lo que ya leyó no se puede borrar de su memoria, y la pantalla de consentimiento lo dice.

### Qué ve el docente

- **En la ficha del estudiante:** un bloque «Estudio compartido» con los temas en «Te está costando» o «Para repasar» y sus tipos de error, con la fecha de actualización y la indicación de que es práctica privada, no evaluación.
- **En Progreso del aula:** «Temas que le cuestan al grupo». Sólo aparece cuando al menos tres estudiantes comparten, para que no se pueda identificar a nadie por descarte.
- **En el semáforo (D5.1, decidido el 2 de diciembre de 2026):** lo compartido cambia el color. Para que equivocarse al practicar no castigue a quien más estudia, la señal sigue estas reglas:
  - mide **persistencia**, no cantidad de errores: un tema cuenta si sigue en «Te está costando» en al menos dos prácticas separadas por siete días o más;
  - sube la prioridad **como máximo un nivel**, y por sí sola nunca llega a alta;
  - cuando el tema mejora, la señal se retira sola;
  - practicar mucho nunca suma riesgo, y no compartir nunca cuenta como señal;
  - la ficha explica el color con la evidencia: qué temas, desde cuándo y que proviene de práctica privada compartida.

  La pantalla de consentimiento le dice al estudiante, con estas palabras, que lo que comparte puede cambiar su prioridad en el semáforo de su docente.

### D5.2: consentimiento de menores

**No es una opinión legal.** El marco que conviene revisar con un abogado en Argentina incluye la Ley 25.326 de Protección de Datos Personales y el principio de autonomía progresiva del Código Civil y Comercial para adolescentes. Que lo compartido cambie el semáforo (D5.1) vuelve más sensible el dato, porque se usa para tomar decisiones sobre el estudiante.

Hoy FoxMind no registra la edad de las cuentas ni tiene un rol de adulto responsable.

| Camino | Cómo funciona | A favor | En contra |
|---|---|---|---|
| A. El estudiante decide, con edad mínima | Consiente el propio estudiante si declara tener la edad mínima que fije la revisión legal (por ejemplo, 13 años). Por debajo, la opción no aparece. | Simple y respeta la autonomía del adolescente. | Hay que pedir una autodeclaración de edad, un dato nuevo. La revisión legal decide si alcanza. |
| B. Lo confirma un adulto responsable | El estudiante lo pide y un adulto lo confirma por correo. | Es el respaldo más fuerte para menores. | Requiere crear cuentas o contactos de tutores, que hoy están fuera del alcance. Mucha fricción y verificar la identidad del adulto es difícil. |
| C. Lo habilita la institución | La escuela, como responsable de los datos, lo autoriza en su acuerdo con FoxMind. | Encaja con cómo trabajan las escuelas. | FoxMind no tiene administración institucional: el docente crea aulas solo. Hoy no es viable. |
| D. Sólo datos del grupo, sin datos individuales | El docente ve los temas difíciles del grupo con al menos tres estudiantes, sin nombres, y nada individual. | Casi no trata datos personales identificables. | No identifica a quién ayudar ni alimenta el semáforo individual: no cumple D5. |

**Decisión del usuario (2 de diciembre de 2026): camino A, sin bandera.**

- Decide el propio estudiante, siempre que declare tener la edad mínima. Por debajo de esa edad, la opción no aparece.
- Se activa directamente, sin esperar una revisión legal.
- Lo agregado del grupo (D) sigue disponible como vista del aula, con el mínimo de tres estudiantes.
- La edad mínima es de 13 años (D5.2a, decidida el mismo día). El estudiante la declara con «Tengo 13 años o más», que se guarda junto con la versión del consentimiento y la fecha.

El riesgo de activar sin revisión legal queda asumido por el usuario y registrado acá. Conviene igual una revisión cuando FoxMind llegue a producción con estudiantes reales.

En cualquier camino hacen falta:
- un texto de consentimiento con versión, guardado con fecha;
- retiro inmediato;
- borrar lo compartido al retirar el permiso o al salir del aula;
- sólo los campos listados más arriba;
- actualizar la política de privacidad.
