# Retención de Foxy borrado e idempotencia de IA (S8, segunda tanda)

Coordinador /root, sesión en la nube del 2026-11-29, sin identificador expuesto. Rama de trabajo `ccr-9af7730d-b67ekz`, igual a `main` `82d6966`. Mismo contenedor que en [S14](2026-11-29-root-audit-host-cookie.md). No se leyó `.env` ni `.test-artifacts/`.

Encargo: de los restos de S7 y S8 de la [auditoría](2026-11-26-root-full-stack-audit.md), el usuario eligió A (conversaciones de Foxy borradas) y B (idempotencia con fecha). Autorizó commit y push a `main` corte por corte, con las tres suites en verde. Tablero: [audit-data-retention](../../odd/tasks/audit-data-retention.md).

Quedan fuera, sin autorizar:

- **C. Borrado de cuenta:** se especificaría aparte.
- **Pasos pendientes de S7:**
  - recalcular los códigos del entorno local del usuario, que esta sesión no alcanza;
  - quitar la lectura por SHA-256;
  - regenerar los códigos de 6 dígitos.

## Corte B (TASK-001): idempotencia de extracciones y actividades

- [Migración 202611290001](../../prisma/migrations/202611290001_ai_request_created_at/migration.sql): `created_at timestamptz NOT NULL DEFAULT now()` en `classroom_ai_requests` y `activity_ai_requests`. Como `now()` es estable, PostgreSQL guarda el valor por defecto sin reescribir la tabla. Las filas que ya existen toman la fecha en que se aplica la migración, así que la retención las borra 90 días después.
- El esquema de Prisma y el inventario de migraciones de las pruebas se actualizaron.
- [Retención](../../apps/api/src/platform/database/retention.ts): las dos tablas se suman a la regla de 90 días de la idempotencia de Foxy. Sólo guardan el `request_id` de un reintento, así que pasado ese plazo un reintento con el mismo id se trata como un pedido nuevo.
- Guía del [modelo de datos](../engineering/data-model.md#retención-y-códigos-de-aula) actualizada.

| Prueba | RED | GREEN |
| --- | --- | --- |
| `data-retention-database`: una fila de 200 días de cada tabla se borra y una de 5 días se conserva. Las filas se insertan con `session_replication_role = replica` para no tener que armar la extracción ni la generación | sin la migración: falta la columna; con la migración pero sin la regla, y recompilando: las filas viejas no se borran | 1/1 |
| inventarios y migraciones: `p8-migration-inventory`, `activity-migration-inventory`, `classroom-ai-migration`, `p8-grading-migration` | — | en verde |

El primer RED sin la regla dio un falso verde porque la prueba carga la compilación de `.build/api`, que todavía tenía la regla. Se repitió recompilando.

### Fallo de la primera tanda encontrado en este corte

La primera tanda de S8, que ya está en `main`, incluía `foxy_publication_command_requests` y `foxy_private_asset_commands` en la regla de 90 días. Las dos tablas tienen disparadores que rechazan todo `DELETE`, porque son recibos inmutables por diseño (`preserve_foxy_command_receipt`, `guard_foxy_private_asset_command`).

En cuanto existiera un recibo con más de 90 días, el `DELETE` iba a fallar en cada pasada. La purga periódica se traga el error, así que las reglas que vienen después nunca correrían: los contadores diarios y las dos tablas nuevas de este corte. La prueba de la primera tanda no lo vio porque no insertaba recibos.

Corrección conservadora: sacar esas dos tablas de la retención, sin tocar los disparadores. Que esos recibos se purguen o no es una decisión del usuario, porque implica cambiar una protección.

| Prueba | RED (retención de `main`) | GREEN |
| --- | --- | --- |
| `data-retention-database`: recibos de 200 días en las dos tablas (insertados con disparadores apagados); la purga termina y los conserva | `Foxy command receipt is immutable` | 1/1 |

Las suites de este corte se habían lanzado antes de la corrección; se cortaron y se relanzaron con ella.

### Suites del corte B

Se corrieron con Node 24.22.3 sobre `main` `82d6966` más el candidato `sha256:d6fb7d8ae088e0fceb04ba7f3cc37bb7d00bbf235f3a3284e6df83ac370928ec`:

| Suite | Resultado |
| --- | --- |
| `fast` | 3309/3309 |
| `owned-db` | 973/973 |
| `wrappers` | 19/19 |

Otras comprobaciones:

- `docs:check`, `lint:boundaries` y `run-complete-suite --check` (773 pruebas en 23 rutas) en verde.
- Disparadores y reglas sobre `DELETE`, buscados en todas las migraciones, sin filtrar por nombre: sólo `ai_execution_policy`, `files`, las dos tablas de recibos y las de visuales de Foxy. Ninguna tabla que quede en la retención tiene uno.
- Antes de lanzar las pruebas hubo que reiniciar Docker y volver a bajar las imágenes.

Commit y push a `main` autorizados. El hash se comprueba en Git.

## Corte A (TASK-002): conversaciones de Foxy borradas

### Qué se leyó antes de diseñar

- **Dependencias.** El catálogo `pg_constraint` de una base migrada da 11 tablas con un camino de claves foráneas hasta `foxy_conversations`. Los materiales del aula no están entre ellas: es la publicación la que apunta al material, no al revés. `chat_attachments.conversation_id` no es una clave foránea.
- **Disparadores.**
  - Visuales, trabajos visuales y los dos recibos inmutables rechazan `DELETE`.
  - Además, no existe ningún proceso que borre los bytes de una visual descartada.
- **Quién más lee los turnos.**
  - Los presupuestos de IA leen un turno por id o los que están `RUNNING`.
  - El rastro de facturación vive en `ai_monthly_*` y `ai_usage_daily`, que no se tocan.
  - La consulta de métricas mira sólo las dos últimas semanas.
  - Purgar turnos terminados de conversaciones borradas hace más de 30 días no cambia ningún total.
- **Adjuntos.** La limpieza de adjuntos ya vacía los bytes de un adjunto sin carpeta en cuanto no queda ningún vínculo vigente con una conversación viva. Borrar los vínculos de una conversación borrada no cambia esa condición.

### Qué cambió

- [conversation-retention](../../apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts) purga una conversación borrada hace más de 30 días. Borra turnos, recursos y sus pedidos, pedidos de la conversación, vínculos de adjuntos y las lápidas de adjuntos vaciados que nada más apunta. Una copia en carpeta de Estudio conserva su fila. La conversación se borra al final.
- Toda la elegibilidad está en la consulta de candidatos, con `FOR UPDATE OF c SKIP LOCKED`. Lo que no se puede borrar excluye la conversación entera:
  - una publicación de uno de sus recursos, en cualquier estado;
  - una visual o un trabajo visual;
  - un turno `QUEUED` o `RUNNING`;
  - un adjunto propio cuyos bytes la limpieza todavía no borró.

  Un adjunto llevado a una conversación viva no la bloquea: se borra el vínculo viejo y el adjunto queda con el vínculo vivo.
- Cada conversación se purga en su propia transacción. Una que falla se salta por el resto de la pasada y se reintenta en la siguiente.
- [Purga periódica](../../apps/api/src/bootstrap/identity-controls-purge.ts):
  - acepta pasos adicionales, que se arman en `identity-runtime`, porque `platform/database` no puede importar Foxy;
  - los controles, las reglas y cada paso fallan por separado: antes, una excepción en los controles cortaba también la retención;
  - el paso de Foxy corre en lotes de 50 conversaciones, hasta cinco por pasada.
- Prueba nueva registrada en `ci-suites`, el inventario y las rutas: 774 pruebas en 23 rutas.
- Guía del [modelo de datos](../engineering/data-model.md#retención-y-códigos-de-aula).

### Comprobaciones

| Prueba | RED | GREEN |
| --- | --- | --- |
| `foxy-conversation-retention-database` (nueva, base propia). Las filas a purgar se insertan con claves foráneas y disparadores reales. Se purga sólo la conversación vieja con turnos, recurso, pedidos y adjunto vaciado. Se conservan la borrada hace 5 días, la viva, la del turno en cola, la publicada, la que tiene una visual y la del adjunto con bytes. El adjunto llevado conserva su vínculo vivo. Un primer intento que falla no se reintenta en la misma pasada. La pasada buena usa exactamente dos transacciones. El conjunto de tablas alcanzables por clave foránea coincide con la lista revisada | módulo inexistente | 1/1 |
| mutaciones: anular por separado la exclusión de publicación, de visual, de turno activo y de adjunto con bytes (`WHERE false AND`, SQL válido) | las cuatro fallan | — |
| `runtime-lifecycle`: con controles, reglas y un paso que fallan, el paso siguiente corre igual y se drena en lotes de 50 | con la purga de `main`: falla | 8/8 |

La primera tanda de mutaciones dejaba un paréntesis sin cerrar y fallaba por sintaxis; se descartó y se repitió con SQL válido.

### Límite

Una conversación borrada que publicó algo, o que tiene visuales, conserva sus turnos indefinidamente. Es menos de lo que se aprobó en A.

- **Publicaciones:** para purgar esas conversaciones, la publicación tendría que poder sobrevivir sin su recurso de origen. Hoy `foxy_publications_source_check` exige `resource_id` en las de texto, así que haría falta una migración y una decisión.
- **Visuales:** haría falta un proceso que borre sus bytes y un cambio en sus disparadores.

### Suites del corte A

Se corrieron con Node 24.22.3 sobre `main` `3ada0d3` más el candidato `sha256:69480f1cea3d08c07f1c3a8f4d15f2d4077e8303edd6e9076c1a7ad2aa8a9dc8`, que incluye los dos archivos nuevos (`git add -N`):

| Suite | Resultado |
| --- | --- |
| `fast` | 3310/3310 |
| `owned-db` | 974/974 |
| `wrappers` | 19/19 |

`docs:check`, `lint:boundaries` y `run-complete-suite --check` en verde. Commit y push a `main` autorizados; el hash se comprueba en Git.

## Comprobaciones posteriores a la publicación de A

- **Por el controlador de producción.** La prueba de A usa `pg`, pero en producción la purga corre a través de Prisma (`$transaction` y `$queryRawUnsafe`), y en cada pasada manda un arreglo vacío como `uuid[]`. Se corrió desde el scratchpad, sin agregar pruebas, contra una base migrada propia, con la misma función de transacción que arma `identity-runtime`:
  - `SELECT $1::uuid[]` con `[]` devuelve `{}`;
  - una pasada sin nada elegible da 0;
  - una conversación borrada hace 40 días sin adjuntos se purga (1).

  El primer intento falló porque el script no le pasaba a `PrismaService` la cadena de conexión: era un error del script, no del código.
- **Lectores del turno por nombre de cola.** `ai_monthly_reservations` y `ai_monthly_budget_movements` guardan `(namespace, job_id)` y sólo se referencian entre sí. Ni el vencimiento de reservas ni la migración de integridad vuelven a la fila del trabajo. Purgar turnos no cambia el libro mensual.
- **Orden de despliegue.** Las reglas de B necesitan la migración 202611290001. Las reglas corren en secuencia: sobre una base sin migrar, la regla de `classroom_ai_requests` falla en silencio y las siguientes no corren. Si se despliega, primero va la migración.

## Estado y pendientes

- A y B quedan implementados, verificados localmente y publicados en `main`. Sin despliegue.
- **Para decidir el usuario:**
  - si los recibos inmutables de Foxy se purgan, lo que obliga a cambiar sus disparadores;
  - si las conversaciones borradas con publicaciones o visuales también se purgan, lo que requiere una migración, un proceso que borre los bytes de las visuales y un cambio en sus disparadores;
  - el borrado de cuenta (C);
  - los pasos pendientes de S7.
- Propuesta para que no se repita el fallo de los recibos: verificar en `data-retention-database`, contra `pg_trigger`, que ninguna tabla de la retención tenga un disparador sobre `DELETE`, o aislar cada regla en `purgeRetainedRows`. No está implementado; lo decide el usuario.
- Primer paso al retomar: no queda nada abierto en este tablero.

## Decisiones del usuario del 2026-11-29 y TASK-003

El usuario eligió:

- aislar cada regla y sumar el chequeo del catálogo;
- conservar los recibos inmutables;
- dejar como están las conversaciones con publicaciones o visuales;
- escribir la especificación del borrado de cuenta antes de programarlo (TASK-004);
- en S7, que el usuario corre el recálculo en su entorno y recién después se quita la lectura por SHA-256, sin regenerar los códigos de 6 dígitos;
- como deuda siguiente, D11 y D12.

Autorizó commit y push corte por corte.

### TASK-003

- [Retención](../../apps/api/src/platform/database/retention.ts): cada regla corre dentro de su propio `try`. Una que falla cuenta 0 en esa pasada y se reintenta en la siguiente, y las demás siguen.
- `data-retention-database` suma dos pruebas:
  - una regla que falla no impide las siguientes (sin base);
  - en una base migrada, ninguna tabla de `retentionRules` tiene un disparador o una regla sobre `DELETE`. El mismo chequeo encuentra el disparador de `foxy_publication_command_requests`, para demostrar que puede ver uno.

| Prueba | RED (retención de `main`) | GREEN |
| --- | --- | --- |
| una regla que falla no impide las siguientes | falla | 3/3 en el archivo |
| ninguna tabla de la retención rechaza `DELETE` | pasa también: los recibos ya habían salido de la retención en el corte B; queda como red de seguridad | |

Suites de TASK-003 sobre `main` `7ab0c94` más el candidato `sha256:34c2513c4850b6279d673edeb6c25b558be62153016bebfe76d1ee962e989f10`: `fast` 3310/3310, `owned-db` 976/976 y `wrappers` 19/19. Hubo que reiniciar Docker otra vez.

### TASK-004: especificación del borrado de cuenta

- Se publicó la [especificación propuesta](../engineering/identity/account-deletion.md), con el inventario tomado del catálogo de una base migrada propia (claves foráneas hacia `users` y columnas con datos personales).
- La guía de identidad la enlaza.
- No hay código: TASK-004 queda bloqueada hasta que el usuario conteste las cinco preguntas:
  1. plazo de gracia;
  2. docente con aulas;
  3. historia académica;
  4. muro;
  5. revisión legal.
