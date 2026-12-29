# Maqueta: herramientas docentes de Foxy

Maqueta navegable del chat docente de Foxy, sus herramientas y «Llevar al aula», a partir del Foxy AI que ya existe. Responde a la [propuesta de calidad](../../docs/product/foxy-docente-calidad-propuesta.md) y el usuario **la aprobó completa el 2026-12-28**, y ese mismo día pidió pasarla a la aplicación: el resultado y las diferencias están en su [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md). La maqueta no cambia la aplicación, no usa IA y todos los datos son ficticios.

## Cómo abrirla

Abrí `index.html` con doble clic. En Claude Code está registrada como `foxy-herramientas` en `.claude/launch.json` y queda en `http://localhost:4791/foxy-herramientas/`. Usa las tipografías, las imágenes y los íconos de `design/foxmind-rediseno/`.

El recuadro «Maqueta» del menú (abajo de todo en celular) no es parte del diseño. «Qué cambia» lleva a cada mejora y «Simular un fallo» hace fallar el próximo pedido.

| Qué ver | Dirección |
| --- | --- |
| Chat y bienvenida | `#/` |
| Recorrido de cambios | `#/guia` |
| Ventana de una herramienta, por parte | `#/ventana/plan/1` a `/3`; también `materiales`, `apunte`, `adaptar`, `actividad`, `quiz` y `rubrica` |
| Creación terminada, con sus fuentes al margen | `#/creacion/plan` (o cualquiera de las otras) |
| Llevar al aula, por paso | `#/llevar/plan/1`, `/2` y `/3` |
| Aula sin materiales y trabajo sin aula | «Contexto», en la cabecera |

## Qué se conserva y qué mejora

El usuario pidió no alejarse del Foxy AI actual (2026-12-28). El menú lateral, la cabecera con Contexto, Herramientas, Historial y Nueva conversación, el redactor con Fuentes y el saldo quedan en su lugar.

| Parte | Mejora |
| --- | --- |
| Enviar | El mensaje sale del redactor y sube a la conversación. El intercambio queda arriba y no se mueve mientras Foxy escribe |
| Espera | Foxy respira dentro de un aro que gira. Sólo se muestran etapas reales: en espera y preparando |
| Respuesta | Aparece de a palabras, con «Detener», y al final suma Copiar, Otra versión y la herramienta que sigue |
| De la ventana al chat | La hoja de la vista previa vuela al chat, Foxy la escribe ahí y se despliega como resultado |
| Saldo | La barra avanza a la vista cada vez que se usa |
| Herramientas | El botón abre las siete en dos columnas, más «Preguntarle a Foxy». En la bienvenida, cada una tiene su dibujo |
| Historial | Por día, con búsqueda, tres filtros a la vista y los botones para renombrar y borrar en cada renglón. No filtra por aula ni por estado |
| Ventana | Tres partes que se pueden tocar en cualquier orden, con lo elegido escrito en cada una. El botón principal está siempre |
| Opciones | Cada una con un dibujo de lo que hace |
| Duración de la clase | Se reparte arrastrando los bordes o con las flechas del teclado |

Cambian dos detalles de lo existente: el ícono de Herramientas y el violeta de «Adaptar un material», que no es un color de la marca.

Con «movimiento reducido» activado en el sistema, no hay animaciones y se puede hacer lo mismo.

## Otras decisiones

- **Las fuentes siguen a los temas.** Entran marcadas las de los temas elegidos; lo que se saca a mano no vuelve solo.
- **Lo que sumó Foxy está señalado** al margen de cada parte.
- **«Llevar al aula» usa la misma estructura que las herramientas:** qué llevás, aulas y fecha, y la consigna. Cada parte se toca y dice lo que ya está elegido.
- **La vista del alumno acompaña siempre en pantallas anchas** y cambia de aula. Tocar el título, la fecha o una consigna lleva al campo que la cambia. En pantallas angostas aparece debajo de la consigna.
- **Foxy escribe la consigna mientras el docente elige las aulas.** Antes había que esperar en una pantalla vacía.
- **Cada aula lleva su tema y su fecha en el mismo renglón.** La fecha general sirve para todas y se puede cambiar en una sola. El calendario marca los días en que ese grupo ya tiene otra entrega.
- **La consigna se edita por partes:** se suman, se quitan y se reordenan.
- **Asignar pide confirmar en la misma ventana,** con la cantidad de estudiantes y las aulas.
- **La creación recuerda a dónde fue:** «Ya está en el aula», con cada aula y su fecha.
- Sin desplegables. Las opciones hermanas miden lo mismo y se separan con espacio.

## Direcciones que no se eligieron

`direcciones.html` compara tres estilos para «Planificar una clase». El usuario no eligió ninguno y pidió mejorar lo existente. De ahí sólo se tomó la barra para repartir la clase. Queda como referencia.

## Supuestos para validar

- Usa las cinco recomendaciones de la propuesta: sumar lo que sabe Foxy, asignar desde la misma ventana, rúbrica cargada, un reintento y las dos herramientas nuevas. El reintento automático no se ve en la maqueta: ocurre antes de mostrar el resultado.
- «Crear una actividad» abre «Llevar al aula» al terminar. La propuesta decía pasar a Actividades; así no hay dos revisiones seguidas.
- Llevar una rúbrica crea una actividad nueva con una consigna de ejemplo. Falta decidir si también se puede sumar a una actividad que ya existe.
- El estado de cada tema («Ya lo diste», «Están acá») y los materiales por tema salen de datos que FoxMind ya tiene. El extracto por fuente depende de que la IA cite cada parte.

## Límites

- El contenido es siempre de ecuaciones con paréntesis, aunque se elija otro tema. La forma sí cambia con lo elegido.
- El uso del quiz, la nota libre y, salvo en el plan, cómo viene el grupo no cambian el contenido de ejemplo.
- El PDF, los archivos sumados, la asignación y el gasto de saldo son simulados. Nada se guarda al recargar.
- Las respuestas del chat son de ejemplo. Abrir una conversación del Historial la vuelve a escribir, en lugar de mostrarla completa.
- No incluye editar una creación, bajar a Word, Sumar a la agenda ni «Imágenes y esquemas». La aplicación los conserva.
- Los días marcados en el calendario son ficticios. En la aplicación harían falta las entregas ya asignadas de cada aula.
- La maqueta cierra las entregas a las 23:59. La aplicación deja elegir la hora; falta decidir cómo se muestra acá.
- Falta decidir si asignar en varias aulas crea una actividad por aula con su propia fecha. La maqueta lo supone.
- Que Foxy siga escribiendo mientras se eligen las aulas supone que cerrar la ventana descarta ese texto.
- Repartir los minutos a mano no estaba en la propuesta. Llevarlo a la aplicación exige que el pedido acepte esos tres valores.
