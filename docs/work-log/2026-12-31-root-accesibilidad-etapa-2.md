# Accesibilidad, etapa 2: lector de pantalla y teclado

- **Fecha:** 2026-12-31
- **Agente:** root
- **Rama:** `claude/funny-meitner-0p3wvc`, reiniciada desde `main` en `d28799e`
- **Autorización:** «Cuando esté integrado, arrancá con la etapa 2». Autoriza commit y push a la rama. No concede la etapa 3, contratos, migraciones, pull request, push a main ni despliegue.
- **Tablero:** [odd/tasks/accesibilidad.md](../../odd/tasks/accesibilidad.md), TASK-013 a TASK-018.

## Integración de la etapa 1

- El control del pull request #237 falló una vez en `owned-services`: en `p5-runtime` el antivirus no arrancó en 180 segundos. La rama no toca ese servicio y la prueba pasó acá con el mismo código. El segundo intento quedó en verde. No se investigó por qué tardó.
- La corrida completa a mano (52899052204) terminó con sus ocho grupos en verde sobre `6bb5ff2`. Mientras corría, `main` sumó #238, que son dos documentos, sin archivos en común.
- Se integró con un merge commit (`d28799e`) y el control de `main` quedó en verde.

## Punto de partida

La galería de componentes mostraba 15 nombres que no coincidían con el texto y una zona que no se alcanzaba con el teclado. Se midió por primera vez la aplicación real, con cuentas sintéticas: 58 combinaciones de pantalla, rol y ancho. Aparecieron fallas que la galería no mostraba:

- texto secundario a 4,28:1 sobre las tarjetas hundidas de Plan y Progreso (se pide 4,5:1);
- títulos que saltaban del primer nivel al tercero en Mis aulas, Mi estudio, Plan, Biblioteca, Historial y la actividad;
- dos tablas sin nombre, y en el celular sus encabezados desaparecían también para el lector;
- el mismo título de página, «Mis aulas», en todas las secciones del aula.

El recorrido con Tab no encontró fallas en esas pantallas.

## TASK-013: nombres, títulos, tablas y contraste

**Qué cambió**

- **Nombres:** los controles señalados dicen lo que se ve. El detalle de una tarjeta (fecha, estado, avance), que antes el nombre tapaba, ahora se lee como descripción. Los días de Inicio se leen «Lun 28 de diciembre» y no como una fecha en cifras.
- **Títulos:** cada sección tiene un título de segundo nivel para el lector, y el título de la página dice la sección y el aula.
- **Tablas:** todas tienen nombre; en el celular conservan sus encabezados para el lector. Las que escribe Foxy reciben el foco para poder desplazarlas.
- **Contraste:** el gris del texto secundario pasó de `#68707C` a `#5E6672`. Es el único cambio que se ve. La prueba de contraste ahora mide los textos también sobre los fondos suaves y hundidos.
- **Chat:** la conversación recibe el foco, así se puede leer hacia arriba con las flechas.

**Decisión**

- axe compara el nombre con todo el texto del control. Se acepta que el detalle de una tarjeta esté en la descripción, que el lector lee después del nombre. El criterio está escrito en `tests/helpers/lector.mjs` y tiene su propia prueba.

**Pruebas**

- `tests/lector-browser.test.mjs` es nueva. Primero comprueba que la medición encuentra ocho fallas puestas a propósito; después recorre las pantallas reales. Pasa.
- La línea base de axe de la galería quedó en cero.

- Suite rápida: 4.071 de 4.072; la que falló esperaba la línea base anterior, se actualizó y pasa 12 de 12 sola. Otras cuatro pruebas y dos controles de la galería se ajustaron porque leían el nombre o el color de antes.
- Galería, 323 de 323. Con la aplicación real: `lector`, `accesibilidad`, `brujula`, y colección, cabecera y rutas del aula, en verde.
- `tsc`, límites, `docs:check` y registro de la suite: sin errores.
- No se repitieron en este corte los demás recorridos con navegador, ni las pruebas de base de datos y servicios.

**Límite:** la medición dice qué recibe el lector, no cómo suena. Todavía no se midieron las ventanas abiertas ni las pantallas con contenido (TASK-015 y TASK-017).

## TASK-014: el chat con lector

- Los dos chats usan un mismo aviso (`AnuncioRespuesta`): «Foxy está escribiendo…» cuando empieza a llegar el texto y «Respuesta de Foxy lista para leer.» cuando termina, una vez cada uno. La zona está siempre en la página; antes aparecía junto con su texto, y así muchos lectores no la anuncian.
- En Mi estudio, la respuesta que se va escribiendo estaba marcada para leerse en vivo. Ya no: se lee completa cuando la persona la recorre.
- Abrir otra conversación no se anuncia como una respuesta terminada.
- La galería registra lo que se anuncia mientras una respuesta crece en trece pasos: sólo esos dos avisos, a 375 y a 1440 px.

## TASK-016: estados que no dependen del color

| Estado | Antes | Ahora |
|---|---|---|
| Preguntas de la práctica en el celular | El lector decía «respondida» para todas | Dice correcta, parcialmente correcta, para repasar, respondida o sin responder, y si se marcó con duda |
| Pregunta parcial y para repasar | Color y número | La parcial va subrayada; la de repasar, cuadrada |
| Opción equivocada | Color y borde | Además, «Tu respuesta» |
| Punto de cada tema en el riel | «Te cuesta» y «Dominado» eran dos círculos llenos | «Te cuesta» es un rombo; «Para repasar» tiene un centro |
| Eventos de Agenda en Semana y Día | El tipo se veía sólo por el color | El tipo está escrito |

- El semáforo ya tenía cantidad y nombre en su leyenda, y los temas de la ventana de práctica ya tenían su estado escrito.
- Los colores que elige cada persona en Agenda y en los documentos salen de listas propias. El texto de los tres colores de documento se lee sobre blanco.
- **Excepción:** en la vista Mes, el tipo de cada evento se ve sólo por el color. Entran dos títulos cortos por día y en el celular son barras de 6 px. Tocar el día muestra el tipo escrito, y el lector recibe la fecha y la cantidad de eventos.

## Esquemas como lista

- Cada esquema interactivo tiene debajo «Leer como lista», cerrado y a la vista de todos. Dice lo que el dibujo muestra con posición y flechas. Una prueba comprueba que no falte ninguna parte en los siete tipos y en los casos grandes.
- No se ofrece en «Ponete a prueba», porque daría las respuestas.

**Pruebas:** 189 archivos de la suite rápida relacionados, 1.242 en verde, incluida `tests/accesibilidad-lector.test.mjs`, que es nueva. Galería, 325 de 325. `tsc` y compilación de la web, sin errores.

## TASK-015: ventanas, menús y lo que se arrastra

Un relevamiento abrió con Enter los botones del contenido de las pantallas principales, con las dos cuentas: miró si el foco entra, si Escape cierra, si el foco vuelve y qué recibe el lector adentro. Abrió 53 ventanas y menús.

| Encontrado | Arreglo |
|---|---|
| Al salir del asistente de «Crear aula», el foco se perdía en la página | Va a la pestaña Borradores, donde queda el aula |
| El botón del código del aula no decía el código tal como se ve ni si ya se copió | Dice las dos cosas |
| Los días del mes de Agenda decían sólo la cantidad de eventos | Dicen también los dos primeros títulos |
| En «Lo que viene» faltaba el tipo de evento, y en Día dos zonas se llamaban igual | Corregido |
| La bandeja de avisos vacía saltaba del primer nivel de título al tercero | Título de segundo nivel, con el mismo tamaño |

**Arrastrar:** los archivos se eligen también con un botón, y el reparto de minutos del plan de clase se cambia con las flechas. No se encontró otra acción que exija arrastrar.

El relevamiento fue un script temporal. Lo que importa quedó en la prueba permanente de TASK-017.

## TASK-017: recorridos con contenido

`tests/lector-recorridos-browser.test.mjs` es nueva y usa sólo el teclado, con cuentas y base propias:

- el estudiante responde los tres tipos de pregunta, revisa y entrega; el docente corrige, guarda, confirma y publica; el estudiante lee la devolución;
- la agenda se recorre con flechas, y se miden Mes, Semana y Día con eventos;
- se abren y cierran dieciséis ventanas y menús, y el asistente del aula;
- un código equivocado se anuncia y queda unido a su campo;
- en Foxy y en Mi estudio, la respuesta progresiva no se lee de a pedazos y su final se avisa;
- se responde una pregunta de una práctica, con el informe y un esquema en la misma conversación.

Las conversaciones de Foxy y la carpeta de estudio son respuestas de prueba de la API: no se usó un proveedor de IA ni se gastó saldo.

| Encontrado | Arreglo |
|---|---|
| «Entregar cuestionario» y «Volver a editar» tenían otro nombre para el lector | Se llaman como se ven; si faltan respuestas, el primero lo agrega |
| En la revisión, cada pregunta decía «Editar la respuesta 2» y no lo respondido | Dice la pregunta y la respuesta |
| La conversación de Mi estudio tenía un nombre que el lector no lee, y sus tarjetas saltaban de nivel | Título propio para el lector |
| Las letras V y F del dibujo de la hoja contaban como texto del botón | Son parte del dibujo |

**Errores de formularios:** ocho campos mostraban un error sin unirlo a su texto: muro (título, mensaje y respuesta), nota y devolución de Corregir, respuesta del trabajo práctico, correos de la invitación y nombre de una conversación de Foxy. Ahora están unidos, igual que el título y el contenido en los dos editores de Mi estudio. Una prueba lee el código y falla si un campo marca error y no dice cuál.

**Pruebas de TASK-015 y TASK-017**

- Grupo rápido entero: 4.076 en verde, 0 fallas. Galería, 325 de 325. `tsc`, límites, `docs:check` y registro de la suite, sin errores.
- Con la aplicación real, en verde: `lector`, `lector-recorridos`, `accesibilidad`, `brujula-complete`, Agenda, Notificaciones, colección del aula, corrección con IA y `p5-integration`.
- Con base y navegador, en verde: participación, cuestionario, trabajo práctico e historial de `p7`; corrección, publicación y correcciones de `p8`; los recorridos de cuestionario, evaluación y trabajo práctico de `p9`.
- Las pruebas que esperaban los nombres anteriores de los botones de entrega se actualizaron. `p7-questionnaire` encontró que el lector recibía un espacio antes de una coma; se corrigió y pasa.
- `p9-journey-helpers.mjs` tiene su contenido fijado por otra prueba: queda como estaba.

## TASK-018: guiones y cierre

- [Guiones](../verification/accesibilidad-guiones-lector.md): nueve recorridos y un PDF, con una tabla vacía para que la complete quien escuche.
- Al día: guía de diseño, propuesta, roadmap, mapa documental e issue #235.

## Límites

- **Nadie escuchó la aplicación con un lector de pantalla.** Las pruebas dicen qué recibe el lector, no cómo se entiende. Falta también el ensayo de los PDF.
- Las tareas completas se midieron en Chromium y a 1280 px. Las pantallas sin contenido, también a 375 px.
- Los campos de fecha y hora los dibuja el navegador; su foco interno no se mide.
- No se repitieron las pruebas de base de datos y servicios que no pasan por estas pantallas.
- H10 sigue abierto: las imágenes generadas por IA usan el título como texto alternativo. Resolverlo cambia el contrato.
- En la vista Mes, el tipo de evento se ve sólo por el color; la excepción está justificada arriba.

## Pull request

El usuario autorizó abrirlo contra `main` e integrarlo si los controles quedan en verde. Es el #240.

- El control del pull request quedó en verde. La corrida completa a mano (53010423390) falló en `owned-browser`, 211 de 212: `student-summary-scroll`. Dos pruebas quedaron sin correr por esa falla.
- **Causa:** se repite siempre y la trajo esta etapa. La página de esa prueba envolvía la pantalla en `fm3d-theme`, la clase del tema retirado, y por eso se dibujaba sin los estilos del producto. Ahí el título y el nombre de la tabla que son sólo para el lector se veían, el alto dejaba de ser entero y «Ver ficha» quedaba 0,4 px fuera del borde. En la aplicación esos textos no ocupan lugar.
- **Arreglo:** la página de la prueba usa `fmr`, como la aplicación. No se cambió ninguna comprobación, y ahora mide la pantalla con los estilos reales. Antes: 3 fallas de 3. Después: 3 de 3 en verde.
- La corrida completa siguiente (53019458604) terminó con sus ocho grupos en verde sobre `c27ef0e`. Se integró en `main` con un merge commit (`a0d1750`). Mientras tanto `main` había sumado documentos y un script de comparación de modelos, sin archivos en común.

**Primer paso pendiente:** que una persona pruebe los guiones con un lector real.
