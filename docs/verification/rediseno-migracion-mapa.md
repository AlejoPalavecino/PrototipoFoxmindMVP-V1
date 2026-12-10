# Mapa de migración del rediseño: de la maqueta a la aplicación

- **Fecha y candidato:** 2026-12-07, sobre `e93df133` (`main` igual a `origin/main`), rama local `claude/rediseno-migracion-mapa`.
- **Qué es:** el primer entregable del pedido de migración. Compara la maqueta aprobada (`design/foxmind-rediseno/`) con la aplicación real y propone en qué orden migrar. **No cambia código de producto.**
- **Estado:** aprobado por el usuario el 2026-12-07. La aprobación cubre el mapa, no las decisiones de la parte 4 ni la ejecución: cada corte necesita su autorización explícita (`AGENTS.md`, entrada del 2026-12-07).
- **Registro:** [docs/work-log/2026-12-07-root-rediseno-migracion-mapa.md](../work-log/2026-12-07-root-rediseno-migracion-mapa.md).

## Decisiones tomadas el 2026-12-07

El usuario respondió estas decisiones después de aprobar el mapa. Prevalecen sobre las recomendaciones de la [parte 4](#4-decisiones-abiertas), que se conserva como se relevó.

| Decisión | Respuesta |
| --- | --- |
| Las 26 contradicciones de la parte 4.1 | **Se conservan las reglas vigentes** y se ajusta el diseño. Las marcadas «Decidir» (AT-5, FX-7, FX-2, IN-2, AU-3) se preguntan cuando llegue su corte |
| CI-5 · Convivencia | **Pantalla por pantalla.** Cada corte migra su pantalla con el armazón nuevo y abre su pull request |
| AU-1 · Corrección con IA | **A pedido, en un corte propio.** Recién ahí se quita el interruptor del aula. La respuesta autoriza reescribir `odd/tasks/grading-ai-issue-2.md` en ese corte, sin retirarlo ni renombrarlo |
| AR-7 · Tope diario de IA | **Se quita el tope diario por persona;** queda el mensual. Va en un corte propio (el 15). El tope global diario sigue sin decidir |
| CI-1 · Tipografía de títulos | **Bricolage Grotesque** |
| CI-2 · Variables de marca | **Las de la maqueta,** en una capa nueva única. La guía de diseño y `tests/brand-foundation.test.mjs` se actualizan en el corte que las cambie |
| Publicación del mapa | Commit, push de la rama y pull request contra `main`, sin merge |
| Corte 1 · Cimientos | **Autorizado,** con pull request por parte. No cambia ninguna pantalla existente |
| AR-1 a AR-4 · Armazón (corte 3) | **Sin Ayuda** en el menú nuevo; **todas las aulas** en «Tus aulas», con desplazamiento; **Notificaciones como ítem** con contador; se estrena en Notificaciones. El quiebre sigue en 1000 px, como la especificación |
| AR-5 y AR-6 (corte 3, por las reglas de arriba) | La búsqueda usa la consulta vigente: sumar estudiantes y carpetas cambia el contrato y va aparte. El aviso del 80 % se recuerda en el navegador |
| IN-2, IN-3 y borrador (corte 4) | **Se muestra «Devoluciones nuevas»** en Inicio del estudiante y se actualiza la especificación; **«Seguí donde dejaste» entra en el corte 4** con un módulo `study` nuevo en `/home`, sólo estudiante y sin IA, en su propia parte; la tarjeta del pendiente **no muestra la cantidad de archivos** del borrador. «Seguí donde dejaste» dice **cuántas preguntas practicó, sin aciertos** (D2), y propone **el tema de la sugerencia de Foxy** (D2). IN-1, IN-4 y el orden de Entregas y Consultas se conservan |
| Corte 5 · Aulas (2026-12-08) | **AU-3:** se conservan las reglas del asistente. **Entran:** AU-7 (fijar: sólo docente, una por aula), AU-5 (relacionar materiales **y actividades**), AU-10 («Pedir lectura» sólo a pedido; se apaga la automática) y AU-14 (para reforzar, sólo de correcciones publicadas). **AU-2, AU-4, AU-6, AU-8, AU-9, AU-12, AU-13 y AU-16:** las recomendaciones de la parte 4.3. **AU-15:** se retira `/files`, sin tocar el endpoint ni los datos. AU-1 sigue en su corte propio |
| Corte 8 · Chat común (2026-12-10) | **FX-7:** la barra queda con Herramientas, Historial y Nueva conversación; Creaciones pasa al Historial y Fuentes, al redactor. **Saldo:** el redactor muestra el saldo usado y, sin saldo, avisa antes de enviar. FX-5 se conserva: sólo etapas reales |
| Corte 9 · Foxy docente (2026-12-10) | **FX-2:** «Crear una actividad» lleva a Actividades del aula elegida. **Entran:** FX-1, FX-3, FX-8 y FX-9. **Recomendaciones:** FX-10, FX-11 (`/foxy-ai/<id>`), FX-12 y el extracto en las fuentes. Se conservan FX-4, FX-5 y FX-6 |
| Corte 10 · Documentos (2026-12-10) | **DO-1:** pdf-lib en el navegador, con vista previa del mismo PDF, «Imprimir» y «Descargar PDF». **DO-2:** color de la materia, como D7. **DO-8:** plan de clase y rúbrica pasan a la hoja nueva; entran el plan de repaso y la práctica y los ejercicios de Mi estudio; el quiz docente no se descarga. **DO-3, DO-4, DO-7, DO-9 y DO-10:** las recomendaciones de la parte 4.3. Se conservan DO-5 y DO-6 |
| Corte 11 · Mi estudio (2026-12-10) | **ES-11:** vista previa de sólo lectura del plan del aula; la carpeta se crea al confirmar. **ES-9:** campo nuevo en `GENERATE`. **ES-10:** entran «Guardar como apunte» (`SAVE_TURN_AS_NOTE`), «Deshacer» al descartar y el análisis del programa en segundo plano. **Contratos:** `progressShared`, `subject`/`bannerKey`/`topicCount` en las aulas del listado, `createdAt` en turnos y creaciones, `locator`/`quote` en las fuentes. Se conservan ES-1 a ES-8 |

Siguen abiertas todas las demás decisiones de las partes 4.2 y 4.3.

## Cómo leer este mapa

El mapa tiene cinco partes: [pantallas](#1-pantallas), [contratos](#2-contratos-frontend-y-backend), [código a retirar](#3-código-a-retirar), [decisiones abiertas](#4-decisiones-abiertas) y [propuesta de cortes](#5-propuesta-de-cortes).

Cada tabla resume. El detalle campo por campo, con archivo y línea, está en siete anexos, uno por dominio:

| Anexo | Dominio |
| --- | --- |
| [A](rediseno-migracion-mapa/anexo-a-acceso-armazon-inicio.md) | Acceso, armazón (menú, buscador, saldo de IA) e Inicio |
| [B](rediseno-migracion-mapa/anexo-b-aulas.md) | Mis aulas, interior del aula y asistente de creación |
| [C](rediseno-migracion-mapa/anexo-c-actividades.md) | Actividades: crear, ver entregas, corregir y resolver |
| [D](rediseno-migracion-mapa/anexo-d-foxy-chat.md) | Foxy AI docente y el chat común |
| [E](rediseno-migracion-mapa/anexo-e-mi-estudio.md) | Mi estudio |
| [F](rediseno-migracion-mapa/anexo-f-documentos-esquemas.md) | Documentos en PDF y esquemas |
| [G](rediseno-migracion-mapa/anexo-g-agenda-avisos-perfil-transversal.md) | Agenda, notificaciones, perfil e inventario transversal (pruebas, mapa documental, imágenes, estilos) |

**Cómo se obtuvo la evidencia.** Siete relevadores de sólo lectura cruzaron cada módulo de la maqueta con páginas, pantallas, proxies, módulos de la API y contratos. Marcaron cada fila como **[leído]** (abrieron el código) o **[inferido]** (por nombre o búsqueda). El coordinador repitió las búsquedas de las que depende un retiro; esas filas dicen **«verificado»** en la [parte 3](#3-código-a-retirar). Todas las búsquedas excluyeron `.claude/worktrees`, `node_modules`, `.next` y `.test-artifacts`.

**Qué no se hizo.** No se levantó la aplicación ni se corrió ninguna suite: el mapa no cambia código. Los tamaños son estimaciones. Las filas [inferido] de los anexos no están verificadas.

## Lo que el relevamiento corrige del pedido

El pedido aclaraba que el emparejamiento era por nombre de archivo. Al abrir cada pantalla, cambian estas premisas:

| Premisa del pedido | Lo que hay en el código |
| --- | --- |
| La maqueta no tiene recuperar contraseña, búsqueda ni borrado de cuenta | Los tiene con otra forma: diálogo «Recuperar tu contraseña», paleta Ctrl+K y «Eliminar mi cuenta» en el perfil (anexo A §0). Lo que no dibuja es **fijar la contraseña nueva** ni **cancelar el borrado** |
| `/recover-password`, `/verify-email` y `/cancel-account-deletion` podrían retirarse | Son **destinos de enlaces de correo** (`apps/api/src/modules/identity/mail-delivery/infrastructure/mail/templates.ts`). No pueden desaparecer sin cambiar el flujo de correo |
| `/settings` tiene zona horaria | No. Tiene contraseña, sesión y borrado de cuenta. La zona vive por evento y por aula (anexo G §1.3) |
| Inicio es una pantalla propia | Vive **dentro** de la colección de aulas: `/inicio` monta `ClassroomsApp` con otra presentación (anexo A §1.6). Hay que separarlo |
| El menú es una sola pieza | Está montado **dos veces** con listas de enlaces duplicadas: `account-navbar.tsx` y `ClassroomsApp.tsx:202-227` |
| El asistente de aula pasa a 4 pasos | Ya tiene 4 pasos. Lo que cambia son reglas: archivo obligatorio, año, zona horaria y aceptación explícita del análisis (anexo B §1.3) |
| Los seis tipos de esquema son nuevos | Ya existen en `src/core/domain/foxy/visual.ts`, con explicación, ejemplo, fuente y relaciones por nodo. Falta la interacción por tipo (anexo F) |
| «Descargar PDF» hay que crearlo | Ya se genera en el navegador con tres generadores distintos. Falta la vista previa, imprimir y unificar el formato de hoja (anexo F) |
| La agenda no tiene tipo, color ni repetición | Tiene 3 categorías, 7 colores y repetición diaria, semanal y mensual con final obligatorio. La maqueta pide más (anexo G §3.1) |
| Las ocho herramientas de Mi estudio son nuevas | Coinciden una a una con `study-tool-catalog.ts`. Mi estudio es sobre todo migración de presentación (anexo E §0) |
| El código de aula tiene seis dígitos | Tiene 8 caracteres sin la letra U (`src/core/domain/classrooms/access-code.ts`). La especificación §3 está desactualizada y la maqueta incluye la U |

## Errores encontrados en la maqueta

La maqueta no se tocó. Estos puntos son errores de texto o contradicciones internas, distintos de las decisiones de producto de la [parte 4](#4-decisiones-abiertas):

| Dónde | Qué dice | Qué debería decir, y por qué |
| --- | --- | --- |
| `js/acceso.js:54` | El enlace de recuperación «vence en 30 minutos» | 15 minutos (`session-policy.ts:7`) |
| `js/acceso.js:23` | Contraseña de «12 caracteres o más» | 16 a 128 (especificación `:13`) |
| `js/asistente.js:24` | Compartir el estudio viene **activado** | Apagado por defecto (D5 de la propuesta aprobada, `:253`) |
| `js/estudio.js:162` contra `js/asistente.js:72` | Ofrece compartir «Mis conversaciones con Foxy», y en otro lado las declara privadas | Los chats no se comparten nunca (propuesta `:244-248`) |
| `js/estudio.js:161-167` | El diálogo de compartir no pide «Tengo 13 años o más» | La API lo exige (D5.2a) |
| `js/varios.js:154` | «Si volvés a entrar, la cuenta se conserva» | El borrado sólo se cancela con el enlace del correo |
| `js/varios.js:91-93` contra REQ-014 | Permite repetir «sin fecha de fin» | El propio tablero de la maqueta dice «con fecha de fin», igual que la especificación `:151` |
| `js/aula.js:200-221` | Análisis de escritura figura como «pronto» | La capacidad ya existe (`POST …/support/writing`) |
| `README.md:83` contra `js/estudio.js:76` | El README y el código se contradicen sobre si Practicar tiene hoja en papel | Hay que elegir una |
| `js/asistente.js` (alfabeto del código) | Incluye la letra U | El dominio la excluye |
| `css/base.css:36` (`--linea-fuerte: #CDBBA5`) | Borde de campos, casillas, desplegables y tarjetas con 1,87:1 sobre blanco | Un borde de control necesita 3:1 (WCAG 1.4.11). La aplicación usa `#8F7A62` desde el corte 4a; lo detectó `entry-glass-browser` |

## 1. Pantallas

Convenciones: «Web» es `apps/web/`. «Sin uso» lista lo que quedaría huérfano **si** se migra tal como muestra la maqueta; la certeza y el corte que lo retira están en la [parte 3](#3-código-a-retirar).

### 1.1 Acceso y armazón

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/acceso` | `/sign-in` y `/` → `identity-screen.tsx` (`AccountScreen view="sign-in"`) | Columna de marca a la izquierda, mostrar/ocultar contraseña, recuperación como diálogo, cambio a registro sólo debajo. Hoy existe «Ya tenés una sesión abierta», la cuenta regresiva por `Retry-After` y la continuación `?next=`: se conservan | Diseño de entrada actual (`identity-screen.tsx:188-208`), guía Foxy con globo |
| Diálogo «Recuperar tu contraseña» | `/forgot-password` | Pasa de página a diálogo. Conviene dejar la ruta como redirección: la citan pruebas y documentos | `ForgotPasswordForm` como página |
| `#/registro` | `/register` → `register-steps.tsx` (tres paradas) | Una sola pantalla. Nombre en un campo, reglas de contraseña en vivo, casilla de 13 años, términos: ver decisiones AC-1 a AC-6 | `RegisterSteps` y su sendero |
| `#/verificar` | `/verify-email` | La maqueta usa un código de 6 dígitos; el producto, un enlace de un uso. Decisión AC-2 | `VerificationGuidance` (según AC-2) |
| `#/bienvenida` | **No existe.** Tras verificar se ve «Tu correo está verificado» + «Ir a Inicio» | Pantalla nueva sin contrato nuevo | — |
| (no está) Fijar contraseña nueva | `/recover-password` | **No se retira.** Hay que diseñarla con el armazón de acceso nuevo | — |
| (no está) Cancelar el borrado | `/cancel-account-deletion` | **No se retira.** Ídem | — |
| Armazón: menú, «Tus aulas», cuenta | `apps/shared-ui/AppNavbar.tsx`, montado dos veces | Un único armazón. Notificaciones pasa de panel a ítem; se listan todas las aulas (hoy 3); desaparece Ayuda; quiebre a 860 px (hoy 1000). Decisiones AR-1 a AR-4 | `AppNavbar`, `NavbarParts` (`ShellLinks`, `ShellAccount`, `NavbarDrawer`, `ShellHelp`), enlaces duplicados de `ClassroomsApp.tsx:202-227` |
| Paleta Ctrl+K | `NavigationSearch.tsx` + `GET /classrooms/search` | Misma consulta, otra presentación. La maqueta suma Estudiantes y Carpetas y quita destinos de navegación (AR-5) | `NavigationSearch`/`SearchDialog` en su forma actual |
| Saldo de IA (pie del menú y panel) | `ai-quota-indicator.tsx` | Pasa de «% disponible» y dólares a «% usado», con aviso al 80 % y ventana al 100 %. El contrato alcanza (AR-6, AR-7) | Vista en dólares del indicador |
| `#/guia`, barra de la maqueta, «Como docente / Como estudiante», «Completar con datos de ejemplo» | — | **No se migran:** son herramientas de la maqueta | — |

### 1.2 Inicio

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/inicio` docente | `/inicio` → `ClassroomsApp` → `features/home/dashboard/Home.tsx` | Banda de bienvenida con datos, semáforo en una barra, «Por acompañar» con pestañas, «Hoy» con tira semanal, todas las aulas. La maqueta no dibuja carga ni error: se conservan los actuales | `HomeGreeting`, `HomeClassCards`, `TeacherSupportWidget` en su forma actual |
| `#/inicio` estudiante | La misma pantalla, rama estudiante | «Lo que tenés abierto» con progreso, «Devoluciones nuevas», «Seguí donde dejaste», «Lo que viene». Dos bloques no tienen dato hoy (IN-2, IN-3) | `HomePriorities` rama estudiante (se reescribe) |
| Primera vez (ambos roles) | Bloque `participation === 'none'` de `Home.tsx:69-101` | Banda propia y camino de 3 pasos | — |

### 1.3 Aulas

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/aulas` | `/mis-aulas` → `ClassroomsApp` → `ClassroomCollection` | El héroe pasa a mosaico; borradores en la misma página con «guardado ayer» y deshacer; la búsqueda de la colección no aparece (AU-13) | `ClassroomCollectionHero` |
| `#/aula/<id>/<pestaña>[/<sub>]` | `/mis-aulas?aula=<id>`; la pestaña es estado interno | **URL por pestaña.** Hay más de 9 armadores de enlaces, el correo de invitación (`invitations-operations.ts:76`) y 26 pruebas con `mis-aulas?`. Hace falta redirección | Ruteo por `?aula=` de `ClassroomsApp` y `ClassroomWorkspace` |
| Cabecera del aula | `ClassroomHeader.tsx` | Fondo de color con textura; cifras con otro texto; acción del estudiante «Mi carpeta / Estudiar esta aula». No hay color en el contrato (AU-2) | — |
| `…/plan` | `Plan.tsx`, `PlanWorkspace.tsx` | Tarjeta «Tu grupo va por», unidades plegables, «Relacionar» (no existe, AU-5), «Estudiar este tema con Foxy» | — |
| `…/muro` | `Wall.tsx` | Suma «a quién responde», etiqueta «Docente» y «Fijado». No muestra título, tipo, editar ni borrar (AU-7, AU-8) | — |
| `…/biblioteca` | `MaterialCatalog`, `MaterialReader`, `MaterialPublishing` | Panel del material con «También en» y «Retirar con deshacer» (AU-5, AU-12) | — |
| `…/actividades` | Pestaña activities de `ClassroomWorkspace` | La lista se mantiene; el detalle es de Actividades | Filtros `teacherViews` de `Activities.tsx` (si hay rutas) |
| `…/estudiantes` | Pestañas members y progress, separadas | Une plantel y progreso en una tabla. Código e invitaciones se mudan a Ajustes | — |
| `…/estudiantes/<id>` (ficha) | `TeacherSupportDialog` (diálogo) | Pasa a página. «Pedir lectura» y «Escribirle» no existen (AU-10, AU-11) | `TeacherSupportDialog` dentro del aula |
| `…/progreso` (estudiante) | Pestaña «Mi progreso» | «Para reforzar» y «Lo que mejor te sale» no tienen fuente para el estudiante (AU-14) | — |
| `…/ajustes` | `ClassroomSettings.tsx` | Suma código e invitaciones; año editable; **sin interruptor de corrección con IA** (AU-1) y sin selector de portada (AU-9) | El interruptor (sólo el control web) |
| (no están) Progreso e Historial del docente; Compañeros con «Salir del aula» | `ClassroomNavigation.tsx` | **No se retiran.** Decisión AU-6 | — |
| `#/crear/aula[/<borrador>]` | `ClassroomWizard.tsx` dentro de `ClassroomsApp` | Mismos 4 pasos; cambian reglas (AU-3, AU-4), el riel deja saltar adelante, y al publicar se abre el aula con su código | `WizardSuggestions`/`ExtractionEditor` con «Usar unidades revisadas» |
| (no está) Archivos privados | `/files` → `files-screen.tsx` | Página **ya huérfana hoy**: nada de la app enlaza a ella. Decisión AU-15 | — |

### 1.4 Actividades

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/actividad-nueva/<aula>` | Estado interno de `Activities.tsx` dentro de `/mis-aulas?aula=` | Ventana previa «Crear con Foxy / Crear a mano» en vez de un radio dentro del editor. No hay ruta hoy (AT-1) | — |
| `…/foxy` (3 pasos) | `ActivityGeneration.tsx` + `ActivityGenerationForm.tsx` | Otros campos y otro orden; la generación sigue aunque el docente salga (AT-8) | Sub-pasos 1 y 2 del formulario, `GenerationSetup`, panel de historial |
| `…/mano` (2 pasos) | `ActivityAuthoring.tsx` (3 etapas) | Archivo de consigna (la web no lo sube hoy), temas opcionales, objetivo y rúbrica opcionales (AT-5, AT-10) | — |
| Paso «Corrección y entrega» | Pestaña Rúbrica y Revisión del editor | «Cómo se corrige» (con rúbrica, con nota, sin nota) no existe como dato (AT-12) | — |
| `#/actividad/<id>[/entregas]` (docente) | `Activities.tsx` + `AttemptHistory.tsx` | Página propia con Consigna y Entregas; «Retirar» con deshacer (AT-7); «Duplicar en otra aula» no existe | — |
| `#/corregir/<actividad>/<estudiante>` | `GradingEditor.tsx` | Rúbrica por niveles, «Corregir con Foxy» a pedido, publicar en un clic con deshacer (AT-11 a AT-16). La API corrige por intento, no por estudiante | `GradingAiReview` (se reescribe), entrada 0–10 de `brujula-grading-rubric.tsx` |
| `#/actividad/<id>` (estudiante, TP) | `PracticalAttempt.tsx` | «Cambiar la entrega» y «Deshacer» contradicen el bloqueo vigente (AT-17) | `AttemptReceipt` (según AT-17) |
| `…/resolver`, `…/devolucion` (estudiante) | `QuestionnaireAttempt.tsx`, `PublishedResult.tsx` | Resultado inmediato con respuestas correctas, contra la especificación §8 (AT-18). Sólo verdadero o falso (AT-2) | — |

### 1.5 Foxy, documentos y esquemas

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/foxy`, `#/foxy/<id>` | `/foxy-ai?chat=<id>` → `foxy-workspace.tsx` | Resultado en tarjeta ancha dentro del hilo (hoy tarjeta compacta + panel lateral); Creaciones entra al Historial; ventanas con campos propios para plan y rúbrica; «Crear una actividad» sale hacia Actividades; saldo en el redactor | Botón y bandeja «Creaciones» (compartido con Estudio), tarjeta `parity-foxy-creationCard`, modo `inline` de `FoxyToolDialog`, clip de adjuntos en el redactor |
| Panel «Fuentes de Foxy» | «Biblioteca de contexto» + `FoxyScopeDialog` | Un solo lugar para materiales y adjuntos. En contexto general ofrece materiales de todas las aulas, que la API prohíbe (FX-4) | — |
| Vista previa «Así queda el PDF» | **No existe.** Hoy la descarga es directa | Vista previa paginada, imprimir, descargar | — |
| Esquema en la tarjeta, «Ver en grande», «Presentar» | `InteractiveDiagram`, `VisualFocusPage`, `DiagramPresentation` | Interacción por tipo y «Ponete a prueba» por toque. «Presentar» paso a paso es obligatorio por la especificación `:133` (DO-6) | — |
| `#/documentos`, `#/hoja/<id>` | No existen | Parecen herramientas de la maqueta (DO-10) | — |

### 1.6 Mi estudio

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/estudio` | `/carpetas-de-estudio` → `study-folder-collection.tsx` | Secciones en vez de pestañas y filtros; etiqueta «Compartida / Sólo vos»; «Aulas que todavía no estudiás acá». No muestra Archivadas ni búsqueda (ES-7) | Pestañas, filtros y «Seguí donde quedaste» de la colección |
| Asistente de carpeta | `study-folder-wizard.tsx` (4 pasos, mismos rótulos) | Presentación; compartir en el paso 4 (ES-1 a ES-4) | — |
| `#/carpeta/<id>` | `/carpetas-de-estudio/<id>` → `study-workspace.tsx` | La herramienta pasa del dock a una ventana; los temas, del riel fijo a un panel; historial y creaciones se unifican; la práctica se resuelve en ventana y deja el informe en el chat | `study-tool-dock.tsx`, `study-rail.tsx`, `study-creations-panel.tsx`, `study-history-panel.tsx`, `study-folder-options.tsx` |

Recomendación: conservar las rutas `/carpetas-de-estudio[/<id>]`. Las usan la API (`reviews/infrastructure/runtime.ts:47`), los enlaces de Agenda y la navegación.

### 1.7 Agenda, notificaciones y perfil

| Ruta de la maqueta | Equivalente hoy | Qué cambia | Quedaría sin uso |
| --- | --- | --- | --- |
| `#/agenda` | `/agenda` → `features/agenda/calendar/Agenda.tsx` | El panel del día pasa a diálogo «día completo»; laterales «Hoy» y «Lo que viene»; leyenda por tipo y «Cambiar colores»; grilla horaria en la vista Día. Los parámetros `?event&date`, `?create=1` se conservan: otros dominios dependen de ellos | `AgendaLegend`, panel `agenda-month-day-panel` |
| Formulario de evento | `EventForm.tsx` y campos | 7 tipos (hoy 3), 8 colores (hoy 7), tres repeticiones nuevas, «sin fecha de fin» (AG-1 a AG-6). El alcance «Solo este evento / Toda la serie» se conserva: lo exige la especificación | — |
| `#/notificaciones` | `/notificaciones` → `NotificationCenter.tsx` | Fila entera como enlace; sin filtro por tipo, agrupación ni paginación (NO-1); «Deshacer» de marcar todas (NO-2) | Ilustración `.nt-letter` |
| `#/perfil` | `/profile` + `/settings` | Fusión en una pantalla; nombre en un campo; correo editable y foto subida, que la especificación prohíbe (PE-1, PE-2); saldo de IA; avisos por correo (PE-4) | `account-settings.tsx` y la página `/settings` (según PE-3) |

## 2. Contratos frontend y backend

Estados: **SE MANTIENE**, **SE MODIFICA** (qué campo), **SE CREA** (método, ruta, forma, permisos) y **SE ELIMINA** (con evidencia). Cuando el estado depende de una decisión, la última columna la nombra y **no se propone el cambio sin esa decisión**.

Proxies: todos viven en `apps/web/pages/api/v1/` (`[...path].ts` para identidad, y carpetas `agenda`, `ai-quota`, `chat-attachments`, `classrooms`, `files`, `foxy-ai`, `home`, `study-folders`). El inventario completo de endpoints por dominio, con registro en la API, contrato, consumidores y pruebas, está en la §2 de cada anexo.

### 2.1 Resumen

| Dominio | Se mantienen | Se modifican | Se crean | Se eliminan |
| --- | --- | --- | --- | --- |
| Acceso, armazón, Inicio | Casi todo: sesión, registro, recuperación, búsqueda, saldo, `/home` | Hasta 4, todos sujetos a decisión | Hasta 3, todos sujetos a decisión | 0 |
| Aulas | Colección, ingreso, plan, biblioteca, ajustes, ficha | 5 | 3 a 5 | **1** (sólo el control web del interruptor de IA) |
| Actividades | Lectura, participación, publicación de notas | 6 | 4 | 0 |
| Foxy y chat | Conversaciones, turnos, recursos, publicaciones, adjuntos | 3 a 5 | 1 a 2 | 0 |
| Documentos y esquemas | Modelo de documento, seis tipos, práctica del esquema | 3 (cliente) | 2 (cliente) | 0 |
| Mi estudio | Las ocho herramientas, práctica, repaso, compartir | 3 a 6 | 0 a 2 | 0 |
| Agenda, avisos, perfil | Consulta, plazos, notificaciones, cuenta | 2 a 4 | 3 a 6 | 0 |

**La maqueta no decide retirar ningún endpoint.** Su tablero excluye cambios en `apps/` y su registro sólo retira una cosa del producto: el interruptor de corrección con IA del aula (REQ-016).

### 2.2 Acceso, armazón e Inicio (anexo A §3)

| Dato o acción | Contrato, proxy y módulo | Estado | Detalle |
| --- | --- | --- | --- |
| Iniciar sesión, cerrar sesión, recuperar y fijar contraseña | `/auth/*` · proxy de identidad · `identity/accounts` · `docs/api/accounts-sessions.openapi.json` | SE MANTIENE | Cambia sólo la presentación |
| Crear cuenta | `POST /auth/register` | SE MANTIENE | Con nombre y apellido en dos campos. Un solo campo obligaría a partirlo (AC-4) |
| Casilla «Tengo 13 años o más» en el registro | — | SE CREA (AC-5) | Propuesta: `ageConfirmed: boolean` obligatorio para estudiante, 400 `VALIDATION_ERROR` si falta, guardado con fecha. Exige actualizar el OpenAPI |
| Verificar con código de 6 dígitos | `POST /auth/email-verification/confirm` (hoy un token de enlace) | SE CREA (AC-2) | Propuesta: `POST /auth/email-verification/code {email, code}`, 15 min, intentos limitados. Es un cambio de seguridad |
| Menú, «Tus aulas», contador de avisos | `GET /auth/session`, `GET /classrooms`, `GET /classrooms/notifications/page` | SE MANTIENE | — |
| Buscar aulas, temas, actividades y materiales | `GET /classrooms/search` · `brujula-search.ts` | SE MANTIENE | — |
| Buscar estudiantes y carpetas | `BrujulaSearchItem.kind` | SE MODIFICA (AR-5) | Agregar `kind: 'student'` (sólo docente dueño) y `'study-folder'` (sólo dueño) |
| Saldo en % usado, desglose, renovación | `GET /ai-quota`, `/ai-quota/events` · `AiQuotaSnapshot` (`src/core/contracts/ai-quota.ts:33-43`) | SE MANTIENE | `% usado = (consumido + reservado) / límite`, calculado en el cliente. El contrato sigue en microdólares |
| «No hay tope por día» | Tope diario por persona en `apps/api/src/platform/ai/text-budget.ts:49-60` | SE MODIFICA (AR-7) | Quitar el tope por persona cruza Foxy, Estudio, actividades, plan y corrección. El tope global está sin decidir |
| Inicio docente: banda, «Por acompañar», «Hoy», aulas | `GET /home`, `GET /home/modules/*` · `HomeResponse` | SE MANTIENE | — |
| Semáforo con 4 segmentos | `TeacherSupportList.counts` | SE MODIFICA (IN-1) | Agregar `counts.insufficient`. Contradice la especificación `:29` |
| «Borrador guardado · 2 archivos» | `PendingItem` | SE MODIFICA | Agregar `draftAttachments?: number` |
| «Devoluciones nuevas» | `modules.feedback` | SE MANTIENE | La API ya lo calcula y nadie lo muestra (IN-2) |
| «Seguí donde dejaste» | — | SE CREA (IN-3) | Propuesta: módulo `study` en `/home`, sólo estudiante, leído del dominio Estudio, sin IA |
| Módulos `materials`, `drafts` y `submitted` de `/home` | `service.ts:16-18` | Decisión (IN-5) | Se calculan siempre y ninguna pantalla los muestra, ni la actual ni la nueva |

### 2.3 Aulas (anexo B §3)

| Dato o acción | Contrato, proxy y módulo | Estado | Detalle |
| --- | --- | --- | --- |
| Colección, archivadas, ingreso con código, invitaciones | `GET /classrooms`, `/codes/*`, `/invitations/*` | SE MANTIENE | — |
| Borrador «guardado ayer» | `ClassroomDraft` | SE MODIFICA | Agregar `updatedAt` |
| Publicar y abrir el aula con su código | `POST /drafts/:id/publish` → `{id, code}` | SE MANTIENE | La web hoy ignora la respuesta |
| Plan a mano sin archivo; sin año ni zona horaria; grupo opcional | Validación web y de publicación | SE MODIFICA (AU-3) | Contradice la especificación §3 |
| Rutas por pestaña | — (web) | SE CREA (web) | Páginas por aula y sección, y redirección desde `/mis-aulas?aula=` |
| Color de la cabecera | `Classroom` | SE MODIFICA (AU-2) | Recomendado: derivarlo de `coverKey` en el cliente, sin tocar la API |
| Relacionar un material con otros temas | `Material.topicId` único | SE CREA (AU-5) | Propuesta: tabla `material_topics`, acción `relate`/`unrelate` en `POST /:id/library` con `{materialId, topicIds, revision}`, sólo docente del aula |
| Muro: a quién responde y rol del autor | `WallContent` | SE MODIFICA | Agregar `replyToId`, `replyToName` y `authorRole` |
| Muro: fijar | `WallPost` | SE CREA (AU-7) | Columna `pinned_at`, operación `pin`/`unpin` sólo docente |
| Ficha: «Pedir lectura» | Hoy sólo `GET …/ai-summary`, generado por un trabajo en segundo plano | SE CREA (AU-10) | Propuesta: `POST /:id/members/:sid/ai-summary`, sólo docente del aula, con cupo y saldo |
| Ficha: «Escribirle» | — | Decisión (AU-11) | No existe mensajería privada |
| Interruptor «Corrección asistida» | `PATCH /:id/settings` (`aiGradingEnabled`) | **SE ELIMINA, sólo el control web** (AU-1) | Lo decide REQ-016. El campo de la API y las columnas **no se tocan**: los leen el encolado, la cola y el runtime de corrección. Evidencia en la [parte 3](#3-código-a-retirar) |

### 2.4 Actividades (anexo C §3)

| Dato o acción | Contrato, proxy y módulo | Estado | Detalle |
| --- | --- | --- | --- |
| Tipos de actividad | `ASSIGNMENT / QUESTIONNAIRE / EVALUATION` (`src/core/contracts/activities.ts:3`) | SE MANTIENE | Coinciden |
| Rutas de actividad, entregas y corrección | — (web) | SE CREA (AT-1) | Recomendado: rutas con aula e intento, y ampliar `safeDestination` |
| «Cómo se corrige» | — | SE CREA (AT-12) | `gradingMode: 'RUBRIC' \| 'GRADE' \| 'UNGRADED'`, columna `activities.grading_mode`. «Sin nota» hoy no se puede publicar |
| Archivo de consigna | Subida con `purpose: 'instructions'` | SE CREA (web) | La API lo admite; la web no envía `targetId` |
| Cómo se entrega | `attachmentRequired` | SE MODIFICA | `submissionMode: FILE / TEXT / EITHER` |
| Consignas con título, detalle y «tiene que incluir» | `instructions` (texto plano) | SE MODIFICA (AT-6) | — |
| Nota publicada en la fila de entregas | Historial de intentos | SE MODIFICA | Agregar `publishedGrade` |
| «Corregir con Foxy» a pedido | Hoy se encola solo al entregar, si el aula lo tiene encendido | SE CREA (AT-11) | `POST /classrooms/:c/attempts/:t/grading-ai`, origen `'MANUAL'`, sólo docente del aula |
| Propuesta de Foxy por criterio | `src/core/domain/grading/grading-ai.ts` (sólo nota y devolución general) | SE MODIFICA | Propuesta v2 con `rubricMarks`; la rúbrica por criterios entra en la instantánea de IA (cambia hash y pruebas) |
| «Duplicar en otra aula» | — | SE CREA (AT-20) | No existe |
| Rúbrica de 3 niveles | `rubricMarks` | SE MANTIENE | Se puede mapear a 10 / 6,5 / 3 sin cambiar el contrato (AT-13) |
| `GET /activities/:a/submissions`, `GET /attempts/:t/receipt` | `classroom-proxy.ts:62-63` | Decisión (AT-21) | **Sin consumidor web hoy**, independientemente de la maqueta |

### 2.5 Foxy y chat (anexo D §3)

| Dato o acción | Contrato, proxy y módulo | Estado | Detalle |
| --- | --- | --- | --- |
| Las seis herramientas, contexto, temas, historial, renombrar | Catálogo en el cliente; `/foxy-ai/conversations*`, `/creations` | SE MANTIENE | — |
| Plan: duración, modo de trabajo, qué incluir. Rúbrica: niveles y criterios | `POST /conversations/:id/turns` | SE MODIFICA (FX-1) | Recomendado: línea legible por código dentro del texto, como ya hacen el quiz y el material. No toca el contrato ni los perfiles guardados. Alternativa: `options` tipado |
| Quiz «mixto» con 4 formatos | `foxy-quiz.ts` | SE MODIFICA (FX-3) | Hoy mixto es opción + verdadero o falso |
| Fuentes en contexto general | `selection.sourceIds` | Decisión (FX-4) | La API lo rechaza. Habilitarlo abre lectura cruzada de aulas |
| Pasos narrados | `GET …/turns/:id` | Decisión (FX-5) | No hay progreso por paso. La regla vigente prohíbe inventarlo |
| Guardar en el aula | `/resources/:id/publications`, `/publications/:id/confirm` | SE MANTIENE | El flujo de un clic contradice la especificación (FX-6) |
| Sumar a la agenda | — | SE CREA (FX-8) | Recomendado: crear el evento desde el cliente con el alta de Agenda |
| Fuentes numeradas con extracto | `FoxyCitation` | SE MODIFICA | Agregar `excerpt` |
| Borrar conversación | `DELETE /conversations/:id` | SE MANTIENE | Existe sin pantalla (FX-10) |

### 2.6 Documentos y esquemas (anexo F §3)

Todo se resuelve en el cliente. No hay endpoints nuevos salvo que se decida unificar el PDF que se publica en Biblioteca.

| Dato o acción | Pieza | Estado | Detalle |
| --- | --- | --- | --- |
| Bloques del documento, seis tipos de esquema, práctica del esquema | `foxmind-document.ts`, `visual.ts`, `diagram-practice.ts` | SE MANTIENE | — |
| Datos de cabecera por familia | `FoxMindDocumentMeta` | SE MODIFICA | Agregar `facts` y `family` |
| Plan de clase como hoja estructurada | Markdown libre | SE MODIFICA o SE CREA | Leer la estructura del Markdown o un tipo de documento nuevo |
| Vista previa e imprimir | — | SE CREA (cliente) | Depende del motor de PDF (DO-1) |
| Descarga del quiz, plan de repaso y práctica | `document-downloads.tsx` | SE CREA (cliente) | Hoy no se descargan (DO-8) |
| PDF publicado en Biblioteca | `resource-pdf.ts` (servidor, Helvetica) | Decisión (DO-3) | El estudiante hoy recibe un PDF sin la hoja FoxMind |

### 2.7 Mi estudio (anexo E §3)

| Dato o acción | Contrato, proxy y módulo | Estado | Detalle |
| --- | --- | --- | --- |
| Lista, borradores, materiales, repaso, práctica, compartir | `/study-folders*` | SE MANTIENE | — |
| Etiqueta «Compartida / Sólo vos» en la lista | Resumen de carpeta | SE MODIFICA | Agregar `progressShared: boolean` |
| «Aulas que todavía no estudiás acá» | `classrooms[]` del listado | SE MODIFICA | Agregar `subject`, `bannerKey` y `topicCount` |
| Historial por día | Estado de la carpeta (JSON) | SE MODIFICA | Agregar `createdAt` a turnos y creaciones. Sin migración de tablas |
| «Cómo te lo explico», tema en Imagen | Comando `GENERATE` | SE MODIFICA (ES-9) | O se resuelve en la web dentro del mensaje |
| «Se apoyó en» con página y extracto | `sourceRefs` | SE MODIFICA | Agregar `{locator, quote}` |
| «Guardar como apunte» desde una explicación | — | SE CREA (ES-10) | Comando `SAVE_TURN_AS_NOTE {conversationId, turnId}` |
| Compartir con 3 casillas, incluidas las conversaciones | `PUT …/progress-share` | **No se modifica sin decisión** (ES-1 a ES-4) | Privacidad de menores |
| Avisos de repaso; comandos `PLAN_EXAM` y `CONFIRM_FOLDER` | — | Observación | Sin consumidor web hoy, independientemente de la maqueta |

### 2.8 Agenda, notificaciones y perfil (anexo G §3)

| Dato o acción | Contrato, proxy y módulo | Estado | Detalle |
| --- | --- | --- | --- |
| Eventos, plazos de actividad, repasos, abrir destino | `GET /agenda`, `POST /agenda/open` | SE MANTIENE | — |
| 7 tipos de evento | `category` (`CLASS / ACTIVITY / EVALUATION`) con restricción en la base | SE MODIFICA (AG-1) | Ampliar el enumerado, migrar la restricción y mapear los valores existentes. Estudio e Inicio dependen del valor |
| Color rojo | 7 colores con restricción en la base | SE MODIFICA (AG-2) | Agregar `RED` |
| Repetición de lunes a viernes, enésimo día del mes, días a elección | `DAILY / WEEKLY / MONTHLY` | SE CREA (AG-3) | Por ejemplo `weekdays[]`; toca dominio, validación, restricción, avisos e Inicio |
| «Sin fecha de fin» | `untilDate` obligatorio, máximo 53 ocurrencias | **Contradicción** (AG-4) | La especificación `:151` exige final |
| Color por tipo | — | SE CREA (AG-5) | (a) en el navegador, sin API; (b) `GET/PUT /agenda/preferences`, sólo del dueño |
| Lista de avisos, sin leer, abrir, marcar todas | `/classrooms/notifications/*` | SE MANTIENE | — |
| «Deshacer» de marcar todas | — | SE CREA (NO-2) | No hay operación inversa masiva |
| Avisos nuevos: estudio compartido, material publicado, bienvenida | — | Decisión (NO-3) | No existen esos tipos |
| Nombre, contraseña, cerrar sesión, borrado de cuenta | `/account*`, `/auth/*` | SE MANTIENE | El borrado y su bandera no se tocan |
| Correo editable, foto subida | — | **Contradicción** (PE-1, PE-2) | La especificación `:17` y `:171` lo excluye |
| Avisos por correo | — | SE CREA (PE-4) | `GET/PATCH /account/notification-preferences`, tabla, plantillas y envío |

## 3. Código a retirar

Regla de lectura: **«Certeza alta»** significa que el coordinador repitió la búsqueda y no encontró consumidores de producción. **«Media»** queda huérfano si la pantalla se migra como la maqueta. **«Baja»** depende de una decisión abierta. Cada fila nombra el corte que lo retira ([parte 5](#5-propuesta-de-cortes)).

### 3.1 Ya huérfano hoy (no depende de la maqueta)

| Pieza | Búsqueda verificada | Corte |
| --- | --- | --- |
| `HomeShortcuts`, `HomeFocus`, `HomeModulePanel`, `HomeWorkList` en `apps/web/src/features/home/` | `HomeShortcuts\|HomeFocus\|HomeModulePanel\|HomeWorkList` en todo el repositorio: sólo su definición, el `index.ts` y pruebas. Ojo: `HomeTeacherTools` y `ClassroomActions` viven en el mismo archivo y las cargan `tests/teacher-home-polish.test.mjs` y `tests/home-reference-dashboard.test.mjs` | Inicio |
| `removeConversation` del cliente de Foxy | `removeConversation` en `apps/web`: definición y una prueba. **No se retira:** el endpoint existe y FX-10 decide si gana pantalla | — |
| `apps/web/public/foxmind-3d/agenda-reference/agenda-hero-960.webp` | Sólo un comentario de CSS y una prueba que exige que no se use (anexo G §4, [inferido], sin repetir) | Agenda |

### 3.2 Componentes, páginas y proxies

| Pieza | Consumidores hoy | Certeza | Corte |
| --- | --- | --- | --- |
| Interruptor «Corrección asistida» en `ClassroomSettings.tsx`, `use-classroom-settings.ts`, `use-settings-reload.ts` | `aiGradingEnabled` en `apps/web`: esos tres archivos, la regla de `classroom-proxy.ts` y una prueba de Foxy (**verificado**) | Alta, **condicionada a AU-1**: sin «Corregir con Foxy» a pedido, la corrección con IA queda inalcanzable | Corrección |
| `AppNavbar.tsx`, `NavbarParts.tsx`, `account-navbar.tsx`, enlaces de `ClassroomsApp.tsx` | Siete pantallas | Media | El último corte de pantalla que adopte el armazón nuevo |
| `ai-quota-indicator.tsx` (vista en dólares), `NavigationSearch.tsx` (forma actual) | `AppNavbar` | Media | Armazón |
| `register-steps.tsx`, página `/forgot-password` | `identity-screen.tsx` | Media / baja | Acceso |
| `HomeGreeting`, `HomeClassCards`, `HomeMiniagenda`, `HomePriorities`, `TeacherSupportWidget` (forma actual) | `Home.tsx`, `ClassroomsApp.tsx` | Media | Inicio |
| `HomeRoomPicker` | `Home.tsx` | Baja (IN-4): la especificación exige confirmar el aula | — |
| `ClassroomsApp.tsx`, `ClassroomWorkspace.tsx` y el ruteo por `?aula=` | `classrooms-screen.tsx` | Media | Aulas, último subcorte |
| `ClassroomCollectionHero`, `WizardSuggestions`/`ExtractionEditor` | Colección y asistente | Media | Aulas |
| `pages/files.tsx`, `files-screen.tsx`, `PrivateFilePanel`, `GET /files/usage` | Búsqueda de enlaces a `/files` en `apps/web/src`: ninguno; sólo la subida `POST /files`, que es otra cosa (**verificado**). Las usan pruebas `p4-*` | Baja (AU-15) | — |
| `GET /activities/:a/submissions`, `GET /attempts/:t/receipt` y sus reglas de proxy | `/submissions\|/receipt` en `apps/web`: sólo las reglas de `classroom-proxy.ts:62-63` (**verificado**). Pruebas: `p7-practical-*`, `p9-large-files-integration` | Baja (AT-21) | — |
| Sub-pasos del formulario de generación, `GenerationSetup`, `GradingAiReview` (forma actual) | Flujo de actividades | Media. Ojo: `tests/issue2-ci-workflow.test.mjs` nombra `GradingAiReview` | Actividades |
| Modo `inline` de `FoxyToolDialog`, tarjeta `parity-foxy-creationCard`, sugerencias ocultas de `foxy-welcome.tsx` | Foxy | Alta (según anexo D, sin repetir) | Foxy |
| Bandeja «Creaciones» de `FoxyChatLayout.tsx` | Foxy **y** Estudio (`study-workspace.tsx:468`) | Baja | El último de los dos que migre |
| `study-tool-dock.tsx`, `study-rail.tsx`, `study-creations-panel.tsx`, `study-history-panel.tsx`, `study-folder-options.tsx` | `study-workspace.tsx` | Media | Mi estudio |
| `document-pdf.ts` (plantilla anterior) y el selector «Ilustración para el PDF» | Descargas de Foxy y Estudio | Media / baja (DO-9) | Documentos |
| `ClassicDiagram` (esquemas v1 y v2) | `InteractiveDiagram` | Baja: la especificación `:131` concede los lectores históricos | — |
| `AgendaLegend`, panel del día del mes | Agenda | Media | Agenda |
| `account-settings.tsx` y `/settings` | Perfil | Baja (PE-3) | Perfil |
| Selector de avatares y `/brujula/avatars/*` | Perfil y registro | **No retirar:** la especificación lo exige | — |

### 3.3 Estilos e imágenes

Hoy conviven tres capas visuales (Brújula, Paridad y Expedición, más restos de FoxMind 3D) y cinco capas de variables. Son 91 hojas globales con unas 10.800 líneas y 28 módulos con unas 7.700 (anexo G §7.5). La maqueta sería una sola capa nueva.

| Pieza | Certeza | Corte |
| --- | --- | --- |
| Hojas por dominio (`expedition-*`, `parity-*`, `brujula-*`, `workspace-*`, `foxmind-3d-*`, `folders-*`) | Media por hoja. Hay que medir selector por selector: varias clases (`.platform-files`, `parity-ai-*`) cruzan dominios | Cada corte retira las de su dominio; lo compartido, el corte de cierre |
| Capas de variables: `design-tokens.css`, `brand-tokens`, `.fm3d-theme`, `parity-foundation.css`, `expedition-tokens` | Baja hasta que ningún dominio dependa | Cierre |
| `foxmind-typography.css` (Fredoka) y `public/fonts/fredoka-variable.woff2` | Baja: la usan unas 12 hojas | Cierre |
| Carpetas `*-reference` de `public/foxmind-3d/` | Baja: la búsqueda no distingue clase de ruta | Cierre |
| `public/brujula/` | **No es residual:** de ahí salen el sprite de íconos, la mascota y los avatares | — |
| **Faltan** en la aplicación: `foxy-sillon`, `foxy-celu`, `foxy-puf`, `foxy-libros`, `foxy-exito`, `foxy-pensando`, `foxy-pizarron` | Hay que traerlas de `design/foxmind-rediseno/assets/` | Cimientos |

### 3.4 Pruebas y documentación

| Pieza | Qué pasa | Detalle |
| --- | --- | --- |
| Pruebas que montan componentes y afirman marcado o texto | Se **reescriben** junto con el componente | 102 archivos (anexo G §7.1) |
| Pruebas que leen el código fuente o el CSS como texto | Se **reescriben o retiran** con la hoja que leen | Unas 30: `expedition-*`, `brand-*`, `entry-glass-polish`, `agenda-month-polish`… |
| Pruebas de navegador | Se **reescriben** | 46, grupo `owned-browser` |
| Pruebas de dominio, transporte y base | **No se tocan** salvo cambio de contrato | — |
| `tests/agenda-ui-helpers.test.mjs`, `tests/agenda-event-form-helpers.test.mjs` | **No borrar:** los importan 140 y 12 archivos de prueba | — |
| `tests/brand-foundation.test.mjs` | Se actualiza con la decisión de variables (CI-2) | — |
| Capturas de `docs/design/current/` (55) y `catalog.json` | Se **reemplazan** al cerrar cada corte | — |
| Guías de `docs/engineering/*`, `docs/design/README.md`, `docs/product/features-by-role.md`, especificación | Se **actualizan** en el corte que cambia el comportamiento | — |
| `docs/api/accounts-sessions.openapi.json`, `odd/tasks/grading-ai-issue-2.md` | **Se actualizan, nunca se borran.** El segundo cambia de contenido si se aprueba AU-1 | — |

Borrar una prueba obliga a tocar hasta cinco registros: `scripts/complete-suite-inventory.json`, `scripts/complete-suite-routes.json`, las listas de `scripts/ci-suites.mjs`, los nombres fijos de `.github/workflows/issue2-ci.yml` y los enlaces desde documentación activa (anexo G §7.1).

### 3.5 Datos persistidos (se listan; no se borran sin decisión explícita)

**Ninguna tabla queda sin uso con la migración.** Estas columnas cambiarían de papel:

| Tabla y columna | Qué le pasaría | Condición |
| --- | --- | --- |
| `classrooms.ai_grading_enabled`, `classrooms.ai_grading_epoch` | Dejarían de escribirse desde la web. Las siguen leyendo el encolado, la cola y el runtime | AU-1 |
| `grading_ai_jobs.epoch` y el origen `'AUTO'` | Perderían sentido | Si la corrección pasa a ser sólo a pedido |
| `activities.ai_grading_rubric` | Dejaría de usarse | Si la IA pasa a leer la rúbrica por criterios. La llena también Foxy |
| `ai_usage_daily` | Sigue en uso mientras exista el tope global | AR-7 |
| `agenda_events.category` | Cambia el conjunto de valores, no el uso | AG-1 |
| `users.avatar_key` | Dejaría de usarse | Sólo si la foto subida reemplaza a los avatares (PE-2), contra la especificación |

Columnas y tablas **nuevas** que aparecerían según las decisiones: `activities.grading_mode`, `material_topics`, `wall_posts.pinned_at`, fecha en los borradores de aula, preferencias de agenda y de avisos por correo, y la confirmación de edad en el registro.

## 4. Decisiones abiertas

Hay unas 130 entre los siete anexos. Acá están todas las que cambian contrato, permisos o reglas, y las de presentación que más pesan. Cada una cita la decisión equivalente del anexo. **«Rec.»** es la recomendación del relevamiento; no está tomada.

### 4.1 Las que contradicen una regla aprobada

Éstas necesitan tu respuesta antes de cualquier corte que las toque. En todas, la recomendación por defecto es **conservar la regla vigente y ajustar el diseño**, salvo que digas otra cosa.

| # | Tema | La maqueta | La regla vigente | Rec. |
| --- | --- | --- | --- | --- |
| ES-1 | Compartir el estudio | Activado por defecto | Apagado; el estudiante lo activa (propuesta D5, `:253`) | Apagado |
| ES-2 | Compartir conversaciones | Lo ofrece como casilla | Los chats no se comparten nunca | No ofrecerlo |
| ES-3 | Qué se comparte | Tres casillas, incluidos «resultados» | Un solo consentimiento con versión; se comparten estados, no notas | Un consentimiento |
| ES-4 | Edad al compartir | No la pide; «Deshacer» reactiva el permiso | La API exige `ageConfirmed` | Pedirla; sin «Deshacer» |
| AT-18 | Resultado del cuestionario | Inmediato, con las respuestas correctas | El estudiante sólo ve resultados publicados y nunca las claves (§8, `:113`) | Conservar |
| AT-17 | Cambiar o deshacer la entrega | Libre | Confirmar bloquea el intento; reentregar requiere al docente (`:99-101`) | Conservar |
| AT-15 | Publicar la nota | Un clic, con «Deshacer» | Requiere confirmar la versión; rectificar exige motivo y auditoría; no hay despublicar (`:111`, `:117`) | Conservar |
| AT-14 | Rango de la nota | 1 a 10 | 0 a 10; el cero es válido (`:115`) | 0 a 10 |
| AT-7 | Retirar una actividad con entregas | Vuelve a borrador y se puede deshacer | Sólo se retira sin participación; no hay «des-retirar» | Conservar |
| AT-5 | Temas, objetivo y rúbrica | Opcionales | La especificación §6 los exige al publicar (`:87`) | Decidir |
| FX-6 | Guardar en el aula | Un clic, con «Deshacer», sin unidad ni tema | Destino, preparación, revisión y confirmación (`:129`, `:139`) | Conservar |
| FX-4 | Fuentes en contexto general | Materiales de todas las aulas | La API lo prohíbe; acotar fuentes sólo «en un aula propia» | Sólo adjuntos |
| FX-5, ES-5 | Pasos narrados («Foxy trabajó en N pasos») | Pasos con texto inventado | No se inventan etapas (`:139`, `:177`; `AiProgress.tsx:4`) | Sólo etapas reales |
| FX-7 | Barra del chat | Herramientas, Historial y Nueva | La especificación enumera también creaciones y biblioteca (`:139`) | Decidir y actualizar la especificación |
| FX-2 | «Crear una actividad» | Sale de Foxy hacia Actividades | La especificación la describe dentro de Foxy (`:129`) | Decidir |
| IN-1 | Semáforo | 4 segmentos y motivos por notas | 3 niveles por entregas; «sin evidencia» se consulta en Estudiantes (`:29`) | Conservar |
| IN-2 | «Devoluciones nuevas» en Inicio | Bloque nuevo | «Sin bloques adicionales en Inicio» (`:27`) | Decidir; el dato existe |
| IN-4 | Crear actividad desde Inicio | Va directo a la primera aula | Exige confirmar el aula (`:31`) | Conservar el selector |
| AU-3 | Asistente de aula | Plan a mano sin archivo; sin año ni zona; grupo opcional | Archivo, división y año obligatorios (§3) | Decidir |
| AG-4 | Repetición sin fin | La permite | Final obligatorio y máximo 53 (`:151`) | Conservar |
| PE-1 | Correo editable | Sí | Sólo lectura (`:17`, `:171`) | Conservar |
| PE-2 | Foto subida | Sí | Sólo catálogo de avatares | Conservar |
| AC-1 | Largo de la contraseña | 12 | 16 a 128 | Conservar |
| AC-2 | Verificación | Código de 6 dígitos y «cambiar el correo» | Enlace de un uso; sin cambio de correo | Conservar el enlace |
| DO-6 | «Presentar» un esquema | El mismo esquema agrandado | Paso a paso a pantalla completa (`:133`) | Conservar |
| DO-5 | Qué se imprime | Lo editado en pantalla | La revisión guardada (`:135`) | Lo guardado |

### 4.2 Las que definen el alcance (producto nuevo)

| # | Tema | Estado hoy | Rec. |
| --- | --- | --- | --- |
| AU-1 | Corrección con IA: sin interruptor por aula y con «Corregir con Foxy» por entrega | Se encola sola al entregar si el aula lo tiene encendido. `odd/tasks/grading-ai-issue-2.md:7` describe ese comportamiento y es un marcador de CI | Adoptarlo en un solo corte coordinado, **reescribiendo ese contrato con tu autorización explícita**. Falta decidir qué pasa con las propuestas automáticas existentes y si el automático sigue como opción |
| AR-7 | Sin tope diario de IA | Hay tope diario por persona; el global está sin decidir | Decisión de costo. Cruza cinco dominios: corte propio |
| AR-6 | Aviso al 80 % «una sola vez» | No hay dónde guardarlo | Guardarlo en el navegador |
| AT-12 | Actividad «sin nota» | Publicar exige nota | Decidir cómo cuenta en promedios y cumplimiento |
| AT-13 | Niveles de la rúbrica | Puntaje 0–10 por criterio | Guardar como puntaje 10 / 6,5 / 3 |
| AT-2 | Tipos de pregunta | Desarrollo, selección simple y múltiple, con puntos | Conservar los tres; verdadero o falso como atajo |
| AT-3 | Archivo extra «sólo para este pedido» | Sin soporte | Decidir |
| AT-4 | «Para hacer en casa»; cantidades de preguntas | Duración y cantidades obligatorias | Decidir valores por defecto |
| AT-8 | Aviso cuando Foxy termina fuera de la pantalla | No existe | Decidir |
| AT-9 | Revisar evidencia y advertencias antes de aplicar la propuesta | La especificación lo pide (`:89`) | Conservar |
| AT-10 | PowerPoint como archivo de consigna | Sólo PDF o Word | Decidir |
| AT-16 | «Corregir con Foxy»: ¿cuenta contra el saldo?, ¿cuántas veces? | — | Decidir |
| AT-19 | «Comentario para tu docente» frente a la respuesta escrita | Un solo campo | Dos campos |
| AT-20 | Duplicar en otra aula; habilitar otra entrega para toda la actividad | No existe; la reapertura es por estudiante | Decidir |
| AT-22 | Autoguardado del editor | Toda mutación avanza la revisión del aula: autoguardar genera conflictos | Guardado explícito, o revisión propia de la actividad |
| AU-5 | Relacionar materiales con otros temas | Un tema por material | Tabla nueva. Confirmar si alcanza a actividades |
| AU-7 | Fijar en el muro | No existe | Confirmar quién fija y cuántas |
| AU-10 | «Pedir lectura» de Foxy con costo | La genera un trabajo en segundo plano | Endpoint con cupo. ¿Sigue el automático? |
| AU-11 | «Escribirle» a un estudiante | No hay mensajería privada (`:67`) | Fuera de alcance, salvo decisión |
| AU-14 | «Para reforzar» visible para el propio estudiante | Las observaciones son sólo del docente | Decisión de permisos |
| IN-3 | «Seguí donde dejaste» en Inicio | Sin dato | Módulo nuevo en `/home` |
| FX-1 | Parámetros del plan y de la rúbrica | Un texto libre | Línea legible por código, sin tocar el contrato |
| FX-3 | Quiz mixto con 4 formatos; texto libre opcional | Mixto = 2 formatos; texto obligatorio | Decidir |
| FX-8 | Sumar el plan a la agenda | No existe | Crear el evento desde el cliente, pidiendo fecha |
| FX-9 | Copiar; «Otra versión» | No existen; la segunda consume saldo | Sumarlas |
| ES-6 | Herramientas sin materiales | Las que se apoyan en materiales no se envían sin fuentes | Conservar |
| ES-8 | Recomendar temas sin practicar; practicar «toda la carpeta» | Foxy sólo sugiere temas débiles (D2); practicar exige temas | Conservar |
| ES-9 | «Cómo te lo explico»; tema en Imagen | No existen | Resolver en la web |
| ES-10 | «Guardar como apunte»; «Deshacer» al descartar; análisis del programa en segundo plano | No existen | Decidir una por una |
| AG-1 | 7 tipos de evento | 3 | Ampliar con migración. Falta el destino de `ACTIVITY` |
| AG-2 | Color rojo | 7 colores | Agregar |
| AG-3 | Repeticiones nuevas | 3 | Decidir antes de tocar el dominio |
| AG-5 | Color por tipo | No existe | En el navegador, como la maqueta |
| AG-6 | Avisos: 10 minutos, sin 5 ni 15; evento sin hora de fin; título de 80 | Lista fija por especificación (`:147`); fin obligatorio; 160 | Conservar |
| AG-7 | Clases del aula en la agenda; recordatorio «Corregir TP» | No hay horario de clases en el modelo | Fuera de alcance, salvo decisión |
| NO-2 | «Deshacer» de marcar todas | No hay operación inversa | Decidir |
| NO-3 | Avisos nuevos y agrupación «5 entregas nuevas» | Un aviso por entrega | Decidir por tipo |
| PE-4 | Avisos por correo y resumen semanal | No existe correo de avisos (`:17`) | Fuera de alcance, salvo decisión |
| AC-5 | Casilla de 13 años en el registro | Sólo existe al compartir estudio | Decisión legal |
| AC-3 | «Recordarme en este equipo» | Sesión fija de 30 min / 12 h | Quitarla del diseño, o diseñar sesión extendida |
| AC-6 | Términos y privacidad | No hay páginas | Decidir el contenido |
| DO-3 | PDF publicado en Biblioteca con la hoja FoxMind | Lo arma el servidor, sin la hoja | Corte aparte |
| DO-8 | Quiz, plan de repaso y práctica en papel; Word | No se descargan; Word no está diseñado | Decidir |

### 4.3 Las de presentación y técnica

| # | Tema | Opciones | Rec. |
| --- | --- | --- | --- |
| CI-1 | Tipografía de títulos | Bricolage Grotesque o Nunito | Nunito, como dice el pedido, hasta que decidas |
| CI-2 | Variables de marca | La maqueta usa valores que difieren de los vigentes (foco, línea, error, radios). `docs/design/README.md` y `tests/brand-foundation.test.mjs` fijan los actuales | Una capa nueva única; verificar contraste del foco; actualizar guía y prueba en el mismo corte |
| CI-3 | Componentes que no existen | Aviso con «Deshacer», panel lateral, menú, desplegable propio, zona de subida, casillas dibujadas. Hoy hay 21 `<select>` nativos y 7 entradas de archivo distintas | Construirlos primero, en `apps/shared-ui/` |
| CI-4 | «Deshacer» en general | (a) diferir la llamada en el cliente unos segundos; (b) restauración en el servidor | (a) donde la operación es simple; donde hay reglas (notas, entregas, consentimiento), **no** ofrecerlo |
| CI-5 | Convivencia durante la migración | (a) pantalla por pantalla, con menú viejo y nuevo conviviendo; (b) rama larga y un solo cambio visible | (a): cada corte se revisa y se revierte solo |
| AT-1, AU-16, FX-11 | Direcciones | URL por pestaña y por actividad; `/foxy-ai/<id>` o `?chat=` | Rutas con aula e intento; redirección desde `/mis-aulas?aula=`; conservar `/carpetas-de-estudio` |
| AR-1 a AR-4 | Armazón | Sin Ayuda; todas las aulas; quiebre a 860 px (la especificación dice 1000); Notificaciones como ítem | Decidir cada una |
| AR-5 | Buscador | Suma estudiantes y carpetas; quita destinos de navegación | Decidir |
| AC-4, PE-5 | Nombre | Un campo o dos | Dos: el contrato los separa |
| AU-2 | Color del aula | Derivarlo de la portada o columna nueva | Derivarlo |
| AU-4 | Cuándo nace el borrador de aula | Al empezar (hoy) o al «Guardar y salir» con nombre | Conservar el autoguardado |
| AU-6 | Progreso e Historial del docente; «Salir del aula» | No están en la maqueta | Conservarlos; «Salir» en un menú del estudiante |
| AU-8 | Muro: título, tipo, editar y borrar | No están en la maqueta | Conservarlos |
| AU-9, AU-12, AU-13 | Selector de portada; reactivar un aula archivada; búsqueda en Mis aulas | No están en la maqueta | Conservarlos |
| AU-15 | Página `/files` | Ya huérfana | Decidir si se retira con `GET /files/usage` |
| AT-21 | Endpoints sin consumidor web | `/submissions`, `/receipt`; avisos de repaso y dos comandos de Estudio; módulos `materials`, `drafts`, `submitted` de `/home` (IN-5) | Decidir aparte; no los decide la maqueta |
| AT-23 | Estados que la maqueta no dibuja | Plazo cerrado, reentrega habilitada, sólo consulta, aula archivada, ausentes | Diseñarlos en su corte |
| FX-10 | Renombrar y borrar conversaciones | Renombrar existe; borrar existe sin pantalla | Sumar ambos al Historial |
| FX-12 | Resultado en el hilo | El recurso editable hoy nace al abrirlo | Crearlo en la primera acción |
| ES-7 | Capacidades de Mi estudio que la maqueta no muestra | Archivar, búsqueda, varias conversaciones, adjuntos por conversación, detener, cambiar el aula vinculada, biblioteca completa, «Qué me está costando», los 5 estados del mapa, estrategia compartida, edición del plan de repaso | **Conservarlas** y darles lugar |
| ES-11 | «Estudiar esta aula» | (a) crear el borrador e importar al tocar; (b) `GET /study-folders/classroom-plans/:id` de sólo lectura | (b) |
| DO-1 | Motor del PDF | Ampliar el generador actual, imprimir HTML, servidor o mixto | Decidir antes del corte de documentos |
| DO-2 | Color de la hoja | Por familia (maqueta) o por materia (producto, D7) | Decidir |
| DO-4 | Detalles de la hoja | Bloques sin partir, «Hoja n de N», notas al margen, justificado | Seguir la maqueta; regla para bloques más largos que una hoja |
| DO-7 | Esquemas | Proceso y ciclo juntos; forma de causa y consecuencia; árbol con plegado; cantidad de huecos | Adaptar el dibujo, sin restringir el modelo |
| DO-9 | Plantilla anterior de PDF y selector de ilustración | Siguen en uso para Markdown viejo | Conservar hasta migrar lo guardado |
| DO-10 | `#/documentos` y `#/hoja/<id>` | Herramienta de la maqueta o ruta real | No migrar |
| NO-1 | Filtro por tipo, «marcar no leída», agrupación, «Cargar más» | La especificación los pide (`:27`) | Conservarlos |
| PE-3 | Perfil y Configuración | Una pantalla o dos | Una |
| PE-6 | Borrado de cuenta | La maqueta lo simplifica | **No cambian las reglas** ni la bandera; sólo la presentación |
| AG-8 | Lo que la agenda hace y la maqueta no muestra | Varios días, zona horaria, conflicto de revisión, repasos | Conservarlo |

## 5. Propuesta de cortes

### 5.1 Criterio

1. **Primero las decisiones, después el código.** Las 26 contradicciones de la parte 4.1 bloquean textos y contratos.
2. **Los cimientos antes que cualquier pantalla.** La maqueta usa siete componentes que no existen y una capa de variables propia.
3. **Cada pantalla adopta el armazón nuevo en su propio corte** (CI-5). Así cada corte se revisa y se revierte solo. El costo es que, mientras dure, conviven dos menús.
4. **Lo compartido se extrae antes de usarlo dos veces:** el chat común (Foxy y Mi estudio) y el asistente (aula y carpeta).
5. **Los cambios de contrato van en cortes propios,** separados de la presentación, con su migración y sus pruebas del camino negativo.
6. **Lo riesgoso al final,** cuando la base ya está probada: corrección con IA, tope de IA, tipos de agenda.

Cada corte lleva contrato, API, proxy, pantalla, pruebas, documentación y retiro, como pide el pedido. Los cortes de más de unas 400 líneas se parten; los tamaños son estimaciones.

### 5.2 Orden

| # | Corte | Qué entrega | Depende de | Qué retira | Tamaño |
| --- | --- | --- | --- | --- | --- |
| 0 | Decisiones | Respuestas a la parte 4.1 y a AU-1, AR-7, CI-1, CI-2, CI-5, DO-1 | — | — | Sin código |
| 1 | Cimientos (2 a 3 cortes) | Capa de variables del rediseño, acotada para no pisar las pantallas actuales; componentes compartidos en `apps/shared-ui/` con sus estados y teclado; imágenes de Foxy que faltan | 0 | Nada | 800 a 1.200 líneas |
| 2 | Acceso | Iniciar sesión, registro, verificación, bienvenida, recuperación como diálogo, y las tres páginas de enlace de correo | 1 | `register-steps`, diseño de entrada anterior, sus hojas y pruebas visuales | 500 a 700 |
| 3 | Armazón | Menú único, paleta de búsqueda, saldo en % con aviso y ventana (sin tocar el tope), contador de avisos. Se estrena en una pantalla | 1 | La vista en dólares y el buscador anterior | 400 a 600 |
| 4 | Inicio (2 cortes) | Separar Inicio de la colección de aulas; después, las dos variantes por rol | 3 | Los cuatro componentes ya huérfanos, `HomeGreeting`, hojas de Inicio | 600 a 900 |
| 5 | Aulas (6 a 8 cortes) | (a) rutas por pestaña con redirección; (b) colección e ingreso; (c) cabecera y plan; (d) biblioteca; (e) muro; (f) estudiantes y ficha; (g) ajustes; (h) asistente | 3, 4 | `ClassroomsApp` y `ClassroomWorkspace` en el último; hojas del aula | 3.500 a 4.500 |
| 6 | Aulas: contratos nuevos (un corte por cada uno) | Fecha del borrador; rol y «a quién responde» en el muro; fijar; relacionar materiales; pedir lectura | 5 y sus decisiones | — | 400 a 800 cada uno |
| 7 | Actividades (4 cortes) | (a) crear; (b) ver y entregas; (c) resolver como estudiante; (d) corregir, sin IA nueva | 5a | Formulario de generación anterior, hojas del dominio | 3.000 a 4.000 |
| 8 | Chat común | Cáscara del chat, ventana de herramienta y tarjeta de resultado, compartidas | 1 | Nada todavía | 500 a 800 |
| 9 | Foxy docente (3 cortes) | Ventanas con campos; resultado en el hilo; historial unificado | 8 | Modo `inline`, tarjeta compacta | Unas 2.500 |
| 10 | Documentos (3 a 4 cortes) | Hoja y vista previa; descargas; esquema en hoja; interacción por tipo | 8, DO-1 | Plantilla anterior, si DO-9 lo permite | 1.500 a 2.500 |
| 11 | Mi estudio (6 a 9 cortes) | Campos de la API; colección; asistente; carpeta; herramientas en ventana; práctica e informe | 8, 5h | Dock, riel, paneles; bandeja «Creaciones» | 3.000 a 4.000 |
| 12 | Agenda (2 a 4 cortes) | Presentación con el contrato actual; después tipos, colores y repetición si se aprueban | 3 | Leyenda y panel del día; imagen huérfana | 1.500 a 2.500 |
| 13 | Notificaciones y perfil (2 cortes) | Centro de avisos; perfil unificado | 3 | Ilustración; `/settings` si se aprueba | 800 a 1.200 |
| 14 | Corrección con IA a pedido | Endpoint, propuesta por criterio, retiro del interruptor, reescritura autorizada de `odd/tasks/grading-ai-issue-2.md` | 7d, AU-1 | El interruptor web | 600 a 1.000 |
| 15 | Tope de IA | Sólo si se aprueba AR-7 | AR-7 | Mensajes de tope diario en unos 10 archivos | 300 a 500 |
| 16 | Cierre | Retiro de las capas Brújula, Paridad, Expedición y 3D, sus variables, tipografía, imágenes, `AppNavbar` y pruebas que las leían; galería nueva | Todos | Lo listado en la parte 3.3 | Sobre todo bajas |

Son entre 35 y 45 cortes. Los cortes 12 y 13 no dependen de 5 a 11 y pueden adelantarse si conviene mostrar avance pronto.

### 5.3 Por qué este orden

- **Acceso va primero** porque no usa el menú, no toca contratos y prueba la capa nueva con el menor riesgo.
- **Armazón antes de Inicio y Aulas** porque hoy el menú está montado dos veces, una de ellas dentro de la colección de aulas. Separar eso desbloquea todo lo demás.
- **Aulas antes de Actividades** porque las actividades viven dentro de la dirección del aula. Sin rutas por aula no hay rutas de actividad.
- **Chat común antes de Foxy y de Mi estudio** porque los dos usan `FoxyChatLayout`. Si se migra uno solo, el otro se rompe.
- **Mi estudio después de Aulas** porque el asistente de carpeta comparte piezas con el de aula.
- **Corrección con IA casi al final** porque toca un contrato protegido por CI, una regla de producto y dos dominios a la vez.

### 5.4 Cómo se vuelve atrás cada corte

- Cada corte es un pull request propio contra `main`, sin merge ni despliegue de mi parte.
- La capa de variables nueva vive acotada a las pantallas migradas. Revertir un corte devuelve esa pantalla a la capa anterior sin tocar las demás.
- Los cambios de contrato son aditivos (campos opcionales, tablas nuevas) y sus migraciones no borran datos.
- Ningún corte borra una tabla, una columna ni datos persistidos.
- El retiro de lo compartido se concentra en el corte 16, que no agrega comportamiento: si falla, se revierte solo.

### 5.5 Riesgos que el orden no elimina

- **Pruebas.** Unas 122 de 711 dependen del marcado o del CSS actual, y 46 corren en navegador. Cada corte reescribe las suyas; el costo real de cada corte incluye ese trabajo.
- **Especificidad.** Expedición gana hoy por anclas `#foxmind-product#foxmind-product`, y hay pruebas que lo exigen. La capa nueva tiene que ganarle sin romperlas hasta el corte 16.
- **Revisión del aula.** Toda mutación avanza la revisión de toda el aula. Las acciones nuevas (relacionar, fijar, autoguardar) deben respetarla o generan conflictos.
- **Next.js.** `apps/web/AGENTS.md` avisa que esta versión difiere de la conocida: antes de escribir rutas hay que leer la guía de `node_modules/next/dist/docs/`.
- **Lo no verificado.** Las filas [inferido] de los anexos. Tres puntos concretos quedaron sin confirmar: el tope de 40 correos por invitación, los límites de tamaño de la biblioteca, y si la API acepta practicar sin temas.

## Primer paso pendiente

Aprobar o corregir este mapa, responder las decisiones de la parte 4.1 y autorizar el primer corte.
