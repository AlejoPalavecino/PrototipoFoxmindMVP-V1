# Asistencia IA: capacidades y límites

## Cuota mensual por cuenta

Cada cuenta estudiantil dispone de USD 3 y cada cuenta docente de USD 5 por mes calendario de Buenos Aires. El alta recibe la cuota completa. El saldo disponible es el límite menos el gasto imputado y las reservas vigentes. Consultar, descargar o editar una creación guardada cuesta cero de cuota IA. El desglose y las actualizaciones de la cabecera pertenecen al usuario autenticado. Los controles diarios existentes de solicitudes y presupuesto siguen protegiendo la operación compartida.

Antes de una generación paga, PostgreSQL registra una reserva en microdólares en el período de la operación. Al liquidar se libera la reserva y se descuenta el costo conocido hasta el importe reservado. El excedente queda a cargo de FoxMind. Una respuesta sin medición suficiente deja el importe pendiente de confirmación. A las 24 horas vence la reserva y se registra la exposición estimada de la plataforma. Una confirmación posterior al vencimiento ajusta el costo de FoxMind y conserva el saldo ya devuelto al usuario.

Si el usuario cancela un trabajo que ya fue enviado al proveedor (turno de Foxy o imagen/diagrama de Foxy), la cancelación imputa a su cuota mensual el importe reservado completo, porque el proveedor factura la solicitud aunque el resultado se descarte y el trabajo cancelado ya no recibe su costo observado. Cancelar antes del envío no cuesta nada. El vencimiento del lease de un turno enviado, cuyo resultado se desconoce y no fue iniciado por el usuario, conserva el comportamiento anterior: la reserva queda pendiente de confirmación. En Estudio la cancelación sólo cierra el recibo de la conversación; la generación en curso continúa y liquida su costo observado, por lo que no requiere un cargo adicional.

El corte contable comienza con las reservas de esta versión. Para activar en otra instalación, drenar primero las colas antiguas, aplicar las migraciones y arrancar todos los procesos con la misma versión. Conservar la historia diaria previa. La fecha de reserva determina el mes incluso si la respuesta llega después de la renovación.

### Lectura del saldo

`GET /api/v1/ai-quota` devuelve el saldo a demanda. `GET /api/v1/ai-quota/events` emite el mismo snapshot por SSE al conectar y cuando cambia la versión o el período. Ambas rutas requieren sesión con correo verificado y derivan la cuenta de esa sesión. El stream la revalida en consultas cortas cada 900 ms. El cliente conserva la consulta JSON como respaldo. [Contrato y unidades](../../../src/core/contracts/ai-quota.ts) · [Transporte](../../../apps/api/src/bootstrap/ai-quota-http.ts).

### Conciliar con un reporte de facturación

Un operador con acceso de lectura autorizado puede ejecutar `node scripts/reconcile-ai-cost.mjs reporte.json` con `DATABASE_URL` del entorno que quiere auditar. El informe selecciona operaciones por instante de reserva en el intervalo UTC semiabierto indicado. Para una comparación válida, usar el mismo proyecto, proveedor, modelo, ventana temporal y base de precios del reporte. Registrar créditos, impuestos, operaciones previas al corte y diferencias de fecha por separado.

```json
{
  "start": "2026-11-01T03:00:00Z",
  "end": "2026-12-01T03:00:00Z",
  "totals": [
    { "provider": "gemini", "model": "modelo-del-reporte", "billedMicrousd": "42000" }
  ]
}
```

El comando reconstruye cada operación con sus movimientos y señala discrepancias por identificador. Compara lo facturado con los costos confirmados de usuarios y plataforma. Presenta por separado reservas abiertas y exposición estimada. Una línea ausente en la factura queda pendiente de comparación. Sale con código 0 al coincidir, 2 si hay diferencias y 1 si la ejecución falla. El informe se obtiene en una transacción de sólo lectura. El reporte puede contener identificadores privados de operación y debe permanecer en el entorno autorizado.

El proceso de API también registra una comprobación interna por día UTC mientras está en marcha. Además de las discrepancias, cada comprobación guarda cuántas reservas vencieron en las 24 horas anteriores (`expired_operations`) y cuánto quedó a cargo de FoxMind por ellas (`expired_exposure_microusd`), y la API lo avisa en el registro. El vencimiento sigue sin cobrarse al usuario: lo decidió el usuario del proyecto el 2026-12-14, al resolver NS2 de la [auditoría del 13 de diciembre](../../work-log/2026-12-13-root-backend-database-audit.md). El operador puede consultar `ai_monthly_integrity_checks` para ver la última ejecución y `ai_monthly_operation_discrepancies` para investigar las diferencias actuales. Estos controles comparan importes reconstruidos desde los movimientos con los importes de cada reserva.

Si el proveedor identifica el costo de **una operación concreta**, un operador autorizado puede aplicar ese comprobante con `node scripts/reconcile-ai-cost.mjs --apply-receipt recibo.json`. El archivo contiene `provider`, `model`, `reference` (identidad única de la línea), `namespace`, `jobId` y `actualMicrousd` (entero expresado como texto). Verificar la correspondencia externa antes de aplicarlo. Una factura agregada sirve sólo para la comparación. FoxMind comprueba proveedor y modelo contra la reserva, vincula el comprobante una sola vez y rechaza una referencia reutilizada con datos incompatibles. Un recibo vencido ajusta únicamente el gasto de plataforma. El acceso de escritura para esta operación pertenece al entorno administrativo.

### Simular el consumo por perfil de uso (S0)

`node scripts/simulate-ai-quota.mjs` estima cuánto de la cuota estudiantil de USD 3 consume un mes según el perfil de uso: liviano, buen uso, buen uso con corrección de desarrollo (F1) e intensivo. Es un cálculo puro y no contacta proveedores. Los costos salen de tokens estimados por operación (`scripts/ai-quota-simulation.mjs`) y de tarifas por millón: `--input-usd`, `--output-usd` e `--image-usd`. Por defecto usa las tarifas de ejemplo registradas en el repositorio. `--input-scale` multiplica la entrada para modelar fuentes extensas y `--json` devuelve el resultado completo.

Para calibrar con datos reales, `scripts/consumo-cuota-por-capacidad.sql` es una consulta de sólo lectura. Devuelve el costo medio por capacidad de Estudio de las reservas liquidadas de los últimos 60 días. Su salida, guardada como objeto JSON `{capacidad: microdólares}`, se pasa con `--observed archivo.json`. La consulta se corre sólo en un entorno propio; no forma parte de las pruebas.

## Capacidades y evidencias

| Necesidad | Guía vigente |
|---|---|
| Acompañar estudio privado, practicar y preparar exámenes | [Carpetas de estudio](../study/README.md) |
| Extraer unidades/temas de un documento | [Plan](plan-extraction.md) |
| Preparar un borrador de actividad | [Generación](activity-generation.md) |
| Orientar seguimiento individual | [Análisis](student-analysis.md) |
| Proponer una corrección privada | [Corrección asistida](grading-assistance.md) |
| Conversar y preparar/publicar recursos | [Foxy](foxy.md) |

Compartir proveedor o presupuesto no combina reglas de entrada, privacidad, cuotas ni publicación. Configuración y credenciales quedan en backend. Ninguna capacidad autoriza publicaciones automáticas o tratamiento más amplio de datos personales.

Las pruebas aisladas usan proveedores sintéticos. Los ensayos locales posteriores con Gemini real cubren recorridos puntuales de actividades, Foxy y Estudio. Cada recibo identifica el proveedor y el resultado del escenario. [Actividades](../../work-log/2026-11-17-contratos-actividad-gemini.md) · [Foxy y Estudio](../../work-log/2026-11-17-root-foxy-study-audit-fixes.md) · [Arnés pedagógico](../../work-log/2026-11-17-root-ego-pedagogia-real.md).

Los adaptadores pertenecen al módulo que define su contrato: curriculum para extracción, activities para generación, grading para análisis/corrección, foxy para conversaciones y recursos, study para estudio privado. `platform/ai` conserva admisión, presupuesto y cliente técnico; `bootstrap` selecciona y conecta proveedores. Un proveedor compartido no convierte todas las capacidades IA en un único dominio.

Fuentes: [extracción](../../../apps/api/src/modules/curriculum/generation/infrastructure/providers/gemini-adapter.ts), [actividades](../../../apps/api/src/modules/activities/generation/infrastructure/providers/activity-adapter.ts), [Foxy](../../../apps/api/src/modules/foxy/), [Estudio](../../../apps/api/src/modules/study/generation/infrastructure/providers/study-adapter.ts), [admisión compartida](../../../apps/api/src/platform/ai/admission.ts), [composición](../../../apps/api/src/bootstrap/application.ts).

## Ejecución con SDK oficiales

La implementación de la [propuesta aprobada](runtime-proposal.md) conecta las seis tareas textuales a perfiles por trabajo mediante SDK oficiales. Sin configuración adicional, todas conservan Gemini, `AI_MODEL` y los límites y tarifas existentes. Con Claude habilitado, cada tarea usa el modelo de la [tabla medida](#modelo-de-cada-tarea). No hay selección de proveedor en UI ni cambio automático ante un error.

Un pedido textual puede incluir `tuning` opcional con `thinking` (`minimal`, `low`, `medium` o `high`) y `temperature` (0 a 2). El transporte de Gemini aplica `thinkingLevel` sólo a modelos Gemini 3 y conserva temperatura 0 si no se indica otra. El de Claude traduce `thinking` a `effort` (`minimal` pasa a `low`) en los modelos que lo aceptan y nunca manda temperatura, que los modelos actuales rechazan. Hoy sólo los chats de Foxy y de Estudio piden razonamiento bajo. El texto progresivo es opcional por llamada: lo recibe únicamente quien pasa una vista previa privada (chat general docente y chat de Estudio). Funciona igual con los dos proveedores.

### Diferencias de Claude que resuelve el transporte

- **Formatos.** Claude rechaza límites que Gemini acepta, como cantidad de elementos o rangos numéricos. [`anthropic-schema.ts`](../../../apps/api/src/platform/ai/anthropic-schema.ts) los pasa a la descripción con el transformador del SDK oficial, sin tocar el formato que recibe Gemini. Ahí sólo orientan al modelo: **toda cantidad o rango tiene que validarse también en el dominio**. Al agregar un formato, sumalo a [su prueba](../../../tests/ai-anthropic-schema.test.mjs), que controla las reglas documentadas y los límites de Haiku 5.5 (24 campos opcionales y 16 uniones).
- **Orden de los campos.** El texto progresivo depende de que `status` y `title` lleguen antes que `markdown`. Claude respeta el orden del formato para los campos obligatorios; no volver opcionales esos campos.
- **Sin modelo de reemplazo.** No se usa el parámetro `fallbacks` de Claude: respondería un modelo distinto del guardado en el trabajo, con otras tarifas.

Medido con la API real el 2026-12-28: Claude acepta el formato de actividades, que tiene dos alternativas en la raíz, y los formatos de Mi estudio, que cambian en cada pedido. Su razonamiento gasta del mismo límite de salida, así que una creación larga puede cortarse. Haiku 5.5 cobra cinco veces más cuando la entrada pasa los 100.000 tokens: su perfil no debe superar ese `maxInputTokens`, porque FoxMind guarda una sola tarifa.

| Superficie | Responsabilidad actual |
|---|---|
| Extracción, actividades, análisis, corrección, Foxy y Estudio | Conservan puertos, reglas y validación del dominio. Cada trabajo usa su proveedor/modelo, versiones, límites y tarifas guardados. |
| Transporte textual | `profile-client.ts` adapta los puertos existentes al ejecutor neutral; Estudio usa su coordinador separado. Conteo y generación comparten contexto validado y plazo, sin reintentos ocultos. |
| Clientes SDK | Reutilización local de clientes técnicos; los tickets de preflight y sus plazos permanecen aislados por trabajo. No hay uploads permanentes ni caché remota nueva. |
| Estudio | Adaptador sin SQL; coordinador separado conserva admisión y liquidación. Revalidación antes de conteo/generación y después de respuesta. Consumo incluye razonamiento cuando el proveedor lo informa. |
| Foxy | Preflight revalida también materiales de aula sin adjuntos de chat; contexto largo usa búsqueda acotada de un sufijo contado. |
| Visuales | Imágenes y diagramas mantienen su configuración, proveedores y límites específicos; los perfiles textuales no los reemplazan. |

## Modelo de cada tarea

Con `AI_ANTHROPIC_ENABLED=true`, `AI_ANTHROPIC_API_KEY` y sin `AI_TEXT_PROFILES_JSON`, la API aplica la tabla de [`recommended-profiles.ts`](../../../apps/api/src/platform/ai/recommended-profiles.ts). Sin la habilitación, todo sigue con Gemini aunque la clave esté cargada.

| Tarea | Perfil | Modelo |
|---|---|---|
| Foxy docente: chat, plan, rúbrica, apunte y quiz | `foxy` | Claude Sonnet 5.6 |
| Actividades | `activities` | Claude Sonnet 5.6 |
| Corrección | `grading` | Claude Sonnet 5.6 |
| Mi estudio: creaciones y devolución de desarrollo | `study` | Claude Sonnet 5.6 |
| Mi estudio: chat | `study_chat` | Claude Haiku 5.5 |
| Lectura del programa | `curriculum` | Claude Haiku 5.5 |
| Análisis del estudiante | `analysis` | Claude Haiku 5.5 |
| Imágenes y visuales | configuración propia | Gemini |

Los motivos y los límites de la medición están en [su registro](../../work-log/2026-12-28-root-comparacion-modelos-ia.md). Las tarifas están en el mismo archivo: al cambiar un modelo o un precio, volvé a medir y subí `recommendedProfileVersion`. Habilitar Claude hace que Anthropic reciba los textos y archivos de docentes y estudiantes de esas tareas.

## Configurar perfiles textuales

`AI_TEXT_PROFILES_JSON` es un objeto JSON opcional de backend, de hasta 20.000 bytes. Sus claves son `curriculum`, `activities`, `analysis`, `grading`, `foxy`, `study` y la opcional `study_chat`, que da un modelo propio al chat de Mi estudio; sin ella, el chat usa `study`. Si la variable existe, reemplaza entera la tabla medida: cada entrada sobrescribe el perfil Gemini base de esa tarea y las tareas omitidas quedan en Gemini. Los únicos campos admitidos por entrada son:

| Campos | Regla |
|---|---|
| `provider`, `model`, `profileVersion` | Proveedor `gemini` o `anthropic`, modelo e identidad de versión. El ID de perfil y las versiones de prompt/respuesta los fija el servidor. |
| `maxInputTokens`, `maxOutputTokens`, `deadlineMs` | Enteros positivos validados; aplican al trabajo guardado. Concurrencia, edad máxima y cuotas diarias siguen siendo controles operacionales. |
| `inputUsdPerMillion`, `outputUsdPerMillion` | Tarifas positivas explícitas por millón de tokens. Cambiar proveedor **o modelo** exige informar ambas: no se deducen precios del nombre del modelo. |

La base sigue requiriendo la configuración Gemini existente, incluido `AI_BACKEND=gemini-developer`. Para seleccionar Anthropic en una tarea hacen falta `AI_ANTHROPIC_ENABLED=true`, `AI_ANTHROPIC_API_KEY` válida y su entrada de perfil `provider: "anthropic"` con modelo y ambas tarifas. Una clave sola no activa Claude; omitir la habilitación permite seguir con Gemini. Campos desconocidos, perfil inválido o proveedor sin credencial habilitada rechazan la configuración; no se redirige el trabajo a otro proveedor.

Las credenciales se resuelven sólo en backend y quedan fuera del perfil persistido. La configuración de un proveedor no autoriza por sí sola nuevas llamadas reales, cambios de tratamiento de datos ni acceso a datos retenidos. Ver [operación local y transición](../local-development/README.md#perfiles-ia-y-transición-de-pendientes).

## Comparar modelos por caso

`npm run ai:compare` arma once casos sintéticos que cubren las seis tareas y muestra cuántos pedidos serían y cuánto podrían costar como máximo. No llama a ningún proveedor ni necesita claves. Los pedidos salen de los adaptadores reales, y cada respuesta pasa por la misma validación que su cola, así que se mide FoxMind y no sólo al modelo. No cubre PDF ni aulas con materiales.

La corrida real gasta API y necesita autorización expresa del usuario. Lee `AI_API_KEY` y `AI_ANTHROPIC_API_KEY` del entorno y exige un tope en dólares:

```powershell
node --env-file=.env --experimental-transform-types scripts/compare-ai-models.mjs --live --max-usd 1
```

- **Gasto:** manda un pedido por vez, sin reintentos. Antes de cada uno calcula su costo máximo con el conteo real y no lo manda si pasaría el tope. Si el proveedor no informa el consumo, cuenta el máximo. Este gasto no pasa por la cuota de las cuentas ni por el tope diario.
- **Opciones:** `--repeats` (3), `--cases` (lista separada por comas), `--candidates` (JSON con modelos y tarifas), `--max-output` y `--deadline-ms`. Revisá las tarifas de `defaultCandidates` antes de gastar.
- **Resultados:** en `.test-artifacts/comparacion-ia/`, ignorado por Git: tiempos, costo y validez en `resumen.json`; las respuestas sin nombre de modelo en `muestras.md`, y quién escribió cada una en `clave.json`. Conviene puntuar las muestras con la [rúbrica de pilotos](../../verification/pedagogical-pilots.md) antes de abrir los otros archivos.

Con tres repeticiones se ven diferencias grandes; no alcanza para afirmar una mejora chica. La [medición del 2026-12-28](../../work-log/2026-12-28-root-comparacion-modelos-ia.md) tiene los resultados. También mostró que Gemini rechaza con 400 («too many states for serving») los formatos con topes de listas anidadas: en esos casos, el tope va en la descripción y lo hace cumplir el validador.

## Tope diario global

Desde el corte 15 del rediseño (AR-7, 2026-12-10) cada cuenta tiene un único límite, el saldo mensual, que se muestra como porcentaje. No hay tope diario por usuario, ni en solicitudes ni en dólares.

Queda un control operativo diario, global para toda la instalación, con dos topes: `AI_DAILY_BUDGET_USD` en dólares y `AI_DAILY_GLOBAL_REQUESTS` en solicitudes. Corta a la medianoche de Buenos Aires, igual que la cuota mensual, y aplica a texto, Foxy visual e imágenes de Estudio, que comparten el mismo registro diario. Superarlo devuelve `AI_GLOBAL_DAILY_BUDGET_EXCEEDED` y la web dice «FoxMind alcanzó su límite diario general de IA».

`ai_usage_daily` sigue registrando por día una fila `global` y una por cuenta. La fila de la cuenta queda como historial de uso; ya no limita. Las variables `AI_DAILY_ACTOR_REQUESTS` y `AI_DAILY_ACTOR_BUDGET_USD` dejaron de leerse: si un `.env` anterior las tiene, la API arranca igual y las ignora.

El código `AI_BUDGET_EXCEEDED` sigue en el contrato. Lo conservan los trabajos ya guardados con ese error y lo usan las colas cuando una reserva se rechaza sin un motivo más preciso. La web lo muestra como «No se pudo reservar saldo de IA para este pedido».

Los textos de estos tres rechazos salen de un solo lugar, [`ai-budget-copy.ts`](../../../src/core/contracts/ai-budget-copy.ts), para que todas las pantallas digan lo mismo. El rechazo mensual remite al saldo del pie del menú y, si la API manda el detalle, dice cuándo se renueva. Cada pantalla puede sumar después qué hacer, como «Podés continuar manualmente».

### Concurrencia de reservas y liquidaciones

El trabajo de presupuesto se serializa por dueño con `pg_advisory_xact_lock(78123001, hashtext(owner_id))`: una reserva trabada de una cuenta (por ejemplo, porque otra transacción tiene la fila de su trabajo) no detiene las de otras cuentas. La exactitud del tope global depende de la fila `global` de `ai_usage_daily`, que cada reserva bloquea con `FOR UPDATE` antes de comprobar y sumar; todos los escritores bloquean la fila `global` antes que la de la cuenta, así no hay deadlocks entre cuentas. Los barridos de recuperación que recorren varias cuentas usan `pg_try_advisory_xact_lock` y dejan para la próxima pasada las cuentas ocupadas. La fila `global` sigue siendo el único punto compartido entre cuentas, desde la comprobación hasta el commit; reducirlo más (mover el chequeo global al final o repartir el tope) cambia qué error ve el usuario cuando se superan dos topes a la vez. [Prueba de concurrencia](../../../tests/ai-budget-owner-lock-database.test.mjs).

## Identidad y presupuesto por trabajo

Los seis tipos de trabajo guardan `execution_profile` con formato/tarea, proveedor/modelo, ID/versión de perfil, versiones de prompt/respuesta, límites de entrada/salida/documentos/plazo y tarifas. No guarda claves, prompts, documentos ni respuestas. El worker resuelve esa instantánea al ejecutar; un cambio posterior de perfiles activos no reasigna el trabajo. Los límites y las tarifas guardadas gobiernan preflight, generación y reserva/liquidación; permisos, leases, cuotas y publicación siguen bajo el dominio correspondiente.

La política singleton `ai_execution_policy` conserva `baseline_profiles` inmutable y `active_profiles`. El arranque normal la inicializa antes de iniciar workers. PostgreSQL valida tarea/estructura, impide modificar la instantánea y exige que los nuevos trabajos coincidan con el perfil activo. Un trabajo de Mi estudio puede llevar el perfil `study` o el `study_chat` activo ([migración 202612280001](../../../prisma/migrations/202612280001_ai_study_chat_profile/migration.sql)); en los dos casos su tarea es `study`.

Los trabajos antiguos con `execution_profile IS NULL` no contienen identidad suficiente para reconstruir su configuración histórica. Deben terminar con la versión y configuración Gemini anterior **antes del primer arranque que inicializa la nueva política**. Si quedan `QUEUED`/`RUNNING`, ese arranque falla con `AI_LEGACY_PENDING`; no se completa el snapshot desde un entorno recién editado. Una política ya creada conserva su baseline para compatibilidad y bloquea perfiles distintos mientras exista trabajo legacy. La [guía de transición](../local-development/README.md#perfiles-ia-y-transición-de-pendientes) detalla el orden.

El fence de conexión `application_name=foxmind-api-ai-execution-v1` evita que un ejecutor viejo modifique trabajos con snapshot accidentalmente. Es un control de compatibilidad: una sesión con permisos SQL puede declarar ese nombre; no sustituye autenticación, autorización o aislamiento de base.

El plazo impide iniciar generación después del vencimiento. Una reserva SQL ya iniciada se espera antes de liquidarla, evitando commits tardíos con presupuesto sin cerrar. Las transacciones de Estudio usan `maxWait=2000` y `timeout=6000`; la finalización contable puede terminar después del plazo del proveedor. No se promete cancelar la generación remota al abortar la espera local.

## Medición de latencia

Foxy y Estudio emiten eventos JSON de latencia en el registro de errores del servidor. Los campos son tarea, flujo, etapa, duración en milisegundos, resultado y código de una lista cerrada. Conteo y generación de Estudio incluyen el proveedor. Cada proceso emite hasta 100 eventos por minuto. El registro usa categorías fijas y duraciones, sin modelo, prompts, respuestas, documentos, claves, errores crudos ni identificadores.

| Etapa | Foxy | Estudio |
|---|---|---|
| `queue` | Desde la creación del turno hasta que el worker lo toma, con tiempo de PostgreSQL. | |
| `prepare` | Lectura del turno, autorización, fuentes e historial, hasta armar la entrada. | Desde el comando hasta que quedan preparados el contexto, documentos y autorización. |
| `admission` | Reserva de presupuesto y revalidación transaccional del turno. | Admisión SQL y, si corresponde, espera y reintentos por capacidad de una devolución. |
| `count` | Todos los conteos del preflight, con recorte y reautorización. | Conteo del proveedor. El resultado de esta etapa informa si el proveedor devolvió un conteo. El chequeo del límite ocurre después y puede impedir la generación. |
| `generate` | Llamada de generación y validación del adaptador. | Generación, control de formato y reautorización. |
| `first_text` | Desde el despacho hasta publicar la primera vista parcial, si el chat admite transmisión. | |
| `persist` | Cierre durable del turno. | Aplicación del resultado y cierre del recibo. |

Cuando el usuario detiene un turno de Foxy y la cancelación se confirma en la base, la generación y la persistencia registran `CANCELLED` si el proceso que está generando recibe la señal local. Si la persistencia sólo observa que perdió el lease, registra `STALE`, por ejemplo, cuando otro proceso actualizó el turno.

En el navegador, `performance.getEntriesByType('measure')` permite observar las entradas `foxmind.ai.foxy.presentation.first_text`, `foxmind.ai.study.presentation.first_text`, `foxmind.ai.study.feedback.presentation.first_text` y sus equivalentes `final`. Miden desde el envío local hasta que React confirmó el contenido en la interfaz. Si sólo se entrega una respuesta completa, esa confirmación produce las dos entradas. Las mediciones quedan en la pestaña y usan un reloj independiente del servidor.

Los ensayos sintéticos de chat corto, PDF con historial y devolución concurrente comprueban la atribución de etapas. Hay mediciones puntuales con Gemini real cuyos tiempos dependen del contexto y del entorno de cada recorrido. [Registro de latencia](../../work-log/2026-11-17-root-ai-latency.md) · [Cierre integrado](../../work-log/2026-11-17-root-cierre-main.md).

En fixtures sintéticos de Foxy con diez pares, un contexto base excesivo se rechaza tras dos conteos. Cuando caben los últimos cuatro pares uniformes o los nueve más recientes y el primero es muy grande, la estimación baja los conteos de seis a tres. El proveedor confirma el sufijo seleccionado y su ticket evita otro conteo al generar. La relación entre bytes y tokens puede variar entre pares y modelos, de modo que pueden caber otros pares además del sufijo confirmado. La medición compara cantidad de conteos con un proveedor sintético.

Fuentes: [ejecutor](../../../apps/api/src/platform/ai/text-execution.ts), [Gemini](../../../apps/api/src/platform/ai/gemini-text-transport.ts), [Claude](../../../apps/api/src/platform/ai/anthropic-text-transport.ts), [perfiles](../../../apps/api/src/platform/ai/text-profiles.ts), [registro/evidencia](../../work-log/2026-11-16-root-ai-runtime-design.md) y [tablero](../../../odd/tasks/ai-runtime.md).

Los ensayos sintéticos de ambos SDK verifican solicitudes, conteo, finalización y consumo, no calidad educativa, compatibilidad de cualquier modelo ni acceso real a Claude. La medición del 2026-12-28 comprobó que la API de Claude acepta los formatos de los once casos sintéticos; los demás sólo se contrastaron con sus reglas documentadas. La implementación y la migración versionada no acreditan aplicación sobre datos retenidos. Fuentes de configuración y persistencia: [lector](../../../apps/api/src/platform/ai/execution-configuration.ts), [snapshot](../../../apps/api/src/platform/ai/execution-snapshot.ts), [política](../../../apps/api/src/platform/ai/execution-policy.ts), [cliente por perfil](../../../apps/api/src/platform/ai/profile-client.ts), [migración](../../../prisma/migrations/202611160001_ai_execution_profiles/migration.sql).

## Dueño neutral de la ejecución textual

Los seis consumidores textuales usan `AiTextRequest` y `AiTextResult`. Plan, Actividades, Análisis estudiantil, Asistencia de corrección y Foxy delegan el preflight separado a `text-client.ts`; Estudio conserva su ejecución directa sobre `executeAiText`. Los adaptadores sólo construyen la solicitud neutral y validan la respuesta de su dominio. Los formatos SDK quedan en los transportes oficiales y en la compatibilidad de clientes inyectados.

`text-client.ts` posee la identidad de la solicitud y el ticket de preflight. Conserva una sola ejecución de `text-execution.ts` desde el conteo hasta la generación, sin reconteo ni reinicio del plazo. El ejecutor es dueño del conteo externo, la autorización antes del conteo, la reserva, la reautorización previa al despacho y a la aplicación, el despacho único, el plazo y la propagación de consumo conocido. Los límites y la selección de proveedor/modelo siguen viniendo del snapshot persistido del trabajo; la admisión, las reservas y la liquidación SQL siguen bajo el dominio que las gobierna.

La pausa entre conteo y generación se puede interrumpir y no mantiene vivo el proceso. Cancelación, vencimiento o cambio de fingerprint cierran la espera sin despacho. Una reserva SQL real ya iniciada conserva el drenaje antes de liquidar. Un resultado remoto tardío no provoca retry, fallback ni aplicación local después de perder la autorización o el plazo.

`getAiTextClient`, los nombres históricos de los constructores y algunas vistas `client`/`options.client` permanecen por aceptación y compatibilidad con SDK inyectados. `sdk-text-compat.ts` traduce y delega al mismo cliente neutral; esas vistas no tienen tickets, conteos ni temporizadores propios y no crean otro SDK. El flujo productivo usa `execution.count/generate`. Los fixtures SDK antiguos de Plan, Actividades y Foxy conservan su auto-conteo histórico dentro del mismo dueño neutral; los clientes productivos requieren un preflight explícito consumible una sola vez. Esta compatibilidad se puede retirar cuando dejen de existir sus consumidores y contratos de aceptación.

Evidencia y límites del corte: [registro TASK-021](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/blob/2ed07b6794cbe5b296ad3b65b7f8a91a4ce91d81/docs/work-log/2026-11-16-worker-backend-neutral-ai.md). Las pruebas sintéticas comprueban control y serialización; no acreditan acceso a proveedores reales, calidad educativa ni ejecución sobre datos retenidos.
