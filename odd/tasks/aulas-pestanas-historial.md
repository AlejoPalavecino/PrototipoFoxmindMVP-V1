# Feature: Pestañas del aula con Atrás y Adelante

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte aparte, autorizado por el usuario el 2026-12-11 («Corregí la carrera de las pestañas del aula en un corte aparte»). Corrige una falla del corte 5 (parte 5a, direcciones por pestaña) que dejó en rojo la integración de #144, #145 y #150. Un pull request contra `claude/rediseno-cierre-galeria`, sin merge ni despliegue. [Registro](../../docs/work-log/2026-12-11-root-aulas-pestanas-historial.md)

## Especificacion

- **REQ-001:** Después de Atrás o Adelante del navegador, la pestaña marcada del aula es la de la dirección. Vale también cuando el historial se mueve mientras Next todavía no terminó otra navegación.
- **REQ-002:** Seguir la dirección no suma entradas al historial.

Se excluye: cambiar las direcciones, los nombres de las pestañas, la redirección desde `/mis-aulas?aula=` o la corrección de pestañas del estudiante.

## Diseno tecnico

Next dibuja cada navegación como una transición de React. Si el historial se mueve mientras otra navegación está pendiente, Next cancela las dos (`routeChangeError` para ambas) y no emite `routeChangeComplete`. Con el docente en Muro, un clic en Biblioteca y enseguida Atrás, el aula no llegaba a ver `library` como sección de la dirección y recibía otra vez `wall`. `usePestanaEnDireccion` seguía sólo los cambios de ese valor, así que no se enteraba de la vuelta y la pestaña quedaba en Biblioteca con la dirección en `/muro`.

La pantalla de aulas escucha el `popstate` del navegador. Con cada uno, lee la pestaña de la dirección real (`window.location`) y se la pasa al aula con un contador, `historySection`; el hook adopta esa pestaña. `cambiarPestana` compara contra la dirección real y no contra `router.asPath`, que puede quedar atrás: así seguir la dirección no vuelve a apilar la misma entrada.

## Tasks

### TASK-001 — La pestaña sigue a Atrás y Adelante
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002
- **Verification:** tests/rediseno-aulas-rutas.test.mjs; tests/rediseno-aulas-rutas-browser.test.mjs
- **Acceptance:** la prueba unitaria del hook reproduce la secuencia: la pestaña queda en Biblioteca con la misma sección y el `popstate` la devuelve a Muro. La de navegador simula el resultado de la cancelación de Next (la dirección vuelve al muro y Next no lo procesa) y exige la pestaña Muro sin entradas nuevas. Sin la corrección falla siempre; con ella pasa. El recorrido real de la prueba de pestañas pasa.
- **Scope:** ["apps/web/src/screens/classrooms-screen.tsx", "apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx", "apps/web/src/application/workflows/classroom-workspace/Aula.tsx", "apps/web/src/application/workflows/classroom-workspace/use-classroom-navigation.ts", "tests/rediseno-aulas-rutas.test.mjs", "tests/rediseno-aulas-rutas-browser.test.mjs"]
- **Evidence:** {"command":"node scripts/run-complete-suite.mjs --group fast; node scripts/run-ci-suite.mjs --suite pure; node scripts/run-ci-suite.mjs --suite transport; tests/rediseno-aulas-rutas-browser.test.mjs","result":"fast 3761/0, pure 1181/0, transport 153/0, navegador 8/8","candidate":"sha256:ca7d8534c562ed354dc385466d593538340b006ceda0c9fbc4c8fce8dc9efdbf"}
- **Blocker:** none
