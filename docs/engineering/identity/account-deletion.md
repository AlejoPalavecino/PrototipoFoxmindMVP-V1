# Borrado de cuenta: especificación propuesta

**Estado:** aprobada por el usuario el 2026-11-30 (C de los restos de S8 de la [auditoría](../../work-log/2026-11-26-root-full-stack-audit.md)). Se implementa detrás de una bandera apagada hasta una revisión legal. Mientras el [tablero de cierre](../../../odd/tasks/audit-closure.md) no marque TASK-001 a TASK-003 como hechas, nada de lo que sigue es comportamiento vigente.

## Por qué no alcanza con borrar la fila

Hoy nadie puede pedir que se borre su cuenta. `users` tiene 41 claves foráneas entrantes; todas son `RESTRICT`, salvo tres informes de IA (`grading_ai_jobs`, `student_ai_reports` y `teacher_writing_reports`, sin acción) y las lecturas de avisos (`notification_projection_reads`, en cascada). La historia académica (aulas, inscripciones, entregas, calificaciones, correcciones, muro) también es de otras personas: docentes, compañeros y aulas.

La propuesta separa tres destinos:

- **borrar** lo que sólo le sirve a esa persona;
- **anonimizar** lo que otras personas necesitan conservar;
- **conservar sin cambios** lo que no tiene datos personales.

El inventario sale del catálogo de una base migrada propia: claves foráneas hacia `users` y columnas con nombres, correos, textos o ids de cuenta sin clave.

## Propuesta por dato

| Dato | Tablas | Destino propuesto |
| --- | --- | --- |
| Cuenta | `users` | **Anonimizar** la fila y conservar el `id`, que es la clave de todo lo demás. Correo `eliminada+<id>@invalid`, nombre «Cuenta» y apellido «eliminada», `password_hash` inutilizable, `email_verified_at` nulo, avatar borrado (archivo incluido). Nueva columna `deleted_at` (migración aditiva); con ella, la cuenta no puede iniciar sesión ni recuperar la contraseña, y su correo queda libre para una cuenta nueva. |
| Credenciales | `sessions`, `account_tokens` | **Borrar** al confirmar el borrado. Se cierran todas las sesiones. |
| Correo pendiente | `background_jobs` de correo de cuenta | **Cancelar** los pendientes. Los enviados ya los purga la retención. |
| Controles de abuso | `account_action_controls` | **Conservar.** Guardan identificadores derivados con HMAC y vencen solos. |
| Espacio personal | `agenda_events`, `study_folders` y sus subidas, imágenes, repasos y despachos, `foxy_conversations` con turnos, recursos, adjuntos y visuales privadas | **Borrar**, archivos incluidos, por la custodia de archivos. Para Foxy se reutiliza la purga del corte A. Lo que ya se publicó en un aula queda como material del aula. |
| Aulas que dicta (docente) | `classrooms`, `classroom_drafts`, materiales, actividades, extracciones y generaciones de IA | Ver pregunta 2: hoy no existe transferir un aula. |
| Historia como alumno | `enrollments`, `membership_periods`, `student_activities`, `attempts`, respuestas, `attempt_grades`, `grade_corrections` | **Conservar, anonimizada** por la fila de `users`. El docente sigue viendo la entrega y la nota de «Cuenta eliminada». Ver pregunta 3. |
| Muro | `wall_posts`, `wall_replies` | Ver pregunta 4. |
| Invitaciones | `invitations` (`recipient_email_normalized`) | **Borrar** las pendientes dirigidas a su correo. En las aceptadas o rechazadas, reemplazar el correo por el anonimizado. |
| Avisos | `notifications`, `notification_projection_reads` | **Borrar** los suyos. Los que mencionan su nombre lo toman de `users`, así que ya salen anonimizados. |
| Informes de IA | `student_ai_reports`, `teacher_writing_reports`, `grading_ai_jobs` | **Conservar, anonimizados.** Sólo los pide un docente y tratan sobre los alumnos de un aula: son registros del aula, como las notas. Esta fila precisa la propuesta original, que decía que «los que pidió esa persona se borran»; para un docente eso eran los mismos registros del aula (corrección del 2026-11-30). |
| Facturación de IA | `ai_monthly_*`, `ai_usage_daily` | **Conservar.** Sólo tienen ids e importes y hacen falta para conciliar 13 meses. |
| Copias de seguridad | `scripts/database-backup.mjs` | Hoy no hay copias programadas. Si las hay, el borrado alcanza a una copia cuando esa copia vence; hay que decir ese plazo en la política de privacidad. |

## Flujo propuesto

1. La persona lo pide desde Configuración. Tiene que volver a escribir la contraseña y confirmar con un texto explícito. La API aplica Origin, CSRF y el mismo cupo que el cambio de contraseña.
2. La cuenta pasa a `deleted_at` en la misma transacción: se borran sesiones y tokens y se cancelan los correos. A partir de ahí no puede iniciar sesión.
3. Un trabajo por lotes, como la purga periódica, borra el espacio personal y sus archivos y anonimiza el resto. Es idempotente y reanudable.
4. Se envía un correo de confirmación al correo original antes de anonimizarlo. Es el único uso del correo después del pedido.

## Implementación

- **Pedido, gracia y cancelación:** TASK-001, publicada.
- **Anonimización al vencer la gracia:** TASK-002a, en [account-erasure](../../../apps/api/src/modules/identity/accounts/infrastructure/account-erasure.ts).
  - Es un paso de la purga periódica, con una transacción por cuenta.
  - Cada módulo aporta su parte: aulas, Estudio, agenda, comunicación y Foxy. Identidad va última.
  - Una cuenta que queda bloqueada, porque un docente reactivó un aula con alumnos, sigue pendiente y se reintenta.
  - Corre aunque la bandera esté apagada, para cumplir los pedidos que ya se hicieron.
- **Web:** TASK-003.
  - Configuración muestra «Eliminar cuenta» (contraseña y `ELIMINAR`) sólo si la web corre con `ACCOUNT_DELETION_ENABLED=true`. Para activarla hay que encender la bandera en la API y en la web.
  - `/cancel-account-deletion` toma el enlace del fragmento, igual que la verificación de correo, y lo canjea una sola vez.
  - El proxy de identidad deja pasar sólo esas dos operaciones.
- **Limpieza de archivos:** TASK-002b. Dos limpiadores borran los bytes fuera de transacción y sirven también fuera del borrado de cuenta:
  - [visuales descartadas](../../../apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-asset-cleanup.ts): bytes y cuota liberados juntos;
  - [carpetas de Estudio borradas](../../../apps/api/src/modules/study/sources/infrastructure/uploads/deleted-folder-cleanup.ts): subidas y, después, imágenes.

## Decisiones del usuario (2026-11-30)

- **Gracia:** 14 días. La cuenta queda bloqueada y se puede cancelar desde el enlace del correo.
- **Docente:**
  - se rechaza el pedido si tiene aulas activas con alumnos;
  - sus aulas activas vacías se archivan solas al confirmar;
  - si cancela, quedan archivadas y las puede reactivar.
- **Alumno:**
  - su historia académica se conserva anonimizada;
  - al vencer la gracia, su pertenencia a las aulas termina por el camino normal de salida, así que deja de aparecer en listas, conteos y destinatarios.
- **Muro:** se conserva el texto, con el autor «Cuenta eliminada».
- **Foxy:**
  - las conversaciones se purgan;
  - las que sostienen material publicado se vacían: mensajes, respuestas y adjuntos;
  - de esas quedan sólo las filas mínimas, y el aula conserva su propia copia del material.
- **Visuales privadas:** se descartan, y un limpiador nuevo borra sus archivos. También sirve para las descartadas fuera del borrado. Su trabajo visual queda como recibo del gasto, pero sin el pedido, la selección ni la instantánea, que pasan a `[eliminado]` y `{}`. El disparador del trabajo sólo admite esa escritura (NB4 de la [auditoría del 13 de diciembre](../../work-log/2026-12-13-root-backend-database-audit.md)).
- **Recibos de invitaciones por lote:** guardan cifrados los correos de los destinatarios. El paso de aulas borra los recibos de las aulas que invitaron a ese correo, y la retención los borra a los 7 días, antes de que termine la gracia (NB4).
- **Revisión legal:** antes de encender la bandera.

## Preguntas que tenía la propuesta (ya contestadas)

1. **¿Borrado inmediato o con plazo de gracia?** Recomiendo **14 días de gracia**: la cuenta queda bloqueada y la persona puede cancelar desde el enlace del correo. Pasado ese plazo corre el paso 3. Inmediato es más simple, pero un error no tiene vuelta atrás.
2. **Docente con aulas propias.** No existe transferir un aula. Recomiendo **exigir que las archive antes**: si hay aulas activas con alumnos, el pedido se rechaza con un mensaje que lo explica. Las aulas archivadas quedan, con el docente anonimizado. La alternativa, borrar las aulas, se lleva consigo la historia académica de los alumnos.
3. **Historia académica del alumno.** Recomiendo **conservarla anonimizada**: las notas y entregas son registros del aula y del docente. La alternativa es borrarla, lo que cambiaría promedios y reportes ya emitidos.
4. **Mensajes del muro.** Recomiendo **conservar el texto con el autor «Cuenta eliminada»**, para que las conversaciones del aula no pierdan sentido. La alternativa es reemplazar el texto por «Mensaje eliminado».
5. **Revisión legal.** Esto implementa el derecho de supresión con excepciones por interés de terceros (registros académicos). Antes de publicar la función, conviene que alguien con criterio legal revise las preguntas 3 y 4 y el plazo de las copias de seguridad. No lo puedo validar desde el código.

## Fuera de alcance

- Exportar los datos de la persona (portabilidad).
- Borrado iniciado por un administrador.
- Menores de edad y consentimiento de tutores.

Cada uno necesita su propia decisión.
