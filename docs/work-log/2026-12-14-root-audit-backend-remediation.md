# Remediación de la auditoría de backend y base (issue #166)

Coordinador /root, desde el 2026-12-14. El trabajo va en el worktree `../FoxMind-audit`, para no tocar `main` en el checkout principal, donde trabaja otra sesión. Base: `origin/main` en `4a8e7317`, que ya incluye la parte de código del bloque 1 ([registro](2026-12-14-root-audit-security-hardening.md)). Tablero: [audit-backend-remediation](../../odd/tasks/audit-backend-remediation.md). Issue: #166.

Pedido del usuario: completar los cinco bloques de la [auditoría](2026-12-13-root-backend-database-audit.md) con PRs encadenadas de unas 400 líneas de autoría, asignadas a una issue, e integrarlas en `main`. Aceptó las recomendaciones en las decisiones abiertas; están en `AGENTS.md` y en la issue.

## PRs

| PR | Rama | Base | Contenido | Estado |
| --- | --- | --- | --- | --- |
| 1a | `claude/audit-b1-tls-correo` | `main` | NC5, NC6, NC2 y autorización | En curso |

## PR 1a · Correo, HSTS y guía de cifrado

- **NC5.** Cambia el diseño respecto de la issue. La API ya habla SMTP sólo con `127.0.0.1`, con un socket propio que se puede cancelar. Sumarle un host remoto con TLS obligaría a meter credenciales de un proveedor en la API y a rehacer ese socket. Por eso se queda así, y el TLS verificado pasa a ser requisito del relay local, en la [guía de cifrado en un despliegue](../engineering/deployment-encryption.md). La prueba `mail-loopback-relay` fija que ninguno de los dos emisores lea un host del entorno. Como la propiedad ya se cumplía, esa prueba no tiene RED: es una guarda contra regresiones.
- **NC6.** `next.config.mjs` manda HSTS en todas las rutas cuando compila en producción. Fuera de producción conserva la condición `x-forwarded-proto: https`. RED: la prueba de producción encontró la condición puesta.
- **NC2.** La guía de despliegue exige cifrado de volumen para la base, el bucket y los backups, y descarta el cifrado por columna.
