# 2026-12-22 — Mis aulas y el aula como la maqueta

- **Estado:** terminado en la rama local `wt/aulas`; lo integra el coordinador
- **Autoría:** agente de aulas, coordinado por root
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-020 en adelante
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

- **Cabecera del aula:** dibujos blancos y suaves, íconos y línea de pestañas a todo el ancho. El estudiante tiene «Mi carpeta de estudio», o «Estudiar esta aula» si todavía no la creó.
- **Plan:** los puntos caen sobre la línea. El desfase venía de un `padding: 0` para listas que le ganaba al del recorrido. El tema abierto mide hasta 640 px, con pares de botones iguales, «Marcar como dado en clase» oscuro y, para el estudiante, «Estudiar este tema con Foxy».
- **Muro:** una sola tarjeta con filas, el tipo sin mayúsculas y «Publicar» oscuro. Conserva título, tipo, editar, borrar y fijar.
- **Estudiantes:** tira de entregas en lugar de `<meter>`, código copiable arriba e invitación en el estado vacío.
- **Ajustes:** 760 px de ancho, portadas chicas y código grande con «Copiar», «Invitar por correo» y «Generar un código nuevo», que ahora pide confirmación.
- **Diálogos:** invitar, ingresar con código, aula creada con su código y confirmaciones con Foxy.
- **Asistente:** opciones y portadas con la selección naranja, subida y análisis dentro del segundo paso con «Foxy trabajando», revisión en filas y controles del rediseño en la zona horaria y en la propuesta.
- **Mis aulas:** línea de pestañas a todo el ancho, contadores neutros y confirmaciones como aviso emergente.
- **Ficha y «Lectura de Foxy»:** la hoja propia reemplaza a `teacher-support.module.css`; las esperas de IA usan el cargador común.
- **Retirado:** `teacher-support.module.css`, `classroom-experience.module.css`, `WizardPlanSource`, `WizardCover` y las reglas viejas que quedaron sin uso.

## Verificación

- Tipos, límites, documentación e inventario en verde. `verificar.mjs`: 230 de 230.
- Pruebas unitarias relacionadas con lo tocado. Las del asistente parten de la corrección `a529b32` de main, que se incorporó con el mismo contenido.
- Pruebas con navegador y servicios propios: colección, cabecera y rutas del aula, `p5-integration`, `brujula-complete-browser`, `p6-plan`, `p6-wall`, `p8-progress`, `p8-publication-tp`, `p9-mail-recovery`, `p9-membership-journey`, `p9-home` y `student-summary-scroll`.
- `p9-home-recovery` falló primero: el aviso emergente se dibuja dentro del menú móvil abierto y el ayudante de la prueba esperaba su reloj, que queda en pausa con el puntero encima. El ayudante ahora espera sólo la entrada del menú y la prueba pasa.
- Capturas a 1366 y 390 px comparadas con la maqueta: Mis aulas, plan, muro, estudiantes, ajustes y progreso para el docente; Mis aulas, plan, muro y progreso para el estudiante. También invitar, código nuevo, archivar, ficha, historial, ingreso con código, compañeros, los cuatro pasos del asistente con sus esperas y el aula creada (este último, sólo a 1366).
- No se vieron con datos: el informe de escritura (apagado en el entorno sintético), un historial con exalumnos, la «Lectura de Foxy» en curso y la acción «Mi carpeta de estudio» con una carpeta ya creada (cubierta por prueba unitaria).

## Límites

- La tira de entregas dice cuántas llegaron a término, no cuáles: el contrato no trae el detalle por actividad.
- «Guardado ayer» en los borradores necesita un dato nuevo del contrato; no se hizo.
- No cambian contratos, permisos ni datos.
