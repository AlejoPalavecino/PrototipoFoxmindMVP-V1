# Feature: Banners clay de Foxy en la app

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Decisión del usuario del 2026-12-05: regenerar los banners de bienvenida con Google AI Studio (Nano Banana 2.1, máxima resolución) usando el Foxy clay 3D oficial, para compu (prioridad) y celular. Alcance elegido: banners primero; íconos y SVG quedan como están. Rama y PR nuevos. Actualizar la guía de marca con los prompts. No autoriza commits, push ni despliegue sin pedido explícito.

## Especificacion

- **REQ-001:** Inicio (docente y estudiante), el acceso, Agenda, Mis aulas, Notificaciones, Mi estudio, Mi perfil, Configuración, la tarjeta de cuenta del perfil y el riel del asistente de aulas muestran escenas clay de Foxy generadas a 4K y exportadas a 2400 px y 1200 px (720 px el riel).
- **REQ-002:** En compu y en celular la escena se ve entera, con Foxy a la vista y sin corte visible entre la imagen y el fondo crema; el texto del banner conserva al menos 4,5:1.
- **REQ-003:** El Foxy que saluda en Inicio y en el acceso es el clay oficial, no el zorro plano `foxy-bienvenida`.
- **REQ-004:** La guía de marca documenta modelo, ajustes, prompts y exportación para poder regenerar o sumar banners.

Se excluyen: íconos, botones y SVG; estados vacíos y portadas de aulas; borrar los assets y las reglas viejas (quedan pisados por la hoja nueva).

## Diseno tecnico

- Escenas en `apps/web/public/brand/banners/` (WebP, el 38 % izquierdo fundido a transparente) y `foxy-saludo-640.webp`. Maestros 4K fuera del repo, en `FoxMind/brand/escenas/app/`.
- Una sola hoja `brand-banners.css`, importada al final de `product.css`, reemplaza imagen, tamaño (`auto 100%`), posición (`right center`) y color de fondo (crema) de cada banner. Por debajo de 760 px usa las versiones de 1200 px.
- `Home.tsx` e `identity-screen.tsx` apuntan a `/brand/foxy-saludo-640.webp`.

## Tasks

### TASK-001 — Escenas clay y hoja de banners
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-003
- **Verification:** tests/brand-banners.test.mjs, tests/expedition-access.test.mjs, tests/expedition-home.test.mjs
- **Acceptance:** Cada banner usa su escena `-2400` y `-1200`; los archivos existen; la hoja carga última; Inicio y acceso usan `foxy-saludo-640.webp`.
- **Scope:** ["apps/web/public/brand/banners/agenda-1200.webp", "apps/web/public/brand/banners/agenda-2400.webp", "apps/web/public/brand/banners/asistente-720.webp", "apps/web/public/brand/banners/aulas-1200.webp", "apps/web/public/brand/banners/aulas-2400.webp", "apps/web/public/brand/banners/configuracion-1200.webp", "apps/web/public/brand/banners/configuracion-2400.webp", "apps/web/public/brand/banners/estudio-1200.webp", "apps/web/public/brand/banners/estudio-2400.webp", "apps/web/public/brand/banners/inicio-docente-1200.webp", "apps/web/public/brand/banners/inicio-docente-2400.webp", "apps/web/public/brand/banners/inicio-estudiante-1200.webp", "apps/web/public/brand/banners/inicio-estudiante-2400.webp", "apps/web/public/brand/banners/notificaciones-1200.webp", "apps/web/public/brand/banners/notificaciones-2400.webp", "apps/web/public/brand/banners/perfil-1200.webp", "apps/web/public/brand/banners/perfil-2400.webp", "apps/web/public/brand/foxy-saludo-640.webp", "apps/web/src/application/shell/styles/brand-banners.css", "apps/web/src/application/shell/styles/product.css", "apps/web/src/features/home/dashboard/Home.tsx", "apps/web/src/screens/identity-screen.tsx", "tests/brand-banners.test.mjs", "tests/expedition-access.test.mjs", "tests/expedition-home.test.mjs", "scripts/complete-suite-routes.json", "scripts/complete-suite-inventory.json"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast + archivos restantes con executeFastFile", "result": "1456+1982 pass; 4 fallas previas de Windows (study-upload-deadline 3, json-body-reader 3, shared-primitives-guard 1 y 3); brand-banners 6 pass", "candidate": "sha256:c4ddee8eef23d51b8a9ddec96339da82f811e4030b59f53ba905a6230ce95b88"}
- **Blocker:** none

### TASK-002 — Verificación en la app real
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** app local a 1440 y 390 px con cuentas sintéticas docente y estudiante
- **Acceptance:** Cada pantalla muestra su escena entera con Foxy visible, sin costura con el crema, y el texto del banner da al menos 4,5:1. En celular la escena va como franja arriba del texto, sin velo.
- **Scope:** ["apps/web/src/application/shell/styles/brand-banners.css"]
- **Evidence:** {"command": "app local 1440 y 390 px, docente y estudiante", "result": "escenas enteras en las 10 superficies; celular corregido a franja sin velo (Configuracion incluida); riel del asistente rehecho: escena visible entre pasos y vista previa a 1440x900, textos 6,22:1 o más", "candidate": "sha256:fef4f73e1be7a7a54aa3ee514ef12a9ab13cdab9120b865fd3b0724e431cd2c3"}
- **Blocker:** none

### TASK-003 — Guía de marca y de diseño
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** lectura
- **Acceptance:** `FoxMind/brand/README.md` (sección 4) y `brand/redes/prompts-foxy.md` («Banners de la app») describen el proceso; `docs/design/README.md` describe los banners vigentes.
- **Scope:** ["docs/design/README.md"]
- **Evidence:** {"command": "revisión de los tres documentos", "result": "secciones agregadas; la guía de marca vive fuera del repo", "candidate": "sha256:e40e6784ee03a5edd4c05f84c5e265e18064b608dd1dbe3410affe9ffcf1aa33"}
- **Blocker:** none

### TASK-004 — Retirar escenas y reglas Expedición pisadas
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/brand-banners.test.mjs, tests/expedition-desk.test.mjs, tests/expedition-profile.test.mjs
- **Acceptance:** Las hojas Expedición no declaran las escenas que brand-banners reemplaza; las imágenes sin otro uso (incluidos los huérfanos de agenda-reference) se borran y las que usan maquetas o el catálogo se conservan; ninguna pantalla pide las imágenes viejas y los banners se ven igual.
- **Scope:** ["apps/web/src/features/home/dashboard/styles/expedition-home.css", "apps/web/src/features/identity/styles/expedition-auth.css", "apps/web/src/features/agenda/styles/expedition-agenda.css", "apps/web/src/features/classrooms/styles/expedition-classrooms.css", "apps/web/src/features/study/styles/expedition-collection.css", "apps/web/src/features/notifications/inbox/styles/expedition-notifications.css", "apps/web/src/features/identity/styles/expedition-account.css", "apps/web/src/features/classrooms/styles/expedition-wizard.css", "tests/brand-banners.test.mjs", "tests/expedition-desk.test.mjs", "tests/expedition-profile.test.mjs"]
- **Evidence:** {"command": "fast completa archivo por archivo (566 archivos) + focales + app local 1440/390 + CI del PR #35 sobre d0ed8a5b", "result": "3440 pass, 4 fallas previas de Windows; 78 pass en focales; ninguna pantalla pide imagenes viejas; CI 6/6 en verde; integrado en main con 5f577d4c", "candidate": "sha256:e513469d1cfc1df6043f8fb262a5facafddcea8fe7de22280361770b54f1c35c"}
- **Blocker:** none
