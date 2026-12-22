# 2026-12-22 — Diálogo «Agregar material»

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «Sí, corregí también el diálogo «Agregar material»».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-016

## Cambios

- El diálogo usa la zona de subida común, así que ahora también acepta arrastrar el archivo.
- Muestra el archivo elegido con su peso y su estado. «Cargar archivo», «Consultar validación» y «Reintentar agregar material» pasan a ser botones del rediseño.
- Un formato o un tamaño que no se admite se avisa al elegir el archivo, con los mismos textos. Las reglas y los topes no cambian.
- Si el archivo se cargó pero no se pudo agregar a la carpeta, el error se ve dentro del diálogo. Antes quedaba tapado detrás.
- Mientras el archivo se valida, «Cargar archivo» no se ofrece, para no cargarlo dos veces.

No cambia contratos ni datos.

## Verificación

- Prueba nueva en `rediseno-estudio-acciones`: elegir, rechazar, topes por tipo, carga y validación pendiente.
- Recorrido en el navegador con la web compilada y proveedor sintético, a 1366 y 375 px: rechaza un video, muestra el PDF elegido, lo carga y aparece en la biblioteca. Nada desborda.
- Tipos, límites y documentación en verde. La suite completa corre en el CI del pull request.
