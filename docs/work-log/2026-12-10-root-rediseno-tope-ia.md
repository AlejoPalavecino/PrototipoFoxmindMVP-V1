# 2026-12-10 · Tope de IA

- **Alcance autorizado:** corte 15 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El 2026-12-10 el usuario respondió «Sí, autorizo el corte 15»: commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-tope-ia.md](../../odd/tasks/rediseno-tope-ia.md).
- **Decisiones del usuario (2026-12-10):**
  - AR-7: se quita el tope diario por persona, y cada cuenta queda con su saldo mensual;
  - a la pregunta abierta del mapa sobre el tope global: «Conservarlo». Sigue el tope diario global con su mensaje, y `ai_usage_daily` sigue en uso.
- **Base:** la rama `claude/rediseno-tope-ia` sale de la 14c (`claude/rediseno-correccion-ia-tarjeta`, `6dd12fe`).

## 15a · Sin tope diario por persona

- **Rama:** `claude/rediseno-tope-ia`, pull request contra `claude/rediseno-correccion-ia-tarjeta`.
- **API:**
  - `requireDailyBudget` sólo compara la fila global con `AI_DAILY_BUDGET_USD` y `AI_DAILY_GLOBAL_REQUESTS`;
  - la fila de la cuenta se sigue creando, bloqueando después de la global y sumando uso, así que el orden de bloqueo y el historial no cambian;
  - se retiran `DEFAULT_ACTOR_SHARE`, la décima parte por defecto y la lectura de `AI_DAILY_ACTOR_REQUESTS` y `AI_DAILY_ACTOR_BUDGET_USD`.
- **Compatibilidad:** un `.env` local anterior con esas variables sigue arrancando; se ignoran. Se quitan de `.env.example`.
- **Código residual:** `AI_BUDGET_EXCEEDED` queda en el contrato. Lo tienen trabajos guardados y lo devuelven las colas cuando la reserva se rechaza sin motivo preciso (`NO_BUDGET`). La web lo muestra como «No se pudo reservar saldo de IA para este pedido», en lugar de «Alcanzaste tu límite diario de IA».
- **Pruebas:**
  - `daily-actor-budget.test.mjs` conserva su nombre, porque lo citan tableros cerrados, y ahora prueba que una cuenta muy por encima de la décima parte se admite, que el conteo personal no limita, que el global conserva su código y que las variables viejas no se leen;
  - se ajustan las pruebas de base que esperaban `AI_BUDGET_EXCEEDED` por el cupo personal (plan, actividades, Foxy texto y visual, imágenes de Estudio). Donde se probaba el cupo personal ahora se prueba que no limita;
  - se quitan las variables por persona de las configuraciones sintéticas de pruebas y scripts.
- **Resultados:**
  - `tsc` de API y web, `eslint`, `lint:boundaries` y `docs:check` sin errores;
  - fast 3626/0, pure 1186/0 y transport 153/0;
  - owned-db 993 pasaron y 1 falló. La falla (`study-shared-strategy-db`) y los tres archivos que no llegaron a correr (`teacher-support-backend-db`, `teacher-writing-backend-db`, `foxy-quiz-handoff`) levantan un Postgres propio con `initdb`, que no corre como root en este contenedor. No es por este cambio: en esos archivos sólo se quitaron claves de configuración por persona. Quedan para la CI.
- **Pendiente:** confirmar en la CI del pull request los cuatro archivos que necesitan `initdb`.
