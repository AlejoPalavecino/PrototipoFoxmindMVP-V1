# Feature: preparar Claude y comparar modelos por caso

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1
- Decisión: el 2026-12-28 el usuario pidió combinar Gemini y Claude «buscando cuál es mejor para cada caso» y autorizó el paso 1: «Arrancá el paso 1 / Adapto formatos, texto progresivo y comparación; sin commit ni clave». No autoriza commit, push, despliegue, clave de Anthropic, gasto de API, activar Claude, migraciones ni elegir modelo por herramienta.
- Decisión: el mismo día aprobó la tabla de modelos y después pidió probar, configurar cada tarea e integrar en main con sus commits. Eso autoriza código, migración aditiva, commit y push; no despliegue.

## Especificacion

- **REQ-001:** Todo formato de respuesta que hoy arma FoxMind llega a Claude dentro de las reglas documentadas de structured outputs. Gemini recibe exactamente lo mismo que antes. Lo que Claude no puede imponer por formato lo sigue validando FoxMind.
- **REQ-002:** Con Claude, el chat general de Foxy y el de Mi estudio muestran el texto a medida que llega, con las mismas garantías que Gemini. El nivel de razonamiento pedido llega como `effort`.
- **REQ-003:** Una herramienta corre los mismos casos sintéticos con cada modelo por el camino real de la aplicación y registra primer texto, tiempo total, costo, validez y salidas anónimas. Por defecto no llama a ningún proveedor; gastar exige pedirlo y poner un tope en dólares.
- **REQ-004:** Una respuesta de Mi estudio que repite una fuente autorizada, o que avisa que falta material sin título, se acepta. Una fuente ajena se sigue rechazando.
- **REQ-005:** Con Claude habilitado y sin perfiles propios, cada tarea usa el modelo medido y el chat de Mi estudio puede tener uno distinto al de las creaciones. Sin la habilitación, todo sigue en Gemini.

## Diseno

La adaptación vive sólo en el transporte de Claude y usa el transformador del SDK oficial. No hay reintentos ni cambio automático de modelo: el trabajo corre con el perfil guardado o falla. La comparación usa los adaptadores, el ejecutor y los transportes reales, y lleva la cuenta del gasto antes de cada pedido.

## Tasks

### TASK-001 — Formatos que Claude acepta
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-001
- **Verification:** tests/ai-anthropic-schema.test.mjs
- **Acceptance:** Cada formato real (seis tareas, quiz por tipo, acciones de Mi estudio y devolución) pasa un control con las reglas documentadas, incluidos los límites de Haiku 5.5; el original no cambia; un quiz de verdadero o falso con más de dos opciones se rechaza.
- **Scope:** ["apps/api/src/platform/ai/anthropic-schema.ts", "apps/api/src/platform/ai/anthropic-text-transport.ts", "src/core/domain/foxy/foxy-quiz.ts", "tests/ai-anthropic-schema.test.mjs", "scripts/ci-suites.mjs", "scripts/complete-suite-inventory.json", "scripts/complete-suite-routes.json"]
- **Evidence:** {"command":"node --test tests/ai-anthropic-schema.test.mjs","result":"27 pasan; solo reglas documentadas, sin envio a la API","candidate":"sha256:87cff8d8464309edf346aec7b92a5b141d48f75d29fdf6b8ed43228853199fd2"}
- **Blocker:** none

### TASK-002 — Texto progresivo y razonamiento con Claude
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** root
- **Requirements:** REQ-002
- **Verification:** tests/ai-anthropic-stream.test.mjs
- **Acceptance:** La vista previa llega por partes en los dos chats, se retira ante un final inválido, una cancelación corta el pedido, el consumo se informa completo y `thinking` viaja como `effort` sin `temperature`.
- **Scope:** ["apps/api/src/platform/ai/anthropic-text-transport.ts", "apps/api/src/platform/ai/text-execution.ts", "apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-adapter.ts", "apps/api/src/modules/foxy/turns/infrastructure/worker.ts", "apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-stream-preview.ts", "apps/api/src/modules/study/generation/infrastructure/providers/study-chat-preview.ts", "tests/ai-anthropic-stream.test.mjs"]
- **Evidence:** {"command":"node --test tests/ai-anthropic-stream.test.mjs","result":"9 pasan; SDK oficial con red sintetica","candidate":"sha256:446c1875bfe034698a43180804406f342d4bd2dee1f8570c4a3f08c310436b8c"}
- **Blocker:** none

### TASK-003 — Comparación de modelos por caso
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** root
- **Requirements:** REQ-003
- **Verification:** tests/ai-model-comparison.test.mjs
- **Acceptance:** Sin opciones muestra pedidos y costo máximo sin llamar a nadie; en modo real exige confirmación, tope y claves, corta antes de superar el tope y separa las muestras anónimas de la clave que dice qué modelo las escribió.
- **Scope:** ["scripts/ai-model-comparison.mjs", "scripts/compare-ai-models.mjs", "apps/api/src/modules/study/generation/infrastructure/providers/study-adapter.ts", "scripts/complexity-baseline.json", "package.json", "docs/engineering/ai/README.md", "tests/ai-model-comparison.test.mjs"]
- **Evidence:** {"command":"node --test tests/ai-model-comparison.test.mjs","result":"9 pasan; proveedores sinteticos","candidate":"sha256:a766f4fa668879eaa161fbf8a23ee42916534b5d4b8d32ae21b5d89537a2007c"}
- **Blocker:** none

### TASK-004 — Respuestas válidas que FoxMind rechazaba
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** root
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-estudio-fuentes.test.mjs
- **Acceptance:** Citar dos pasajes de un mismo material deja una cita, con la página de su pasaje; una fuente ajena se rechaza; un título vacío sólo se tolera cuando falta material; la cantidad de preguntas no va como tope del formato y la exige el motor.
- **Scope:** ["src/core/domain/study/engine.ts", "apps/api/src/modules/study/generation/application/study-citations.ts", "apps/api/src/modules/study/generation/application/study-engine.ts", "apps/api/src/modules/study/generation/infrastructure/providers/study-response-schema.ts", "tests/rediseno-estudio-fuentes.test.mjs"]
- **Evidence:** {"command":"node --test tests/rediseno-estudio-fuentes.test.mjs","result":"6 pasan","candidate":"sha256:99d4703e50b3a99425a9920e0d3ffb78284652d3e69a8a3d009b9d20473f7c8f"}
- **Blocker:** none

### TASK-005 — Modelo por tarea
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** root
- **Requirements:** REQ-005
- **Verification:** tests/ai-study-profile-database.test.mjs
- **Acceptance:** La tabla se aplica sólo con Claude habilitado; el chat y las creaciones guardan y cobran su propio perfil con SQL real; un perfil no activo se rechaza; los perfiles propios reemplazan la tabla.
- **Scope:** ["apps/api/src/platform/ai/recommended-profiles.ts", "apps/api/src/platform/ai/execution-configuration.ts", "apps/api/src/platform/ai/execution-snapshot.ts", "apps/api/src/platform/ai/execution-policy.ts", "apps/api/src/modules/study/generation/infrastructure/providers/study-ai-execution.ts", "src/core/contracts/ai-execution.ts", "prisma/migrations/202612280001_ai_study_chat_profile/migration.sql", "tests/ai-study-profile-database.test.mjs", "tests/ai-execution-snapshot.test.mjs"]
- **Evidence:** {"command":"runSuite (scripts/run-ci-suite.mjs) tests/ai-study-profile-database.test.mjs","result":"5 pasan; PostgreSQL real, sin llamadas externas","candidate":"sha256:4b2c0b0334ad9fdba04c8626080cae612c2323904001689dcc7c18740122c1ef"}
- **Blocker:** none

## Resultado del paso 2 (medición, autorizada el 2026-12-28 con tope de USD 2)

Hecha: 99 pedidos, USD 1,318 contabilizados. Los resultados y sus límites están en [el registro](../../docs/work-log/2026-12-28-root-comparacion-modelos-ia.md). Gemini falló las seis veces en los apuntes con documento FoxMind; rechazaba los topes anidados del formato, y quedó corregido el mismo día. El riesgo 1 quedó resuelto: Claude acepta el formato de actividades. El paso 3, la tabla de modelo por herramienta de ese registro, quedó aprobado el 2026-12-28. Después se midieron chat con varias fuentes, programa en PDF y simulacro: la tabla se mantiene y aparecieron rechazos de FoxMind que afectan a todos los modelos (ver el registro). Corregirlos y separar los perfiles de Mi estudio son TASK-004 y TASK-005.

## Riesgos anotados antes de medir

1. Probar primero el formato de actividades: tiene `anyOf` en la raíz y la documentación no aclara si se admite.
2. Los formatos de Mi estudio cambian en cada pedido; medir si Claude demora en prepararlos.
3. El razonamiento de Claude gasta del límite de salida; revisar respuestas cortadas en herramientas largas.
4. Haiku 5.5 puede cambiar mayúsculas en valores cerrados y encarece las entradas de más de 100.000 tokens.
5. Tarifas de `gemini-3.8-flash` y Haiku 5.5 confirmadas el 2026-12-28 en las páginas oficiales. La de Gemini es promocional: desde el 2027-01-01 pasa de 0,75/3,75 a 1,50/7,50 USD por millón. `defaultCandidates` se actualizó el 2026-12-31; falta la configuración de la app, que está en el `.env` del usuario ([registro](../../docs/work-log/2026-12-31-root-tarifas-gemini.md)).
