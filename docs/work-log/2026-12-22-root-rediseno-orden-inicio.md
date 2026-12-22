# 2026-12-22 — Orden de Entregas y Consultas en Inicio

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «Sí, aplicá las recomendaciones y arrancá con los cuatro cortes». Éste es el primero.
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-012

## Alcance

La especificación dice que Inicio docente ordena Entregas por recepción y Consultas por última actividad, en ambas direcciones. La API y `use-home` ya lo hacían, pero el rediseño había quitado el control.

## Cambios

- `PorAcompanar` muestra «Más antiguas primero» y «Más recientes primero» en cada pestaña, con elección independiente.
- El control aparece con más de una fila y se desactiva mientras se reordena. Elegir el orden vigente no pide nada.
- La guía de Inicio deja de decir que no hay control.
- AGENTS.md registra las seis decisiones de la sección 8 y los cuatro cortes autorizados.

Sin cambios de contrato, API ni datos.

## Verificación

- `rediseno-inicio-docente` y `teacher-home-polish`: 28 pruebas pasan.
- `verificar.mjs`: 211 de 211, con el control en 375, 1024 y 1440 px.
- Tipos, límites, inventario y enlaces de documentación en verde.
- La suite completa corre en el CI del pull request; no se repitió en local.

## Límites

La elección no se recuerda al recargar Inicio.
