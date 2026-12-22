# 2026-12-22 — Selector del Semáforo

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «Sí, corregí también la alineación del selector del Semáforo».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-017

## Cambios

- El selector de aula reservaba 240 px, pero su botón es más angosto y quedaba a la izquierda de ese espacio. Ahora mide lo que su botón y llega al borde derecho de la tarjeta.
- En celular, donde baja a su propia línea, también va a la derecha, como el orden de «Por acompañar».
- La lista se abre anclada al borde derecho, para no salirse de la tarjeta.

No cambia contratos ni datos.

## Verificación

- `verificar.mjs` completo en verde, con la alineación y la lista abierta comprobadas a 375, 1024 y 1440 px.
- Límites, documentación y pruebas de Inicio en verde. La suite completa corre en el CI del pull request.
