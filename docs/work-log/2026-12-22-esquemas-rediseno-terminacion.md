# 2026-12-22 — Esquemas, apunte y hoja PDF como la maqueta

- **Estado:** terminado
- **Autoría:** agente de esquemas, coordinado por root
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md)
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

- **Esquemas en pantalla:** cada tipo tiene su dibujo en HTML. El árbol abre y cierra ramas, el proceso y la línea de tiempo avanzan paso a paso, también con las flechas del teclado, el cuadro resalta diferencias y causa y consecuencia sigue la cadena completa.
- **«Ponete a prueba»:** los casilleros se tocan en el dibujo y se completan desde el banco. Ya no hay una segunda lista de casilleros.
- **Presentar:** el mismo dibujo, paso a paso y a pantalla completa, con las flechas, Inicio y Fin. La explicación no adelanta los pasos que faltan.
- **Apunte:** los bloques llevan su etiqueta al costado, de 150 px, y la pasan arriba en pantallas angostas.
- **PDF de un esquema:** figura para papel con los colores de la maqueta, cada parte con su número y cada relación con su letra. Debajo, la leyenda con esos números y letras. El cuadro comparativo va como tabla.
- **PDF descargado de un apunte:** etiqueta de cada bloque al costado y tablas con celdas redondeadas.
- **Vista previa:** dice el título y cuántas hojas tiene, y usa el texto de la maqueta.
- **Controles:** los botones del lector, del editor y de las descargas son los comunes. Se retiraron cuatro hojas de estilo viejas y el texto del esquema para el PDF anterior.

## Decisiones

- El PDF publicado en Biblioteca (`foxy-pdf-v3`) no cambia. La etiqueta al costado es la opción `sideLabels`, que sólo pasa la descarga del navegador. Cambiarlo ahí pediría una versión de render nueva y una migración.
- `diagramLayout`, el modelo y la imagen descargable tampoco cambian: la imagen sigue siendo la del servidor.
- La plantilla anterior de lo guardado (DO-9) sigue igual.

## Verificación

- El mismo documento, con las opciones del servidor, da el mismo archivo byte a byte antes y después del cambio.
- `verificar-esquemas.mjs`, que ahora corre dentro de `verificar.mjs`: 272 de 272 en total, 42 de los esquemas. Recorre todos los tipos, el apunte y el editor a 390 y 1366 px, el teclado, la práctica, Presentar y la vista previa.
- Capturas de cada tipo, del apunte, del editor y de los PDF, comparadas con la maqueta.
- Pantallas reales en la vista previa sintética, a 1366 y 390 px: el lector de Mi estudio y el de Foxy docente, con esquemas de prueba en lugar de la respuesta sintética.
- Pruebas unitarias que nombran lo tocado: 768 de 769 en 114 archivos. La que falló pedía más de 50 hojas de estilo; se ajustó ese mínimo a 40 porque se retiraron cuatro, y su archivo pasa. Tipos, límites, documentación e inventario, en verde.
- Pruebas nuevas de la figura de papel, la leyenda, las etiquetas al costado y el acomodo del mapa.

## Límites

- El navegador de prueba no trae visor de PDF: las hojas se revisaron convirtiendo el archivo descargado a imagen.
- A 390 px, el pie del lector docente ocupa tres filas; su estilo es de la hoja de Foxy.
- En un mapa de doce ideas la letra de la figura impresa queda chica; la leyenda repite todo el texto.
