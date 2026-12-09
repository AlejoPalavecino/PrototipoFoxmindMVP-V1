# 2026-12-09 · Actividades con el rediseño

- **Alcance autorizado:** corte 7 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, autorizo el corte 7» el 2026-12-09. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-actividades.md](../../odd/tasks/rediseno-actividades.md).
- **Decisiones del usuario (2026-12-09):**
  - Alcance: diseño nuevo más «Cómo se corrige» (AT-12), con migración aditiva.
  - AT-12: con rúbrica, con nota o sin nota; se elige al crear y se cambia hasta la primera entrega. Sin nota: cuenta para el cumplimiento, no para promedios, «Para reforzar» ni la distribución de notas; nunca como cero.
  - AT-2: desarrollo, selección simple y múltiple con puntos; verdadero o falso como atajo que crea una selección simple.
  - AT-22: guardado explícito, aviso de cambios sin guardar y el conflicto actual, sin cambiar el contrato.
  - AT-13: Logrado, En proceso e Inicial como 10, 6,5 y 3 en `rubricMarks`; un puntaje que no coincide se muestra como número.
- **Por las reglas del mapa:** se conservan AT-5, AT-7, AT-9, AT-14, AT-15, AT-17, AT-18 y D-P4. No entran AT-20, el modo de entrega, las consignas estructuradas, el archivo extra, PowerPoint ni el aviso de Foxy terminada. La corrección con IA a pedido es el corte 14. Cada cambio de contrato va en su propia parte, con su migración aditiva; las migraciones llegan al entorno local del usuario sólo cuando él corre `local:up`.
- **Partes previstas:** 7.0 direcciones; 7a contrato de «Cómo se corrige» y creación; 7b ver la actividad y sus entregas; 7c resolver como estudiante; 7d corregir; al final, retiro de la isla, `ClassroomWorkspace` y los estilos anteriores.

## Parte 7.0 · Una dirección por actividad

Rama `claude/rediseno-actividades-rutas`, apilada sobre la 5k. Tarea TASK-001.

### Qué se hizo

- `aula-rutas.ts`: `aulaHref(id, 'activities', '', actividad)` arma `/aulas/<id>/actividades/<actividad>` y `rutaAula` la lee con `actividad` y la forma vieja `/mis-aulas?aula=<id>&actividad=<actividad>`. La actividad no admite consulta.
- La pantalla le pasa esa forma vieja a `useAgendaTarget`, que ya abría la actividad: `Activities.tsx` no cambia.
- `aulaDesdeVieja` convierte `?aula=…&actividad=…` en la dirección de la actividad; `aulaPageProps` también manda ahí `/aulas/<id>/actividades?actividad=…`, la forma que dejaba la 5a.
- La agenda abre la actividad con la dirección nueva. Volver a la misma pestaña conserva la actividad.

### Límites

- Abrir o cerrar una actividad desde la lista todavía no cambia la dirección: pasa lo mismo que con `?actividad=`. Va con la 7b, que rehace esa vista.
- Las subvistas de entregas y corrección se agregan con sus partes.
