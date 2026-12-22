# 2026-12-22 — Revisión final del rediseño y retiro de lo que quedaba sin uso

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-027
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

- **Unidades y temas:** el asistente de aulas y el de carpetas de Mi estudio comparten un solo editor, `apps/shared-ui/rediseno/editor-recorrido.tsx`. Mi estudio todavía mostraba el editor anterior.
- **Retiro:** salen las hojas heredadas (académico, carpetas, íconos, aula y la de notas), la ilustración y la portada anteriores, y el acceso viejo de notificaciones. Las clases que seguían en uso pasaron a nombres del rediseño.
- **Progreso:** sus tarjetas y textos chicos toman los estilos del rediseño.
- **Foxy:** en el teléfono, las acciones de una creación entran de a dos por renglón.

## Lo que se conserva

- Las diferencias por decisión de la sección 6 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md).
- Contratos, datos y reglas: ninguno cambia.

## Verificación

- Capturas de todas las pantallas de docente y estudiante a 1366 y 390 px, comparadas con la maqueta. Ninguna se desborda a lo ancho. La revisión encontró dos textos de Progreso que habían bajado de renglón, ya corregidos.
- `verificar.mjs`: 273 de 273. Tipos, límites y documentación en verde. La búsqueda de clases de CSS sin uso no encuentra ninguna.
- La suite completa corre en el CI del pull request.
