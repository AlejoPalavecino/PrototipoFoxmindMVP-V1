# 2026-12-08 · Aulas con el rediseño

- **Alcance autorizado:** corte 5 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, corte 5» el 2026-12-08. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-aulas.md](../../odd/tasks/rediseno-aulas.md).
- **Decisiones del usuario (2026-12-08):**
  - AU-3: se conservan las reglas del asistente (archivo, división y año obligatorios) y se ajusta el diseño.
  - Entran como producto nuevo: AU-7 (fijar en el muro: sólo el docente, una por aula, fijar otra desfija la anterior), AU-5 (relacionar materiales **y actividades** con otros temas), AU-10 («Pedir lectura» sólo a pedido, con cupo y saldo; se apaga la generación automática y las lecturas ya generadas se siguen mostrando) y AU-14 («Para reforzar» y «Lo que mejor te sale», sólo de correcciones publicadas).
  - AU-2, AU-4, AU-6, AU-8, AU-9, AU-12, AU-13 y AU-16: las recomendaciones del mapa.
  - AU-15: se retira la página `/files`; el endpoint y los datos se conservan.
  - AU-1 (corrección con IA) no entra: va en su propio corte.
- **Por las reglas del mapa:** cada cambio de contrato va en su propia parte, con su migración aditiva. Las migraciones llegan al entorno local del usuario sólo cuando él corre `local:up`.
- **Partes previstas:** 5a direcciones por pestaña y retiro de `/files`; 5b colección e ingreso; 5c cabecera y plan; 5d biblioteca; 5e muro; 5f estudiantes y ficha; 5g ajustes; 5h asistente. Los contratos nuevos (fijar, relacionar, pedir lectura, para reforzar) van en partes propias junto a su pantalla. `ClassroomsApp` y `ClassroomWorkspace` se retiran en la última.

## Parte 5a · Una dirección por pestaña

Rama `claude/rediseno-aulas-rutas`, apilada sobre la 4d.3c. Tareas TASK-001 y TASK-002.

### Qué se hizo (TASK-001)

- `apps/web/src/application/navigation/aula-rutas.ts`: traduce la pestaña interna a la de la dirección (`wall` → `muro`, `library` → `biblioteca`, `activities` → `actividades`, `progress` → `progreso`, `members` → `estudiantes`, `history` → `historial`, `settings` → `ajustes`), arma `aulaHref` y lee la dirección nueva junto con su forma vieja.
- `destinations.ts`:
  - `safeDestination` admite `/aulas/<id>/<pestaña>` sólo si su forma vieja es válida;
  - `aulaDesdeVieja` convierte la vieja en la nueva, con la pestaña de su destino (`homeClassroomTab`) y el resto de la consulta en el mismo orden.
- Del lado del servidor (`account-page.ts`):
  - `misAulasProps` redirige `/mis-aulas?aula=…` sin caché;
  - `aulaPageProps` manda una pestaña o una consulta inválidas al plan y un id inválido a la colección.
- `pages/aulas/[id]/[[...seccion]].tsx` monta la misma `ClassroomsScreen`. La pantalla le pasa la forma vieja a los validadores que ya existían, así que no se tocaron `classroomHomeDestination`, `useAgendaTarget` ni `brujula-search`.
- **Cambiar de pestaña no vuelve a montar el aula.**
  - La clave de `ClassroomsApp` pasa a ser la cuenta y el aula, no la dirección.
  - La pestaña se escribe en modo superficial: atrás y adelante la siguen, y el primer cambio deja atrás el destino de entrada.
  - `usePestanaEnDireccion` (en `use-classroom-navigation.ts`) sincroniza la pestaña con la dirección. Una pestaña del docente abierta por un estudiante cae en el plan con `replace`, para que no quede en el historial una dirección que vuelve a redirigir.
  - Otro destino dentro de la misma aula se toma al dibujar, en `ClassroomsApp`, sin volver a montar.
- **Enlaces que pasan a la dirección nueva:**
  - las tarjetas de la colección;
  - «Tus aulas» de Inicio;
  - los accesos a aulas del menú nuevo y del anterior;
  - entrar desde la colección;
  - los destinos de Inicio y de la búsqueda dentro del aula;
  - «Ver actividades» de Inicio, que deja de usar el pedido en memoria: el tipo `activities` sale de `pedido-coleccion.ts`.
- **Arreglo de paso:** el enlace de «Tus aulas» del corte 4 armaba `/mis-aulas?aula=X&section=plan`. Esa forma no es un destino admitido, así que llevaba a la colección y no al aula. Ahora lleva a `/aulas/X/plan`.

### Verificación (TASK-001)

- `tests/rediseno-aulas-rutas.test.mjs`: 0 de 7 antes de implementar (RED), 7 de 7 después.
- **Suite rápida:** 2774 pasan y 1 falla, `identity-composition`, que lista lo que exporta `account-page.ts` y se actualizó. El tramo que quedó sin correr se corrió archivo por archivo: 152 archivos en verde. `technical-backend-modules` sólo falla con `node --test` suelto; con el runner de la suite pasa 4 de 4.
- **Unitarias afectadas:** Inicio 10/10, docente 18/18, estudiante 15/15, menú 7/7, armazón 15/15, p5-web-client 12/12, invitaciones 12/12 y composición 2/2.
- **Navegador**, con la API y la web compiladas:
  - `rediseno-aulas-rutas-browser` 7/7: redirección 307 sin caché, cambio de pestaña sin volver a pedir el aula, atrás, adelante y recargar, estudiante en `ajustes` (375 px), inválidos, enlaces de la colección e inicio de sesión con regreso.
  - Pruebas que entran por la dirección vieja: p9-home-integration 13/13, p7-authoring 7/7, brujula-complete 1/1, teacher-support-flow 6/6, teacher-support-sharing 6/6, p6-wall 7/7, login-inicio 6/6, brujula-browser 1/1, p6-plan 1/1, p6-library 5/5, p9-home-recovery 6/6 y p5-integration 13/13.
- **Prueba con la falla puesta:** con la versión anterior de `requireAccount`, que dependía de la dirección, la prueba de navegador falla en «el aula no se volvió a pedir». Se restauró la corrección.
- **p5-integration:** sobre la base pasaba 13/13 y con la 5a falló, porque la colección sin aulas repite «Unirme con código» en la cabecera y en el estado vacío. Con `getServerSideProps`, `goto` termina cuando la colección ya cargó y aparecen los dos botones. La prueba ahora espera la colección y usa el primero. El duplicado se corrige en la 5b (TASK-003).
- `lint:boundaries` (con ESLint), `tsc` y `docs:check` en verde. La línea base de tamaños se achicó: `account-navbar` y `classrooms-screen` bajaron, y `ClassroomWorkspace` quedó en su tope de 669 líneas.

### Límites conocidos

- Los destinos con carga que arman otras pantallas siguen con la forma vieja y pasan por la redirección hasta la parte de cada pantalla:
  - Agenda: `actividad`;
  - notificaciones: `section=members`;
  - la búsqueda del menú anterior: `brujulaSearchHref`;
  - el pedido de borrador o ingreso.
- `?invitacion=` y `?notificacion=` no llevan aula y no cambian, tampoco el enlace del correo de invitación. Al abrir una notificación, el aula se ve bajo la dirección de la colección hasta la parte del muro.

### Retiro de `/files` (TASK-002, AU-15)

- Se borraron `pages/files.tsx`, `screens/files-screen.tsx` y `PrivateFilePanel.tsx`, que sólo usaba esa página. Se conservan el cliente de archivos (`features/files/api/client.ts` y su barril), el proxy, `pages/api` y la API: el endpoint y los datos no cambian.
- **Pruebas que usaban la página:**
  - `p4-integration` sube, escanea, previsualiza y descarga por la API a través de Next, como lo hacen las pantallas. Dejó de cubrir el selector de archivo y la descarga desde la página, que ya no existen. Ahora también comprueba que `/files` responde 404.
  - `entry-glass-browser` pasa por Agenda, que usa el mismo menú de cuenta.
  - La galería sintética `platform-polish` ya no arma `/files`.
  - `platform-glass` comprueba que la página no existe y conserva la regla compartida `.platform-files`, que usan las carpetas y los editores.
- **Verificación:**
  - `rediseno-aulas-rutas` 8/8, `platform-glass` y `p4-web-client` en verde.
  - Suite rápida: 3500 pasan, 0 fallan.
  - Navegador: `p4-integration` 9/9, `entry-glass-browser` 7/7 y `rediseno-aulas-rutas-browser` 7/7.
  - `tsc`, `lint:boundaries` y `docs:check` en verde.

## Primer paso pendiente

Parte 5b, colección e ingreso (TASK-003), con su propia autorización de commit por parte ya concedida en el corte. Incluye quitar el «Unirme con código» repetido de la colección sin aulas.
