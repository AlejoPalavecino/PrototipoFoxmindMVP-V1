# Maqueta de rediseño de FoxMind

Maqueta navegable del rediseño de interfaz y experiencia de FoxMind, hecha a partir de la auditoría del 5 de diciembre de 2026. Es una **propuesta para validar**: no reemplaza a la app ni cambia el producto. Todos los datos, personas, notas y archivos son ficticios.

## Cómo abrirla

Desde la raíz del repositorio:

```
python -m http.server 4790 --directory design/foxmind-rediseno
```

y abrir `http://localhost:4790`. No tiene dependencias ni paso de compilación. En Claude Code está registrada como `foxmind-rediseno` en `.claude/launch.json`.

La barra oscura de abajo es de la maqueta, no del producto: cambia de rol (docente o estudiante), lleva a las pantallas de acceso, abre la **Guía de cambios** y prende la propuesta de títulos en Bricolage.

## Por dónde empezar

`#/guia` lista cada observación de la auditoría con la pantalla donde quedó resuelta y un botón para ir. Es el mejor recorrido para revisar.

| Recorrido | Ruta de entrada |
| --- | --- |
| Inicio, semáforo y accesos | `#/inicio` |
| Crear aula y crear carpeta (el mismo asistente de 4 pasos) | `#/aulas`, `#/estudio` |
| Aula: plan, biblioteca, muro, actividades, estudiantes y ficha | `#/aula/mat/plan` |
| Crear una actividad, a mano o con Foxy | `#/actividad-nueva/mat` |
| Ver una actividad, sus entregas y corregir | `#/actividad/tp1`, `#/corregir/tp1/e3` |
| Foxy AI: chat, contexto y las seis herramientas del docente | `#/foxy` |
| Estudiante: entregar un trabajo y resolver un cuestionario | `#/actividad/tp1`, `#/actividad/q1` |
| Circuito completo entre roles: publicar, entregar, corregir y ver la nota | `#/actividad-nueva/mat` como docente, después `#/inicio` como estudiante |
| Primera vez: cuenta nueva de docente o de estudiante | `#/registro` |
| Mi estudio y la carpeta: chat, temas y las ocho herramientas del estudiante | `#/estudio`, `#/carpeta/mat` |
| Crear cuenta, verificar el correo e iniciar sesión | `#/registro`, `#/verificar`, `#/acceso` |
| Agenda, notificaciones y perfil | `#/agenda`, `#/notificaciones`, `#/perfil` |
| Documentos en PDF: la hoja de cada tipo de documento y de cada esquema | `#/documentos`, `#/hoja/plan` |
| Esquemas interactivos: explorar, ponerse a prueba, presentar y exportar | `#/foxy` (Imágenes y esquemas), `#/carpeta/mat` (Conectar ideas) |

## Decisiones de diseño

- **Marca.** Paleta, Nunito y Foxy clay de la guía de marca. El motivo propio es el «sendero»: paradas unidas por un trazo punteado (menú, pasos, progreso, cargador).
- **Un solo componente para cada cosa.** Zona de subida (arrastrar o elegir), cargador «Foxy trabajando», desplegable, contador, aviso emergente y selector de temas se usan igual en todo el producto.
- **Avisos que no empujan.** El resultado de una acción sale arriba a la derecha y ofrece «Deshacer». Una ventana aparece sólo cuando hay que decidir algo.
- **Un botón principal por pantalla, y lo frecuente a la vista.** Lo que se usa seguido es una pestaña o un botón visible; no queda detrás de un menú de tres puntos ni de una lista. Para volver hay un botón «Volver a…» con flecha arriba de cada pantalla, en lugar de la ruta de navegación.
- **Inicio que recibe.** Cada rol tiene su paisaje de marca en la banda de bienvenida, con Foxy y un mensaje que sale de los datos: cuántas entregas esperan, qué vence primero o que está todo al día. Una cuenta recién creada ve sus primeros pasos en vez de tableros vacíos.
- **Lo que hace un rol lo ve el otro.** Dentro de una misma visita, publicar una actividad, entregar, corregir y publicar la nota se reflejan en el inicio, el aula, la agenda y las notificaciones del otro rol. Sirve para revisar el circuito completo cambiando de rol desde la barra.
- **Foxy AI y la carpeta de estudio son la misma pantalla: un chat.** Arriba, el título, el contexto con el que trabaja Foxy y los botones «Herramientas», «Historial» y «Nueva conversación»; abajo, el cuadro de mensaje. En Foxy AI el contexto es un aula o «Contexto general» y se cambia desde ahí; en la carpeta son sus temas, que se abren en un panel al costado y se cierran.
- **Las herramientas del producto, con su recorrido completo.** «Herramientas» despliega la lista agrupada igual que en la aplicación: para el docente, planificar una clase, crear una actividad, crear un quiz, pensar una rúbrica, preparar un apunte e imágenes y esquemas; para el estudiante, entender un tema, practicar, preparar una evaluación, organizar mi repaso, preparar un apunte, conectar ideas, crear ejercicios y crear una imagen. Cada una se configura en una ventana propia; «Crear una actividad» es la excepción: lleva a la pantalla de crear actividad con Foxy y desde ahí se vuelve a Foxy AI. Al confirmar, el pedido queda en el chat en una sola línea, Foxy muestra los pasos que va dando y el resultado llega en una tarjeta ancha con «Ver en grande» y sus acciones (guardar, agendar, convertir en actividad, presentar, practicar lo que fallé).
- **Plan de clase con cómo explicar.** Pide tema, duración y si se trabaja individual, en parejas o en grupos, y devuelve los momentos con sus minutos, la forma de explicar, la dinámica y las actividades.
- **Crear sin perder lo hecho.** «Guardar y salir» del asistente guarda de verdad: el aula queda en la pestaña Borradores y la carpeta en Mi estudio, y se retoman en el paso donde quedaron. El riel deja volver y avanzar entre los pasos ya vistos. «Estudiar esta aula» abre el asistente en el resumen, porque nombre, portada y plan ya vienen del aula.
- **Nueva actividad: primero se elige cómo.** «Crear actividad» abre una ventana con dos caminos. **Con Foxy:** una pantalla pregunta tipo, unidades y temas, materiales de la biblioteca, instrucciones, dificultad, duración y cómo se va a corregir; Foxy arma un borrador que se edita. **A mano:** título y la actividad escrita en FoxMind, adjunta como archivo, o las dos cosas. Los dos caminos terminan en «Corrección y entrega»: con rúbrica, con nota y comentario, o sin nota. El aviso de guardado aparece recién cuando hay algo guardado. Las dos opciones de la ventana miden lo mismo. El botón para avanzar está al final del formulario, dentro de la página y sin barra flotante; para cambiar de camino hay un enlace bajo el título. El panel de temas se cierra con «Confirmar temas».
- **El plan del aula como recorrido.** Arriba, por qué tema va el grupo y cuánto se dio. Abajo, cada unidad es una tarjeta con sus temas en orden (dado, estamos acá, próximo); un tema se abre en su lugar, sin que la página se mueva, en un recuadro angosto que no tapa el sendero: materiales y actividades en renglones simples y los botones para marcarlo como dado, subir material o crear una actividad.
- **Muro con conversaciones.** Las respuestas quedan debajo de la publicación, con una sangría; al responderle a una respuesta se nombra a quién va. Un solo nivel de sangría, para que se lea en el celular.
- **Biblioteca para ver y descargar.** El material se abre con su vista previa y ofrece «Descargar» y «Ver completo»; quien enseña puede retirarlo. Foxy no analiza materiales desde acá.
- **Encabezado del aula.** Fondo del color del aula con una textura de formas sueltas, siempre la misma para cada aula. La portada se ve entera, sin recorte, como una foto a la derecha, con la acción principal debajo. Los tres datos van en fichas iguales. El texto es oscuro o blanco según el color del aula.
- **Relacionar desde el plan.** En un tema abierto, «Materiales» tiene «Subir» y «Relacionar», y «Actividades» tiene «Crear» y «Relacionar», los cuatro del mismo tamaño. «Relacionar» abre un panel con lo que ya existe en el aula (la biblioteca o las actividades creadas, de cualquier unidad) para marcarlo o desmarcarlo. Lo relacionado aparece en el tema con su unidad de origen y se puede deshacer. Una actividad publicada con temas de varias unidades queda relacionada con todos.
- **Simetría y sin rayas.** Las opciones que van de a dos miden lo mismo. Los bloques, las listas y las tablas se separan con espacio o con un fondo suave, no con líneas finas. Quedan la línea de las pestañas, la del encabezado y el pie de paneles y ventanas, y la grilla de horas de la agenda.
- **Ajustes del aula como pestaña.** Datos del aula, código de acceso y archivar. No hay un interruptor de corrección con IA: se decide en cada entrega.
- **Corregir en una pantalla.** A la izquierda, la entrega y debajo la devolución, en un cuadro grande; a la derecha, «Corregir con Foxy», la nota en grande con su ajuste al lado, y la rúbrica con tres niveles por criterio. Foxy lee la entrega, propone niveles, nota y devolución, y quien enseña cambia lo que quiera y aprueba. La nota calculada se puede ajustar a mano. «Guardar sin publicar» y «Publicar nota» miden lo mismo y están al final de la página, sin barra flotante.
- **Agenda como un calendario.** «Crear evento» pide título, día, horario de inicio y fin (o todo el día), si se repite, cuándo avisar y una descripción opcional. La repetición se elige de una lista (todos los días, de lunes a viernes, todas las semanas, todos los meses o días a elección) y una frase la resume antes de guardar. El calendario se ve por mes, semana o día; tocar un día abre su detalle completo, desde donde se crea, edita o elimina un evento propio.
- **Tipo y color de cada evento.** Al crear un evento se elige el tipo (clase, reunión, tarea, evaluación, estudio, recordatorio u otro) y aparece con el color de ese tipo. «Cambiar colores», bajo el calendario, fija el color de cada tipo para toda la agenda, incluidas las clases y los cierres de actividad; un evento puede llevar un color propio que no cambia con el tipo. Son ocho colores con texto legible sobre su fondo, y el tipo siempre figura escrito en el detalle. La elección se guarda en el navegador, por rol.
- **Documentos en papel.** Todo lo que se descarga usa el formato de documentos ya aprobado (propuesta de herramientas, sección 6): franja con la marca y el tipo, título con subrayado naranja, fila de datos, bloques rotulados, glosario al margen, zorro en marca de agua y pie con «Hoja n de N». Nunito para títulos y rótulos, Literata para leer. El acento cambia por familia: brasa para apuntes y esquemas, lago para el plan, pino para rúbrica y repaso, corteza para quiz y ejercicios. «PDF» abre primero la vista previa; un bloque nunca se parte entre dos hojas.
- **Esquemas que se recorren.** Los seis tipos tienen dibujo e interacción propios y tres modos: Explorar, Ponete a prueba y Presentar. En papel el dibujo va completo y numerado, con la explicación de cada parte debajo.
- **Saldo de IA.** Un solo límite mensual, en porcentaje y con barra. Sin tope diario y sin dólares. Aviso al 80 % y ventana al 100 %.

## Pendiente de validar

- Títulos en Bricolage Grotesque: la guía de marca pide Nunito dentro de la app. Queda como alternativa: se prende desde la barra de la maqueta.
- El saldo de IA sólo mensual está decidido para el diseño, pero **la app real conserva el tope diario**: falta implementarlo en la API, las pruebas y la documentación técnica.

## Límites

- Las respuestas de Foxy, los análisis de programas y las subidas son simulaciones con tiempos fijos. A un mensaje escrito Foxy contesta siempre el mismo texto de ejemplo. Las herramientas arman el resultado con lo que se configuró (minutos, cantidad, tipo, niveles, formato), pero el contenido es siempre el ejemplo de ecuaciones, también en la carpeta de Biología o con un tema escrito a mano.
- El estado compartido entre roles cubre el aula de Matemática y a Marina, la estudiante de ejemplo. El historial de la carpeta suma lo que se practica en la visita; las filas anteriores son de ejemplo y al abrirlas muestran un texto genérico.
- Una cuenta recién creada arranca vacía en inicio, aulas, menú, Mi estudio y agenda, y con un solo aviso de bienvenida. El saldo de IA y las conversaciones de Foxy siguen mostrando los datos de ejemplo.
- El detalle por estudiante existe para el aula de Matemática y el trabajo práctico de ejemplo; el resto muestra un estado resumido.
- La pantalla de corrección usa siempre la entrega y la rúbrica del trabajo práctico de ejemplo, y Foxy propone siempre los mismos niveles, nota y devolución. Una actividad creada «con nota y comentario» o «sin nota» se publica y se ve en los dos roles, pero no tiene entregas para corregir.
- El archivo adjunto de una actividad, «Descargar» y «Ver completo» son simulados: no se abre ni se baja un archivo real. En el muro, las respuestas y las publicaciones nuevas duran lo que dura la visita. Los cambios de Ajustes del aula también.
- Las preguntas de práctica, simulacro, ejercicios y quiz salen de un banco chico de ecuaciones: no se repiten dentro de una sesión, pero son de ecuaciones en cualquier carpeta. La corrección de las respuestas de desarrollo es fija.
- Las ventanas de las herramientas se armaron leyendo el código del producto, sin abrir la aplicación. El plan de clase pide además el modo de trabajo y qué incluir, que el producto hoy no pregunta. «Explicar» y «resumir» quedaron como sugerencias de mensaje, fuera del menú.
- Los borradores de aula y de carpeta duran lo que dura la visita, igual que el resto del estado.
- Agenda muestra sólo diciembre de 2026: las repeticiones se ven dentro de ese mes, y «todos los meses» ocurre una sola vez. Editar o eliminar un evento que se repite afecta a toda la serie; no hay «sólo este día». Los avisos se eligen pero no llegan como notificación.
- «Descargar PDF» no guarda un archivo: muestra un aviso. «Imprimir» sí abre el diálogo del navegador, que permite guardar como PDF. El número de documento («N.º 04») es de adorno y cambia en cada vista.
- Los esquemas usan siempre el ejemplo de ecuaciones (la línea de tiempo, la historia del álgebra). En celular el mapa, la línea de tiempo y el cuadro se desplazan hacia los costados dentro de su recuadro. El estudiante no tiene «Presentar». «Practicar» y «Preparar una evaluación» no tienen hoja PDF. El muestrario no incluye el plan de repaso ni los ejercicios: se ven desde la carpeta.
- No hay persistencia: al recargar vuelve al estado inicial (se recuerda sólo el rol y la tipografía de títulos).

## Estructura

- `index.html` carga las hojas de `css/` y los módulos de `js/` en orden.
- `js/ui.js` tiene los componentes compartidos; `js/shell.js`, el estado, las rutas y la navegación; `js/data.js`, los datos ficticios. `js/chat.js` tiene el chat compartido por Foxy AI y la carpeta, el motor de las ventanas de herramientas y los resultados (plan, rúbrica, quiz, apunte, esquema, práctica, informe). Cada pantalla vive en su módulo (`inicio`, `asistente`, `aula`, `actividades`, `foxy`, `estudiante`, `estudio`, `acceso`, `varios`).
- `css/base.css` define los tokens; `ui.css`, los componentes; `pantallas.css` y `flujos.css`, las vistas.
- `js/esquemas.js` dibuja los seis tipos de esquema y maneja su interacción; `js/docs.js` convierte lo que está en pantalla en hojas A4, las reparte y arma la vista previa y la impresión; `css/docs.css` tiene los estilos de ambos y carga Literata.
- `assets/` copia las tipografías y las imágenes de marca que usa la maqueta.
