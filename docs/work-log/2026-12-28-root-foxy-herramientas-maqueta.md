# Maqueta de las herramientas docentes de Foxy

- **Fecha:** 2026-12-28. **Rol:** coordinador, único escritor. **Rama:** `main`, base `884df495`, sin worktree propio.
- **Pedido:** «Armá la maqueta. Ventanas nuevas, fuentes y «Llevar al aula», sin tocar la aplicación». Responde a la [propuesta de calidad](../product/foxy-docente-calidad-propuesta.md) y usa sus cinco recomendaciones como supuesto de diseño, a validar sobre la maqueta.
- **Alcance:** `design/foxy-herramientas/`, su entrada en `.claude/launch.json` y este registro. No incluye `apps/`, `src/`, contratos, IA real, commit, push ni despliegue.
- **Trabajo ajeno en el árbol:** la comparación de modelos de IA sigue sin commit en la misma carpeta. No se toca.

## Criterios

1. Cada herramienta se configura en una ventana con el pedido, las fuentes y una vista de cómo va a quedar, que cambia con cada elección.
2. Las fuentes se ven y se cambian en la ventana, con el criterio «Mis fuentes y lo que sabe Foxy» o «Sólo mis fuentes». Hay estado sin materiales, sin aula y material ilegible.
3. «Llevar al aula» resuelve actividad o material, una o varias aulas y vista del alumno en una sola ventana. Lo que es sólo del docente no viaja.
4. No hay desplegables nativos ni `<details>`. Las opciones hermanas miden lo mismo y se separan con espacio.
5. Se puede usar con teclado y en 375, 1024 y 1440 px, sin desborde horizontal.

## Resultado

Primera versión de la maqueta, reemplazada por el rediseño de más abajo. Guía de uso, supuestos y límites en su [README](../../design/foxy-herramientas/README.md).

Comprobado con Playwright, con un script temporal fuera del repositorio:

- 37 direcciones a 375, 1024 y 1440 px: sin desborde horizontal, sin textos cortados, sin opciones de distinto ancho, sin `<details>` ni `<select>` y sin errores de consola.
- Teclado: abre con Enter, el foco no sale de la ventana, Escape cierra y el foco vuelve a la tarjeta.
- Recorridos: validaciones, fuentes, archivo sumado, ajuste, fallo y reintento al generar, varias aulas con tema sin coincidencia, pesos que no suman 100, fallo en una sola aula, aula sin materiales y trabajo sin aula.
- La consigna del alumno no lleva las notas del docente en el recorrido desde un plan.
- Contraste calculado de los ocho tonos: desde 4,5:1 sobre su fondo suave y sobre blanco.

Fallos encontrados y corregidos: los botones de cerrar de «Llevar al aula» no cerraban, el ticket para imprimir traía la respuesta y renglones que se salían de la hoja. Una corrida en paralelo saturó el servidor de Python; se repitió leyendo los archivos del disco.

No se probó con lector de pantalla, con otros navegadores ni con docentes. No se corrieron las suites de la aplicación, porque no se tocó. Sin commit.

## Revisión del usuario y direcciones visuales

El mismo día el usuario respondió: «No me convence el diseño visual, podemos mejorarlo y cambiarlo?». Se armó `design/foxy-herramientas/direcciones.html` con tres direcciones de «Planificar una clase»: el aula de Foxy, la clase en el tiempo y el sendero. Las demás ventanas siguen con el diseño anterior.

Se revisaron a 375, 1024 y 1440 px: sin desborde horizontal, sin textos cortados y sin errores de consola. En la barra de tiempo se probaron el arrastre y las flechas del teclado. No se midió el contraste ni se probó con lector de pantalla.

## Rediseño sobre el Foxy AI existente

El usuario no eligió ninguna dirección. Pidió un diseño nuevo en `index.html`, con animaciones al enviar y al responder, y mejor interior en cada herramienta, sin alejarse de lo que ya hay: «mejorar lo que ya existía». Se miró la aplicación local con una cuenta sintética, sin enviar nada, y se rehízo la pantalla a partir de ella. Los cambios están en el [README](../../design/foxy-herramientas/README.md).

Comprobado con Playwright y un script temporal fuera del repositorio:

- Chat, menú, paneles, las siete ventanas en sus tres partes, los resultados y «Llevar al aula» a 375, 1024 y 1440 px: sin desborde horizontal ni errores de consola.
- Los mismos recorridos con movimiento reducido, a 1440 px.
- Envío, detener, otra versión, fallo y reintento, nueva conversación, búsqueda, filtros, renombrar y borrar en el Historial, Copiar, cambio de aula, aula sin materiales y ajustes.
- Barra de tiempo: arrastre a 1024 y 1440 px, no a 375; flechas en los tres anchos.
- Teclado en el menú de herramientas; el foco vuelve al cerrar.
- Contraste de los textos en 375 y 1440 px: 4,5:1 o más, y 3:1 en los títulos grandes. No incluye los textos de la hoja en miniatura, los de ejemplo dentro de los campos ni el aviso flotante.

Fallos encontrados y corregidos: la bienvenida tapaba el redactor al irse, el nombre del aula se cortaba, el turno nuevo quedaba 24 px más abajo y la cabecera desbordaba a 1024 px.

No se probó con lector de pantalla, en un teléfono real, en Firefox o Safari ni con docentes. Esta tarea no escribió en `apps/`, `src/` ni `tests/`: los cambios que hay ahí son de otra sesión. Sin commit.

## «Llevar al aula», segunda versión

El usuario pidió: «Mejorar la pantalla de cómo se hace, digamos, el llevar al aula. Creo que ese flujo lo podemos mejorar aún más». Se rehízo la ventana dentro de la maqueta: `js/llevar.js` y sus estilos, dos dibujos y el aviso «Ya está en el aula» en la creación. Las decisiones y supuestos están en el [README](../../design/foxy-herramientas/README.md).

Comprobado con Playwright y un script temporal fuera del repositorio:

- Las tres partes de «Llevar al aula» con las siete creaciones, a 375, 1024 y 1440 px: sin desborde, sin `<select>` ni `<details>`, y contraste de 4,5:1 o más.
- Tema faltante, fecha propia de un aula, calendario con flechas, día con otra entrega, sin fecha, consigna vacía, pesos que no suman 100, borrador y material.
- Falla de Foxy, falla en una sola aula con reintento, y cierre de la ventana mientras Foxy escribe.
- Salida completa de las siete creaciones, como actividad y como material cuando corresponde; plan sin ficha, sólo tarjetas y sin aula de origen.
- Los recorridos con movimiento reducido, a 1440 px.
- Regresión del chat y de las siete herramientas en los tres anchos.

Fallos encontrados y corregidos: el pie de la ventana dejaba de actualizarse, con la confirmación abierta se podía desarmar un peso o sumar una consigna vacía y asignar igual, con una sola aula la fecha general y la del renglón podían no coincidir, los nombres de aula se partían en «2.°» y las hojas que vuelan salían desde fuera de la pantalla en celular.

Siguen sin probarse el lector de pantalla, un teléfono real, Firefox, Safari y docentes. Sin commit.

**Aprobado por el usuario el 2026-12-28** («Lo apruebo»): el diseño y el flujo de «Llevar al aula» en la maqueta. La aprobación no incluye implementarlo en la aplicación ni hacer commit. Después aprobó también el chat y las ventanas de las siete herramientas («Apruebo todo»), con el mismo alcance: sólo el diseño. Las direcciones de `direcciones.html` quedan como referencia no elegida.

**Primer paso pendiente:** que el usuario autorice por qué corte empezar en la aplicación. Antes de implementar «Llevar al aula» hay que decidir la fecha por aula, de dónde salen las entregas que marca el calendario y la hora de cierre.
