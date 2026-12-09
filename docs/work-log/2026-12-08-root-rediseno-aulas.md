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

## Parte 5b.1 · Mis aulas e ingreso con código

Autorizada por el usuario el 2026-12-08 («Sí, la 5b»). Rama `claude/rediseno-aulas-coleccion`, apilada sobre la 5a. La 5b se partió en dos para respetar el tamaño de cada corte: la 5b.1 estrena la colección y el ingreso; la 5b.2 (TASK-005) retira la colección anterior y sus estilos después de portar sus pruebas.

### Qué se hizo (TASK-003)

- **Dónde vive.** `/mis-aulas` pasa a la lista de rutas migradas. `ClassroomsApp` conserva el estado, la carga y las operaciones. Mientras no hay asistente ni aula abiertos, dibuja `ColeccionRediseno` dentro del menú del rediseño (`ArmazonRediseno`). El asistente y el aula que se abre desde un aviso (`?notificacion=`) siguen con el tema anterior, envuelto en `#foxmind-product.fm3d-theme` dentro de la página migrada, hasta sus partes (5h y 5e). Desde la dirección de un aula, volver a la colección siempre navega a `/mis-aulas`: la colección no se dibuja bajo `/aulas/…`, que todavía no migró.
- **Colección** (`features/classrooms/collection/ColeccionAulas.tsx`):
  - la cabecera dice «Mis aulas» con su resumen y tiene una sola acción principal: «Crear aula» para el docente o «Ingresar con un código» para el estudiante;
  - ningún estado vacío repite esa acción. La maqueta suma un mosaico «Crear aula» en la grilla; se dejó afuera porque duplicaba la acción de la cabecera;
  - el docente tiene las pestañas Activas, Borradores y Archivadas con su cantidad. El estudiante ve Activas y Archivadas sólo si tiene alguna archivada: la maqueta no le da pestañas, pero hoy puede consultar sus aulas archivadas;
  - se conserva la búsqueda por nombre, materia o grupo (AU-13);
  - las tarjetas siguen la maqueta, con portada, materia y grupo, temas dados, estudiantes o docente, y barra. Conservan el nombre accesible «Entrar al aula X» y la dirección de la 5a;
  - los borradores son filas «Borrador · quedaste en el paso N, «paso»» con «Retomar» y eliminar a la vista. La maqueta lo esconde en un menú de «más opciones». Eliminar sigue pidiendo confirmación (especificación §3: la maqueta propone deshacer) y devuelve el foco a la pestaña Borradores. La maqueta dice «guardado ayer», pero el borrador no trae fecha en el contrato, así que no se muestra;
  - se conserva el estado «Mostrando N de M aulas» para lectores de pantalla.
- **Invitaciones** (`InvitacionesEnLinea.tsx`):
  - cada invitación pendiente es una tarjeta con docente, materia, grupo y vencimiento;
  - «Sumarme» la acepta. «Ahora no» sólo la oculta en esta visita: **no la rechaza**;
  - un enlace `?invitacion=` sigue abriendo esa invitación en un diálogo, y sigue el aviso cuando ya no está pendiente.
- **Ingreso con código** (`IngresoConCodigo.tsx`):
  - conserva los dos pasos de la especificación §3 (ver el aula y después confirmar), ahora como «Buscar aula» y «Sumarme a esta aula»;
  - el campo agrupa lo escrito como XXXX-XXXX (`agruparCodigo`). Es sólo presentación: un código anterior de 6 dígitos queda junto y la API sigue decidiendo;
  - un error conserva lo escrito.
- **Compartido:** el rótulo de `Pestanas` acepta contenido (para la cantidad). El borrado confirmado de un borrador quedó en una función de `ClassroomsApp` que usan el diálogo anterior y el nuevo.
- **Pruebas que cambiaron de textos:**
  - `p5-integration`, `p9-home-integration`, `p9-home-recovery-integration`, `p9-journey-helpers-current` y `p6-integration-helpers` usaban «Continuar creación», «Ver aula», «Aceptar y unirme», «Revisar invitación», las pestañas como botones o el reintento «Volver a intentar».
  - `p5-integration` ya no necesita el `.first()` que agregó la 5a.

### Decisiones abiertas que dejó la 5b.1

- **Rechazar una invitación.** La especificación permite rechazarla, pero la colección anterior no lo ofrecía (`onDecline` no se llamaba). La maqueta usa «Ahora no» como rechazo con deshacer. Rechazar queda en el historial del docente y no se puede deshacer, así que «Ahora no» sólo la oculta. Falta decidir si se ofrece «Rechazar» y dónde.
- **Mosaico «Crear aula» y «guardado ayer».** El mosaico se dejó afuera por duplicar la acción. «Guardado ayer» necesita la fecha del borrador en el contrato, lo que sería un cambio de contrato en su propia parte.

### Verificación (TASK-003)

- **Unitarias.** `rediseno-aulas-coleccion` 9/9 (antes 0 de 9, RED por falta de las piezas). `rediseno-access` se actualizó: `/mis-aulas` ya usa el rediseño y `/aulas/[id]/[[...seccion]]` todavía no. `p6-integration-controls` reintenta con «Reintentar».
- **Suite rápida.** Se corrió completa y lo que quedó sin correr después de cada falla, en tres tramos: 2026, 1009 y 492 pasan, 0 fallan. Las dos fallas que encontró se corrigieron:
  - `rediseno-access` esperaba `/mis-aulas` con el tema anterior;
  - `rediseno-foundation` rechaza `outline: none` en la capa nueva, y la tarjeta lo tenía.
- **Navegador, archivo por archivo con el build del candidato.**
  - `rediseno-aulas-coleccion-browser` 7/7: docente y estudiante; 375, 1024 y 1440 px sin desborde; flechas en las pestañas; borrar con confirmación y foco devuelto; código agrupado, error que conserva lo escrito y dos pasos; «Ahora no» sin rechazar.
  - `p5-integration` 13/13, `p9-home-integration` 13/13, `p9-home-recovery-integration` 6/6, `brujula-complete-browser` 1/1.
  - `rediseno-aulas-rutas-browser` 7/7, `p6-wall` 7/7, `p6-library` 5/5, `p6-mobile-navigation` 1/1, `entry-glass` 7/7, `login-inicio` 6/6.
  - `p7-authoring` 7/7, `p7-notifications` 5/5, `p7-consultation` 1/1, `p7-history` 5/5, `p7-participation` 5/5.
  - `teacher-support-flow` 6/6, `teacher-support-sharing-flow` 6/6, `p8-progress` 7/7, `student-summary-scroll` 1/1.
  - En la primera corrida fallaron `p5`, `p9-home-recovery` y `brujula-complete`: el nombre del aula había quedado sin encabezado (ahora es `h3`, como en la maqueta) y una prueba esperaba el menú anterior al salir del asistente. Se corrigieron y se volvieron a correr.
- **Capturas** (fuera del repositorio): colección del docente en 1440, 1024 y 375 px, borradores, el estudiante en 375 px con el ingreso, y el asistente con el tema anterior dentro de la página migrada.
- **Herramientas.** `tsc`, `lint:boundaries` (con react-hooks), `check-frontend-architec- **Tamaño** (según `git show --numstat`; una primera cuenta de este registro decía unas 450 y se corrigió). La parte suma unas 766 líneas agregadas de autoría:
  - 362 de código: 316 en archivos nuevos y el resto en `ClassroomsApp` y el cableado;
  - 73 de estilos;
  - 294 de las dos pruebas nuevas;
  - 37 en pruebas existentes que cambiaron de textos.

  Aparte quedan el registro, el tablero y la inscripción de las pruebas, unas 78. Casi duplica las 400. Ya se partió la 5b en dos, y la 5b.2 retira la colección anterior. Partirla más dejaría la colección o el ingreso sin su prueba de navegador, que recorre los dos roles en la misma ruta, o publicaría piezas sin usar. Por eso viaja junta. una parte sin su verificación.

## Parte 5b.2 · Retiro de la colección anterior

Autorizada por el usuario el 2026-12-08 («Sí, la 5b.2»). El mapa de consumidores muestra que no entra en una sola parte de unas 400 líneas. Toca unas 600 líneas de componentes, ocho hojas de estilo y unas quince pruebas que montan `ClassroomsApp` sin la página migrada. Por eso se parte en tres, como la 4d.3, cada una con su rama y su pull request apilado:

- **5b.2a (TASK-005).** Las reglas de la colección anterior quedan probadas sobre las piezas nuevas.
- **5b.2b (TASK-006).** Se retiran los componentes, la rama vieja de `ClassroomsApp` y las pruebas que sólo describían la pantalla anterior.
- **5b.2c (TASK-007).** Se retiran los estilos.

Se decidió, sin cambiar reglas:

- **Aviso «Una idea te espera».** Retomaba el borrador más reciente desde la colección anterior. No vuelve: no está en la especificación (§3 pide Borradores con continuar y eliminar) ni en la maqueta, y la pestaña Borradores ya lo cubre.
- **Visor aislado `apps/p5-preview`.** No corre en CI. Sigue compilando, pero sin la página migrada ya no tiene una colección propia que mostrar.

### Qué se hizo (TASK-005, parte 5b.2a)

`tests/rediseno-aulas-coleccion-reglas.test.mjs` (14 pruebas) prueba sobre `ColeccionRediseno`, `ColeccionAulas` e `InvitacionesEnLinea` lo que protegían `product-parity-invitation-ui`, `classroom-collection-workspace`, `classrooms-reference-controls`, `pending-classrooms`, `foxmind-3d-flows-collection`, `brujula-data-card`, `classroom-creation-four-steps` y `rediseno-inicio` sobre la pantalla anterior:

- **Invitaciones.**
  - Aceptar desde el enlace o desde la colección no abre el aula, vuelve a Activas, limpia la búsqueda y avisa con éxito.
  - Un fallo conserva el enlace y la invitación.
  - El enlace no distingue mayúsculas y puede cambiar sin recargar.
  - Un doble clic responde una sola vez.
  - El diálogo muestra portada, docente y ciclo, y no tiene «Rechazar».
- **Ingreso con código.** Primero se ve el aula y después se confirma. Un fallo al confirmar deja el diálogo abierto con lo escrito.
- **Creación.**
  - Guardar y salir abre Borradores con éxito y sin publicar.
  - Publicar vuelve a Activas y recarga las aulas.
- **Avisos que llegan de otra pantalla.** Conservan su tipo y su pestaña.
- **Lo que pide Inicio.** Abre el ingreso, o el borrador sin crear otro.
- **Colección.**
  - Archivadas es una vista explícita, y la tarjeta archivada del estudiante lo dice y nombra al docente.
  - Las tarjetas dicen estudiantes en singular o plural, «Sin temas» y «Plan no disponible».
  - No hay selector, filtros ni cambio de vista.
  - Una búsqueda sin resultados no dice que no hay aulas, y en Borradores filtra por nombre.

No cambia producto. Quedan fuera las reglas que la pantalla nueva ya no tiene por decisión:

- rechazar una invitación, que sigue como decisión abierta;
- el aviso del borrador más reciente;
- el formato «Paso N de 4», que pasó a «quedaste en el paso N».

### Verificación (TASK-005)

- `rediseno-aulas-coleccion-reglas` da 14 de 14 sobre el código actual.
- Para comprobar que las pruebas detectan regresiones, se rompió el código a propósito dos veces:
  - quitar «Archivada» de la tarjeta;
  - quitar la guarda del doble clic en la invitación.

  Cada cambio hizo fallar su prueba (12 de 14). Después se restauró el código.
- `audit-complete-suite` y `rediseno-aulas-coleccion` siguen en verde: 35 de 35 junto con la nueva. La prueba nueva quedó inscripta en el inventario y las rutas de la suite.

### Qué se hizo (TASK-006, parte 5b.2b)

- **Componentes retirados.**
  - Salen `ClassroomCollection`, `ClassroomCollectionCard`, `ClassroomCollectionFilters`, `ClassroomCollectionHero`, `PendingClassroomCard` y `PendingInvitations`.
  - `InvitationPreview` todavía lo usa la revisión de avisos, así que pasó a un archivo propio (`enrollment/InvitationPreview.tsx`).
  - Se conservan `collection-filter.ts`, las operaciones y los ganchos.
- **`ClassroomsApp`.**
  - Se retiran la rama de la colección vieja y sus diálogos viejos de ingreso con código y de borrado de borradores. La colección es sólo `ColeccionRediseno`.
  - Si `ClassroomsApp` se monta sin la página migrada y sin aula ni asistente abiertos, muestra un aviso con «Ir a Mis aulas». Eso pasa un instante al salir de un aula hacia `/mis-aulas`, y siempre en el visor aislado `apps/p5-preview`.
  - Detrás del asistente ya no se dibuja la colección vieja: queda el menú anterior hasta la 5h, que migra el asistente.
  - La línea base de tamaño se achica: la línea más larga baja de 343 a 284 caracteres.
- **Pruebas.**
  - Se retiran `classroom-collection-workspace`, `classrooms-reference-controls` y `brujula-data-card`, que sólo describían la pantalla anterior. Sus reglas viven en `rediseno-aulas-coleccion-reglas` desde la 5b.2a.
  - Se quitaron de `pending-classrooms`, `foxmind-3d-flows-collection`, `expedition-classrooms` y `product-parity-invitation-ui` las pruebas de la colección vieja. Quedan las de la API, el filtro, las portadas, el asistente y la pantalla.
  - `classroom-creation-four-steps` y `rediseno-inicio` ahora montan la página migrada.
  - `rediseno-aulas-rutas` revisa `ColeccionAulas` en vez de la tarjeta vieja.
- **Documentación y arneses.**
  - `docs/design/README.md` apunta a las pestañas nuevas.
  - El arnés visual del asistente (`tests/helpers/wizard-reference/fixture.tsx`) usa `ColeccionAulas`.
  - Los arneses manuales `classrooms-reference` y `platform-polish` ya importaban una ruta que no existe (`academic-Classrooms.tsx`). Se dejan como estaban: no corren en ninguna suite.

### Verificación (TASK-006)

- **Unitarias.** 105 de 105 en las pruebas que tocan la colección: reglas, colección, invitaciones, Inicio, asistente, borradores, flujos, portadas, rutas, regresiones 3D, navegación de Foxy, avisos proyectados, auditoría de la suite y filtro.
- **Suite rápida completa.** 3500 pasan, 0 fallan.
- **Navegador**, con el build del candidato:
  - `rediseno-aulas-coleccion-browser` 7/7;
  - `p5-integration` 13/13, `p9-home-integration` 13/13, `p9-home-recovery-integration` 6/6;
  - `brujula-complete-browser` 1/1, `p7-notifications-integration` 5/5, `p7-authoring-integration` 7/7;
  - `rediseno-aulas-rutas-browser` 7/7.
- **Capturas** (fuera del repositorio): la colección en 375, 1024 y 1440 px, Borradores, el ingreso, y el asistente sobre el menú nuevo.
- **Herramientas.** `tsc`, `lint:boundaries`, `check-frontend-architecture` (con la línea base achicada) y `docs:check` en verde.
- **Tamaño.** Unas 930 líneas quitadas y unas 25 agregadas. Es casi todo baja: código, pruebas que describían la pantalla anterior y registro.

### Qué se hizo (TASK-007, parte 5b.2c)

- **Hoja y banner retirados.**
  - Se retira `expedition-classrooms.css` entera. Todas sus reglas colgaban de `.parity-catalog`.
  - Con ella salen el banner `.classrooms-welcome` de `brand-banners.css` y sus escenas `aulas-1200.webp` y `aulas-2400.webp`, que ya no tienen uso.
- **Selectores retirados en otras hojas.** Un guion de esta parte quitó, en catorce hojas, sólo los selectores que nombran clases de la colección anterior:
  - las clases: `.parity-catalog`, la barra y el contador de pestañas, el banner, las tarjetas `fm3-classroom-*`, los filtros `cl-*`, `fm3-collection-*`, `collection-hero`, `draft-nudge`, `p5-invitations`, `p5-drafts`, `folder-pending` y el campo y el aviso del ingreso viejo;
  - antes de quitarlas, se comprobó con grep que ninguna aparece en el código TSX o TS de `apps/` y que ninguna se arma por plantilla;
  - de una regla con varios selectores se quitan sólo los muertos, y los bloques `@media` que quedan vacíos se van con ellos;
  - lo que va dentro de `:is()`, `:where()`, `:not()` y `:has()` no cuenta para decidir. Así se conservan listas mixtas como `:is(.p5-invitations, .p5-drop)` o `:is(.fm3-classroom-grid, .agenda-layout)`.
- **Lo que se conserva.**
  - las reglas del asistente (`dialog.parity-classroom-wizard`, portadas) en `parity-catalog-fidelity.css`;
  - el diálogo de invitación que usa la revisión de avisos (`parity-collection-dialog`);
  - `.collection-workspace-page`, `.entry-classrooms-reference` y `.fm3-cover`.
- **Pruebas.**
  - `brand-banners` deja de pedir el banner de Mis aulas y suma sus escenas a la lista de huérfanas.
  - `brand-foundation` deja de leer la variable `--ground` de la hoja del catálogo. La regla del fondo crema sigue probada sobre `parity-foundation.css`.
  - Se retiran de `expedition-classrooms` las dos pruebas de la hoja retirada.
  - `rediseno-aulas-coleccion` suma una guarda: ninguna hoja de la cascada, ni los dos módulos del aula, vuelve a nombrar esas clases fuera de `:is()` y similares.

### Verificación (TASK-007)

- **RED y GREEN.** La guarda nueva de `rediseno-aulas-coleccion` falla sin el cambio, porque nombra `.parity-catalog` y la hoja retirada, y pasa con él. `brand-banners`, `brand-foundation` y `expedition-classrooms` dan 20 de 20.
- **Suite rápida.** 3499 pasan y 0 fallan. Son dos pruebas menos (las de la hoja retirada) y una más (la guarda).
- **Navegador**, con el build del candidato:
  - `rediseno-aulas-coleccion-browser` 7/7, `p5-integration` 13/13;
  - `p6-wall` 7/7, `p6-library` 5/5, `p6-plan` 1/1;
  - `p7-authoring` 7/7, `p7-notifications` 5/5, `p8-progress` 7/7, `entry-glass` 7/7.
- **Capturas** (fuera del repositorio): el interior del aula del docente en 1440 px y del estudiante en 375 px, Mi estudio en 375 px y el asistente. Se ven como antes. En esas pantallas, el DOM no tiene ninguna de las clases retiradas.
- **Tamaño.** Unas 605 líneas quitadas y 85 agregadas. Muchas de las agregadas son líneas minificadas de las que sólo salió un selector.

## Parte 5c · Cabecera y plan del aula

El usuario la autorizó el 2026-12-08 («Sí, la 5c»). Va en tres partes apiladas sobre la 5b.2c:

- **5c.1:** el aula en el menú nuevo, con su cabecera y sus pestañas;
- **5c.2:** el plan como recorrido;
- **5c.3:** retiro de la cabecera, las pestañas y el plan anteriores.

«Relacionar» (AU-5) necesita una tabla y un contrato nuevos, así que va en su propia parte. «Estudiar este tema con Foxy» necesita un parámetro de tema en Mi estudio, que hoy no existe: se conserva el enlace al aula entera.

### Qué se hizo (TASK-008, parte 5c.1)

Rama `claude/rediseno-aulas-plan`.

- **El aula pasa al menú nuevo.**
  - `/aulas/[id]/[[...seccion]]` entra en `MIGRADAS`.
  - `ClassroomsApp` monta el aula dentro de `ArmazonRediseno`, con un solo `<main id="aula-principal">`. El menú marca «Mis aulas» y el aula abierta en «Tus aulas», como el menú anterior.
  - El asistente sigue con el tema anterior hasta la 5h.
- **La isla del tema anterior.**
  - Lo de cada pestaña (incluido el plan hasta la 5c.2) se dibuja dentro de `IslaAnterior` (`aula-rediseno.tsx`).
  - La isla reproduce `#foxmind-product.fm3d-theme`, las clases del aula y `#classroom-main.p5-main`, porque más de mil reglas del tema anterior cuelgan de `#classroom-main`.
  - No agrega otro `<main>`, ni el menú viejo, ni un segundo salto al contenido.
  - La primera prueba con `#classroom-main` en el `<main>` nuevo mostró las pestañas con bordes de las reglas viejas. Por eso el id quedó en la isla.
- **Cabecera** (`CabeceraAula.tsx` y `cabecera-aula.ts`):
  - **Color (AU-2).** Sale de la portada, con la misma equivalencia de claves viejas que su ilustración. Matemática, Arte y Literatura usan los colores de la maqueta. Biología (`#7BC47F`), Sociedad (`#D9A66B`), Ciencia (`#2F7F8F`) y General (`#1B3A52`) los elegí yo, porque la maqueta tiene tres colores para siete portadas.
  - **Texto.** Es oscuro o blanco, el que más contrasta. Una prueba exige 4,5:1 sobre el color y 3:1 sobre el extremo oscurecido del degradado, en cada portada.
  - **Textura.** Se arma con la semilla del aula, como en la maqueta.
  - **Arriba.** «Materia · división · año», el nombre y la marca «Archivada».
  - **Cifras.** Ya no navegan como las de la cabecera anterior: para eso están las pestañas. Es un cambio de la maqueta que queda señalado. Las del docente: estudiantes, «X de N temas dados» y «N entregas por corregir». Las del estudiante: docente, temas dados y «N actividades abiertas». Salen del mismo dato que antes.
  - **Acción.** «Invitar» (con el nombre accesible «Invitar estudiantes», deshabilitada en un aula archivada) o «Mi progreso».
  - **«Volver a Mis aulas»** sale del aula como el enlace anterior.
- **Pestañas** (`PestanasAula`):
  - son las mismas de hoy (AU-6: Progreso e Historial del docente y Compañeros del estudiante se conservan);
  - siguen siendo botones con `aria-current`, porque la dirección ya la lleva el aula desde la 5a;
  - en celular van en una grilla de tres.
- **Estilos.** Van en `features/classrooms/styles/rediseno/aula.css`. Todo empieza por `.fmr`. El color de la cabecera llega en línea, porque la capa no deja usar variables `--fmr-*` fuera de una carpeta `rediseno`.
- **Lo que queda abierto, sin cambiar reglas:**
  - la acción del estudiante en la cabecera sigue siendo «Mi progreso». «Mi carpeta» o «Estudiar esta aula» (D21 del anexo) no se decidió;
  - «Salir del aula» sigue en Compañeros hasta la 5f, donde se ubica el menú del estudiante de AU-6.

### Pruebas (TASK-008)

- **Nuevas:**
  - `tests/rediseno-aulas-cabecera.test.mjs`: color y contraste en todas las portadas, textura estable, cifras por rol, cabecera, pestañas, la isla y las reglas de la capa;
  - `tests/rediseno-aulas-cabecera-browser.test.mjs`: un solo `<main>`, el aula marcada en el menú, cifras, cambio de pestaña con dirección y «atrás», invitar, volver, y el estudiante a 375 px sin desbordes.
- **Ajustadas:**
  - `rediseno-access` y `rediseno-aulas-coleccion`: el aula ya usa el menú nuevo;
  - `rediseno-aulas-rutas-browser` busca las pestañas por su nombre accesible;
  - `p5-integration` espera el título del aula;
  - `p7-authoring` y `p8-current-ui-helpers` usan «Volver a Mis aulas».

### Verificación (TASK-008)

- **RED y GREEN.**
  - Con un color de portada cambiado, la prueba de colores falla; con el bueno, pasa.
  - Las reglas de la capa del rediseño marcaron dos cosas en el candidato, y se corrigieron:
    - una variable `--fmr-*` usada fuera de una carpeta `rediseno`: el color de la cabecera pasó a ir en línea;
    - un foco que cambiaba el redondeo de la pestaña.
- **Suite rápida.** 3506 pasan y 0 fallan.
- **Comprobaciones:** tsc, `lint:boundaries`, arquitectura del frontal y `docs:check`, todas en verde. `ClassroomWorkspace.tsx` baja de 669 a 666 líneas en la línea base: la cabecera, la isla y los avisos nuevos van en `aula-rediseno.tsx`.
- **Navegador**, con el build del candidato:
  - `rediseno-aulas-cabecera-browser` 6/6, `rediseno-aulas-rutas-browser` 7/7, `rediseno-aulas-coleccion-browser` 7/7;
  - `p5-integration` 13/13, `p6-wall` 7/7, `p6-library` 5/5, `p6-plan` 1/1, `p6-mobile-navigation` 1/1;
  - `p7-authoring` 7/7, `p7-notifications` 5/5, `p8-progress` 7/7;
  - `p9-home` 13/13, `p9-membership-journey` 1/1, `student-summary-scroll` 1/1;
  - `brujula-browser`, `brujula-complete-browser`, `brujula-responsive-browser` y `brujula-material-agenda-browser` 1/1 cada una, `brujula-authoring-complete` 16/16.
  - Siete de ellas corrieron antes del arreglo de las pestañas en celular, que sólo toca estilos: colección, plan, avisos, Inicio y membresías, más el scroll y las rutas, que después se repitieron. El guionado de las cifras llegó al final: después de él se repitieron `rediseno-aulas-cabecera-browser` (6/6), la suite rápida y las capturas.
- **El fallo que apareció.** La primera tanda falló en seis suites por un desborde horizontal a 320 y 375 px: las tres pestañas por fila no entraban con el ícono al lado del nombre. Se pasó a ícono arriba y nombre abajo, con columnas que pueden encoger. La cabecera también encoge, y los nombres largos en las cifras cortan con guion.
- **Capturas** (fuera del repositorio): el plan del docente a 1440 px y el estudiante a 320 y 375 px, sin desborde. También el diálogo «Invitar alumnos» a 1440 px y «Salir del aula» a 375 px: se dibujan dentro de la isla y conservan sus estilos.
- **Tamaño.** Unas 590 líneas agregadas y 65 quitadas. De las agregadas, 180 son pruebas y 50 son el registro.
  - No se partió más porque la cabecera sin el menú nuevo no se puede probar en la aplicación.
  - El retiro de lo anterior va aparte, en la 5c.3.

### Qué se hizo (TASK-009, parte 5c.2)

Rama `claude/rediseno-aulas-plan`, apilada sobre la 5c.1.

- **El plan como recorrido** (`PlanRecorrido.tsx`). En el aula con el rediseño, `ClassroomWorkspace` elige `PlanRecorrido` en lugar de `Plan` y lo dibuja **fuera de la isla**. Dentro de la isla, las reglas del tema anterior que cuelgan de `#classroom-main` (por ejemplo `brujula-parity.css:3`, que pega a todos los botones) le pisaban colores y botones, y ninguna regla `.fmr` les gana sin un id. Los diálogos que abre el plan (subir y leer un material) siguen en la isla con sus estilos.
- **La tarjeta de arriba.**
  - Dice «Tu grupo va por» (docente) o «Ahora están viendo» (estudiante), con el tema actual y su unidad. Con todo dado dice «Plan completo».
  - Muestra el avance por unidad y «X de N temas dados».
  - «Ir a ese tema» abre el tema y lleva el foco a su cabecera.
- **Tema actual («Estamos acá», D6).** Se deriva en el cliente, sin cambiar el contrato: el tema que quedó como siguiente (NEXT) o, si no hay, el primero sin dar en el orden del plan. Está en `recorrido.ts`, un modelo sin React.
- **Unidades y temas.** Las unidades se pliegan. Cada tema se abre en su lugar con sus materiales y actividades (`TemaRecorrido.tsx`). Al entrar se abre el tema actual; el plan anterior abría el primero. Un tema elegido desde afuera (por ejemplo, desde Inicio) se abre aunque no sea el actual.
- **Reglas portadas del plan anterior:**
  - los mismos filtros de materiales (listos, sin borrar ni reemplazar, del tema o de su unidad sin tema) y de actividades (las que nombran el tema);
  - sólo el docente de un aula activa marca dado o pendiente, con la revisión del aula, una operación a la vez;
  - «Deshacer avance» restaura el estado anterior, incluido NEXT;
  - si el avance se guardó y el aula no se pudo volver a leer, «Actualizar Plan» recupera sin reenviar, y mientras tanto no se marca ni se sube nada;
  - elegir, abrir o plegar no escribe.
  La lógica de guardar salió de `Plan.tsx` a `use-plan-progress.ts`, y la usan los dos planes.
- **Cambios de comportamiento, señalados:**
  - el resumen de un tema no dice «Sin recursos todavía» mientras carga, y un error de lectura se muestra con «Reintentar»;
  - el docente tiene «Crear» actividad para el tema: usa el `onCreateActivity` que el aula ya tenía y el plan anterior ignoraba;
  - marcar un tema lo deja abierto aunque «Estamos acá» pase al siguiente;
  - el botón de marcar ya no usa `aria-pressed`: dice «Marcar como dado en clase» o «Volver a pendiente»;
  - una unidad sin temas lo dice, y el avance no divide por cero.
- **Se conserva** el enlace del estudiante «Crear carpeta de estudio».
- **Queda afuera:** «Relacionar» (AU-5), «Estudiar este tema con Foxy» y el tema en la dirección.
- **Estilos.** Van en `features/curriculum/styles/rediseno/plan.css`, portados de la maqueta con el prefijo `.fmr`.

### Pruebas (TASK-009)

- **Nueva:** `tests/rediseno-aulas-plan.test.mjs`, 17 casos: el tema actual, los filtros, el resumen mientras carga, abrir y cerrar sin escribir (también con la pantalla que recuerda el tema elegido), marcar y deshacer con la revisión, un cambio a la vez, el error al guardar, «Actualizar Plan», subir y crear con su contexto, estudiante y aula archivada sin escritura, el error de lectura, el aula y la unidad sin temas, y las reglas de la capa.
- **Ajustadas** para el recorrido: `entry-glass-browser`, `p5-integration`, `p6-plan-integration`, `p9-home-integration` y `p9-teaching-remainder-integration`.

### Verificación (TASK-009)

- **RED.** Quitar el filtro de materiales reemplazados, dejar marcar mientras falta actualizar y no fijar el tema marcado hacen fallar, cada uno, su prueba. Con el código bueno pasan las 17.
- **Suite rápida.** 3522 pasan y 0 fallan. Siguen pasando las pruebas del plan anterior, que usa la misma lógica de guardar.
- **Comprobaciones:** tsc, `lint:boundaries`, arquitectura del frontal y `docs:check`, en verde. `ClassroomWorkspace.tsx` baja a 665 líneas en la línea base.
- **Tamaño.** Unas 740 líneas agregadas y 57 quitadas sin contar el registro. De las agregadas, 290 son pruebas y unas 150 son la hoja de estilos portada de la maqueta. No se partió más: el recorrido sin sus reglas portadas no se puede probar, y el retiro del plan anterior va en la 5c.3.
- **Navegador**, con el build del candidato:
  - `p5-integration` 13/13, `p6-plan` 1/1, `p6-library` 5/5, `p6-mobile-navigation` 1/1, `p8-progress` 7/7;
  - `p9-home` 13/13, `p9-teaching-remainder` 1/1, `entry-glass-browser` 7/7;
  - `rediseno-aulas-cabecera-browser` 6/6, `rediseno-aulas-rutas-browser` 7/7, `brujula-material-agenda-browser` 1/1.
- **Lo que encontró el navegador:**
  - el aviso «Tema marcado como dado.» iba en el mismo elemento que el nombre del tema y no se encontraba exacto. Ahora va en su propio elemento, con una prueba de unidad que falla sin el arreglo;
  - las capturas mostraron la tarjeta oscura ilegible y los botones de los temas con los estilos viejos. Por eso el plan salió de la isla (ver arriba). `entry-glass` esperaba la sección vieja de la pestaña y ahora espera la región del plan.
- **Capturas** (fuera del repositorio): docente a 1440 px antes y después de marcar, y a 320 px; estudiante a 375 y 320 px. No hay desborde horizontal. A 320 px, «Unidad 1 · En curso» parte la línea sin desbordar.
- **Hallazgo de la 5c.1, sin verificar en navegador:** el modo foco de actividades (`activity-session.module.css:181-184`) oculta el menú, la cabecera y las pestañas viejas al responder o editar. No hay una regla equivalente para el menú, la cabecera y las pestañas nuevas.

### Qué se hizo (TASK-010, parte 5c.2b)

Rama `claude/rediseno-aulas-foco`, apilada sobre la 5c.2. El usuario pidió el arreglo el 2026-12-09 («Sí, arreglalo»).

- **El problema.** En la 5c.1 se notó que el modo foco de actividades (`activity-session.module.css:181-184`) oculta el menú, la cabecera y las pestañas **viejas** al crear, editar, responder o corregir una actividad. Para las nuevas no había regla, así que seguían a la vista.
- **El arreglo.** Una regla en `aula.css`: con `[data-activity-focus]` en la página, el armazón pasa a una sola columna y se ocultan el menú (de escritorio y de celular), «Volver a Mis aulas», la cabecera y las pestañas. Los avisos del aula quedan. La actividad trae su propia salida.

### Verificación (TASK-010)

- **RED y GREEN.** El caso nuevo de `rediseno-aulas-cabecera-browser` crea una actividad y comprueba que el menú, «Volver», la cabecera y las pestañas no se ven. Al cerrar el editor, vuelven. Sin la regla falla, porque el menú sigue a la vista; con ella pasa 7/7.
- `p7-authoring` 7/7. `rediseno-foundation` y `rediseno-aulas-cabecera`, en verde.

## Parte 5c.3 · Retiro de la cabecera, las pestañas y el plan anteriores

El 2026-12-09 el usuario pidió terminar todo el corte 5 («Termina con toda la 5 y detente ahí»). Una sesión de sólo lectura relevó qué se retira. En el producto ya no se llega al aula sin rediseño: `/mis-aulas` y `/aulas/…` están en `MIGRADAS`, así que `ClassroomsScreen` siempre pasa `rediseno`. La rama vieja sólo sigue viva en pruebas y en dos arneses manuales. La 5c.3 va en partes: primero las pruebas, después el código, después los estilos.

### Qué se hizo (TASK-011, parte 5c.3a)

Rama `claude/rediseno-aulas-retiro-pruebas`, sólo pruebas. Porta lo que protegían las pruebas del aula anterior y no cubrían las nuevas:

- **`rediseno-aulas-plan`**, con la lectura real y sin stub: pide `/library` y `/activities` sólo con GET; muestra el error y reintenta. Sin `onOpenMaterial`, el material es un enlace al archivo protegido, con vista previa sólo si se puede. Viene de `foxmind-3d-flows-plan`. El envoltorio de la prueba ahora conserva el mismo cliente entre dibujos, como la aplicación: uno nuevo volvía a disparar la lectura en cada dibujo.
- **`rediseno-aulas-cabecera`**: cada pestaña lleva a su sección, en orden y por rol; «Invitar» invita; la portada es su ilustración con `alt=""`; los avisos del aula y el aula sin datos. Viene de `classroom-workspace-shell` y `classroom-interior-redesign`.

### Verificación (TASK-011)

- Las dos pruebas pasan: 29/29. Quitar la condición de vista previa hace fallar la lectura real.
- Suite rápida: 3528 pasan y 0 fallan.

### Qué se hizo (TASK-012, parte 5c.3b)

En la rama `claude/rediseno-aulas-retiro-codigo`, el aula queda sólo con el rediseño:

- `ClassroomView` exige `rediseno`. Sin aula muestra `AulaSinDatos`; con aula, la cabecera nueva, el plan como recorrido fuera de la isla y el resto en la isla.
- Se retiran las migas, la cabecera (`ClassroomHeader`) y las pestañas (`ClassroomNavigation`) anteriores. Queda `classroomSections`, que usan las pestañas nuevas.
- Se retira el plan anterior: `Plan`, `PlanWorkspace` y `plan.module.css`. `ResourcePresentation` pasa a `recorrido.ts`.
- Se borran las pruebas que sólo protegían lo retirado: `classroom-plan-filters`, `classroom-curriculum-workspace`, `foxmind-3d-flows-plan`, `workspace-disclosure`, `classroom-workspace-shell` y `helpers/plan-workspace.mjs`, más los casos del plan en `classroom-interior-redesign` y `classroom-plan-library-exact` y el de la cabecera en `expedition-classrooms`. Sus reglas ya están en las pruebas nuevas (TASK-011).
- Las pruebas que montan el aula pasan el rediseño y buscan `PlanRecorrido` y `EncabezadoAula`.
- Mientras el aula carga, ya no tiene un botón «Mis aulas» propio: se sale por el menú nuevo (5c.1).
- La especificación técnica del plan (`docs/engineering/teaching/plan.md`) describe el recorrido.
- Los dos arneses manuales (`tests/helpers/platform-polish/classroom.tsx` y `classroom-interior-reference/classroom.tsx`) ya importaban una ruta que no existe; quedan como estaban.
- Los estilos anteriores quedan para la parte siguiente.

### Verificación (TASK-012)

- Suite rápida: 3507 pasan y 0 fallan. Son menos que antes porque se borraron las pruebas retiradas.
- `tsc` sin errores. Límites del frontend, lint de límites y `docs:check` en verde. La línea base de tamaño se achicó con `--shrink-size-baseline`.
- Navegador, con la API y Next recompilados y Docker propio: 63/63.
  - `rediseno-aulas-cabecera` 7/7, `rediseno-aulas-rutas` 7/7, `entry-glass` 7/7.
  - `p5-integration` 13/13, `p6-plan-integration` 1/1, `p6-library-integration` 5/5, `p6-mobile-navigation` 1/1.
  - `p8-progress-integration` 7/7, `p9-home-integration` 13/13, `p9-teaching-remainder-integration` 1/1.
  - `brujula-material-agenda` 1/1.

### Qué se hizo (TASK-013, parte 5c.3c)

Rama `claude/rediseno-aulas-retiro-estilos`, apilada sobre la 5c.3b. La retomó el 2026-12-09 una sesión en la nube, con la autorización del usuario de seguir el corte 5 («avanzá, tratá de terminar todo el corte 5»).

- Salieron de la cascada 270 reglas enteras y 5 selectores sueltos, en diez hojas:
  - en `application/shell/styles`: `brujula-parity.css` (19) y `brujula-workspaces.css` (62 y 3 selectores);
  - `activity-session.module.css`: 2 selectores del modo foco anterior, sin reglas enteras;
  - en `features/classrooms/styles`: `classroom-experience.module.css` 11, `classroom-interior-redesign.css` 1, `classroom-workspace.css` 1, `expedition-room.css` 41, `parity-classroom-fidelity.css` 65, `parity-classroom-interior-exact.css` 55 y `parity-classrooms.css` 15.
- Son más que las 242 de la pasada en seco porque también salieron `class-mast-art` y `class-mast-text`: son partes de `class-mast` y ningún `.ts`, `.tsx`, `.mjs` ni la maqueta las usa (28 reglas).
- Cómo: con `postcss`, recorriendo las reglas. Si una regla tiene varios selectores, se quitan sólo los que nombran una clase retirada, como token completo; si no queda ninguno, se quita la regla. Después se quitan los `@media` vacíos. Las hojas conservan su formato y sus finales de línea.
- Se conservan `.p5-section-head`, `.cl-section`, `.classroom-inline-empty` y `fm3-plan-surface`, que siguen en uso.
- `tests/expedition-classrooms.test.mjs` deja de exigir `.parity-room-header::before`.
- `tests/rediseno-aulas-cabecera.test.mjs` suma una guarda: ninguna hoja de la cascada (más los dos módulos del aula) nombra una clase retirada, y siguen las que están en uso.

### Verificación (TASK-013)

- Guarda nueva: falla con las hojas anteriores y pasa con las nuevas. `rediseno-aulas-cabecera` y `expedition-classrooms` en verde.
- Suite rápida: 3508 pasan y 0 fallan.
- `tsc` del web sin errores; límites del frontend y `docs:check` en verde.
- Navegador, con la API y Next recompilados y Docker propio, archivo por archivo: los once de TASK-012 en verde.
  - `rediseno-aulas-cabecera` 7/7, con el estudiante a 375 px sin desborde; `rediseno-aulas-rutas`, `entry-glass`, `p5-integration`, `p6-plan`, `p6-library`, `p6-mobile-navigation`, `p8-progress`, `p9-teaching-remainder` y `brujula-material-agenda` en verde.
  - `p9-home-integration` falló dos veces seguidas en «real offline failure…»: la lista de avisos no traía el `WALL_NOTICE` del aula B. Pasó sobre la 5c.3b sin el cambio y después, recompilado, pasó dos veces con el cambio. Un cambio sólo de CSS no altera esa respuesta de la API: se registra como intermitente y queda para revisar.
  - No se tomaron capturas a 320 px aparte: el cambio sólo quita reglas sin uso.
- **Entorno de esta sesión.** Para correr el navegador hubo que resolver dos cosas del contenedor, sin tocar el repositorio:
  - la base de firmas del escáner (ClamAV) de la imagen fijada tiene más de 7 días y `clamd` no arranca con `FailIfCvdOlderThan 7`; `freshclam` no llega por el proxy de la sesión. Se bajó una base actualizada con el certificado del proxy y se montó en `/var/lib/clamav` con un parche local de `p4-services.mjs` y `p5-services.mjs` que **no se commitea**;
  - la versión de Playwright del proyecto pide la revisión 1248 del navegador y el contenedor trae la 1243: se enlazó una a la otra fuera del repositorio.

## Parte 5d · Biblioteca y temas relacionados (AU-5)

### Qué se hizo (TASK-014, parte 5d.1)

Rama `claude/rediseno-aulas-biblioteca-contrato`, apilada sobre la 5c.3c. Sólo contrato, sin cambios de pantalla.

- Migración aditiva `202612090001_material_topics`: tabla `material_topics(material_id, topic_id, unit_id, classroom_id, created_at)`.
  - Clave primaria `(material_id, topic_id)`.
  - Claves foráneas compuestas hacia `materials(id, classroom_id)` y `topics(id, unit_id, classroom_id)`, con `ON DELETE RESTRICT`, como `activity_topics`: la base rechaza relacionar con un tema de otra aula.
  - Ninguna ruta borra materiales ni temas (el material se marca borrado), así que el `RESTRICT` no bloquea nada vigente.
- `POST /:id/library` admite `{action: 'relate', id, topicIds}`:
  - sólo el docente de un aula activa, con la revisión vigente, que avanza;
  - deja relacionados exactamente esos temas: hasta 50, uuid, sin repetidos, todos del aula y sin el de origen; una lista vacía los quita;
  - material borrado o reemplazado por una revisión: `CONFLICT`; tema de otra aula: `FORBIDDEN`.
- `GET /:id/library` devuelve `relatedTopicIds` en el orden del plan, para ambos roles.
- Reglas al cambiar el material:
  - una revisión de un apunte copia las relaciones a la versión nueva;
  - organizar o editar hacia un tema relacionado lo saca de los relacionados;
  - borrar el material borra sus relaciones.
- `rows.generated.ts` regenerado desde una base migrada; la prueba de SQL fijo suma las consultas nuevas.
- La función de operaciones de la biblioteca pasaba de 44 a 50 de complejidad: `relate` y el borrado salieron a métodos propios y quedó en 43; la línea base baja a 43.
- `docs/engineering/teaching/library.md` y la especificación (§4) describen los temas relacionados.

### Verificación (TASK-014)

- `tests/rediseno-aulas-relacionar-database.test.mjs` (owned-db), contra la base migrada:
  - caminos negativos: estudiante, ajeno, tema de otra aula, tema de origen, repetidos, valor que no es lista, 51 temas, campo faltante, claves de más, material desconocido, revisión vieja, aula archivada, material borrado;
  - orden del plan y visibilidad para el estudiante; reemplazar, organizar hacia un relacionado, vaciar y borrar;
  - la clave foránea rechaza un insert entre aulas (23503).
  - Una mutación que quita la regla del tema de origen hace fallar la prueba.
- Suite rápida: 3512 pasan y 0 fallan (la primera corrida marcó el tope de complejidad; se corrigió y se volvió a correr).
- `tsc` del web, `build-api`, `lint:boundaries` (incluye límites del frontend y la guarda de SQL) y `docs:check` en verde.
- Suite con base propia (owned-db): 978 pasan y 1 falla por el entorno: `study-shared-strategy-db` llama a `initdb`, que se niega a correr como root, y la suite se detuvo ahí. Con envoltorios locales de `initdb` y `pg_ctl` que corren como el usuario `postgres` (fuera del repositorio, por `FOXMIND_TEST_POSTGRES_BIN`), ese archivo y los tres que no llegaron a correr pasan: 11 de 11. Entre las 978 están la prueba nueva (2/2), `sql-prepare-database` (3/3), `row-types-database` (1/1) y `partial-unique-indexes-database` (2/2).
- Sin navegador en esta parte: no cambia ninguna pantalla. La lista nueva la recorre `p6-library-integration` en la 5d.2.

### Qué se hizo (TASK-015, parte 5d.2)

- `BibliotecaRediseno` reemplaza a la biblioteca anterior en el aula, fuera de la isla del tema anterior. `biblioteca.ts` arma el filtro (unidad o tema, con los relacionados), la búsqueda y «También en» en el orden del plan, descartando temas que ya no están.
- `LectorMaterial` es el panel lateral: lee las actividades que usan el material, con «Reintentar» si falla.
- `RelacionarTemas` es el diálogo para relacionar (AU-5) con la operación `relate` de la 5d.1.
- Subir sigue con el diálogo anterior, abierto con «Subir material».
- `recorrido.ts` suma en cada tema del plan los materiales relacionados con él.
- Las pruebas de navegador que tocaban la biblioteca anterior (`p6-library`, `brujula-material-agenda`, `p9-teaching-remainder`) usan la nueva.

### Verificación (TASK-015)

- `tests/rediseno-aulas-biblioteca.test.mjs`: 12 pruebas (fast).
- Suite rápida, con la versión final: 3524 pasan y 0 fallan. `lint:boundaries`, `docs:check`, `tsc` del web y `eslint` en verde.
- Navegador con build, en el árbol principal, por archivo:
  - en verde: `p6-library`, `p6-plan`, `rediseno-aulas-cabecera-browser`, `rediseno-aulas-rutas-browser`, `p6-mobile-navigation` y `p9-home`;
  - `brujula-material-agenda` y `p9-teaching-remainder` fallaron la primera vez porque buscaban el botón «Subir archivo». Pasaron a «Subir material»; el diálogo conserva su nombre;
  - con eso, `p9-teaching-remainder` mostró un hueco real: la biblioteca nueva no decía «Material publicado.», que la anterior sí mostraba.
- Arreglo del aviso:
  - Cuando la lectura del docente trae un material que antes no estaba, la biblioteca lo avisa. La primera lectura y la del estudiante no avisan.
  - Una prueba nueva lo cubre: falla si se quita el aviso y pasa con él.
  - Con build nuevo, `p9-teaching-remainder`, `p6-library` y `brujula-material-agenda` pasan.

### Qué se hizo (TASK-016, parte 5d.3)

- Biblioteca: `relateTopic` deja relacionados con un tema exactamente los materiales pedidos, en `material_topics` (5d.1). Las operaciones simples de la biblioteca (`relate`, `relateTopic`, `delete`) pasan a una tabla con sus claves exactas; la función baja a 42 de complejidad.
- Actividades: `relateTopic` suma el tema al final de `activity_topics` de cada actividad pedida y lo quita de las demás. `relatedTopicList` decide la lista nueva y rechaza relacionar el tema donde nace.
- Sin migraciones. `library.md` y la especificación (§4) describen las dos operaciones.

### Verificación (TASK-016)

- `tests/rediseno-aulas-relacionar-tema-database.test.mjs` (owned-db, con envoltorios de `initdb`):
  - en verde junto con `rediseno-aulas-relacionar-database`, `sql-prepare-database`, `row-types-database` y `backend-authoring-repository`: 27 de 27;
  - una mutación que dejaba quitar el tema donde nace una actividad no hacía fallar la prueba. La lectura de la actividad repone el tema desde la columna `topic_id`, así que el error no se veía. Se agregó una aserción sobre las filas de `activity_topics` y ahora la mutación falla.
- Suite rápida, sobre la 5d.2 final: 3527 pasan y 0 fallan.
- Sin navegador en esta parte: no cambia ninguna pantalla.

### Qué se hizo (TASK-017, parte 5d.4)

- `RelacionarConTema` es el panel «Relacionar» de cada tema del plan, junto a «Subir» y «Crear», sólo para el docente de un aula activa.
- `recorrido.ts` arma los candidatos (`candidatosRelacion`) y lo ya relacionado (`relacionadosConTema`):
  - lista materiales vigentes o actividades, con su unidad y su tipo;
  - lo que nace en el tema se ve fijo.
- «Confirmar» usa `relateTopic` (5d.3) y avisa cuántos se sumaron y quitaron.
- El plan suma en cada tema las actividades relacionadas con él.
- `p6-plan-integration` relaciona un material desde el tema con la interfaz real.

### Verificación (TASK-017)

- `tests/rediseno-aulas-relacionar-plan.test.mjs`: 6 de 6. Una mutación que ofrece materiales reemplazados hace fallar 2.
- Suite rápida: 3533 pasan y 0 fallan. `lint:boundaries` y `tsc` del web en verde.
- Navegador con build en el árbol principal, 5 de 5 archivos en verde: `p6-plan`, `p6-library`, `rediseno-aulas-cabecera-browser`, `p9-teaching-remainder` y `p6-mobile-navigation`.

## Parte 5e · Muro (AU-7 y AU-8)

### Qué se hizo (TASK-004, parte 5e.1)

- Migración `202612090002_wall_pinned_post`: columna `pinned_at` y el índice único parcial `wall_posts_one_pinned` (una publicación fijada por aula). Está en la lista de índices parciales del esquema y de su prueba.
- El dominio del muro suma las operaciones `pin` y `unpin`. El servicio valida al docente, desfija lo que haya y fija la pedida, en la transacción del aula.
- La lectura devuelve `pinned` en la primera página, y `pinnedAt` y `canPin` en cada publicación. Borrar una publicación fijada la desfija.
- `wall.md` («Fijar (AU-7)») y la especificación (§67) lo describen.
- La guarda de `teacher_id` fuera de aulas marcó un uso nuevo: el tipo del aula sale de `isClassroomTeacher` y el conteo queda en 5.

### Verificación (TASK-004)

- `tests/rediseno-aulas-fijar-database.test.mjs` (owned-db, con envoltorios de `initdb`): pasa junto con `sql-prepare-database`, `row-types-database`, `foreign-key-indexes-database`, `partial-unique-indexes-database`, `audit-wall-database` y `audit-wall-http-database` (11 de 11). Si se quita el control del docente, la prueba falla.
- Suite rápida: 3537 pasan y 0 fallan. La primera corrida se detuvo en la guarda de `teacher_id`; se corrigió y se volvió a correr.
- Sin navegador en esta parte: no cambia ninguna pantalla. La pantalla nueva del muro (5e.3) recorre fijar en `p6-wall-integration`.

### Qué se hizo (TASK-018, parte 5e.2)

- Migración `202612090003_wall_reply_to`:
  - índice único `(id, post_id)` en `wall_replies`;
  - columna `reply_to_id`, con clave foránea compuesta hacia una respuesta del mismo hilo y su índice.
- Responder admite `replyToId`. El servicio busca esa respuesta en el mismo hilo con `FOR SHARE` y la rechaza si no existe o si está borrada.
- La lectura suma `authorRole` y, en las respuestas, `replyToId` y `replyToName`. El nombre se toma de la respuesta citada y de su autor.
- La complejidad de `parseWallMutation` pasaba el tope (31). El control de la clave opcional pasó a `optionalWallKeys`.

### Verificación (TASK-018)

- `tests/rediseno-aulas-respuestas-database.test.mjs` (owned-db, con envoltorios): pasa junto con `rediseno-aulas-fijar-database`, `sql-prepare`, `row-types`, `foreign-key-indexes`, `partial-unique-indexes`, `audit-wall` y `audit-wall-http` (12 de 12). Si se deja responder a una respuesta borrada, la prueba falla.
- Suite rápida: 3539 pasan y 0 fallan. La primera corrida marcó el tope de complejidad; se corrigió y se volvió a correr.
- Sin navegador en esta parte: no cambia ninguna pantalla.

### Qué se hizo (TASK-019, parte 5e.3)

- `MuroRediseno` reemplaza a `Wall` en el aula, fuera de la isla. Se conserva oculto al cambiar de pestaña para no perder lo escrito.
- Piezas:
  - `PublicacionMuro`: una publicación o respuesta, con «Docente», «Fijado» y a quién responde;
  - `ComponerMuro`: el redactor en línea, con título y mensaje;
  - `muro.ts`: orden con la fijada primero, páginas, textos de tiempo y color del avatar.
- Editar y borrar usan los diálogos del rediseño.
- Pruebas actualizadas al flujo en línea:
  - `p6-wall-integration` suma fijar y responder a una respuesta;
  - también `p9-teaching-remainder`, `brujula-complete` y `foxmind-3d-flows(-targets)`.

### Verificación (TASK-019)

- `tests/rediseno-aulas-muro.test.mjs`: 7 de 7. Una mutación que muestra «Fijar» sin `canPin` hace fallar 1.
- Suite rápida: 3546 pasan y 0 fallan. La primera corrida marcó `foxmind-3d-flows`, que buscaba el componente `Wall`; se actualizó a `MuroRediseno`.
- Navegador con build, en el árbol principal:
  - en verde: `p6-wall`, `p9-teaching-remainder`, `brujula-complete`, `entry-glass`, `p9-home`, `p6-mobile-navigation`, `rediseno-aulas-rutas-browser` y `p7-notifications`;
  - `rediseno-aulas-cabecera-browser` esperaba el muro anterior en la isla. Pasó a la región «Muro del aula» y quedó en verde.

## Parte 5f · Estudiantes, ficha y Mi progreso (AU-6, AU-10 y AU-14)

### Qué se hizo (TASK-020, parte 5f.1)

- `ProgressService.requestStudentAiReport`, con la misma lectura que `getStudentAiReport` (`studentAiReport`).
- El repositorio:
  - `requestReport` mira el saldo con `readAiMonthlyBudget` y encola (`QUEUED`) con el perfil de análisis activo;
  - `latestReady` da la última lectura lista.
- El worker filtra por pedidos en cola, toma el pedido con `FOR UPDATE` y marca `STALE` los pedidos de otra evidencia. El `ON CONFLICT` sólo retoma filas pedidas (`QUEUED`) o que fallaron sin llegar al proveedor.
- La ruta acepta `POST` sin cuerpo, el proxy web lo deja pasar, y la operación web `request` queda lista para la ficha (5f.3).
- Pruebas ajustadas:
  - las huellas del SQL de progreso cambian;
  - el arnés suma la operación (76);
  - `student-ai-integration` pide la lectura antes de cada generación y suma el caso de «Pedir lectura».
- `student-analysis.md` («Pedir lectura (AU-10)») y la especificación (§9) lo describen.

### Verificación (TASK-020)

- `student-ai-integration`, `classroom-attempt-api-database`, `ai-execution-policy-database`, `sql-prepare-database`, `row-types-database` y `teacher-writing-backend-db` (owned-db, con envoltorios): 36 de 36.
- Una mutación que vuelve a generar sin pedido hace fallar 2 casos.
- Suite rápida: 3548 pasan y 0 fallan. En el camino marcó las huellas de SQL y el conteo de operaciones del arnés; se actualizaron.
- `lint:boundaries`, `tsc` del web y `docs:check` en verde.
- Sin navegador: la pantalla de la ficha llega en la 5f.3.

### Qué se hizo (TASK-021, parte 5f.2)

- `topicHighlights` (dominio de progreso) agrupa por tema las notas publicadas, promedia con `gradeMean` y separa:
  - «Lo que mejor te sale»: promedio de 8 o más;
  - «Para reforzar»: menos de 6;
  - hasta 3 temas por lista; los empates siguen el orden del plan.
- `activityTopics` (repositorio) lee los temas relacionados de cada actividad del aula, con el tema de origen como respaldo y la posición del plan.
- `getProgress` devuelve `topics` sólo en la proyección propia del estudiante. El contrato separa los alcances `self` y `member`.
- Los cortes de 8 y 6 no estaban fijados ni en la maqueta ni en el mapa. Se eligieron como orientación y quedan escritos en `progress.md` y en la especificación (§8): no son una aprobación.

### Verificación (TASK-021)

- Prueba de base propia nueva `rediseno-aulas-para-reforzar-database`: 1 de 1.
  - Cubre: temas con varias actividades, una actividad con dos temas, una nota guardada sin publicar que no cuenta, y el docente y la ficha sin el campo.
  - Una mutación del corte de «Para reforzar» (6 → 7) la hace fallar.
- `classroom-progress-exact` (servicio con repositorio simulado) comprueba `topics` del estudiante y su ausencia para el docente.
- Suite rápida: 3548 pasan y 0 fallan, tras actualizar las huellas del SQL de progreso.
- `lint:boundaries`, `tsc` del web y `docs:check` en verde.
- Sin navegador: la pantalla llega en la 5f.4.

### Qué se hizo (TASK-022, parte 5f.3)

- `EstudiantesRediseno` (classrooms) dibuja la tabla. `EstudiantesAula` (workspace) junta el plantel, el progreso del aula y el semáforo, y abre la ficha.
- `aula-rutas` acepta `/aulas/<id>/estudiantes/<estudiante>`, sólo en Estudiantes y sólo con un id válido. La pantalla de aulas pasa la ficha a la vista y escribe la dirección.
- `TeacherSupportDialog` suma `presentation="page"`. Dentro del aula la ficha es una página sin «Cerrar ficha», con «Volver a Estudiantes» arriba. En Inicio sigue siendo un diálogo.
- `StudentAiSummary` suma «Pedir lectura» con `request()` de la 5f.1, y avisa que usa saldo de IA.
- Código e invitaciones siguen en Estudiantes, en la isla, hasta 5g.
- El aviso que acerca la primera ficha al entrar con la página desplazada sigue funcionando sobre la tabla.
- Pruebas ajustadas al botón «Ver ficha de …», a la ficha como página y a la región «Estudiantes del aula». El escenario sintético de `audit-resource-preview` responde el progreso.

### Verificación (TASK-022)

- `rediseno-aulas-estudiantes` (nueva): 5 de 5. Cubre la dirección, las filas, la tabla, «Pedir lectura» y la ficha como página.
  - Una mutación que muestra «Pedir lectura» con la lectura ya pedida la hace fallar.
- Suite rápida: 3553 pasan y 0 fallan. `lint:boundaries` (con la línea base de tamaño, que baja), `tsc` del web y `docs:check` en verde.
- Navegador, sobre el commit de la parte, con base propia: 7 de 7.
  - Pruebas: `student-summary-scroll`, `teacher-support-flow`, `teacher-support-sharing-flow`, `p8-progress-integration`, `rediseno-aulas-cabecera-browser`, `rediseno-aulas-rutas-browser` y `p5-integration`.
  - `student-summary-scroll` pide el canal `chromium` de la versión de Playwright del repositorio, que este contenedor no trae. Para correrlo se enlazó en el contenedor la versión instalada; es un límite del entorno, no del producto.
- No hay prueba de navegador que pida una lectura de punta a punta. Lo cubren la prueba de componente y la de base de la 5f.1.

### Qué se hizo (TASK-023, parte 5f.4)

- `TemasDelEstudiante` (grading) muestra los temas de la 5f.2 en «Mi progreso», debajo del avance del plan. Va en su archivo para no pasar el tope de tamaño de `Progress.tsx`.
- `CabeceraAula` suma, sólo para el estudiante, el menú «Más acciones del aula» con «Salir del aula».
- La vista arma la confirmación de siempre (`pedirSalida`) y retira el pie de Compañeros.
- `.fmr-aula-cab` deja de ocultar lo que desborda; la textura se recorta con `clip-path`.
- Pruebas ajustadas: `foxmind-3d-flows` sale desde la cabecera, y `p8-publication-tp-integration` usa el menú y comprueba que el foco vuelve a su botón al cancelar.

### Verificación (TASK-023)

- `rediseno-aulas-mi-progreso` (nueva): 2 de 2. Una mutación que cruza las listas la hace fallar.
- Suite rápida: 3555 pasan y 0 fallan. `lint:boundaries`, `tsc` del web y `docs:check` en verde.
- Navegador sobre el commit, con base propia: `p8-publication-tp-integration`, `rediseno-aulas-cabecera-browser` y `p8-progress-integration`, 3 de 3.
- Ninguna prueba de navegador siembra temas relacionados con notas publicadas. El bloque lo cubren la prueba de componente y la de base de la 5f.2.

### Qué se hizo (TASK-024, parte 5g)

- `ClassroomSettings` pasa al diseño nuevo en tarjetas: datos del aula, corrección asistida con interruptor (`role="switch"`), portada, código de acceso y estado del aula.
  - Conserva los nombres accesibles, los textos y las reglas:
    - el ciclo lectivo es de sólo lectura;
    - la IA no se activa sin servicio;
    - el conflicto conserva el borrador;
    - archivar y reactivar se confirman.
- La vista monta Ajustes fuera de la isla del tema anterior. Le pasa el código y las invitaciones (`ClassroomMembers`, con el diseño nuevo) y «Invitar por correo».
- Estudiantes deja de mostrar el código y las invitaciones.
- Las invitaciones se cargan también al abrir Ajustes.
- `folder-platform` acepta la guarda de Ajustes escrita en el otro orden (`teacher && tab === 'settings'`), que es la misma regla.

### Verificación (TASK-024)

- `rediseno-aulas-ajustes` (nueva): 3 de 3.
- Suite rápida: 3558 pasan y 0 fallan. `lint:boundaries` (con la línea base de `ClassroomWorkspace` en 538), `tsc` del web y `docs:check` en verde.
- Navegador sobre el commit, con base propia: `p5-integration`, `p5-international-invitations`, `rediseno-aulas-cabecera-browser`, `rediseno-aulas-rutas-browser`, `rediseno-aulas-coleccion-browser`, `p3-browser`, `brujula-responsive-browser` y `brujula-material-agenda-browser` en verde.
- `p9-home-integration` falló una vez y pasó al repetirlo solo. La aserción que falló espera un aviso del muro en la bandeja, que 5g no toca.

### Qué se hizo (TASK-025, parte 5h)

- Con el rediseño, `ClassroomsApp` monta el asistente dentro del menú nuevo (`ArmazonRediseno`). Ya no queda ninguna parte de `/mis-aulas` envuelta en el tema anterior. El aula conserva su isla para las pestañas que faltan (Compañeros, Historial, Progreso docente y Actividades).
- `ClassroomWizard` arma el diseño nuevo con `RielAsistente` (riel, vista previa y privacidad) y los botones del rediseño. Toda la lógica sigue igual: validación, autoguardado, archivo, análisis, procesamiento y publicación.
- El riel recuerda el paso más lejano alcanzado, en el mismo estado del paso para no sumar otro `useState`. Un salto hacia adelante revisa los pasos intermedios con las mismas validaciones de «Continuar».
- Al publicar, la pantalla abre el aula en Ajustes (`onEnterClassroom(id, 'settings')`). Sin esa página, se conserva la vuelta a Activas con el aviso.
- La hoja nueva es `asistente.css`, en la capa `.fmr`. Las piezas internas suman clases `fmr-asist-*` junto a las anteriores, porque la regla de la capa no admite otras clases. Las hojas anteriores del asistente quedan para el asistente de carpetas, que comparte nombres.
- Pruebas ajustadas:
  - el arnés del asistente expande `RielAsistente`;
  - `rediseno-aulas-coleccion-reglas` comprueba que publicar abre Ajustes, y que sin página que abra el aula se vuelve a Activas;
  - `rediseno-aulas-coleccion` dice ahora que el asistente ya no usa el tema anterior.

### Verificación (TASK-025)

- `rediseno-aulas-asistente` (nueva): 4 de 4. Si `puedeIr` deja pasar todo, la prueba de reglas falla.
- Pruebas del asistente que ya existían (cuatro pasos, archivo, navegación, sugerencias, procesamiento, estado del borrador): en verde.
- Suite rápida: 3563 pasan y 0 fallan. `lint:boundaries`, `tsc` del web y `docs:check` en verde.
- Navegador con base propia, todo en verde: `p5-integration`, `brujula-complete-browser`, `p9-home-recovery-integration`, `p7-questionnaire-integration`, `p7-questionnaire-recovery-integration` y `rediseno-aulas-rutas-browser`.
- Después de actualizar sus pruebas, también `rediseno-aulas-coleccion-browser` (ahora espera el asistente en la capa nueva) y `p9-home-integration`.
- `p9-home-integration` fallaba a veces desde el corte 3. Al entrar a la bandeja esperaba la primera lectura de `/notifications/page`, y el contador del menú nuevo pide la misma ruta con `unread=true`. Si esa respuesta llegaba primero, faltaba el aviso del muro ya leído. Ahora espera la lectura de la bandeja (`unread=false`).
- Capturas a 1440, 375 y 320 px, sin desborde.
  - Mostraron el asistente limitado a 560 px por la regla genérica `.p5-dialog`.
  - El asistente y su ventana de procesamiento fijan ahora su propio ancho máximo.

## Parte 5i · Retiro del menú y la colección anteriores

### Qué se hizo (TASK-026, parte 5i)

- `ClassroomsScreen` sólo se monta en `/mis-aulas` y en `/aulas/<id>/<pestaña>`, y las dos rutas ya usan el rediseño. La rama anterior de `ClassroomsApp` ya no se alcanzaba en la aplicación: sólo la recorrían las pruebas que no le pasaban la sesión.
- `rediseno` pasa a ser obligatoria. Sale la rama anterior:
  - el menú `AppNavbar` con sus enlaces duplicados (mapa, «El menú es una sola pieza»);
  - el panel de notificaciones, el buscador y el indicador de cupo;
  - las acciones de cuenta y el aviso «Tus aulas están en Mis aulas».
- Salen las props que sólo usaba esa rama: `displayName`, `accountEmail`, `avatarKey`, `subjectId`, `accountActions`, `onSelectNotification` y `onOpenHomeTarget`. El menú nuevo ya tiene sus equivalentes: perfil, búsqueda, notificaciones y cupo.
- `ClassroomsApp` baja de 17 a 16 `useState` y deja de tener líneas largas. Se actualiza la línea base de tamaños.
- JD01 (`foxmind-3d-regressions`) comprobaba que el menú anterior de la colección llevara Mi perfil y Ajustes a sus páginas. Ahora comprueba que la colección no monta ese menú ni cambia de presentación. Los enlaces de cuenta del menú nuevo ya tienen su prueba en `rediseno-menu`.
- El aula conserva su isla para Compañeros, Historial, Progreso docente y Actividades. `ClassroomWorkspace` sigue hasta que esas pestañas tengan su diseño.

### Verificación (TASK-026)

- Pruebas que montan `ClassroomsApp` (colección, reglas, rutas, asistente, cabecera, invitaciones, cliente web e Inicio): en verde, con sus comprobaciones de fuente actualizadas.
- `foxy-navigation` comprobaba Foxy AI en el menú anterior de la colección. Ahora lo comprueba en los ítems del menú nuevo (sólo docentes) y verifica que la colección ya no monta `AppNavbar`.
- Suite rápida: 3563 pasan y 0 fallan. `lint:boundaries`, `tsc` del web y `docs:check` en verde.
- Navegador con base propia sobre 97c3cc1, todo en verde: `rediseno-aulas-coleccion-browser`, `p5-integration`, `brujula-complete-browser`, `rediseno-aulas-rutas-browser`, `p9-home-integration` y `rediseno-aulas-cabecera-browser`.

## Parte 5j · Compañeros e Historial (AU-6)

### Qué se hizo (TASK-027, parte 5j)

- `GrupoRediseno` dibuja Compañeros del estudiante e Historial del docente con el rediseño, fuera de la isla. La maqueta no los dibuja (AU-6). Se conservan la información y las acciones de antes:
  - el total del grupo;
  - «Vos» sólo en la fila propia, según la identidad explícita;
  - los períodos con su motivo de salida;
  - «Ver registros», que abre la ficha conservada con la misma lectura.
- Los registros siguen abriéndose como página dentro de la isla (`StudentRecord`), y mientras están abiertos el grupo no se dibuja.
- El botón dice ahora «Ver registros de «nombre»», como «Ver ficha de «nombre»» en Estudiantes. Las dos pruebas de navegador que lo buscaban por el nombre exacto se actualizaron.
- Carga, error con «Reintentar» y vacío usan los estados del rediseño.
- Se retiran `ClassroomRoster`, su hoja `classroom-secondary.module.css`, `ResourceNotice` y la referencia `roster` de la navegación del aula, que ya no se usaban.
- Las pruebas de la lista anterior (`classroom-people-wall-exact`, `classroom-sections-redesign`, `p8-progress-client`) comprueban ahora las mismas reglas sobre la pieza nueva. `p5-integration` mide el Historial a 320, 375 y 1280 px con las clases nuevas.

### Verificación (TASK-027)

- `rediseno-aulas-grupo` (nueva): 3 de 3. Comprueba la pieza, su lugar fuera de la isla, el retiro de la lista anterior y la capa de la hoja.
- `classroom-people-wall-exact`, `classroom-sections-redesign` y `p8-progress-client`: en verde sobre la pieza nueva.
- Suite rápida: 3566 pasan y 0 fallan. `lint:boundaries` (con la línea base achicada), `tsc` del web y `docs:check` en verde.
- Navegador con base propia sobre 6254591, todo en verde: `p5-integration` (Historial a 320, 375 y 1280 px, sin desborde), `p8-progress-integration`, `brujula-responsive-browser`, `p9-home-integration`, `student-summary-scroll` y `rediseno-aulas-cabecera-browser`.
- Captura del Historial a 375 px: la acción baja debajo del texto y el nombre no se parte.

## Parte 5k · Progreso (AU-6 y AU-14)

### Qué se hizo (TASK-028, parte 5k)

- Progreso del docente y «Mi progreso» del estudiante se dibujan fuera de la isla, con la hoja nueva `progreso.css` en la capa `.fmr`. El progreso de la ficha, que ya estaba fuera de la isla, toma la misma hoja.
- Se usó la misma técnica que en el asistente (5h). `Progress`, `TemasDelEstudiante` y `SharedStudyGroupPanel` suman clases `fmr-prog-*` junto a las anteriores, que siguen leyendo las pruebas, y los botones usan `claseBoton`. No cambia la lógica ni los textos.
- El error con «Reintentar progreso» y «Historial académico conservado.» dejan el aviso anterior (`Notice`) por los avisos del rediseño, con el mismo rol (`alert` y `status`).
- La pestaña queda montada y oculta mientras hay un registro abierto, como cuando estaba dentro de la isla, para no volver a pedir el progreso al cerrarlo.
- `classroom-progress-exact` buscaba los paneles por su clase exacta. Ahora busca la clase dentro de la lista.
- En la isla queda sólo Actividades, que corresponde al corte 7, junto con lo que se abre desde ahí: el lector y la subida desde el plan, y los registros y diálogos del aula.

### Verificación (TASK-028)

- `rediseno-aulas-progreso` (nueva): 3 de 3. Comprueba Progreso fuera de la isla, montado y oculto con un registro abierto, Actividades todavía en la isla, las clases nuevas y la capa de la hoja.
- `classroom-progress-exact`, `p8-progress`, `p8-progress-client`, `parity-progress-fidelity`, `classroom-progress-data`, `platform-glass` y `rediseno-aulas-mi-progreso`: en verde.
- Suite rápida sobre c11e2a9: 3569 pasan y 0 fallan. `lint:boundaries` (con la línea base achicada), `tsc` del web y `docs:check` en verde.
- Navegador con base propia sobre c11e2a9, todo en verde: `p8-progress-integration`, `brujula-responsive-browser`, `p9-membership-journey-integration`, `p9-teaching-remainder-integration`, `student-summary-scroll`, `rediseno-aulas-cabecera-browser` y `p5-integration`.
- Capturas de `p8-progress-integration`: Progreso del docente a 1280 px y «Mi progreso» a 375 px. Mostraron los denominadores («/ 10», «/ 1») en otra línea y el encabezado de «Tus devoluciones» partido en columnas a 375 px.
  - ee6c71f los corrige, sólo en la hoja.
  - `p8-progress-integration` volvió a pasar sobre ee6c71f, y la captura nueva ya no tiene esos defectos.

## Primer paso pendiente

El 2026-12-09 el usuario pidió seguir el corte 5 hasta terminarlo («avanzá, tratá de terminar todo el corte 5»), con las mismas reglas de AGENTS.md: un pull request por parte, apilado sobre el anterior; sin push a main, merge ni despliegue; sin leer `.env` ni usar proveedores reales.

**Estado.** Las partes 5a a 5k están en pull requests apilados contra main, cada una sobre la anterior. La última rama es `claude/rediseno-aulas-progreso` (5k). Ninguna está integrada.

**Lo que queda del corte 5, fuera de esta autorización:**

- **Actividades sigue en la isla del tema anterior.** También lo que se abre desde ahí: el lector y la subida desde el plan, y los registros y diálogos del aula. La lista y el detalle son del corte 7 (Actividades) del mapa, que necesita su propia autorización.
- **Retirar `ClassroomWorkspace`, la isla y las hojas del aula anterior** se puede recién cuando Actividades tenga su diseño. `ClassroomsApp` ya no tiene el menú ni la colección anteriores (5i).
- **Para decidir:** los umbrales de «Para reforzar» (menos de 6) y «Lo que mejor te sale» (8 o más). Están fijados en TASK-021 y quedaron señalados para decidir en el pull request #78.
- **Falta cobertura:** ninguna prueba de navegador recorre «Pedir lectura» de punta a punta.

**Primer paso:** revisar e integrar la cadena de pull requests en orden. Después, pedir la autorización del corte 7.

AU-1 (corrección con IA) no entra en el corte 5.

**Entorno.** En un contenedor que corre como root, las pruebas que levantan un PostgreSQL nativo (`initdb`) necesitan envoltorios que corran como el usuario `postgres`, indicados con `FOXMIND_TEST_POSTGRES_BIN` (ver «Verificación (TASK-014)»). En un contenedor nuevo, el navegador necesita la base de ClamAV actualizada y la revisión de Chromium que pide Playwright: ver «Verificación (TASK-013)».
