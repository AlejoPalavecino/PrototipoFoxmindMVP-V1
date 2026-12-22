# 2026-12-22 — Biblioteca y actividades como la maqueta

- **Estado:** terminado en la rama local; sin publicar
- **Autoría:** agente de actividades, coordinado por root
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md)
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

### Biblioteca y crear

- **Subir material:** archivo, título, destino y uso van en un solo diálogo. Elegir otro destino mientras se carga pide confirmación.
- **Biblioteca:** los materiales son filas de una sola tarjeta, con la hoja de su tipo de archivo, y el filtro es una píldora.
- **Lector:** muestra las hojas del PDF o la imagen, los datos en renglones y las acciones en el pie.
- **Actividades:** título, segmentado y una tarjeta con filas.
- **Crear a mano:** dos pasos con tarjetas, temas como fichas, preguntas en renglones numerados y archivos de consigna opcionales con la operación que ya tenía la API.
- **Crear con Foxy:** el pedido usa opciones, ideas y materiales marcables. La propuesta es una hoja continua y la evidencia sigue antes de «Usar» (AT-9).
- **Rúbrica:** editor con peso y barra del total; tabla con peso, criterio y qué se espera ver.
- **Retirado:** `MaterialCatalog`, `MaterialReader` y sus hojas, `publishing.module.css`, `ActivityAuthoring.module.css` y `heredado-rubrica.css`.
- **Comunes:** `OcurrenciaPlazo` usa las opciones del rediseño y `.fmr-datos` pasa a `resolver.css`.

### Entregar, corregir y nota

- **Página de la actividad:** consigna con el objetivo en un pozo y, al costado, «Cómo se evalúa» y «Entrega». El docente tiene «Corregir N entregas», «Editar» y un menú con lo demás. Los materiales se listan en la página.
- **Tu entrega:** el estudiante la ve al lado de la consigna, con la zona de archivos, el comentario y «Entregar trabajo». Entregada, muestra a Foxy y lleva a la devolución.
- **Cuestionario:** «Antes de empezar», sendero de preguntas, opciones con letra y repaso en la página antes de confirmar. El pie ya no flota. El resultado sigue saliendo sólo al publicar (AT-18).
- **Entregas:** barra de estado y tabla con avatar; quien no entregó también figura.
- **Corregir:** el archivo entregado se ve en la página con la vista previa que la API ya ofrecía. La devolución va debajo y, al costado, Foxy, la nota y la rúbrica. Mientras Foxy corrige, una banda recorre la entrega.
- **Nota publicada:** tarjeta con Foxy, la nota y «Lo que te escribió tu docente».
- **Controles:** el estudiante de la primera entrega se elige con el desplegable del rediseño y la rectificación confirma en un diálogo.
- **Retirado:** las reglas de intentos y corrección de `heredado-academico.css`. `grading.module.css` queda sólo con lo que usa Progreso.
- **Pruebas:** `descendants` reconoce el botón del rediseño como el `<button>` que dibuja. La prueba de la altura reservada por el pie flotante pasa a comprobar que el pie no flota.

## Verificación

- Tipos, límites, documentación e inventario en verde. `verificar.mjs`: 230 de 230.
- Pruebas unitarias: 232 archivos que leen lo cambiado o usan el ayudante común. Las que fallaban por el diseño anterior se actualizaron y pasan por separado.
- Recorrido real en Chromium a 1366 y 390 px, con la API y la base propias: el estudiante sube un PDF, entrega y ve el comprobante; resuelve y entrega un cuestionario; el docente abre las dos entregas y una corrección publicada.
- «Corregir con Foxy» se vio mientras corre y con la falla. La propuesta lista no se vio en la aplicación: la siembra no tiene proveedor.
- Capturas a 1366 y 390 px comparadas con la maqueta.

## Límites

- `activity-input-limit-host` y `classroom-ai-configuration` fallan si comparten proceso con pruebas que reemplazan el SDK de Google; solas pasan. `database.test.mjs` necesita su base aislada.
- Las pruebas de navegador e integración se ajustaron a los textos nuevos, pero no se corrieron acá: dependen del CI.
- Los contratos y los datos no cambian. Las consignas estructuradas, el archivo extra del pedido y el modo de entrega de la maqueta siguen fuera por decisión.
