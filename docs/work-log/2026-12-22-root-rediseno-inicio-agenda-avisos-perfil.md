# 2026-12-22 — Inicio, Agenda, Notificaciones, Perfil y Acceso como la maqueta

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-026
- **Lista completa:** [diferencias pendientes](../verification/2026-12-22-rediseno-pendientes.md)

## Cambios

- **Inicio:** las filas ocupan todo el renglón y se resaltan al pasar, sin cajas ni rayas. «Entregas» y «Consultas» muestran su cantidad en una insignia. El primer pendiente del estudiante lleva el botón oscuro. En el semáforo, la fila entera abre la ficha.
- **Notificaciones:** los filtros van sobre la página y los avisos en una tarjeta. La hora y el punto quedan a la derecha, y la acción cubre la fila. «Marcar como leída» sigue aparte.
- **Agenda:** el mes muestra cinco semanas, o seis cuando hacen falta. Las flechas son redondas. «Hoy» y el día completo ponen la hora en su columna.
- **Perfil:** tarjetas y textos con las medidas de la maqueta, avatar amarillo y sin líneas entre secciones.
- **Acceso:** al escribir una contraseña nueva, la pantalla dice cuánto falta y se tilda al cumplir la regla. La regla sigue siendo de 16 a 128 caracteres. Vale para el registro, la recuperación y el perfil.
- **Asistentes:** soltar varios archivos a la vez vuelve a avisar sin subir ninguno. La zona común lo había perdido en el corte anterior, y ese arreglo entró en su mismo pull request.

## Lo que se conserva

- El correo es de sólo lectura, el nombre va en dos campos y no hay avisos por correo (PE-1, PE-4 y PE-5).
- «Ver ficha» del semáforo abre el diálogo, no otra pantalla.
- La tira de cinco días y los filtros por tipo de Notificaciones.

## Verificación

- Tipos, límites, documentación y pruebas de las pantallas tocadas. Una prueba nueva cubre la regla de la contraseña.
- `verificar.mjs`: 231 de 231. El botón de 44 px se mide ahora en una pantalla táctil, que es donde rige.
- Capturas de docente y estudiante a 1366 y 390 px, comparadas con la maqueta.
- La suite completa corre en el CI del pull request.
