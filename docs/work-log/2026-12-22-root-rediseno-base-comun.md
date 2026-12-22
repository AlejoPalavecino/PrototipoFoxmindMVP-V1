# 2026-12-22 — Base común del rediseño como la maqueta

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-020
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

- **Bordes:** los botones, los filtros, las tarjetas de opción y las zonas de subida usan el borde claro de la maqueta (`--fmr-linea-boton`). Los campos y las casillas conservan el oscuro, porque el borde es lo único que los marca y necesita contraste 3:1.
- **Tarjetas:** sombra suave en lugar de borde.
- **Componentes:** botones `oscuro` y `peligro`, `Interruptor`, `Avatar` con color estable por persona, `Desplegable` compacto, ancho y con ícono, y zona de subida con la bandeja de la maqueta. El programa de los asistentes usa esa misma zona.
- **Diálogos:** título más grande, pie claro y alertas centradas con Foxy. Las confirmaciones comunes ya las usan.
- **Página:** ancho de 1120 px, márgenes y títulos de la maqueta; Nunito en WOFF2 con cursiva real.
- **Menú:** el saldo y la búsqueda tienen su tamaño, el avatar es amarillo y el botón de plegar es una flecha simple. Ya no desaparece dentro de una actividad: allí sólo se ocultan la cabecera y las pestañas del aula.
- **Páginas sueltas:** la espera y la falla de la sesión se ven igual en todas las pantallas. Hay página propia para una dirección que no existe (404) y para una falla del servidor (500).

## Verificación

- Tipos, límites y documentación en verde. `verificar.mjs`: 230 de 230.
- Pruebas unitarias de la capa, el asistente y la cabecera del aula.
- Capturas de siete pantallas del docente a 1366 px, comparadas con la maqueta.
- La suite completa corre en el CI del pull request.

## Límites

- Las pantallas que todavía no siguen la maqueta por dentro van en los cortes siguientes.
