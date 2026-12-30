# Accesibilidad, etapa 1: el panel y las preferencias en la cuenta

- **Fecha:** 2026-12-30
- **Agente:** root
- **Rama:** `claude/funny-meitner-0p3wvc`
- **Autorización:** el usuario aprobó la maqueta y pidió la etapa 1 («Si comencemos con la etapa 1»). Autoriza commit y push a la rama. No concede pull request, push a main, despliegue, correr `local:up` ni las etapas 2 y 3.
- **Tablero:** [odd/tasks/accesibilidad.md](../../odd/tasks/accesibilidad.md), TASK-007 a TASK-012.

## Punto de partida

- La rama partía de `3e0f9a9` y `main` tenía tres commits más. Se trajeron con un merge: corrigen las dos pruebas que en la etapa 0 quedaron rojas y no eran de este trabajo (`frontend-boundaries` y `frontend-study-step-views`).
- En la etapa 0 se anotó que el contenedor no tenía Docker. No era exacto: el programa está instalado y sólo estaba apagado. Encendido, las pruebas con base real corren acá. Antes de tocar nada, `test-p33-registration-profile.mjs --group=account` terminó con salida 0.

## TASK-007: preferencias en la cuenta

**Qué cambió**

- Migración aditiva `202612300001_account_accessibility`: `users.accessibility`, `NULL` por defecto, con un CHECK que repite el catálogo cerrado.
- `PATCH /account` acepta `accessibility`; `/account`, `/auth/session` y el inicio de sesión la devuelven. OpenAPI y su guía quedaron al día.
- La velocidad de lectura (recomendación 5) ya tiene su lugar en la cuenta. Nada la usa hasta la etapa 3.
- El borrado de la cuenta la vacía.

**Decisiones**

- El conjunto va siempre completo. Con cambios sueltos, una clave que falta podría leerse como «volver al valor de fábrica».
- `null` es «nunca eligió». Hace falta para saber si la cuenta puede adoptar lo elegido antes de entrar.

**Pruebas** (Node 24, Postgres 17 en contenedores propios que se borran al terminar)

- La prueba nueva y la de la lista de campos fallaron primero porque el perfil no tenía `accessibility`.
- Perfil y registro, grupos `account`, `registration` y `sessions`; `test-p33-identity-http` y los tres grupos de recuperación: salida 0.
- Borrado de cuenta, permisos del rol, tipos generados y SQL preparado: 11 de 11, con el cargador de la suite.
- Catálogo, contrato y servicio sin base: 29 de 29. `tsc` de la web, compilación de la API, límites y `docs:check`: sin errores.

