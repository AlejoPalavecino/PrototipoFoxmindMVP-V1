# Transporte HTTP propio y colas de trabajo (D3 y D4)

Coordinador /root, sesión en la nube del 2026-11-28, sin identificador expuesto. Rama de trabajo `ccr-9af7730d-b67ekz`, igual a `main` `8f4d860`. No se leyó `.env` ni `.test-artifacts/`.

El 2026-11-28 el usuario eligió la opción A en las dos decisiones de la [auditoría](2026-11-26-root-full-stack-audit.md):

- **D3:** asumir el transporte HTTP propio y extraerlo a `apps/api/src/platform/http`, sin adoptar los controllers de NestJS. Tablero: [audit-api-transport](../../odd/tasks/audit-api-transport.md).
- **D4:** una primitiva de colas propia sobre las tablas existentes, sin dependencias nuevas. Tablero: [audit-job-queues](../../odd/tasks/audit-job-queues.md).

El mismo día, ante el plan de cortes, el usuario autorizó commit y push a `main` corte por corte con `fast`, `owned-db` y `wrappers` en verde, eligió hacer D3 primero y aprobó ampliar la regla de límites para que las capas de presentación importen sólo `apps/api/src/platform/http/`. No concede despliegue.

## Inventario (lectura del código, 2026-11-28)

- Escriben respuestas HTTP 11 archivos: `bootstrap/academic-http`, `ai-quota-http`, `chat-attachment-transport`, `files-host` y las presentaciones de agenda, archivos, Foxy, home, identidad, carpetas de estudio y subidas de estudio. La auditoría había contado 8 escritores.
- Hay 6 lectores de cuerpo propios: `readBody` (aulas), `readIdentityJson`, `body()` de archivos, `body()` de Foxy, `body()` de carpetas de estudio y `readStudyBody`.
- Hay unas 8 tablas de código a estado; la auditoría contó 7.
- La regla de límites (`scripts/migration-boundaries.mjs`) no deja que una capa de presentación importe `apps/api/src/platform/`; sólo la infraestructura puede, y `platform/` no puede importar módulos. Por eso D3 necesita ampliar la regla para `platform/http/` y que cada host pase su tabla de errores.
- `SKIP LOCKED` aparece en 14 archivos: unas 9 colas con reclamo y *lease* y 5 purgas o recuperaciones (detalle en el tablero de D4).

## Entorno

El contenedor de la sesión se reinició: Docker estaba detenido y los envoltorios de `initdb`/`pg_ctl` del scratchpad habían desaparecido. Se recrean antes de correr suites, como en los cortes 7 a 9 de [transporte compartido](2026-11-26-root-audit-shared-transport.md).

## Corrección de agenda encontrada al caracterizar

El mapa de errores de los hosts (agente de sólo lectura, verificado en el código por el coordinador) encontró que el control de `limit` de `GET /agenda/upcoming` quedó como `/^[1-9]d?$/` en el corte 5 de F2. Rechazaba de 10 a 20 y aceptaba `1d`. Se corrige aparte, antes de caracterizar, para no fijar un bug como contrato; la autorización es la de F2. Detalle en el [registro de F2](2026-11-26-root-audit-shared-transport.md#corrección-del-corte-5-2026-11-28).

Suites de la corrección, sobre `main` `9b8963c`: `fast` 3288/3288, `owned-db` 972/972 y `wrappers` 19/19.

## D3, corte 1 (TASK-001): caracterización de los errores

Un agente de sólo lectura mapeó las rutas de error de los 9 hosts; el coordinador verificó en el código los casos que se fijan. [api-error-characterization](../../tests/api-error-characterization.test.mjs) fija estado, código, cabeceras (`Cache-Control`, `X-Content-Type-Options`, `Content-Type`, `Allow`, `Retry-After`, `X-Request-Id`, `Cross-Origin-Resource-Policy`) y forma del cuerpo de las rutas de error que todavía no estaban fijadas. Cubre home, agenda, cupo de IA, archivos, carpetas de estudio, subidas y recordatorios de estudio, adjuntos de chat, Foxy y aulas. Identidad ya está caracterizada por `p33-identity-http` (`wrappers`). Sin cambios de producción: pasa 9/9 con el código actual.

Diferencias entre hosts que quedan fijadas, y que la extracción tiene que conservar:

- requestId en el cuerpo sólo en identidad, archivos y errores de identidad de aulas;
- respaldo ante un error desconocido: 503 en la mayoría, 500 `INTERNAL_ERROR` en identidad, cupo de IA y la admisión de los hosts de archivos y aulas;
- ruta desconocida y método incorrecto: aulas responde 404 y 405 con `INVALID_INPUT`, carpetas de estudio 400, agenda, archivos y Foxy 404 `NOT_FOUND` sin 405, home y cupo de IA 405 con `Allow`, y subidas, recordatorios y adjuntos 405 sin `Allow`;
- cuerpo demasiado grande: 400 en aulas, agenda, subidas y adjuntos, 413 en estudio, Foxy, archivos e identidad, cada uno con su código.

Posible bug, informado y no fijado: en las subidas de estudio, `POST .../uploads` con JSON mal formado respondía 503 `SERVICE_UNAVAILABLE` (el `SyntaxError` no trae código) en vez de 400. El usuario pidió corregirlo; ver abajo.

Suites integradas del corte 1, sobre `main` `9173aca`: `fast` 3297/3297, `owned-db` 972/972 y `wrappers` 19/19.

## Corrección: JSON mal formado en las subidas de estudio

A pedido del usuario, `POST /study-folders/:id/uploads` responde ahora 400 `INVALID_INPUT` ante un JSON mal formado (antes 503). La caracterización lo fija: RED con el código anterior (503), GREEN 9/9. [Subidas](../../apps/api/src/modules/study/folders/presentation/uploads/http.ts).

Suites, sobre `main` `5b61b29`: `fast` 3297/3297, `owned-db` 972/972 y `wrappers` 19/19.

## D3, corte 2 (TASK-002): transporte común y hosts chicos

- [json-response](../../apps/api/src/platform/http/json-response.ts): `sendJson` (escribe una sola vez, no escribe sobre una respuesta destruida, 204 sin cuerpo, BigInt como texto), `publicError` (código y estado según la tabla del host, respaldo 503 por defecto) y `errorCode`. No importa nada de los módulos.
- Home, agenda y cupo de IA usan el módulo. Cada uno conserva su tabla, sus cabeceras y sus respuestas: home sigue con `no-store` y `nosniff` en cada respuesta, agenda sigue sin `details` para los códigos de identidad, y el cupo de IA sigue con su propio respaldo 500 vía `publicIdentityError`.
- Regla de límites (`scripts/migration-boundaries.mjs`): presentación puede importar `apps/api/src/platform/http/` y nada más de `platform/`, como aprobó el usuario. `audit-boundaries-guard` suma el caso: RED con la regla anterior y GREEN ahora; aplicación y dominio siguen sin poder importarlo.
- Guía: [arquitectura](../engineering/architecture.md).

| Prueba | Resultado |
| --- | --- |
| `json-response` (nueva, fast) | 2/2 |
| `api-error-characterization` | 9/9, sin cambios de expectativa |
| `audit-boundaries-guard` | 29/29 (RED del caso nuevo con la regla anterior) |
| las pruebas de home, agenda y cupo de IA | en verde |

`monthly-ai-quota-transport` falla si se corre suelta con `node --test`, también sin este cambio, porque el modo de tipos de Node no admite propiedades en los constructores de identidad; con las opciones del ejecutor de `fast` pasa 2/2.

Suites integradas del corte 2, sobre `main` `a0616fe`: `fast` 3300/3300, `owned-db` 972/972 y `wrappers` 19/19.

## D3, corte 3 (TASK-003): archivos, estudio y adjuntos

- Archivos (handler y host), carpetas de estudio, subidas y recordatorios de estudio, y adjuntos de chat (que usan `studyJson`/`studyReject`) escriben con `sendJson` y resuelven errores con `publicError`. Tablas, cabeceras y respuestas sin cambios: la caracterización pasa sin tocarla.
- Diferencias de implementación que no cambian respuestas visibles: el escritor de archivos no protegía contra escribir dos veces y el de carpetas de estudio no convertía BigInt; con el módulo común esos dos casos dejan de lanzar una excepción al escribir.
- Lectores de cuerpo: quedan en cada host, como excepción documentada de REQ-004. Sus límites, códigos y estados difieren y están fijados por la caracterización: 400 en subidas, 413 `PAYLOAD_TOO_LARGE` en carpetas, 413 `FILE_TOO_LARGE` en archivos. Además, la lectura binaria lleva los plazos y el piso de ritmo de F8. Unificarlos cambiaría respuestas, así que queda para una decisión del usuario.

| Prueba | Resultado |
| --- | --- |
| `api-error-characterization` | 9/9 sin cambios de expectativa |
| pruebas de archivos, estudio, subidas, recordatorios y adjuntos | en verde, salvo `p4-services`, que necesita ClamAV (`owned-services`) y fallaba igual antes |

Suites integradas del corte 3, sobre `main` `d33f0f6`: `fast` 3300/3300, `owned-db` 972/972 y `wrappers` 19/19.

## D3, corte 4 (TASK-004): aulas e identidad

- El host académico (`bootstrap/academic-http.ts`) y el transporte de identidad escriben con `sendJson`. El resto no cambia. Aulas conserva su orden de errores (extracción, identidad con `requestId`, `Retry-After` y `Connection: close`) y sigue reconociendo los errores por clase, no por código: un error ajeno que traiga un código conocido sigue respondiendo 503. Con `publicError` habría respondido según la tabla, así que no se usa ahí. Identidad conserva `publicIdentityError`.
- Las configuraciones propias de identidad (`tsconfig.p33-security` y `p33-mail`) compilan con el archivo nuevo.

| Prueba | Resultado |
| --- | --- |
| `api-error-characterization` y las pruebas de aulas e identidad que cargan estos transportes | en verde |

Suites integradas del corte 4, sobre `main` `6d4bd53`: `fast` 3300/3300, `owned-db` 972/972 y `wrappers` 19/19. El contenedor se reinició después de `fast`; `owned-db` y `wrappers` se corrieron sobre el mismo árbol, sin cambios, tras reponer Docker (había un PID viejo de `dockerd`), las imágenes y los envoltorios de Postgres.

## D3, corte 5a (TASK-005, parte 1): transporte de Foxy

Por consejo de la revisión, el corte 5 se divide en dos commits con sus suites: primero el transporte y después la división de `foxyRoute`, una vez escrita una caracterización del despacho. Así, si algo falla, se sabe cuál de los dos cambios fue, y un reinicio del contenedor a mitad de las suites pierde menos trabajo. En este commit, el handler de Foxy escribe con `sendJson` y resuelve errores con `publicError` usando su misma tabla; la caracterización de errores pasa sin cambios.

Suites del corte 5a, sobre `main` `d168981`: `fast` 3300/3300, `owned-db` 972/972 y `wrappers` 19/19.

## D3, corte 5b (TASK-005, parte 2): `foxyRoute` dividido

- Primero, una caracterización del despacho: [foxy-route-dispatch](../../tests/foxy-route-dispatch.test.mjs). Cubre 37 rutas, cada una con su servicio, método, argumentos y estado; el estado según `created` (201/202 o 200); los métodos incorrectos, que responden 404 y no 405; las listas de claves de consulta; y el 404 de un servicio opcional ausente, que llega recién después de revisar la consulta. Los parsers de cuerpo se reemplazan por versiones que devuelven el cuerpo marcado; los de consulta e ids son los reales. Pasó 5/5 con el código anterior. Se comprobó que detecta errores cambiando el código a propósito: una ruta que despacha al método equivocado y un estado cambiado (201 → 202) la ponen en rojo.
- `foxyRoute` pasa a ser una lista ordenada de rutas donde gana la primera que coincide, cada una con la misma condición de entrada que su bloque anterior. Comparten tres ayudas: `hasBody`, `fileMode` y `page`. No cambian los parsers de `http-input.ts`, las listas de claves ni el paso de `signal`.
- Complejidad (ESLint `complexity`, sin agregar la regla al repositorio, que es D8): `foxyRoute` tenía 100. Ahora la ruta de visuales tiene 11, la de conversaciones 9 y las demás 4 o menos.

| Prueba | Resultado |
| --- | --- |
| `foxy-route-dispatch` (nueva, fast) | 5/5 antes y después de la división |
| `api-error-characterization` y las pruebas de Foxy | en verde |

Suites integradas del corte 5b, sobre `main` `5f90137`: `fast` 3305/3305, `owned-db` 972/972 y `wrappers` 19/19. El contenedor se reinició después de `fast`; `owned-db` y `wrappers` se corrieron sobre el mismo árbol, sin cambios, tras reponer Docker.

## D3 cerrado

Los 5 cortes están en `main`. Todos los hosts escriben respuestas con `platform/http/json-response.ts`, salvo los lectores de cuerpo, que quedan por host como excepción documentada (corte 3); unificarlos cambiaría respuestas 400/413 visibles y queda como decisión del usuario. `foxyRoute` bajó de complejidad 100 a 11 como máximo. El primer paso que sigue es TASK-001 de [D4](../../odd/tasks/audit-job-queues.md), ya autorizado: la primitiva de cola probada contra una tabla sintética.

## D4, corte 1 (TASK-001): primitiva de cola

[job-queue](../../apps/api/src/platform/database/job-queue.ts) reúne los tres pasos que repiten las colas. Admisión, prioridad entre colas, liquidación de presupuesto y estados finales quedan en cada cola. Todavía no la usa ninguna.

- `jobQueueTable` valida y completa una vez la descripción de la tabla: nombres con forma de identificador y estados en mayúsculas (REQ-003), con los valores por defecto que comparten las colas actuales.
- `claimNextJob` toma el trabajo elegible más antiguo con `FOR UPDATE SKIP LOCKED` y lo pasa a `RUNNING` con un *lease* nuevo. Acepta una condición extra escrita como constante del código, con sus propios parámetros.
- `currentLease` verifica, antes de escribir, que el *lease* sigue vigente y en manos de quien escribe.
- `extendLease` alarga un *lease* vigente.
- `expiredLeases` toma los *leases* vencidos para recuperarlos, primero el que venció antes.
- Usa el reloj de la base, sin migraciones ni tablas propias (REQ-001).

| Prueba | RED | GREEN |
| --- | --- | --- |
| `job-queue` (nueva, fast): nombres y estados inválidos, *leases* y lotes no positivos rechazados antes de tocar SQL | el módulo no existía | 2/2 |
| `job-queue-database` (nueva, owned-db): tabla sintética en una base propia, con dos transacciones concurrentes que nunca toman el mismo trabajo, orden, disponibilidad futura, condición extra, verificación y extensión del *lease*, vencimiento y recuperación concurrente | el módulo no existía | 1/1 |

Se comprobó que detecta errores cambiando el código a propósito: sin `SKIP LOCKED` en el reclamo, el segundo consumidor queda bloqueado y la prueba falla; con el orden de recuperación invertido, también falla.

Suites integradas del corte 1 de D4, sobre `main` `357f561`: `fast` 3307/3307, `owned-db` 973/973 y `wrappers` 19/19.

## D4, corte 2 (TASK-002): generación de actividades y extracción curricular

- Las dos colas reclaman con `claimNextJob` y verifican el *lease* con `currentLease`. La recuperación compartida (`platform/ai/generation-recovery.ts`) toma los vencidos con `expiredLeases`. Se conservan la admisión (bloqueo y concurrencia máxima), la cesión ante los trabajos más viejos de la otra cola (condición extra) y la liquidación de presupuesto y los estados finales de la recuperación.
- La primitiva suma dos cosas que estas colas necesitan:
  - el *lease* puede calcularse desde el trabajo elegido, porque su plazo sale del perfil de ejecución de cada trabajo;
  - `currentLease` y `extendLease` aceptan un nonce nulo y lo pasan al SQL como antes, así que no coincide con ninguna fila.
- Sin migraciones ni cambios de datos (REQ-001).

| Prueba | Resultado |
| --- | --- |
| `job-queue` y `job-queue-database`, con los casos nuevos (*lease* según el candidato, validado antes del UPDATE; nonce nulo) | 2/2 y 1/1 |
| las 21 pruebas que tocan estas colas y su recuperación: `classroom-ai-jobs`, `activity-ai-lifecycle`, `ai-execution-policy-database`, `classroom-ai-states` y la admisión compartida de Foxy, entre otras | en verde, sin cambios de expectativa |

Suites integradas del corte 2 de D4, sobre `main` `d05e932`: `fast` 3307/3307, `owned-db` 973/973 y `wrappers` 19/19.

## D4, corte 3 (TASK-003): calificación, análisis del alumno y escritura docente, con alcance acotado

Al leer estos tres trabajadores apareció una diferencia de forma con las colas del corte 2, así que no se migra todo:

- Los reclamos de IA de calificación y de escritura docente no usan `SKIP LOCKED`. Se serializan con el bloqueo de admisión. Entre la elección y el `UPDATE` condicional hacen comprobaciones intermedias: uniones con aulas, usuarios e intentos, y la instantánea del trabajo. Pasarlos por `claimNextJob` cambiaría su semántica de bloqueo (REQ-004), así que quedan como están.
- El análisis del alumno no reclama de una cola: crea o reactiva el trabajo con un `INSERT ... ON CONFLICT`.
- La verificación de calificación (`current`) lleva uniones. Las verificaciones finales de los tres ignoran a propósito que el *lease* esté vencido. Ninguna coincide con `currentLease`, y quedan como están.

Lo que sí se migra:

- **Recuperación de los tres**, con `expiredLeases`. Diferencia: el orden pasa de `lease_until` a `lease_until,id`, que sólo desempata vencimientos iguales.
- **Verificación del *lease*** en el análisis del alumno y en la escritura docente, con `currentLease`.

| Prueba | Resultado |
| --- | --- |
| las 21 pruebas que tocan estos trabajadores (`grading-ai-*`, `student-ai-integration`, `teacher-writing-backend-db`, la admisión compartida de Foxy, entre otras) | en verde, sin cambios de expectativa |

Suites integradas del corte 3 de D4, sobre `main` `6ca93fc`: `fast` 3307/3307, `owned-db` 973/973 y `wrappers` 19/19.

## D4, cortes 4 y 5 (TASK-004 y TASK-005): cierre con lo que encaja

Al leer las cuatro colas restantes, sólo una pieza tenía la forma de la primitiva. El usuario eligió cerrar D4 con lo que encaja, sin forzar el resto:

- **Turnos de Foxy, recuperación:** `recoverFoxyExpired` toma los vencidos con `expiredLeases`, con el mismo orden (`lease_until,id`) y las mismas columnas. La liquidación con bloqueo por dueño (B3) no cambia. El reclamo de turnos queda propio: une conversaciones y usuarios, tiene límite de antigüedad y bloquea sólo la fila del turno (`FOR UPDATE OF t`).
- **Invitaciones y correo:** usan `background_jobs`, con otras columnas (`status`, `available_at`, `claimed_until`, `claim_token`) y otro reclamo: pendiente o en curso vencido. Invitaciones retoma un trabajo por su id y correo reclama con Prisma en una sola sentencia. Quedan propios.
- **Adjuntos de chat:** es una limpieza por lotes con `cleanup_claimed_at`, sin *lease* ni nonce. Queda propia.
- La purga de identidad, la retención y el avance de repasos ya estaban fuera de alcance.

| Prueba | Resultado |
| --- | --- |
| los 55 archivos de prueba que tocan los turnos de Foxy y su recuperación | en verde, sin cambios de expectativa |

Suites integradas del cierre de D4, sobre `main` `832c18c`: `fast` 3307/3307, `owned-db` 973/973 y `wrappers` 19/19.

## D4 cerrado

La primitiva está en `main` y la usan las dos colas de generación (reclamo, verificación y recuperación), la recuperación y la verificación de calificación, análisis del alumno y escritura docente, y la recuperación de turnos de Foxy. Lo demás conserva su forma propia, con el motivo documentado en cada corte. No hubo migraciones ni cambios de datos.

## Pendientes del usuario

- Borrar o no la rama `ccr-9af7730d-b67ekz` del remoto, que contiene los mismos commits que `main`. Se preguntó dos veces sin respuesta; queda sin tocar.

## Primer paso pendiente

D3 y D4 están cerrados. Lo que sigue de la auditoría necesita que el usuario elija bloque: S14 (`__Host-`), los restos de S7 y S8, D9, la unificación de los lectores de cuerpo, y la deuda sin tablero (D1, D5 a D8, D10 a D12, D14, B4, B5, B7 a B10).
