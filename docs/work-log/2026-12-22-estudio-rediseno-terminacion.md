# 2026-12-22 — Mi estudio, Foxy docente y chat común como la maqueta

- **Estado:** terminado
- **Autoría:** agente de estudio, coordinado por root
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md)
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

- **Chat común:** la lectura usa el tamaño y el interlineado de la maqueta. La ventana de una herramienta avisa el saldo agotado antes de enviar. El Historial agrupa por día.
- **Mi estudio:** tarjetas de resultado, sugerencia en banda, Temas, práctica, planificador, biblioteca, contexto, fuentes y diálogos con los componentes comunes. Las confirmaciones emergen y las fallas quedan en la pantalla.
- **Foxy docente:** la imagen y el esquema se ven dentro de su tarjeta y se piden en la misma ventana que el resto. El contexto se elige con un toque. Los temas se pueden elegir antes del primer mensaje. Los selectores y las casillas nativos pasaron a los del rediseño.
- **Sesión:** la espera y la falla usan la página común.
- **Retirado:** `FoxyChatLayout`, `foxy-wait`, `heredado-foxy.css`, cuatro módulos CSS y los selectores sin uso de `foxy.css` y `heredado-carpetas.css`. Las pruebas que sólo cubrían esas piezas se quitaron.

## Verificación

- Tipos de `apps/web`, límites, documentación e inventario en verde. `verificar.mjs`: 230 de 230.
- Pruebas unitarias de Mi estudio, Foxy y chat común, en tandas locales. Las que describían el diseño anterior se ajustaron.
- Capturas de la aplicación con datos sintéticos a 1366 y 390 px. De ahí salieron estas correcciones: la cabecera de unidad en Temas, la bienvenida que abría al final, el menú «⋯» cortado en el celular, los pasos del planificador recortados, dos totales distintos en el informe, el código `DOCX_IMAGES_OMITTED` a la vista e «Imágenes y esquemas», que desde un chat abierto empezaba en imagen.
- No se corrieron las pruebas de navegador ni las de base. La suite completa queda para el CI del pull request.

## Límites

- «Ver cómo lo pensó» no se hizo: el servidor no guarda las etapas y mostrarlas sería inventarlas (FX-5).
- Las capturas usan contenido sintético corto. No se vieron un plan, un quiz ni una rúbrica completos.
- Sin cambios de contratos, API, base ni permisos.
