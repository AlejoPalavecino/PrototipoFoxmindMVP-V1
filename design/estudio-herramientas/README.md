# Maqueta: herramientas de Mi estudio

Maqueta navegable de una carpeta de Mi estudio con sus ocho herramientas. Lleva al estudiante el diseño y los flujos de las [herramientas docentes de Foxy](../foxy-herramientas/README.md). Es la fase 1 de la issue [#233](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/233) y **está aprobada**: el 2026-12-29 el usuario pidió pasarla a la aplicación (`odd/tasks/estudio-herramientas-app.md`). La maqueta no cambia la aplicación, no usa IA y todos los datos son ficticios.

## Cómo abrirla

Abrí `index.html` con doble clic. En Claude Code la sirve la entrada `foxy-herramientas` de `.claude/launch.json`, en `http://localhost:4791/estudio-herramientas/`. Usa los estilos y dibujos de `design/foxy-herramientas/` y las tipografías, imágenes y esquemas de `design/foxmind-rediseno/`: hay que conservar las tres carpetas juntas.

El recuadro «Maqueta» del menú (abajo de todo en celular) no es parte del diseño. «Qué cambia» lleva a cada mejora, «Simular un fallo» hace fallar el próximo pedido y «Carpeta sin materiales» vacía la carpeta.

| Qué ver | Dirección |
| --- | --- |
| Chat y bienvenida | `#/` |
| Recorrido de cambios | `#/guia` |
| Ventana de una herramienta, por parte | `#/ventana/practicar/1` a `/3`; también `entender`, `apunte`, `esquema`, `ejercicios`, `simulacro` e `imagen` (dos partes) |
| Organizar mi repaso, por paso | `#/ventana/repaso/1` a `/3`; el recorrido se abre con «Ver mis sesiones» en `#/creacion/repaso` |
| Creación terminada | `#/creacion/entender` (o cualquiera de las otras) |
| Resolver | `#/resolver/practicar`, `/ejercicios` y `/simulacro` |
| Cómo te fue | `#/informe/practicar`, `/ejercicios` y `/simulacro` |

## Qué mejora

| Parte | Mejora |
| --- | --- |
| Herramientas | Las ocho a la vista en la bienvenida y en el botón, en dos grupos: entender el tema y practicar |
| Ventana | Partes que se tocan en cualquier orden, con lo elegido escrito en cada una. El botón principal está siempre |
| Opciones | Cada una con un dibujo de lo que hace |
| Así va a quedar | La hoja cambia con cada elección: cantidad y tipos de pregunta, forma del esquema, partes del apunte |
| La hoja que viaja | La hoja de la ventana vuela al chat. En las prácticas es también la que se llena al responder y la que vuelve con lo que salió bien y lo que falta |
| Temas | Se elige viendo cómo viene cada uno. «Los que más te conviene practicar» marca los flojos |
| Materiales | Entran marcados los de los temas elegidos. Se cambian o se suma un archivo sin salir de la ventana |
| Resolver | Una pregunta a la vez en una ventana propia. Se puede cerrar y seguir después |
| Cómo te fue | Qué cambió en cada tema, qué falló y por qué, y tres caminos: practicar lo que falló, repasar o organizar el repaso |
| Compartida | Dice con claridad qué ve el docente y qué no |

## Qué se conserva

- La práctica no lleva nota y el simulacro se corrige al final.
- Practicar exige elegir temas, y no se termina con preguntas sin responder.
- Las respuestas cerradas se corrigen en el momento. Foxy lee los desarrollos y las justificaciones recién al terminar, y eso usa saldo.
- Las herramientas que se apoyan en materiales no se envían sin ellos.
- La espera muestra sólo etapas reales, y se puede detener.
- «Organizar mi repaso» usa la pantalla que ya tiene la aplicación: los tres pasos, «Tu recorrido de repaso», «Acomodá esta sesión» y la confirmación.
- Nada llega a la agenda sin confirmarlo.
- Las conversaciones no se comparten.
- Los cinco estados de cada tema, con sus nombres.

Con «movimiento reducido» activado en el sistema no hay animaciones y se puede hacer lo mismo.

## Decisiones del usuario

El 2026-12-29 decidió:

- quedan las opciones que la aplicación no tiene: cómo venís con el tema, extensión y contenido del apunte, y estilo de la imagen;
- quedan los ajustes rápidos debajo de una creación, como «Como mapa conceptual». Cada uno hace un pedido nuevo y usa saldo;
- «Organizar mi repaso» conserva su pantalla actual. Reemplaza a la versión en la ventana común, con su calendario y el momento del día: la pantalla actual ya pide el horario exacto.

## Supuestos para validar

- Las opciones nuevas viajan como texto del pedido, sin cambiar el contrato.
- La sugerencia de la bienvenida abre la herramienta que le conviene al tema, no una práctica fija.

## Límites

- El contenido es siempre de ecuaciones con paréntesis, aunque se elija otro tema. La forma sí cambia con lo elegido.
- La corrección de los desarrollos es una regla simple de la maqueta, no una lectura real. El estado de cada tema se calcula sólo con la última práctica y su estado anterior; la aplicación mira las dos últimas y el tiempo que pasó.
- Las respuestas del chat, las imágenes, los archivos sumados, el gasto de saldo y la agenda son simulados. Nada se guarda al recargar.
- Editar un apunte, presentar, descargar y ver la agenda sólo avisan qué pasaría.
- La pantalla del repaso difiere de la aplicación en tres detalles: escribe «17:00, 25 min» sin el punto del medio, el texto de los pasos pendientes es más oscuro para que se lea y «Elegir toda la carpeta» va en el renglón del título. En la aplicación, ese botón se superponía con el «Elegir todos» de la primera unidad; se corrigió al pasar la maqueta.
- En celular, algunos esquemas se desplazan de costado dentro de su recuadro. La aplicación los apila.
- No incluye la lista de carpetas, crear una carpeta, «Estudiar esta aula» ni la edición del plan de temas.
