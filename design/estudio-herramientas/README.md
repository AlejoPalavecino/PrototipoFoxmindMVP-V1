# Maqueta: herramientas de Mi estudio

Maqueta navegable de una carpeta de Mi estudio con sus ocho herramientas. Lleva al estudiante el diseño y los flujos de las [herramientas docentes de Foxy](../foxy-herramientas/README.md). Es la fase 1 de la issue [#233](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/233) y **está pendiente de aprobación**. No cambia la aplicación, no usa IA y todos los datos son ficticios.

## Cómo abrirla

Abrí `index.html` con doble clic. En Claude Code la sirve la entrada `foxy-herramientas` de `.claude/launch.json`, en `http://localhost:4791/estudio-herramientas/`. Usa los estilos y dibujos de `design/foxy-herramientas/` y las tipografías, imágenes y esquemas de `design/foxmind-rediseno/`: hay que conservar las tres carpetas juntas.

El recuadro «Maqueta» del menú (abajo de todo en celular) no es parte del diseño. «Qué cambia» lleva a cada mejora, «Simular un fallo» hace fallar el próximo pedido y «Carpeta sin materiales» vacía la carpeta.

| Qué ver | Dirección |
| --- | --- |
| Chat y bienvenida | `#/` |
| Recorrido de cambios | `#/guia` |
| Ventana de una herramienta, por parte | `#/ventana/practicar/1` a `/3`; también `entender`, `apunte`, `esquema`, `ejercicios`, `simulacro`, `repaso` e `imagen` (dos partes) |
| Creación terminada | `#/creacion/entender` (o cualquiera de las otras) |
| Resolver | `#/resolver/practicar`, `/ejercicios` y `/simulacro` |
| Cómo te fue | `#/informe/practicar`, `/ejercicios` y `/simulacro` |

## Qué mejora

| Parte | Mejora |
| --- | --- |
| Herramientas | Las ocho a la vista en la bienvenida y en el botón, en dos grupos: entender el tema y practicar |
| Ventana | Partes que se tocan en cualquier orden, con lo elegido escrito en cada una. El botón principal está siempre |
| Opciones | Cada una con un dibujo de lo que hace |
| Así va a quedar | La hoja cambia con cada elección: cantidad y tipos de pregunta, forma del esquema, días del repaso |
| La hoja que viaja | La hoja de la ventana vuela al chat. En las prácticas es también la que se llena al responder y la que vuelve con lo que salió bien y lo que falta |
| Temas | Se elige viendo cómo viene cada uno. «Los que más te conviene practicar» marca los flojos |
| Materiales | Entran marcados los de los temas elegidos. Se cambian o se suma un archivo sin salir de la ventana |
| Resolver | Una pregunta a la vez en una ventana propia. Se puede cerrar y seguir después |
| Cómo te fue | Qué cambió en cada tema, qué falló y por qué, y tres caminos: practicar lo que falló, repasar o organizar el repaso |
| Organizar mi repaso | Usa la misma ventana, con un calendario que muestra las sesiones. Se sacan las que no sirven antes de sumarlas a la agenda |
| Compartida | Dice con claridad qué ve el docente y qué no |

## Qué se conserva

- La práctica no lleva nota y el simulacro se corrige al final.
- Practicar exige elegir temas, y no se termina con preguntas sin responder.
- Las respuestas cerradas se corrigen en el momento. Foxy lee los desarrollos y las justificaciones recién al terminar, y eso usa saldo.
- Las herramientas que se apoyan en materiales no se envían sin ellos.
- La espera muestra sólo etapas reales, y se puede detener.
- Nada llega a la agenda sin confirmarlo.
- Las conversaciones no se comparten.
- Los cinco estados de cada tema, con sus nombres.

Con «movimiento reducido» activado en el sistema no hay animaciones y se puede hacer lo mismo.

## Supuestos para validar

- Hay opciones que la aplicación no tiene: cómo venís con el tema, extensión y contenido del apunte, estilo de la imagen y momento del día del repaso. Se suponen como texto del pedido, sin cambiar el contrato.
- Los ajustes rápidos debajo de una creación («Como mapa conceptual», por ejemplo) hacen un pedido nuevo y usan saldo.
- «Organizar mi repaso» deja su pantalla actual y pasa a la ventana común.
- La sugerencia de la bienvenida abre la herramienta que le conviene al tema, no una práctica fija.

## Límites

- El contenido es siempre de ecuaciones con paréntesis, aunque se elija otro tema. La forma sí cambia con lo elegido.
- La corrección de los desarrollos es una regla simple de la maqueta, no una lectura real. El estado de cada tema se calcula sólo con la última práctica y su estado anterior; la aplicación mira las dos últimas y el tiempo que pasó.
- Las respuestas del chat, las imágenes, los archivos sumados, el gasto de saldo y la agenda son simulados. Nada se guarda al recargar.
- Editar un apunte, presentar, descargar y ver la agenda sólo avisan qué pasaría.
- En celular, algunos esquemas se desplazan de costado dentro de su recuadro. La aplicación los apila.
- No incluye la lista de carpetas, crear una carpeta, «Estudiar esta aula» ni la edición del plan de temas.
