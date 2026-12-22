# 2026-12-22 — La vista del chat queda en el inicio del intercambio

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** tercero de los cuatro cortes autorizados el 2026-12-22.
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-014

## Cambios

- Al enviar en Foxy o en Mi estudio, la vista baja hasta que el mensaje propio queda arriba y no se mueve mientras llega la respuesta. Antes seguía el final y el texto se corría al leer.
- Una respuesta corta se sigue viendo entera al final.
- Seguir leyendo más abajo no devuelve la vista. Quien sube a la historia conserva su lugar, y «Ver mensajes nuevos» lo lleva al inicio del intercambio.
- Una conversación se abre en su final, como en la maqueta.
- El texto sigue siendo el real, a medida que llega.

## Verificación

- `chat-follow.test.mjs`: caso nuevo del anclaje.
- `verificar.mjs`: 224 de 224, con una página nueva `/chat` en 375 y 1440 px. Incluye la respuesta que llega entera: la primera versión quedaba a 2 px del borde porque medía el mensaje en plena animación.
- Recorrido en el navegador con proveedor sintético, en Foxy docente y en una carpeta.
- Pruebas de Foxy y Mi estudio, tipos, límites y documentación en verde. La suite completa corre en el CI del pull request.
