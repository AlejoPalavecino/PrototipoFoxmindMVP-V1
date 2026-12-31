# Experiencia de usuario de FoxMind

Esta guía describe la interfaz de `main` al 12 de diciembre de 2026 (revisión `15f1e0fd`). Toda la aplicación usa el rediseño: la [maqueta](../../design/foxmind-rediseno/README.md) aprobada el 7 de diciembre de 2026 se migró pantalla por pantalla en 16 cortes y la terminación entró a `main` el 12 de diciembre. Los temas anteriores (Brújula, Paridad, Expedición y 3D), sus variables, Fredoka y las islas que los conservaban se retiraron. Las acciones dependen de la cuenta, el contexto y los permisos del recurso. Donde la maqueta y la especificación no coincidían, se conservaron las reglas vigentes y se ajustó el diseño. [Mapa de migración](../verification/rediseno-migracion-mapa.md) · [Terminación](../work-log/2026-12-11-root-rediseno-terminacion.md) · [Galería](current/README.md)

## Capa del rediseño

| Decisión | Cómo aplicarla |
|---|---|
| Alcance | La capa sólo alcanza a lo que está dentro de un elemento con la clase `fmr`. El [armazón](../../apps/web/src/application/shell/ApplicationShell.tsx) dibuja toda página dentro de `<div class="fmr">`. La capa no toca `:root`, `html` ni `body`. |
| Variables | Están en [`apps/shared-ui/rediseno/tokens.css`](../../apps/shared-ui/rediseno/tokens.css), todas con prefijo `--fmr-`. Es la única capa de estilos que carga el producto. |
| Marca y color | La [guía de marca](brand-assets.md) manda sobre esta guía. Crema `#fdf6ee` de fondo, noche `#202c3d` para el texto, lago `#1b3a52` para la navegación, pino `#1d6b57`, sol `#ffc94d`, sendero `#d9a66b` y la escala de cielo. El Naranja Foxy `#ff782d` es decorativo y nunca lleva texto encima; para texto naranja y detrás de texto blanco va Brasa `#b8420a`. Error `#a8261b`. Los bordes de controles usan `#8f7a62` para llegar a 3:1. |
| Tipografía | Títulos en Bricolage Grotesque, peso 800. Texto en Nunito, peso 600. Los documentos FoxMind usan Literata. La escala va de `--fmr-t-xs` a `--fmr-t-3xl` con razón 1,2. |
| Foco | Aro lago `#1b3a52` con separación blanca sobre superficies claras. Dentro de un elemento `fmr-oscuro` (el menú), aro sol `#ffc94d`. El contorno nunca se apaga: es transparente y se vuelve visible con colores forzados. |
| Ilustración | Escenas de Foxy en `apps/web/public/rediseno/`, catalogadas con su tamaño en [`assets.ts`](../../apps/shared-ui/rediseno/assets.ts). Son decorativas: `aria-hidden` y `alt` vacío. `public/brujula/` se conserva porque da el sprite, la mascota y los avatares. |
| Componentes | Se importan de [`apps/shared-ui/rediseno`](../../apps/shared-ui/rediseno/index.ts): botón, campo, tarjetas de opción, diálogo, casilla, pestañas, estados vacío, de carga y de error, avisos con acción («Deshacer»), panel lateral, menú de acciones, desplegable, zona para subir archivos, paleta de búsqueda, saldo de IA, menú principal y la cáscara del chat con su ventana de herramienta y tarjeta de resultado. La zona para subir no trae valores por defecto: cada flujo le pasa su tamaño máximo, sus tipos y su texto de ayuda, y la API valida de nuevo. Los avisos se dibujan dentro del elemento `fmr` y no se cierran mientras tienen el puntero o el foco encima. |
| Estilos por pantalla | Van en una carpeta `rediseno` dentro de los estilos de su funcionalidad (por ejemplo `features/identity/styles/rediseno/acceso.css`) y cumplen las mismas reglas de alcance y prefijo. |
| Comprobación | [`tests/rediseno-foundation.test.mjs`](../../tests/rediseno-foundation.test.mjs) verifica alcance y prefijo de todas las hojas de la capa, paleta, contraste de texto (4,5:1) y de foco (3:1), la fuente con su licencia y las imágenes. `node tests/helpers/rediseno/verificar.mjs` recorre los componentes a 375, 1024 y 1440 px y con teclado. |

Los tableros de cada corte están en `odd/tasks/rediseno-*.md` y sus registros, en `docs/work-log/2026-12-0*-root-rediseno-*.md` y `docs/work-log/2026-12-1*-root-rediseno-*.md`.

## Acceso

Iniciar sesión, Crear cuenta, Verificar correo, Nueva contraseña y Cancelar la eliminación usan el rediseño desde el corte 2. A la izquierda va una columna de lago con el logo, un mensaje y una escena de Foxy propia de cada pantalla; a la derecha, el formulario en una columna de 440 px. Por debajo de 900 px la columna de Foxy se oculta y el logo queda arriba del formulario.

Crear cuenta es una sola pantalla: el rol en dos tarjetas (Docente y Estudiante, sin ninguna elegida), nombre y apellido, correo y contraseña. Se aclara que el rol es permanente. Enviar sin rol avisa y lleva el foco a la primera tarjeta. Después de un envío aceptado aparece «Revisá tu correo» con la dirección y los pasos siguientes. Cuando la verificación ya está confirmada, la columna cambia a la escena de bienvenida y el formulario dice «Tu cuenta está lista, {nombre}» con el primer paso según el rol: armar un aula para docentes; entrar con el código del docente o empezar una carpeta de estudio para estudiantes. El destino es el mismo de antes.

Recuperar el acceso es un diálogo dentro de Iniciar sesión: «Olvidé mi contraseña» lo abre, pide sólo el correo y muestra adentro la respuesta genérica y la espera. Escape, la cruz o «Cancelar» lo cierran y devuelven el foco al enlace. La dirección `/forgot-password` lleva a `/sign-in?recuperar=1` con el diálogo abierto y conserva un destino `next` permitido; al cerrar se quita `recuperar` de la dirección. En pantallas angostas las dos acciones se apilan del mismo ancho.

Se conservan las reglas vigentes aunque la maqueta muestre otra cosa: contraseña de 16 a 128 caracteres, verificación por enlace (no por código), nombre y apellido separados. «Recordarme», la casilla de 13 años y los enlaces a términos no están: son decisiones abiertas (AC-3, AC-5 y AC-6 del [mapa](../verification/rediseno-migracion-mapa.md)). Los avisos del formulario quedan junto a lo que se envió y reciben el foco.

El envío y sus validaciones son los del contrato de identidad. Los textos del acceso usan voseo y el rol se llama Estudiante. [Identidad](../engineering/identity/README.md) · [Capturas](current/README.md#cuenta-y-acceso)

## Navegación e Inicio

El [menú único](../../apps/shared-ui/rediseno/menu.tsx), en lago, se arma en [`armazon-rediseno.tsx`](../../apps/web/src/application/navigation/armazon-rediseno.tsx). Por encima de 1000 px es una barra lateral que se puede plegar; la elección se guarda en el navegador. Por debajo pasa a una barra superior que abre el menú en un diálogo. Ambos roles tienen Inicio, Mis aulas, Agenda, Notificaciones (con contador de no leídas), búsqueda, saldo de IA, perfil y cerrar sesión. Foxy AI aparece para docentes y Mi estudio para estudiantes. Ayuda ya no está en el menú (AR-1). «Tus aulas» muestra todas las aulas activas, con desplazamiento, sólo con el menú expandido (AR-2). La búsqueda se abre con «Buscar» o Ctrl K: es un combobox que agrupa Aulas, Temas, Actividades, Materiales e «Ir a» y usa la consulta vigente.

Inicio abre con el banner pintado del rol, la fecha local, el saludo y las acciones. Debajo del resumen, el recorrido muestra como mucho tres eventos o entregas que quedan hoy, y se oculta si no hay ninguno. La burbuja del zorro indica lo más urgente: la primera entrega para revisar o la primera actividad abierta con su cierre. Cada actividad docente muestra «X de Y corregidas», cada actividad del estudiante con preguntas muestra cuántas respondió, y las aulas son destinos circulares con el avance del plan. El docente alterna entregas agrupadas por actividad y consultas, puede ordenar cada lista y confirma el aula al crear una actividad. El estudiante encuentra pendientes y acceso a Mi estudio. Ambos roles tienen una agenda del día y tarjetas de aulas. El contenido se centra con un máximo de 1200 px. En móvil, el plazo de una entrega estudiantil queda debajo del título. [Reglas de Inicio](../engineering/home/README.md) · [Capturas](current/README.md#inicio-avisos-y-perfil)

## Mis aulas

| Rol | Secciones |
|---|---|
| Docente | Plan, Muro, Biblioteca, Actividades, Progreso, Estudiantes, Historial y Ajustes |
| Estudiante | Plan, Muro, Biblioteca, Actividades, Mi progreso y Compañeros |

La lista abre con el banner clay de Foxy saludando junto a la escuelita, y debajo muestra el aviso del último borrador, las pestañas Activas, Archivadas y Borradores con contador y la búsqueda. Cada aula es una tarjeta con su portada, el grupo y «X de Y temas dados» como sendero. Los borradores se llaman siempre «Borrador», muestran «Paso N de 4» y se eliminan con «Eliminar borrador». El interior abre con un banner sobre la portada del aula, los accesos «por revisar» o «por hacer» y «temas trabajados», y la acción del rol (Invitar o Mi progreso). Las secciones son paradas en una barra desplazable. Plan presenta las unidades como un sendero de temas (dados en pino, el actual con aro naranja) y el tema seleccionado en una tarjeta con sus materiales y actividades. En móvil, Elegir tema abre un diálogo. Marcar como dado permanece en la cabecera del tema. Biblioteca empieza preguntando qué se quiere compartir: subir un archivo o escribir un apunte. El apunte tiene título y contenido, se publica como material de lectura y el estudiante lo lee en la app. En ambos casos se revisan descripción, organización y vínculos antes de publicar. Ajustes muestra el ciclo lectivo como dato de sólo lectura. Desde el corte 14 la corrección con IA es sólo a pedido: no hay interruptor en el aula y el docente pide «Corregir con Foxy» en cada entrega, con cargo a su saldo de IA. Progreso docente muestra entregas por actividad, distribución de notas publicadas y recorrido individual. Mi progreso muestra avance y devoluciones publicadas con una gráfica circular. [Reglas de Aulas](../engineering/classrooms/README.md) · [Capturas](current/README.md#mis-aulas)

### Crear y entrar

Crear aula se recorre en una ventana amplia: el riel lago muestra las cuatro paradas como sendero y la vista previa de la tarjeta, el escenario muestra el paso actual y el pie queda fijo con Guardar y salir, Atrás y la acción principal. Ofrece el catálogo completo de 7 portadas, con los mismos nombres que Ajustes. En celular la ventana ocupa la pantalla y las paradas forman una fila. Crear carpeta conserva su asistente de cuatro pasos con vista previa y revisión editable. Los datos, permisos y mensajes son propios de cada dominio. Estudio permite vincular un aula en El programa, importar su plan y editar la copia. Guardar y salir permite volver desde Borradores. El aula se crea al confirmar. El estudiante que se une por código revisa el destino y confirma la inscripción. Puede aceptar o rechazar una invitación desde Mis aulas o al abrir su aviso. [Capturas de los asistentes](current/README.md#mis-aulas)

### Actividades y devolución

Crear actividad abre «Nueva actividad», que ofrece crear con Foxy o a mano. A mano, el espacio enfocado tiene dos pasos: «La actividad» (tipo, temas, consigna y preguntas) y «Corrección y entrega» («Cómo se corrige», plazo y vista previa). La generación requiere la idea docente y abre su resultado como borrador privado editable. Lectura y resolución mantienen una cabecera compacta y acciones inferiores; el cuestionario presenta una pregunta a la vez. El estudiante puede volver a editar desde la revisión. La confirmación emite un comprobante compacto y permite consultar lo entregado. La corrección docente prioriza trabajo, rúbrica y devolución; la sugerencia de Foxy se abre a demanda y no genera al abrir la pantalla. Sólo publicar revela la versión revisada al estudiante. [Autoría](../engineering/activities/authoring.md) · [Participación](../engineering/activities/participation.md) · [Calificación](../engineering/grading/README.md)

## Foxy y Carpetas de estudio

Las herramientas docentes de Foxy, su menú, sus resultados y «Llevar al aula» siguen la [maqueta aprobada el 2026-12-28](../../design/foxy-herramientas/README.md): opciones a la vista con dibujos propios, partes que se tocan en cualquier orden y la hoja que se arma al costado. Las piezas comunes están en [`apps/shared-ui/rediseno/herramientas/`](../../apps/shared-ui/rediseno/herramientas) y lo propio de Foxy docente, en `features/foxy/styles/rediseno/`.

Las herramientas de Mi estudio usan esas mismas piezas y siguen su [maqueta del 2026-12-29](../../design/estudio-herramientas/README.md): el tema, los materiales y lo propio de cada una, con «Así va a quedar» al lado. La hoja de preguntas es una sola: se ve en la ventana, en la tarjeta del chat, al resolver y en el informe. «Organizar mi repaso» conserva su pantalla.

El chat ocupa el espacio disponible y reúne contexto, historial, herramientas, creaciones y biblioteca en una barra compacta. Nuevo chat tiene etiqueta visible. Los paneles conservan el borrador. Los mensajes muestran el avatar o las iniciales de la cuenta y el avatar de Foxy. La espera distingue envío, cola y procesamiento. En el chat general docente sin fuentes, el texto de una respuesta compatible aparece por partes. Detener conserva el foco mientras crece el texto. Cuando se cancela una operación, el chat retira el parcial y muestra el estado confirmado.

| Superficie | Docente | Estudiante |
|---|---|---|
| Contexto | Elige General, aula completa o un conjunto acotado de temas y fuentes | Trabaja en su carpeta, elige temas y consulta la procedencia de las fuentes |
| Adjuntos | Incorpora PDF, DOC, DOCX, PPT o PPTX privados, con un máximo de seis archivos y 20 MB acumulados | Puede guardar además una copia como material de carpeta mediante una elección explícita |
| Herramientas | Ofrece planes de clase, actividades, quizzes con formato, rúbricas, apuntes y visuales. Cada propuesta exige una idea y revisión | Ofrece ayuda para entender temas, apuntes, esquemas e imágenes, prácticas, preparación de evaluaciones y organización del repaso |
| Creaciones | Lee, edita y descarga. Compartir abre los pasos de Biblioteca o el traspaso a un borrador de TP | Lee y descarga recursos privados, incluidas las imágenes. Las prácticas incluyen consignas descargables y devolución al finalizar |

Materiales y Plan ofrece filtros, procedencia, compatibilidad con Foxy, apertura y descarga. Estudiar prepara una consulta para un tema. Abrir un DOCX muestra el texto disponible y Descargar conserva el original. Quitar material, eliminar carpeta y agregar sesiones a Agenda abren confirmaciones dentro de FoxMind. Cancelar o Escape conserva el contexto y devuelve el foco. [Foxy](../engineering/ai/foxy.md) · [Estudio](../engineering/study/README.md) · [Capturas](current/README.md#foxy-mi-estudio-y-agenda)

Mi estudio abre con el banner clay de Foxy leyendo sobre sus libros y «Seguí donde quedaste»: la carpeta activa más reciente con su próximo repaso agendado y su tema más flojo. El tema más flojo usa el mismo umbral que el riel (menos de 0,8 de promedio). Se oculta mientras se busca o filtra. Cada tarjeta muestra «N de M temas practicados» como sendero en pino. Separa Activas, Borradores y Archivadas. Crear carpeta recorre identidad, origen del recorrido, unidades y temas, y revisión. El origen es una sola pregunta («Del aula», «De mi programa» o «A mano»). La única aula disponible queda elegida si no se llegó desde un enlace, y «A mano» no pide archivo: arranca con una unidad vacía. Guardar y salir conserva el paso para retomarlo.

En la carpeta, «Herramientas» abre un menú en la barra del chat con el mismo catálogo que la bienvenida: «Entender el tema» y «Practicar y prepararte». Se usa con flechas y Escape y sigue disponible después de enviar un mensaje. Cada herramienta tiene su color y su dibujo. El aviso de material legible aparece antes de escribir. Cada pregunta de la hoja dice cómo va con su número y su marca, además del color: respondida, bien, por completar o para repasar. El repaso va en tres pasos (Fecha, Temas, Horarios) que validan antes de avanzar, y las sesiones se revisan antes de agregarlas a Agenda. El historial permite renombrar conversaciones sin alterar sus mensajes.

Foxy dice con qué trabaja: «Trabajando con» y el aula (aula completa o los temas elegidos), o «Ideas generales · tus adjuntos». La bienvenida y el menú agrupan las herramientas en «Para tu clase» (plan, actividad, quiz y rúbrica) y «Para explicar» (apunte y esquemas), y «Retomá» lista las tres últimas creaciones. El formulario ocupa el lugar del composer mientras está abierto, salvo debajo de 720 px, donde se abre como diálogo. El quiz es una herramienta propia, con «Formato de preguntas» (opción múltiple, verdadero o falso o mixto) y cantidad.

## Agenda

La agenda abre con el banner clay (Foxy en su escritorio señalando el calendario) y la acción Crear evento debajo del texto. Mes, Semana y Día se eligen con pestañas segmentadas; el día elegido se marca en lago, con su contador en sol, y el panel del día lleva una banda celeste. Los títulos de día respetan la ortografía («Martes, 24 de noviembre») y «Día completo» no se corta en la columna de la hora. Los colores de los eventos son los que elige cada persona. Mes es la vista inicial en escritorio y móvil. Mes, Semana y Día comparten la fecha seleccionada. Un enlace explícito puede abrir otra vista. El panel de Mes se muestra a la derecha en escritorio y debajo del calendario en pantallas angostas. Al elegir una fecha, el foco llega al panel. Las fichas reúnen hora, tipo y color. El detalle y su confirmación se abren sobre el calendario. El editor presenta el tipo, fecha y horas, repetición y anticipación del aviso. Desde el corte 12 hay 7 tipos (clase, reunión, tarea, evaluación, estudio, recordatorio y otro), y el color de cada tipo se elige con «Cambiar colores» y se guarda en el navegador. La repetición admite «de lunes a viernes», «el n-ésimo día de la semana de cada mes» y «días a elección», siempre con final y hasta 53 ocurrencias. Los repasos confirmados desde Estudio enlazan al examen y a su carpeta. [Reglas de Agenda](../engineering/agenda/README.md) · [Capturas](current/README.md#foxy-mi-estudio-y-agenda)

## Notificaciones

Desde el corte 13 (13a) la bandeja usa el rediseño dentro del armazón nuevo. La cabecera dice cuántos avisos quedan sin leer o «Estás al día.», con «Marcar todas como leídas» al costado. «Todas» y «Sin leer» forman un segmentado con el conteo de la cuenta en sol. Los tipos son chips y el elegido va relleno en noche. Los avisos se agrupan en Hoy, Ayer, Esta semana y Anteriores. Cada fila tiene un sello redondo por tipo, en naranja suave si está sin leer, el título, el detalle, el aula y la hora, y un punto naranja de sin leer. Al costado van la acción y «marcar leída» o «no leída». Los vacíos muestran a Foxy y dicen qué falta según el filtro. En celular las acciones bajan debajo del texto. No hay «Deshacer» ni agrupación de entregas. El enlace a los avisos por correo de la maqueta tampoco entra (PE-4). La lectura se puede revertir y conserva las páginas abiertas. Si una lectura ya se guardó y falla la actualización de la bandeja, se conserva la confirmación y aparece un reintento de consulta.

Los avisos de Agenda y de invitación abren su detalle sobre la bandeja: el detalle y el editor de Agenda, y la invitación con la misma vista previa del aula que Mis aulas, con «Ahora no» y «Sumarme a esta aula»; cerrar devuelve el foco a la acción de origen o al filtro activo cuando la fila ya no se muestra. Revisar una invitación no inscribe al estudiante. El aviso de un recurso retirado presenta una explicación en rojo sin navegar al destino. [Reglas de la bandeja](../engineering/home/README.md#bandeja-unificada) · [Registro de paridad](../work-log/2026-11-16-root-notifications-exact.md)

## Perfil y configuración de cuenta

Desde el corte 13b, Mi perfil usa el rediseño y reúne lo que era Configuración (PE-3), dentro del armazón y sin banner. Es una columna de tarjetas, como `#/perfil` de la maqueta. La primera tarjeta presenta la cuenta: avatar, nombre, rol y correo, y «Cambiar avatar». Después vienen «Tus datos» (nombre y apellido separados, y el correo hundido y de sólo lectura), «Saldo de IA» (el mismo detalle que el panel del menú), «Contraseña» y «Tu cuenta», con un renglón por acción. El avatar se elige en un diálogo con el catálogo: iniciales y cuatro Foxy, sin subir fotos (PE-2), y la opción elegida va en naranja. Guardar cambios aplica nombres y avatar juntos. Eliminar la cuenta, sólo con su bandera, es un botón de contorno rojo que abre un diálogo con las reglas vigentes (PE-6). Los avisos por correo y el resumen semanal de la maqueta no entran (PE-4). Hoja: `apps/web/src/features/identity/styles/rediseno/perfil.css`. [Identidad](../engineering/identity/README.md) · [Capturas](current/README.md#cuenta-y-acceso)

## Componentes y estados

Pestañas, calendarios y diálogos ajustan los controles compartidos a cada flujo. [Controles compartidos](../../apps/shared-ui/rediseno/controles.tsx)

| Elemento | Implementación |
|---|---|
| Selector Activas, Archivadas y Borradores | [Pestañas de Mis aulas](../../apps/web/src/features/classrooms/collection/ColeccionAulas.tsx) y [colección de carpetas](../../apps/web/src/features/study/folders/study-folder-collection.tsx) |
| Navegación y chat | [Armazón del rediseño](../../apps/web/src/application/navigation/armazon-rediseno.tsx) y [cáscara del chat](../../apps/shared-ui/rediseno/chat.tsx) |
| Herramientas y espera | [Ventana de herramienta](../../apps/shared-ui/rediseno/chat-herramienta.tsx) y [«Foxy trabajando»](../../apps/shared-ui/rediseno/foxy-trabajando.tsx), el único cargador: Foxy que se balancea, el título y la etapa. Sin etapas espera con puntos; con etapas reales del servidor (FX-5) dibuja el sendero. Pasados 12 s avisa que tarda. La versión compacta va dentro de listas y del chat. |
| Posición de lectura y mensajes nuevos | [useChatFollow](../../apps/shared-ui/use-chat-follow.ts) |
| Pasos, portadas y revisión | [Asistente de aula](../../apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx) y sus estilos en `apps/web/src/features/classrooms/styles/rediseno/` |
| Carga de programa y análisis al crear aula | [ClassroomProcessing](../../apps/web/src/features/classrooms/creation/ClassroomProcessing.tsx), estados reales e indeterminados; [comparación con UI Lab](../verification/product-parity/classrooms-collection/README.md#carga-del-programa-y-análisis-de-foxy) |
| Confirmaciones de Estudio | [StudyConfirmation](../../apps/web/src/features/study/ui/study-confirmation.tsx) |

Los estados de carga y guardado indican la operación. Un vacío explica qué falta y ofrece la acción permitida. Los errores recuperables conservan los datos ingresados. Para verificar un cambio, comprobá foco, teclado, contraste, tamaño de controles, movimiento reducido y ajuste al ancho real. [Evidencia](../verification/README.md) · [Política documental](../documentation-policy.md)

## Accesibilidad

Cada persona elige tamaño (100, 115, 130 o 150 %), contraste, fuente, espaciado y movimiento en el panel «Accesibilidad». El botón va siempre con la palabra escrita: en el pie del menú, en la barra de arriba del celular, en las pantallas de acceso y en Mi perfil. De fábrica la aplicación se ve igual que sin el panel.

Al construir o cambiar una pantalla:

- **Medidas.** La letra va en unidades relativas, con las variables `--fmr-t-*`. Una altura fija en píxeles deja de servir cuando el texto crece.
- **Colores.** Salen de `tokens.css`. El contraste alto pisa esas variables, así que un color escrito a mano no cambia de tema.
- **Interlineado.** Se escribe `max(valor, var(--fmr-il-…))`, para que «Espaciado amplio» lo alcance.
- **Columnas.** Con texto grande tienen que poder bajar de renglón. Las reglas para esos casos están en [`accesibilidad.css`](../../apps/shared-ui/rediseno/accesibilidad.css).
- **Comprobación.** Con todo al máximo, a 375 y 1280 px, nada desborda, se corta ni mide menos de 24 px. Lo miden la galería (`node tests/helpers/rediseno/verificar.mjs`) y [`accesibilidad-browser`](../../tests/accesibilidad-browser.test.mjs), que recorre la aplicación real.

Para lector de pantalla y teclado:

- **Nombres.** El nombre de un control contiene el texto que se ve. Si `aria-label` diría otra cosa, no va; lo que falte se agrega con `.fmr-solo-lector`.
- **Títulos.** Un `h1` por pantalla y ningún salto de nivel. La página dice en su título la sección y el aula.
- **Color.** Un estado tiene además texto o forma.
- **Errores.** El campo lleva `aria-invalid` y `aria-describedby` hacia su texto. Si el foco no va al campo, el error se anuncia (`anunciar` en `Campo`).
- **Avisos.** Lo que cambia solo se dice una vez, en una zona que ya está en la página. El chat usa `AnuncioRespuesta`; el texto que se va escribiendo no se lee en vivo.
- **Ventanas.** El foco entra al abrir, Escape cierra y el foco vuelve a quien la abrió.
- **Esquemas.** `DiagramList` da la versión en lista.
- **Comprobación.** [`lector-browser`](../../tests/lector-browser.test.mjs) recorre las pantallas, y [`lector-recorridos-browser`](../../tests/lector-recorridos-browser.test.mjs), las tareas completas sin mouse. Escuchar con un lector real lo hace una persona, con los [guiones](../verification/accesibilidad-guiones-lector.md).

Para «Escuchar», que lee el contenido en voz alta y no reemplaza al lector de pantalla:

- **Dónde va.** En textos largos. `ConEscuchar` envuelve lo que lee; si el botón va en otro lado, la zona lleva `data-lectura` y cada parte que se lee, `data-leer`. En una respuesta de Foxy lo agrega `AccionesMensaje`.
- **Qué lee.** Lo que se ve en la página: no lee botones, campos, dibujos ni `.fmr-solo-lector`. Una imagen se lee por su descripción, un esquema por su lista y una celda con el nombre de su columna. Lo que haga falta excluir lleva `data-no-leer`.
- **Voz.** Sólo voces en español que el navegador declara instaladas en el dispositivo. Todo pasa por [`lector.ts`](../../apps/shared-ui/lectura/lector.ts); ninguna pantalla llama al sintetizador por su cuenta. Sin una voz así el botón no aparece y el panel explica cómo sumarla.
- **Mientras suena.** No anuncia nada, para no tapar la voz. La oración queda marcada con `--fmr-resalte` y la página la acompaña, salvo que la persona se haya ido a mirar otra parte. Se corta al cambiar de pantalla.
- **Comprobación.** [`lectura`](../../tests/lectura.test.mjs) y [`lectura-browser`](../../tests/lectura-browser.test.mjs), con una voz simulada. Oír una voz real lo hace una persona, con los [guiones](../verification/accesibilidad-guiones-lector.md).

Cómo se guardan las preferencias está en la [guía de identidad](../engineering/identity/README.md).

## Saldo mensual de IA

El [saldo de IA](../../apps/shared-ui/rediseno/saldo.tsx) va al pie del menú. Muestra el porcentaje usado (consumido más reservado sobre el límite), sin montos en dólares, y llega a 100 % sólo cuando no queda saldo. Al abrirlo se ve un panel con el uso por herramienta y la renovación en hora de Buenos Aires. Al 80 % aparece un aviso y al 100 % una ventana, una vez por mes y por cuenta; el navegador recuerda que ya se mostraron (AR-6). Cada cuenta tiene un único límite, el saldo mensual: el tope diario por usuario se quitó en el corte 15 y sólo queda el tope diario global. [Reglas del saldo](../engineering/ai/README.md) · [Capturas](current/README.md#inicio-avisos-y-perfil)
