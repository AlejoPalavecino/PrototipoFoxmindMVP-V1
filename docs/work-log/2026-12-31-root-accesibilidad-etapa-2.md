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
