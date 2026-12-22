# 2026-12-22 — Trazo de los íconos

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** segundo de los cuatro cortes autorizados el 2026-12-22.
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-013

## Cambios

- Los íconos siguen siendo Lucide y pasan de 1,5 a 1,8 de trazo, como la maqueta.
- El grosor lo fija `FoxmindIcon` y ya no cada símbolo de `icons.svg`. Antes el sprite tapaba el CSS: el tilde de la opción elegida y el del color en Agenda pedían trazo 3 y salían finos.
- El tilde de los pasos hechos del asistente también usa trazo 3, como la maqueta.

## Verificación

- Prueba nueva: `tests/rediseno-iconos.test.mjs`.
- `verificar.mjs`: 211 de 211. Capturas del armazón e Inicio comparadas con las anteriores: nada cambia de lugar.
- Tipos, límites, inventario y documentación en verde. La suite completa corre en el CI del pull request.
