# 2026-12-22 — «Copiar» y «Otra versión» en las respuestas

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** cuarto de los cuatro cortes autorizados el 2026-12-22.
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-015

## Cambios

- Mi estudio: las respuestas de texto y lo que se lee entero en el chat (explicación, apunte, resumen y repaso) ofrecen «Copiar» y «Otra versión».
- Foxy docente: la respuesta libre suma las dos acciones. Las tarjetas de herramientas ya las tenían.
- «Otra versión» muestra al lado «Usa saldo de IA». Con el saldo agotado abre su detalle y no envía nada.
- Es un envío nuevo con el contrato actual: repite la pregunta con los temas elegidos ahora, o el pedido de herramienta con sus opciones, temas y fuentes. La respuesta anterior queda.
- Copiar es una sola pieza (`AccionesRespuesta`), que Foxy ya usaba en sus tarjetas.

## Fuera de alcance

- «Convertir en actividad» y «Guardar en la biblioteca» desde una respuesta libre: van en un corte aparte, sin autorizar.
- Prácticas, planes de repaso, esquemas e imágenes de Mi estudio no suman acciones en el hilo: se vuelven a preparar desde el Historial.

## Verificación

- Pruebas nuevas en `rediseno-estudio-acciones` y `rediseno-foxy-resultado`; Foxy, Mi estudio y chat común en verde.
- Recorrido en el navegador con la web compilada y proveedor sintético: Foxy docente a 1366 y 390 px, una carpeta de Mi estudio a 1366 px (respuesta de texto) y a 390 px (explicación). Copia el texto, «Otra versión» suma una respuesta nueva y nada desborda.
- Tipos, límites y documentación en verde. La suite completa corre en el CI del pull request.

## Límites

- «Copiar» lleva el texto con sus marcas de formato (`##`, `**`), igual que ya hacían las tarjetas de Foxy.
- El caso sin saldo se probó con pruebas automáticas, no en el navegador.
- Encontrado y sin tocar: el diálogo «Agregar material» de la carpeta (`study-upload.tsx`) se ve sin estilos, con «Cargar archivo» como texto suelto.
