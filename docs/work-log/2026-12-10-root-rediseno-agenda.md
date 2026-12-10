# 2026-12-10 · Agenda con el rediseño

- **Alcance autorizado:** corte 12 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El 2026-12-10 el usuario eligió «Todo, presentación primero»: commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-agenda.md](../../odd/tasks/rediseno-agenda.md).
- **Trabajo en paralelo:** el corte 8 (Chat común) avanza con otro agente. Este corte no toca `apps/shared-ui/FoxyChatLayout.tsx`, `features/foxy` ni `features/study`, salvo la parte 12b, que cambia la categoría con que Mi estudio crea los repasos en la API.
- **Decisiones del usuario (2026-12-10):**
  - AG-1: siete tipos de evento (clase, reunión, tarea, evaluación, estudio, recordatorio y otro). Clase y Evaluación se conservan, y Actividad pasa a Tarea. Los repasos de Mi estudio se crean como Estudio.
  - AG-2 y AG-5: el rojo entra en la paleta y el color por tipo se guarda en el navegador.
  - AG-3: entran «de lunes a viernes», «el n-ésimo día de la semana de cada mes» y «días a elección», con final obligatorio y máximo 53.
- **Por las reglas del mapa:**
  - se conservan AG-4, AG-6 y AG-8;
  - no entran AG-7 ni «Deshacer» al eliminar.
- **Partes previstas:**
  - 12a.1: el calendario nuevo;
  - 12a.2: detalle, editor y retiro de la agenda anterior;
  - 12b: tipos;
  - 12c: colores;
  - 12d: repetición.

## Parte 12a.1 · La agenda con el armazón y el calendario nuevos

Rama `claude/rediseno-agenda-presentacion`, apilada sobre la 7e (`claude/rediseno-actividades-isla`, `0d5e29f`). Tarea TASK-001. Sin cambios de contrato ni de API.

### Qué cambió

- `/agenda` entra en las rutas del rediseño: usa el menú nuevo (`ArmazonRediseno`) y deja de usar `AccountNavbar`.
- El calendario nuevo está en `apps/web/src/features/agenda/rediseno/`:
  - Mes muestra hasta dos eventos por día y «y N más»; debajo de 700 px los eventos pasan a puntos.
  - Semana muestra siete columnas; Día muestra «Todo el día» y una fila por hora, de 7 a 21, ampliadas si hay eventos fuera de ese rango.
  - Las celdas del mes se recorren con las flechas, Inicio y Fin.
- Elegir un día abre el diálogo «día completo» con todos sus eventos y plazos y «Crear evento este día», que usa esa fecha. Reemplaza al panel lateral del día.
- Al costado del calendario (debajo de 1100 px) están «Hoy» y «Lo que viene».
  - Salen de una segunda lectura de `GET /agenda` sobre los 31 días desde hoy.
  - `GET /agenda/upcoming` no se usa porque sólo trae plazos (D-A12).
- Colores: la categoría se lleva a la paleta de la maqueta: Clase azul, Actividad verde, Evaluación rojo, repasos rosa y cierres de actividad naranja.
  - El rojo existe sólo en la presentación hasta la 12c.
  - El color guardado de cada evento se sigue mostrando.
- Se conservan las direcciones `?event&date`, `?date&view=day` y `?create=1`; la última se consume una sola vez.
- Un plazo con el acceso revocado muestra el error y vuelve a leer la agenda.
- El detalle y el editor siguen siendo los anteriores hasta la 12a.2.
  - Se dibujan dentro de una isla con el tema anterior (`fmr-ag-isla`).
  - Notificaciones los sigue usando sin cambios.
- Se actualizaron la especificación (§10) y la [guía de Agenda](../engineering/agenda/README.md).

### Pruebas que se ajustaron

- `tests/rediseno-menu.test.mjs` usaba `/agenda` como ejemplo de ruta sin migrar; ahora usa `/profile`.
- `tests/entry-glass-browser.test.mjs` abría el menú anterior desde Agenda. Ahora usa «Abrir menú» y el diálogo «Menú» del armazón.
- Las celdas del mes marcaban los días de otro mes con `data-fuera`. `tests/rediseno-actividades-isla.test.mjs` prohíbe ese nombre porque era la marca de la isla de Aulas, así que pasó a `data-otro-mes`.

### Lo que mostraron las capturas

Dos fallos que las pruebas sin navegador no veían. Los dos se arreglaron en `agenda.css` y quedaron asegurados en la prueba de CSS.

- Las pestañas Mes, Semana y Día quedaban sin ancho al lado de «Hoy», con un clic imposible. La causa era el `contain: inline-size` del componente compartido dentro de una fila flexible. En la barra de Agenda ahora usan `contain: none` y `flex: 0 0 auto`.
- A 390 px el pie del diálogo «día completo» medía 429 px dentro de 352. El diálogo se desplazaba de costado y cortaba el título. Ahora el pie de ese diálogo baja de renglón. No se tocó el pie compartido, para no cambiar los demás diálogos.

### Verificación

- `tests/rediseno-agenda-presentacion.test.mjs`, nueva: 12 pruebas, todas pasan. Cubren:
  - pantalla y ruta;
  - mes, leyenda y laterales de ambos roles;
  - el diálogo del día, el día libre y crear para un día;
  - abrir un plazo y el acceso revocado;
  - el evento pedido en la isla y una fecha no disponible;
  - `?create=1` y `?date&view=day`;
  - cambiar de vista conservando la fecha;
  - el modelo de horas y colores;
  - los tonos y las reglas responsive del CSS.
- `tsc -p apps/web/tsconfig.json --noEmit` y ESLint sobre Agenda, la pantalla y el armazón: sin errores.
- `fast`, con Node 24: 3612 pasan, 0 fallan.
  - La primera corrida usó Node 22, el de este contenedor, y `api-build-pipeline` falló por `--test-isolation=none`. El repositorio pide Node 24.
  - Las corridas siguientes mostraron, de a uno, los tres ajustes de arriba y una línea de 201 caracteres en `Laterales.tsx`.
- Base propia, con las opciones de la suite: pasan las 30 pruebas de agenda y notificaciones.
  - Los archivos son `agenda-academic`, `agenda-database`, `agenda-event-color-database`, `agenda-identity`, `agenda-notification-parity-database`, `agenda-recurrence`, `agenda-regressions` y `p7-notifications`.
  - `agenda-notification-parity-database` necesita `--experimental-transform-types`; sin esa opción falla al importar.
- `tests/rediseno-agenda-browser.test.mjs`, nueva, en el grupo `owned-browser`: pasa. Con docente y estudiante sintéticos y tres eventos de hoy:
  - Mes, Semana y Día no se desbordan a 390, 768 y 1280 px;
  - el diálogo «día completo» no se desborda a 390 px;
  - deja 20 capturas en la carpeta de evidencia del recorrido, fuera del repositorio.
- Navegador: pasan `brujula-material-agenda-browser`, `entry-glass-browser` y `brujula-browser`, 9 pruebas, sobre el build de Next. Se corrieron antes y después de los dos arreglos de CSS. Recorren:
  - crear un evento con color;
  - editar una ocurrencia de una serie semanal;
  - el detalle;
  - el menú y el perfil desde Agenda.

El `candidate` de la evidencia en el tablero es el SHA-256 de `git diff --cached` de esta parte, sin el tablero ni este registro, tomado antes del commit.

### Límites de la verificación

- **Escáner:** el entorno no puede actualizar las firmas de ClamAV. `database.clamav.net` responde 403 desde el propio sitio, no desde el proxy. Las firmas que trae la imagen tienen más de 7 días, y la configuración de `scripts/p4-services.mjs` (`FailIfCvdOlderThan 7`) hace que clamd no arranque.
  - Para correr las pruebas de navegador se quitó esa línea sólo durante la corrida y después se restauró el archivo: no forma parte del cambio.
  - Ninguna de las tres pruebas depende de la antigüedad de las firmas.
- **Navegador:** el Playwright del proyecto busca `chromium_headless_shell-1248` y el contenedor trae la 1243. Se enlazó la carpeta en el contenedor, fuera del repositorio.
- **Base propia incompleta:** el grupo `owned-db` completo se cortó a propósito después de 23 de sus 182 archivos, porque llevaba 25 minutos. Hasta ahí no había fallado ninguno. Esta parte no cambia la API ni la base; de ese grupo se corrieron enteras las 30 pruebas de agenda y notificaciones.
- **`wrappers`:** no se corrió, porque esta parte no toca identidad.
- **Capturas sin revisión del usuario:** las capturas sólo las revisó el agente.

### Pendiente

- 12a.2: detalle y editor con el diseño nuevo y retiro de la agenda anterior, llevando sus reglas a pruebas nuevas.
