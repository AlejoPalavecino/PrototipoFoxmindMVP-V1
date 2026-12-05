# Feature: Base de marca en la app

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Decisión del usuario del 2026-12-04: corte base de la guía de marca (`FoxMind/brand/README.md`, v0.3), assets copiados al repo y fondo general en crema. No autoriza commits, push ni despliegue.

## Especificacion

- **REQ-001:** Los assets de marca que usa la app (tokens, logo, marca clay, wordmark y favicons) viven en el repo con su origen anotado; la app no depende de la carpeta externa `brand/`.
- **REQ-002:** La barra lateral, el acceso y la pestaña del navegador muestran el logo oficial (Foxy clay + wordmark dibujado). El wordmark no se escribe con una fuente. Con la barra plegada queda sólo la marca. Por debajo de 32 px se usa el favicon «cara».
- **REQ-003:** El naranja decorativo es Naranja Foxy `#FF782D` y el naranja con texto o detrás de texto blanco es Brasa `#B8420A`. Se migran los tokens y los dos literales dominantes (`#b74710`, `#b8490c`). Todo texto naranja conserva al menos 4,5:1 sobre su superficie real.
- **REQ-004:** El fondo general de las vistas privadas y del acceso es Crema `#FDF6EE`. Tarjetas, bordes y textos conservan su contraste (texto 4,5:1, bordes de control 3:1).

Se excluyen: unificar los vocabularios `--fm-*`, `--xp-*` y Brújula; la cola de ~20 variantes de naranja menores; ilustraciones clay en banners; fuentes de comunicación (Bricolage); landing y redes.

## Diseno tecnico

- Assets en `apps/web/public/brand/` (logo, marca en WebP 128/256, wordmark SVG normal y crema, favicons). Tokens de marca copiados sin `@font-face` a `apps/web/src/application/shell/styles/brand-tokens.css` (la app ya carga Nunito; Bricolage no se usa en producto).
- `expedition-tokens.css` y los literales de `parity-foundation.css` toman los valores de marca. Una prueba compara los tokens de la app con `brand-tokens.css` para que no vuelvan a separarse.
- `FoxmindBrand` y la barra privada renderizan marca clay + wordmark SVG (crema sobre lago, normal sobre claro). `_document.tsx` declara favicons y `apple-touch-icon`.

## Tasks

### TASK-001 — Traer los assets de marca al repo
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/brand-foundation.test.mjs
- **Acceptance:** Los archivos existen en `apps/web/public/brand/` con un README de origen; `brand-tokens.css` declara los valores de la guía y la cascada real lo carga.
- **Scope:** ["apps/web/public/brand/README.md", "apps/web/public/brand/apple-touch-icon-180.png", "apps/web/public/brand/favicon-48.png", "apps/web/public/brand/favicon-cara-16.png", "apps/web/public/brand/favicon-cara-32.png", "apps/web/public/brand/foxmind-logo-horizontal-fondo-oscuro.webp", "apps/web/public/brand/foxmind-logo-horizontal.webp", "apps/web/public/brand/foxy-mark-128.webp", "apps/web/public/brand/foxy-mark-256.webp", "apps/web/public/brand/wordmark-crema.svg", "apps/web/public/brand/wordmark.svg", "apps/web/src/application/shell/styles/brand-tokens.css", "apps/web/src/application/shell/styles/product.css", "tests/brand-foundation.test.mjs"]
- **Evidence:** {"command": "node --test tests/brand-foundation.test.mjs", "result": "9 pass, 0 fail", "candidate": "sha256:5301cb8e3a5cde9f1ff230fb0dcc557f5feb3668a80701e426a7b0f0bc33cba9"}
- **Blocker:** none
- **Reopen reason:** la prueba compartida sumó el caso del logo del acceso

### TASK-002 — Logo oficial en barra, acceso y pestaña
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/brand-foundation.test.mjs
- **Acceptance:** La barra privada muestra marca + wordmark crema y no contiene el texto «Fox<em>Mind</em>»; plegada muestra sólo la marca; el acceso usa el wordmark normal; el documento declara favicons 16/32/48 y apple-touch.
- **Scope:** ["apps/shared-ui/AppNavbar.tsx", "apps/shared-ui/FoxmindBrand.tsx", "apps/shared-ui/foxmind-assets.ts", "apps/web/pages/_document.tsx", "apps/web/src/application/navigation/styles/expedition-navigation.css", "apps/web/src/screens/identity-screen.tsx", "apps/web/src/features/identity/styles/expedition-auth.css", "tests/folder-platform.test.mjs"]
- **Evidence:** {"command": "node --test tests/brand-foundation.test.mjs tests/folder-platform.test.mjs tests/frontend-boundaries.test.mjs + app local 1440/390", "result": "pass; barra 38px marca + 91x26 wordmark, plegada solo marca, acceso 144x40, favicons servidos", "candidate": "sha256:0515d3a45c77d9b5d143a35d6e3d2b90f3e26f660ac6b852f7b3f2642e898177"}
- **Blocker:** none

### TASK-003 — Naranjas de marca
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/brand-foundation.test.mjs, tests/expedition-access.test.mjs
- **Acceptance:** `--xp-orange` = `#FF782D`, `--xp-orange-button` = `#B8420A`; no quedan `#e8590c`, `#c4490a`, `#b74710` ni `#b8490c` en estilos de la app; blanco sobre Brasa ≥ 4,5:1.
- **Scope:** ["apps/web/src/application/shell/styles/expedition-tokens.css", "apps/shared-ui/foxmind-document.module.css", "tests/brand-foundation.test.mjs"]
- **Evidence:** {"command": "node --test tests/brand-foundation.test.mjs; suite fast completa", "result": "pass; boton Brasa rgb(184,66,10) medido; sin texto bajo 4,5:1 en Inicio, Mis aulas, Agenda, Foxy AI", "candidate": "sha256:4a12be0c555a119cea2dd0c631eedd4361f884ed0c4f61aad09e087fd8484262"}
- **Blocker:** none

### TASK-004 — Fondo crema
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/brand-foundation.test.mjs + revisión en la app real
- **Acceptance:** El fondo de las vistas privadas y del acceso es `#FDF6EE`; los textos atenuados y bordes de control conservan 4,5:1 y 3:1 sobre crema.
- **Scope:** ["apps/web/src/application/shell/styles/parity-foundation.css", "apps/web/src/application/shell/styles/expedition-tokens.css", "apps/web/src/features/home/dashboard/styles/parity-home.css", "apps/web/src/features/classrooms/styles/parity-catalog-fidelity.css"]
- **Evidence:** {"command": "node --test tests/brand-foundation.test.mjs + app local", "result": "pass; fondo rgb(253,246,238) medido en Inicio, Mis aulas, aula, Agenda y Foxy AI", "candidate": "sha256:5147ec28f12fe8bcba4df1ee48db811c32ecead84b941002d9ce24bc166cc8dc"}
- **Blocker:** none

### TASK-005 — Verificar en la app real
- **State:** DONE
- **Depends on:** TASK-002, TASK-003, TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-002, REQ-003, REQ-004
- **Verification:** app local con cuentas sintéticas, 1440 y 390 px, ambos roles
- **Acceptance:** Capturas de Inicio, Mis aulas, Foxy/Mi estudio y acceso con el logo, los naranjas y el fondo nuevos; sin regresiones visibles de contraste.
- **Scope:** ["docs/design/README.md"]
- **Evidence:** {"command": "app local (local:up/local:restart), cuenta sintetica docente, 1440 y 390 px", "result": "logo, naranjas y crema verificados; contraste sin fallas reales; sin scroll horizontal a 390", "candidate": "sha256:3f1417519d04eeaf755bc63e7fec7855dc868893654dfc160ea990f0f38c7b52"}
- **Blocker:** none

### TASK-006 — Documentar
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004
- **Verification:** lectura y enlaces
- **Acceptance:** `docs/design/README.md` describe los colores, logo y fondo vigentes; el registro de trabajo cierra con comandos y límites.
- **Scope:** ["docs/design/README.md", "docs/work-log/2026-12-04-root-brand-foundation.md"]
- **Evidence:** {"command": "node --test tests/documentation-links.test.mjs + lectura", "result": "enlaces verificados", "candidate": "sha256:9c68fc7cd1ab8c96311a66d806311e078d0ebea96a9d795fabcfb52131ff842d"}
- **Blocker:** none
