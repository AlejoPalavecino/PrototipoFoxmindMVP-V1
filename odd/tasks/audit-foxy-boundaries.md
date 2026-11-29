# Feature: Foxy sin ciclo con files y con puertos por capacidad (D11 y D12)

- **Spec:** #especificacion
- **Design:** #diseno
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

El 2026-11-29 el usuario eligió D11 y D12 de la [auditoría](../../docs/work-log/2026-11-26-root-full-stack-audit.md) como deuda siguiente. Autorizó commit y push a `main` corte por corte, con `fast`, `owned-db` y `wrappers` en verde ([registro](../../docs/work-log/2026-11-29-root-audit-foxy-boundaries.md)). No concede despliegue.

## Seguimiento Git

Base `main` en `c50533d`. Un commit por corte.

## Especificacion

- **REQ-001:** (D11) Ningún par de módulos de la API se importa mutuamente, ni de forma directa ni a través de otros. El verificador de límites lo detecta a nivel de módulo, no sólo de archivo.
- **REQ-002:** (D12) `foxy/application/ports.ts` queda con el núcleo del módulo (actor, unidad de trabajo, digest). Cada puerto de repositorio vive en su capacidad, y las otras capacidades lo usan a través de su `public.ts`.
- **REQ-003:** Sin cambios de comportamiento: sólo se mueven tipos, y las pruebas actuales siguen en verde sin cambiar sus expectativas.

## Diseno

- **D11.** Los puertos de autoridad (`FoxyPrivateAssetAuthorityPort`, `FoxyPublicationAuthorityPort`, el asignador de archivos de publicación y sus tipos) los implementa Foxy y los consume `files`. Pasan a `files/custody/application/foxy-authority-ports.ts`, que es del consumidor. Así la dependencia queda en un solo sentido: `foxy -> files`.
- **D12.** Cada declaración se copia sin cambios con un script, y las importaciones se reescriben según su capacidad.

## Tasks

### TASK-001 — Cortar el ciclo foxy <-> files y detectar ciclos entre módulos
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-003
- **Verification:** tests/audit-boundaries-guard.test.mjs y npm run lint:boundaries
- **Acceptance:** Con el código anterior, el verificador nuevo marca 92 aristas en ciclo; con el corte, ninguna.
- **Scope:** ["apps/api/src/modules/files/", "apps/api/src/modules/foxy/", "apps/api/src/bootstrap/files-foxy-publication-composition.ts", "scripts/boundary-cycles.mjs", "scripts/check-boundaries.mjs", "tests/audit-boundaries-guard.test.mjs"]
- **Evidence:** {"command": "tests/audit-boundaries-guard.test.mjs, npm run lint:boundaries, tsc; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main c50533d", "result": "RED: con el codigo anterior el verificador nuevo marca 92 aristas en ciclo; GREEN: 0 ciclos, guard 29/29; fast 3311/3311, owned-db 976/976, wrappers 19/19", "candidate": "sha256:b0cbffe457368181c80ed3162830ca7a3f71623b44a792479bcbba444663439c (git diff --binary HEAD -- apps tests scripts src, con el archivo nuevo)"}
- **Blocker:** none

### TASK-002 — Puertos de Foxy por capacidad
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003
- **Verification:** tests/audit-boundaries-guard.test.mjs, tsc y npm run lint:boundaries
- **Acceptance:** El archivo compartido exporta sólo `FoxyActor`, `FoxyDigest` y `FoxyUnitOfWork`. Los seis archivos de puertos por capacidad compilan, y los límites pasan sin excepciones.
- **Scope:** ["apps/api/src/modules/foxy/"]
- **Evidence:** {"command": "tests/audit-boundaries-guard.test.mjs, tsc, npm run lint:boundaries; run-complete-suite fast, owned-db, wrappers con Node 24.22.3 sobre main 3735afc", "result": "el archivo compartido exporta sólo el núcleo; guard 30/30; fast 3312/3312, owned-db 976/976, wrappers 19/19", "candidate": "sha256:1b84113f08638b1232f131731b0bb1596aea76cd183a07fe5b8298b05568ee61 (git diff --binary HEAD -- apps tests scripts src, con los archivos nuevos)"}
- **Blocker:** none
