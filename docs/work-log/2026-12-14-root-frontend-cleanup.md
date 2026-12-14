# Limpieza del frontend tras la auditoría del 13 de diciembre

## Alcance

El 2026-12-14 el usuario autorizó el punto 1 de la auditoría del frontend («Sí, punto 1»): retirar el código sin uso en producción, corregir la documentación y la configuración desactualizadas, y quitar la exclusión vieja del guarda de tamaño. No incluye commits, push, pull request ni despliegue, ni cambios de producto.

- Rol: coordinador, único escritor de este registro.
- Rama: `main`, sin worktree propio. Commit inicial: `15f1e0fd`.
- Trabajo ajeno en el mismo árbol, que se preserva: endurecimiento de seguridad y dependencias de otra sesión (`package.json`, `package-lock.json`, `tests/dependency-security.test.mjs`, su registro y su tablero) y la auditoría de backend del 13 de diciembre (su registro y una línea en `docs/verification/README.md`). Con esa sesión se comparte `docs/documentation-map.json`, donde este trabajo sólo agrega su registro.

## Hallazgos que se atienden

La auditoría del 13 de diciembre fue de sólo lectura y quedó en la conversación. De ella, este corte toma:

- `apps/web/src/application/shell/styles/classrooms-surface.module.css`: 1.095 líneas que ningún archivo de `apps/` importa.
- `apps/web/src/features/communication/ui/Wall.tsx` y `wall.module.css`: el muro anterior, reemplazado por `MuroRediseno`; sólo lo exportaba el índice de la feature.
- `apps/shared-ui/navbar-types.ts`: sin importadores.
- `apps/web/components.json` apunta a `shared-ui/primitives`, que no existe.
- La guía de frontend omite la feature `teacher-support` y nombra casos de agenda que no existen.
- `scripts/check-frontend-architecture.mjs` deja fuera `application/server` «hasta que entre F1», y F1 ya entró.

## Cambios

- **Muro anterior retirado.** Se borraron `communication/ui/Wall.tsx` y `wall.module.css`, y su exportación en `communication/index.ts`. Antes se portaron a `tests/rediseno-aulas-muro.test.mjs` las tres garantías que sólo probaba el muro anterior, ahora sobre `PublicacionMuro`, `FormularioPublicacion` y `MuroRediseno`:
  - el autor, el título y el mensaje se muestran como texto, y lo borrado no deja título ni mensaje;
  - el título se cuenta en caracteres reales (120 emojis valen, 121 no) y la respuesta no lleva título;
  - una respuesta guardada cierra el formulario aunque falle la relectura del aula.
  Se quitaron las pruebas que ejercitaban el muro anterior: dos en `brujula-authoring-complete`, tres en `classroom-people-wall-exact` y una en `p6-wall-client`.
- **Código sin uso.** Se borraron `application/shell/styles/classrooms-surface.module.css` y `apps/shared-ui/navbar-types.ts`. Las pruebas que listaban la hoja retirada (`rediseno-aulas-coleccion`, `rediseno-notificaciones`) dejan de leerla, y la vista de auditoría `tests/audit-resource-preview.jsx` deja de envolver el aula con su clase, como ya hacía la aplicación.
- **`apps/web/components.json` retirado.** Describía shadcn con alias hacia `shared-ui/primitives`, que no existe. Ningún archivo de `apps/` ni `src/` usa shadcn, `cva`, `clsx` ni `tailwind-merge`. Se recupera con `git checkout 15f1e0fd -- apps/web/components.json`.
- **Guarda de tamaño sobre `application/server`.** `check-frontend-architecture.mjs` deja de excluir esa carpeta. En vez de sumar excepciones, se cortaron las líneas de más de 200 caracteres:
  - `classroom-proxy.ts` y `foxy-proxy.ts`: sólo saltos de línea; el árbol sintáctico de TypeScript queda idéntico al de `15f1e0fd`.
  - `study-proxy.ts`: la expresión de tipos servidos se arma con `RegExp`, agrupando los tres tipos de Office. Acepta exactamente lo mismo (20 casos comparados, 0 diferencias, mismas banderas `iu`).
  - `token-capture.ts`: el script se arma uniendo trozos; el texto resultante es idéntico byte a byte (771 caracteres).
  La prueba `frontend-boundaries` que fijaba la exclusión pasa a exigir que esos archivos también se midan.
- **Listas de excepciones.** `frontend-size-baseline.json` y `eslint-suppressions.json` pierden la entrada de `Wall.tsx`.
- **Documentación.** La guía de frontend suma `teacher-support`, corrige los casos de agenda, home, notificaciones y communication, y quita la frase sobre la exclusión. Los enlaces a `Wall.tsx` en `teaching/wall.md` y `design/classroom-teacher-redesign.md` apuntan al muro vigente o se quitan.

## Comprobaciones

- Pruebas nuevas del muro: pasan contra el código actual y fallan al romperlo a propósito (contar el título en unidades UTF-16; mostrar el título de una publicación borrada). El código se restauró con `git checkout` y quedó sin cambios.
- `npm run lint:boundaries`: verde (ESLint, límites AST, interpolación SQL y guarda de frontend).
- `npm run docs:check`: 274 archivos y 1.429 enlaces, 0 problemas.
- `npx tsc --noEmit -p apps/web/tsconfig.json`: sin errores.
- Los archivos de prueba que tocan lo modificado (proxies, guarda, mapa documental, muro, retiro del tema anterior), con `node --test`: 214 de 218 pasaron. De las 4 fallas:
  - `frontend-boundaries` fijaba la exclusión retirada; actualizada, pasa 10/10.
  - `rediseno-estudio-plan-aula` y `study-progress-sharing` importan la API en TypeScript; corridas como CI (`register-api-test-build` y `--experimental-transform-types`) pasan 4/4 y 5/5.
  - `p5-codes-invitation-batches` necesita PostgreSQL en Docker («P5 owned Docker run failed»); no se corrió, y no toca archivos de este corte.
- `tests/student-summary-scroll.test.mjs` (navegador, usa la vista de auditoría modificada): 1/1.
- Pasada final después de los últimos cambios, con los flags de CI (`register-api-test-build`, `--experimental-transform-types`): 155/155 en 21 archivos, entre ellos `foxy-exact-attachment-transport`, que pasa PDF y Office por el proxy de Estudio y ejercita la expresión de tipos servidos. `lint:boundaries` y `docs:check` siguen en verde.

## Omisiones y límites

- No se corrieron las suites completas (`test:ci`, `test:complete`) ni `next build`.
- Otra sesión trabajaba a la vez en el mismo árbol (dependencias y archivos de `apps/api`). Las pruebas corrieron sobre ese árbol combinado; los cambios ajenos no se tocaron.
- Quedan sin tocar, fuera del punto 1: `public/entry-glass/` (sin uso en producción, pero lo leen pruebas), las dependencias `class-variance-authority`, `clsx` y `tailwind-merge` sin uso en código, y cinco ayudantes de `tests/helpers/` que importan una ruta de hoja que ya no existía antes de este corte.
- Sin push ni pull request.

## Commit

El 2026-12-14 el usuario pidió un commit con todos los cambios del árbol de trabajo. Ese commit en `main` reúne este corte, el bloque 1 de seguridad de la otra sesión ([su registro](2026-12-14-root-audit-security-hardening.md)) y el informe de la auditoría de backend del 13 de diciembre. No concede push ni despliegue.

## Primer paso pendiente

El siguiente punto de la auditoría del frontend es el aviso en línea compartido del rediseño, que necesita su propia autorización.
