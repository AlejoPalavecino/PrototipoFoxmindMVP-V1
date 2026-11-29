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
