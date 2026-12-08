# 2026-12-07 · Inicio con el rediseño

- **Alcance autorizado:** corte 4 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, corte 4» el 2026-12-07. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Un explorador de sólo lectura relevó los datos de Mi estudio para el módulo nuevo; su informe se usa en la parte 4b.
- **Tablero:** [odd/tasks/rediseno-inicio.md](../../odd/tasks/rediseno-inicio.md).
- **Decisiones del usuario (2026-12-07):**
  - IN-2: se muestra «Devoluciones nuevas» en Inicio del estudiante y se actualiza la especificación.
  - IN-3: «Seguí donde dejaste» entra en este corte, con un módulo `study` nuevo en `/home`.
  - La tarjeta del pendiente no muestra la cantidad de archivos del borrador.
  - «Seguí donde dejaste» dice cuántas preguntas practicó, sin aciertos (D2: «nunca como nota»), y propone el tema de la sugerencia de Foxy (D2), el mismo que se ve dentro de la carpeta.
- **Por las reglas del mapa, sin volver a preguntar:** semáforo de tres niveles (IN-1), selector que confirma el aula (IN-4), orden de Entregas y Consultas, muestra de aulas con enlace al catálogo y mini agenda compartida por los dos roles.
- **Partes:** 4a Inicio como pantalla propia con el menú nuevo; 4b módulo de estudio en `/home`, sin pantalla; 4c Inicio docente; 4d Inicio estudiante y retiro de lo que quede sin uso.

## Parte 4a · Inicio como pantalla propia

Rama `claude/rediseno-inicio-pantalla`, apilada sobre la 3c. Tarea TASK-001.

### Qué se hizo

- `apps/web/src/screens/home-screen.tsx`: Inicio deja de pasar por `ClassroomsScreen` y `ClassroomsApp`. Arma la sesión, los clientes (aulas, agenda, Inicio y acompañamiento) y el menú nuevo (`ArmazonRediseno`). El contenido es el Inicio vigente, dentro del tema anterior (`#foxmind-product.fm3d-theme` y las clases de la colección), hasta las partes de cada rol.
- Lo que antes resolvía la colección en el lugar ahora navega:
  - crear aula hace el `POST /drafts` desde Inicio y lleva a Mis aulas con ese borrador abierto;
  - unirse con código lleva a Mis aulas con el ingreso abierto;
  - ver actividades lleva al aula con la pestaña de actividades;
  - los destinos de `/home` usan `classroomHomeHref`, como antes; responder una actividad concede la respuesta antes de navegar; un evento privado lleva a Agenda.
- `apps/web/src/application/navigation/pedido-coleccion.ts`: el pedido viaja en memoria, atado a la cuenta y al destino, y Mis aulas lo usa sólo para su primer dibujo (`requestedIntent`). No se agregó ningún parámetro a la dirección: recargar Mis aulas no crea otro borrador y la lista de destinos seguros no cambia.
- `useClassroomEnrollment` acepta abrir el ingreso desde el comienzo.
- `/inicio` pasa a `MIGRADAS`. `home-screen.tsx` deja de ser el puente a la colección y pasa a ser la pantalla de Inicio, con el nombre que exige `tests/academic-features.test.mjs`.
- La rama `home` de `ClassroomsApp` queda sin ruta. Cinco pruebas la montan directamente; se reescriben y se retira en la parte 4d.
- Pruebas: `tests/rediseno-inicio.test.mjs` (8), registrada en el inventario y en la ruta `fast`.

- **Borde de los controles (decisión del usuario: corregirlo en esta parte).** Con Docker arriba, `entry-glass-browser` mostró que el borde del campo de correo del corte 2 tenía 1,87:1 sobre blanco. `--fmr-linea-fuerte` pasa de `#CDBBA5` (el de la maqueta) a `#8F7A62`: 4,10 sobre blanco, 3,81 sobre crema, 3,51 sobre hundido y 3,21 sobre hundido 2. `tests/rediseno-foundation.test.mjs` lo exige; falló antes del cambio. El error queda en la tabla de errores de la maqueta del mapa.
- Pruebas de navegador adaptadas al menú nuevo en `/inicio`, sin quitar comprobaciones:
  - `tests/entry-glass-browser-helpers.mjs` reconoce los dos menús mientras conviven: la barra lateral, el diálogo «Menú» del celular y el enlace a Mi perfil;
  - `p9-home-integration` y `p9-home-recovery-integration` llegan a Notificaciones por el ítem del menú y abren el diálogo «Menú» en el celular;
  - `brujula-browser` busca en la paleta (un combobox) el destino «Mi perfil», que reemplaza a «Configuración» entre los destinos;
  - `entry-glass-browser` mide también la barra del rediseño;
  - `rediseno-access` cuenta `/notificaciones` e `/inicio` entre las rutas migradas.
- La galería espera a que el aviso del saldo se mude adentro del menú del celular antes de contarlo: con la máquina cargada fallaba de a ratos.

### Verificación

- `tests/rediseno-inicio.test.mjs`: 0 de 8 antes de implementar; 8 de 8 después.
- Pruebas del rediseño y de marca: 81 de 81. Galería en navegador: 123 de 123.
- Suite rápida: 3514 pasan, 0 fallan.
- ESLint con `react-hooks` sobre lo tocado, límites de arquitectura y de propiedad, tipos de los archivos tocados y `docs:check`: sin observaciones.
- Grupo `owned-browser` completo, archivo por archivo, con API, base y correo propios y proveedores sintéticos: 44 de 46 en la primera corrida. Pasan, entre otras, `login-inicio-integration`, `p9-home-integration`, `p9-home-recovery-integration`, `brujula-browser`, `p6-mobile-navigation` y `p7-notifications-integration`. Con esto queda verificado también el menú de la 3c en `/notificaciones`, que no se había podido correr.
- Las dos que fallaron se volvieron a correr:
  - `entry-glass-browser` pasa 7 de 7 con el borde corregido;
  - `p9-service-recovery-integration` falla igual sobre `main` (`e93df133`), con el mismo tiempo agotado esperando `/auth/csrf` mientras la base está pausada. No viene de este corte; queda anotada abajo.

### Fallos y omisiones

- `p9-service-recovery-integration` falla en esta máquina también sobre `main`. Pausa la base mientras se responde un cuestionario dentro del aula, que usa el menú anterior y este corte no toca. No se investigó la causa.
- No se recorrió `/inicio` a mano en la app real: `local:up` usa Gemini real. Las pruebas de navegador con sesión real cubren el recorrido.
- Sólo Chromium, sin lector de pantalla.

### Límites

Implementado y verificado localmente; no integrado ni desplegado.

## Primer paso pendiente

Parte 4b: módulo de estudio en `/home`, con las decisiones ya tomadas (cuántas preguntas sin aciertos; tema de la sugerencia D2).

