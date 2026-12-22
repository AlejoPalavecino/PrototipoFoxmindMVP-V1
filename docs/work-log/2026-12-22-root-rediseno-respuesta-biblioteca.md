# 2026-12-22 — «Guardar en la biblioteca» desde una respuesta libre

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «Sí, sumá «Guardar en la biblioteca» desde una respuesta libre».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-019

## Cambios

- Una respuesta libre de Foxy docente ofrece «Guardar en la biblioteca» junto a «Convertir en actividad», si el docente tiene un aula no archivada.
- Abre directo «Llevar a Biblioteca», el panel de las demás creaciones: aula, título, unidad y tema, preparar el PDF, revisarlo y confirmar.
- Se quita la restricción del corte anterior, que ocultaba Biblioteca en el recurso de una respuesta libre.

La API ya publicaba cualquier texto guardado. No cambian contratos ni datos.

## Diferencia con la maqueta

La maqueta guarda en un clic. Se conserva la regla vigente (FX-6): destino, preparación, revisión y confirmación.

## Verificación

- Pruebas del botón y del panel: abre Biblioteca sin preparar ni publicar nada, y al volver sigue disponible Actividades.
- Recorrido en el navegador con proveedor sintético, a 1366 y 390 px, desde la pregunta hasta el material publicado en la Biblioteca del aula. «Publicar en Biblioteca» queda deshabilitado hasta marcar la revisión.
- `verificar.mjs`: 230 de 230. Tipos, límites y documentación en verde.
- La suite completa corre en el CI del pull request.

## Límites

- La respuesta guardada no aparece en Creaciones. Se vuelve a abrir desde la conversación.
