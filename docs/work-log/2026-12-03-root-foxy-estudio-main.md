# Integración en `main` de F0 a F4 de Foxy y Mi Estudio

**Sesión:** coordinador en la raíz, 3 de diciembre de 2026.

## Alcance autorizado

El 2026-12-02 el usuario autorizó commit y push a la rama `claude/exciting-ptolemy-7fjliu` y dejó la integración en `main` para el final, con su confirmación. El 2026-12-03, terminado F4, pidió: «integrá todo en main». La autorización no concede despliegue, proveedor real ni operar sobre su entorno local.

## Qué se integra

Las fases F0 a F4 de la [propuesta](../product/foxy-estudio-herramientas-propuesta.md), con sus registros:

- [F0](2026-12-02-root-foxy-estudio-f0.md): formato de documento FoxMind y simulación S0.
- [F1](2026-12-02-root-foxy-estudio-f1.md): práctica con tipos de pregunta, corrección por niveles e informe.
- [F2](2026-12-03-root-foxy-estudio-f2.md): Mapa de temas, sugerencias de Foxy y estudio compartido con el docente.
- [F3](2026-12-03-root-foxy-estudio-f3.md): compartir en varias aulas, material teórico y quiz docente.
- [F4](2026-12-03-root-foxy-estudio-f4.md): esquemas interactivos dibujados por FoxMind.

`main` no había cambiado desde que nació la rama, así que la integración es un avance directo, sin commit de unión.

## Corrección antes de integrar

La suite de CI encontró dos reglas de F3 en `apps/web/src/features/foxy/styles/expedition-foxy.css` (`.foxy-multiShare…`) sin el prefijo `#foxmind-product#foxmind-product.fm3d-theme` que exige `tests/expedition-desk.test.mjs`. Se agregó el prefijo a todas las reglas de ese bloque.

## Comprobaciones

- **Pasos del job de `main`** (`.github/workflows/issue2-ci.yml`), corridos aquí:
  - en verde: `docs:check`, `api:build`, `tsc` web, `web:build`, `lint:boundaries` y `tests/issue2-ci-workflow.test.mjs`;
  - suite `transport`: 158 en verde;
  - suite `pure`: se cortó en `tests/ai-text-execution.test.mjs`, que cancela 6 pruebas («Promise resolution is still pending…»). Falla igual sobre `main` sin cambios, en un árbol aparte, así que es previo a este trabajo y depende del entorno. Los 76 archivos que la suite dejó sin correr se corrieron aparte: 471 en verde y una falla, la de `expedition-desk` descrita arriba, ya corregida.
- **No corrieron, por falta de Docker:** las regresiones P7/P8, la suite de corrección con IA, las suites owned-db y la verificación con `PREPARE`, incluidas las pendientes de F3.

## Límites

- Lo integrado está verificado localmente sin base de datos; no se probó con la app levantada.
- No hubo despliegue ni proveedor real. La calibración S0 sigue pendiente.
- **Ramas:** el usuario pidió borrar `claude/exciting-ptolemy-7fjliu` y dejar `main` como única. La copia local se borró, pero el entorno de la sesión no permite borrar ramas en GitHub: `git push --delete` no tuvo efecto y la API respondió 403. Las ramas remotas quedan para borrar desde GitHub:
  - `claude/exciting-ptolemy-7fjliu`: igual que `main`;
  - `ccr-9af7730d-b67ekz`: ya integrada en `main`;
  - `ccr-58fa0542-ykzmhj`: su único commit, la lista de seis herramientas de Foxy en `docs/engineering/ai/foxy.md`, se aplicó en `main` el 2026-12-03 a pedido del usuario. El PR 33 sigue abierto en GitHub;
  - `claude/audit-backend-security-a863ab`, `claude/audit-database-fd9d93`, `claude/audit-frontend-71cf98` y `claude/audit-web-headers-3443a0`: del 27 de noviembre, con más de mil commits que no están en `main` por contenido. Se integraron con los PR 29 a 32, y la punta actual de cada rama es la misma cabeza que se integró; no comparten historia con `main` porque `main` se reescribió el 27 de noviembre.

## Primer paso pendiente

En un entorno con Docker, correr las regresiones P7/P8, la suite de corrección con IA y las suites owned-db, y verificar con `PREPARE` el SQL nuevo de F3. Después, levantar la app con `local:up` para probar F0 a F4 en ambos roles.
