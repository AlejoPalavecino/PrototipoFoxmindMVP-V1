# 2026-12-05 · Estados y portadas clay

- **Alcance autorizado:** regenerar en clay los estados «vacío» y «no disponible», usar `foxy-exito` para «éxito» y regenerar las 7 portadas de aula sin Foxy, con la paleta de marca. Rama y PR nuevos desde main; sin commits, push ni despliegue hasta pedido explícito.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Rama y worktree:** `claude/brand-clay-states-covers` en `.claude/worktrees/audit-backend-security-a863ab`.
- **Commit inicial:** `e8d50a7f`.
- **Tablero:** [odd/tasks/brand-clay-states-covers.md](../../odd/tasks/brand-clay-states-covers.md).

## Hallazgos previos

- Los estados ya usan un Foxy casi igual al clay oficial (el de «éxito» es prácticamente `foxy-exito`); lo que desentona es la utilería lila. Son WebP transparentes de 640 px con variantes de 160 y 320.
- Las portadas son escenas 3D brillantes con fondo lila y repisas violetas, opacas, a 1200×800 con variantes de 320 y 640.
- Consumidores: `raster-catalog.ts` (`FoxmindIllustration`, `HomeCover`), `parity-assets.ts` (portadas a 640), `study-folder-collection.tsx` y `expedition-notifications.css` (vacío a 320).

## Cambios

- **Generación:** AI Studio con Nano Banana 2.1, sólo imágenes, a 4K, en un chat nuevo. El usuario adjuntó `foxy-warm-640`, `foxy-exito-640` y `escenas/app/estudio.jpg`. Se generaron los estados en 1:1 sobre verde croma y 7 portadas en 3:2 sobre una mesa común. Los prompts están en la guía de marca, `brand/redes/prompts-foxy.md` («Estados y portadas de la app»).
- **Descarga:** en esta sesión el panel del navegador no completó ninguna descarga, ni por script ni con el botón de AI Studio; el usuario bajó las 9 imágenes a mano. Dos descargas por script llegaron más tarde y se descartaron. Una de ellas, `fm-state-empty-green.jpg`, en realidad contenía «no disponible».
- **Recorte de estados:** por «verdosidad», con supresión del verde en los bordes y el alfa suavizado. Exportados a 640, 320 y 160 px en WebP RGBA. `success` sale de `brand/foxy/foxy-exito-640.webp`.
- **Portadas:** recorte centrado del 75 % del ancho desde el 10 % del alto, exportado a 1200×800, 640×427 y 320×213 en WebP calidad 82. Las 30 rutas no cambian.
- **Prueba:** `tests/brand-clay-states-covers.test.mjs` (3 casos: tamaños, transparencia de los estados, menos de 1 % de lila). Queda registrada en `scripts/complete-suite-inventory.json` y `complete-suite-routes.json`.
- **Documentación:** la guía de marca deja de listar estados y portadas como ilustración plana en retiro. `docs/design/README.md` describe los estados y las portadas clay.

## Evidencia

- **RED:** con las imágenes planas falló el caso de lila: `states/empty-320.webp: 13.8 % de lila`. Medido con la misma función, el resto de las versiones planas da entre 4,2 y 14,8 %. `success` ya era 0 %.
- **GREEN:** `node --test tests/brand-clay-states-covers.test.mjs` da 3 de 3. Lila en las versiones nuevas: estados 0 y 0,1 %, portadas por debajo del 1 %.
- **Inventario:** `node --test tests/audit-complete-suite.test.mjs` da 12 de 12.
- **App real:** se reinició con `npm run local:restart` y se revisó con la cuenta sintética docente.
  - A 1440 px: la tarjeta de Mis aulas muestra `general-640`; el selector del asistente carga las 7 portadas (`*-640`, ancho natural 640); el vacío de Notificaciones (filtro Agenda) muestra el Foxy con la caja, transparente.
  - A 390 px: la tarjeta de aula en celular.
- **Efecto lateral:** cerrar el asistente con Escape guardó un borrador más en la cuenta sintética (los borradores pasaron de 6 a 7). No se borró porque no se distingue de los anteriores.
- **Suite fast:** `node runrest.mjs` con `executeFastFile` sobre los 566 archivos de fast más la prueba nueva: 567 archivos, 3447 pass, 0 fail. Esta vez tampoco fallaron los 4 casos de Windows que antes fallaban.

## Límites y pendientes

- La guía de marca vive fuera del repositorio (`FoxMind/brand/`, sin Git); sus cambios no viajan en el commit.
- Los originales 4K quedaron en el scratchpad de la sesión, no en `brand/`.
- No se revisó a mano el vacío de Mi estudio: usa el mismo `empty-320.webp` que Notificaciones.
- Sin commit, push ni PR: esperan autorización.
