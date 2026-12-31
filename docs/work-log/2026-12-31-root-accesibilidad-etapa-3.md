# Accesibilidad, etapa 3: leer en voz alta

- **Fecha:** 2026-12-31
- **Agente:** root
- **Rama:** `claude/funny-meitner-0p3wvc`, sobre `main` en `a0d1750`
- **Autorización:** «Cuando esté integrado, arrancá con la etapa 3» y «Cuando termines la etapa 3, abrí el pull request». Después, «Si queda todo en verde, integrá también la etapa 3». Autoriza commit, push a la rama, abrir ese pull request e integrarlo en `main` con los controles en verde. No concede contratos, migraciones, un proveedor de voz pago ni despliegue.
- **Tablero:** [odd/tasks/accesibilidad.md](../../odd/tasks/accesibilidad.md), TASK-019 a TASK-022.

## Qué se puede hacer ahora

Un botón «Escuchar», a la vista para todas las cuentas, lee en voz alta:

- las respuestas de Foxy, junto a «Copiar», y las creaciones que quedan en la conversación;
- los apuntes, documentos y esquemas, también en «Ver en grande»;
- la consigna de una actividad y cada pregunta con sus opciones;
- la devolución publicada, y las respuestas con su orientación;
- los materiales de texto de la biblioteca.

Mientras lee, el botón pasa a ser un reproductor: pausar, seguir, detener y velocidad (0,75, 1, 1,25 y 1,5). La oración que suena queda marcada y la página la acompaña. En el panel Accesibilidad, «Leer en voz alta» tiene la velocidad y la voz.

## Decisiones

- **Voz.** Sólo voces en español con `localService`, el dato con el que el navegador declara que están en el dispositivo. Las que mandan el texto a un servidor se descartan, y si el navegador no lo asegura, también. En Android la voz la pone el motor del sistema: el navegador la informa como local y FoxMind no puede ver qué hace por dentro. Quedó dicho en la política de privacidad.
- **Qué se lee.** Lo que está dibujado en la página, no el texto original. Así no hay signos de formato que limpiar uno por uno y la marca cae justo sobre lo que suena.
- **La marca.** Usa la marca de texto del navegador (`CSS.highlights`), que no toca lo que dibujó la aplicación. Donde no existe, se recuadra el bloque.
- **Una frase por vez.** Algunos navegadores cortan las lecturas largas. También permite cambiar la velocidad en el momento, que vuelve a empezar la oración.
- **Pausar.** Corta la voz y al seguir repite la oración desde el principio, porque la pausa propia del navegador no funciona igual en todos.
- **Guía sin camino exacto.** Los menús para instalar una voz cambian con cada versión del sistema, así que el panel dice dónde buscar.

No cambió ningún contrato ni la base: `readingSpeed` está en la cuenta desde la etapa 1. Tampoco la política de seguridad de contenido. No se agregó ninguna dependencia ni se gastó IA.

## Encontrado y corregido

| Encontrado | Arreglo |
|---|---|
| El panel Accesibilidad y la fila de acciones de los mensajes compartían la clase `fmr-acc`. Desde la etapa 1, «Copiar» y «Otra versión» tenían el ancho del panel | El panel tiene su propia clase |
| Al aparecer el reproductor, el chat bajaba solo hasta el final y tapaba la oración | Mientras lee, el chat no se mueve por su cuenta |
| La oración podía quedar debajo de la barra de arriba | Al acompañar se descuentan las barras fijas |
| En el celular, el reproductor con las demás acciones tapaba más de la mitad del texto | Mientras lee quedan sólo sus controles |
| Una respuesta con un título propio saltaba del primer nivel al tercero | Cada respuesta empieza con el título «Foxy», para el lector |

## Pruebas

- Grupo rápido entero: 4.088 en verde, 0 fallas. Galería, 325 de 325. `tsc`, límites, `docs:check` y registro de la suite, sin errores.
- `tests/lectura.test.mjs` es nueva: cortes, voces aceptadas y motor. Comprueba también que un solo archivo habla y que pide las voces por el filtro.
- `tests/lectura-browser.test.mjs` es nueva y pasa: recorre la aplicación real con una voz simulada, cuentas propias y sin proveedor de IA. Cubre los textos de la lista, el teclado, la marca, la velocidad que vuelve en otro equipo, el celular con la letra al máximo, la falla de la voz, el cambio de pantalla y el caso sin voz.
- Con la aplicación real, en verde: `lector`, `lector-recorridos`, `accesibilidad` y `brujula-complete`; también el resumen de estudiantes, perfil, corrección con IA, biblioteca (`p6`), participación, cuestionario e historial (`p7`), corrección y publicación (`p8`) y los tres recorridos de `p9`.
- Esas pruebas se corrieron antes de sumar lo último de `main`, que no tiene archivos en común. La corrida completa de GitHub es sobre el resultado.

## Integración

- Pull request #243 contra `main`. Sus controles y la corrida completa (53028602149) terminaron en verde sobre `023133f`. Se integró con un merge commit (`bc52afc`), y el control de `main` sobre ese commit también pasó (53035987720). No está desplegado.
- **Una falla en `main` antes de integrar.** El control de `main` con la etapa 2 (`a0d1750`, corrida 53028521350) falló en «F4: el PNG del servidor dibuja cada tipo de forma determinista», de `tests/foxy-diagram-catalog.test.mjs`. El dibujo de esquemas en el servidor tiene un plazo fijo de 3 s y la prueba cortó a los 3,3 s; en otras diez corridas tardó entre 0,8 y 1,5 s. La causa se dedujo de esos tiempos y del punto donde salió el error, porque el hilo que dibuja descarta el mensaje original. Las etapas 2 y 3 no tocan ese código. Se repitió una vez y pasó.
- Ese plazo sigue igual: corregirlo queda como tarea aparte, sin autorizar.

## Primer paso pendiente

Que una persona siga los [guiones](../verification/accesibilidad-guiones-lector.md) con un lector de pantalla real y con la voz de cada navegador y dispositivo.

## Límites

- **Nadie oyó una voz real.** Este entorno no tiene voces instaladas: las pruebas usan una simulada, que comprueba qué se manda a decir, con qué voz y a qué velocidad. Falta el ensayo en Chrome, Firefox, Safari, Android y iPhone que pide la issue; el [guion 11](../verification/accesibilidad-guiones-lector.md) es para eso. Hasta entonces ese criterio de aceptación no está cumplido.
- La calidad y la pronunciación dependen del dispositivo. Las fórmulas y los signos matemáticos se dicen como los diga esa voz.
- No tienen «Escuchar» las preguntas de la práctica de Mi estudio, el muro ni la revisión de un quiz docente: no estaban en el alcance de la issue.
- Los archivos (PDF, Word) no se leen: sólo el texto que está en la página.
