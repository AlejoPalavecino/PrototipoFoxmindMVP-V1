# Experiencia de usuario de FoxMind

Esta guía describe la experiencia en `main` al 18 de noviembre de 2026, más el piloto Expedición del 24 de noviembre (acceso, barra lateral e Inicio) y sus extensiones a Mis aulas, Agenda, Notificaciones y Perfil, Mi estudio y Foxy, todavía sin integrar. Las acciones dependen de la cuenta, el contexto y los permisos del recurso. La galería recorre la aplicación compilada con cuentas sintéticas. Las comparaciones con UI Lab documentan las decisiones que dieron origen a la interfaz. [Galería vigente](current/README.md) · [Referencia aprobada](../../design/foxmind-ui-lab/IMPLEMENTATION-PLAN.md)

La [maqueta de rediseño](../../design/foxmind-rediseno/README.md) del 5 de diciembre de 2026 propone la interfaz y los flujos completos de docente, estudiante y acceso a partir de la auditoría de ese día. El usuario la aprobó el 7 de diciembre de 2026 como referencia para migrar la aplicación: esta guía sigue describiendo la app tal como está, y cada pantalla pasa a regirse por la maqueta recién cuando se migra. Incluye la presentación decidida para el saldo de IA (un solo límite mensual, en porcentaje), [pendiente de implementar](../engineering/ai/README.md#tope-diario-por-usuario).

La [maqueta HTML interactiva](../../design/foxmind-ui-lab/01-foxmind.html) incluye el semáforo propuesto en Inicio docente y las fichas en Aula → Estudiantes. [Recorrido y reglas](../product/acompanamiento-docente-propuesta.md).

## Rediseño: capa nueva (en migración)

El 7 de diciembre de 2026 el usuario aprobó el [mapa de migración](../verification/rediseno-migracion-mapa.md) y autorizó los cimientos. La migración va pantalla por pantalla: hasta el corte de cierre, las pantallas migradas usan esta capa y las demás siguen con Expedición, que se describe abajo y no cambia.

| Decisión | Cómo aplicarla |
|---|---|
| Alcance | La capa sólo alcanza a lo que está dentro de un elemento con la clase `fmr`, que la pantalla migrada pone en su raíz. No toca `:root`, `html` ni `body`. |
| Variables | Están en [`apps/shared-ui/rediseno/tokens.css`](../../apps/shared-ui/rediseno/tokens.css), todas con prefijo `--fmr-`. Los valores son los de la maqueta: línea `#e6d9c8`, error `#a8261b`, radios de 10, 14 y 20 px, y tres niveles de elevación. Los colores de marca coinciden con `brand-tokens.css`. |
| Tipografía | Títulos en Bricolage Grotesque, peso 800. Texto en Nunito, peso 600. La escala va de `--fmr-t-xs` a `--fmr-t-3xl` con razón 1,2. |
| Foco | Aro lago `#1b3a52` con separación blanca sobre superficies claras. Dentro de un elemento `fmr-oscuro` (el menú), aro sol `#ffc94d`. El contorno nunca se apaga: es transparente y se vuelve visible con colores forzados. |
| Ilustración | Siete escenas de Foxy en `apps/web/public/rediseno/`, catalogadas con su tamaño en [`assets.ts`](../../apps/shared-ui/rediseno/assets.ts). |
| Componentes | Se importan de [`apps/shared-ui/rediseno`](../../apps/shared-ui/rediseno/index.ts), no de la entrada común. Hoy: casilla y opción (`Marca`), pestañas, estados vacío, de carga y de error, avisos con acción («Deshacer»), panel lateral (`Panel`, sobre el diálogo nativo), menú de acciones, desplegable propio y zona para subir archivos. La zona para subir no trae valores por defecto: cada flujo le pasa su tamaño máximo, sus tipos y su texto de ayuda, y la API valida de nuevo. Menú y desplegable se dibujan junto a su botón. Con un panel abierto, los avisos se dibujan dentro del panel: un diálogo modal deja inerte lo que queda afuera. Sus clases llevan prefijo `fmr-`. Los avisos se dibujan dentro del elemento `fmr`, no en `body`, y no se cierran mientras tienen el puntero o el foco encima. |
| Galería de prueba | `node tests/helpers/rediseno/verificar.mjs` arma una aplicación descartable con la cascada real, recorre los componentes a 375, 1024 y 1440 px y con teclado, y la apaga. No es una ruta de producción. |
| Comprobación | [`tests/rediseno-foundation.test.mjs`](../../tests/rediseno-foundation.test.mjs) verifica alcance y prefijo de todas las hojas de la capa, paleta, contraste de texto (4,5:1) y de foco (3:1), la fuente con su licencia y las imágenes. |

Una pantalla migrada no debe quedar dentro del contenedor `#foxmind-product.fm3d-theme`: las hojas anteriores ganan por especificidad ahí adentro. Ese cambio lo hace el primer corte de pantalla, no los cimientos.

## Lenguaje visual Expedición

Expedición reemplaza a Brújula en el acceso, la barra lateral privada, Inicio, Mis aulas, Agenda, Notificaciones, Mi perfil, Configuración, Mi estudio y Foxy AI. La experiencia de Mi estudio y Foxy sigue la maqueta aprobada de `design/foxy-mi-estudio/` y todavía no está integrada. [Tablero del piloto](../../odd/tasks/expedition-visual.md) · [Tablero de Mis aulas](../../odd/tasks/expedition-classrooms.md) · [Tablero de Notificaciones y Perfil](../../odd/tasks/expedition-notifications-profile.md) · [Maquetas aprobadas](../../design/auth-home-refresh/expedicion.html) · [Maqueta de Mis aulas](../../design/mis-aulas/index.html) · [Tablero de Mi estudio y Foxy](../../odd/tasks/expedition-studio-foxy.md) · [Maqueta de Mi estudio y Foxy](../../design/foxy-mi-estudio/index.html)

| Decisión | Cómo aplicarla |
|---|---|
| Marca | La [guía de marca](../../apps/web/public/brand/README.md) manda sobre esta guía. Sus colores están en [`brand-tokens.css`](../../apps/web/src/application/shell/styles/brand-tokens.css) y `tests/brand-foundation.test.mjs` comprueba que Expedición los respete. El logo es el oficial (Foxy clay + wordmark dibujado): en la barra lateral, marca de 38 px y wordmark crema, y con la barra plegada queda sólo la marca. En el acceso va el logo horizontal. El wordmark no se escribe con una fuente. La pestaña usa el favicon «cara». |
| Color y contraste | Paleta de valle definida en [`expedition-tokens.css`](../../apps/web/src/application/shell/styles/expedition-tokens.css): lago `#1b3a52` para la navegación y la selección activa, pino `#1d6b57`, cielo `#d6ebf7`, sol `#ffc94d`, sendero `#d9a66b` y violeta `#6d5bd0`. El fondo general de las vistas privadas y del acceso es crema `#fdf6ee`. El Naranja Foxy `#ff782d` es decorativo (paradas, barras, puntos) y nunca lleva texto encima ni se usa para texto. Para texto naranja y detrás de texto blanco va Brasa `#b8420a` (5,49:1 sobre blanco y 5,13:1 sobre crema). Sobre el lago, el texto de navegación `#c4d6e4` da 7,94:1 y las etiquetas `#93b0c6`, 5,22:1. |
| Tipografía y jerarquía | Nunito en toda la app, incluido el acceso. Títulos en peso 900 y texto de apoyo en 600. Expedición no agrega fuentes. |
| Ilustración | Los banners son escenas clay 3D de Foxy (guía de marca, sección 4), en [`brand-banners.css`](../../apps/web/src/application/shell/styles/brand-banners.css), que carga última. Cada escena deja la izquierda en crema para el texto y pone a Foxy a la derecha. Se muestra entera (`auto 100%`) anclada a la derecha sobre crema, en 2400 px en compu y 1200 px por debajo de 760 px. Inicio y el acceso usan paisajes clay sin personajes (atardecer con la escuelita para docente y río para estudiante) con el Foxy clay que saluda (`/brand/foxy-saludo-640.webp`) encima. Todo es decorativo: `aria-hidden` y `alt` vacío. El zorro puede decir una frase o lo más urgente en una burbuja. `tests/brand-banners.test.mjs` fija imágenes, tamaños y cascada. Los estados (`foxmind-3d/states/`: vacío, éxito y no disponible) son Foxy clay sobre transparente, y las 7 portadas de aula (`foxmind-3d/covers/`) son escenas clay sin Foxy sobre la misma mesa, sin lila. `tests/brand-clay-states-covers.test.mjs` fija tamaños, transparencia y ausencia de lila. |
| Sendero | El recorrido se dibuja con paradas (círculos con aro) unidas por un trazo punteado: los pasos del registro, el recorrido del día y las actividades de Inicio. Usá este motivo sólo cuando el contenido sea una secuencia o una lista de pasos. |
| Foco | Sobre superficies claras, contorno azul `#2463c9`. Sobre el lago, contorno sol `#ffc94d` de 3 px (al menos 3:1). |

Cada variante de componente debe verificarse sobre su superficie real y en la app, no sólo en la maqueta: las hojas Brújula todavía cargadas pueden ganar por especificidad. [Cómo se cargan los estilos](../engineering/frontend/README.md#composición-y-contratos) · [Capturas](current/README.md)

## Acceso

Iniciar sesión, Crear cuenta, Verificar correo, Recuperar acceso y Nueva contraseña muestran el paisaje a pantalla completa con el formulario en una tarjeta. Arriba hay un acceso para pasar entre ingresar y registrarse. El zorro guía tiene una frase por vista; en celular asoma detrás de la tarjeta.

Crear cuenta se recorre en tres paradas:

1. **Tu rol.** Tarjetas con avatar y qué puede hacer cada rol. No se avanza sin elegir uno y se aclara que el rol es permanente.
2. **Tus datos.** Muestra el rol elegido con la opción Cambiar. Volver conserva lo escrito.
3. **Tu correo.** Después de un envío aceptado aparece «Revisá tu correo» con la dirección y los pasos siguientes.

El envío y sus validaciones son los del contrato de identidad. Los textos del acceso usan voseo y el rol se llama Estudiante. [Identidad](../engineering/identity/README.md) · [Capturas](current/README.md#cuenta-y-acceso)

## Navegación e Inicio

La barra lateral privada usa el lago de Expedición en toda la app. La sección actual va en blanco con una marca naranja. Saldo de IA, Ayuda y cuenta quedan juntos al pie, y Ayuda es una fila que abre el diálogo de orientación. Por encima de 1000 px, la barra puede quedar expandida (232 px) o plegada a iconos (76 px). La elección se guarda en el navegador. En anchos menores, el menú compacto devuelve el foco al control de origen al cerrarse. Ambos roles tienen Inicio, Mis aulas, Agenda, búsqueda, Notificaciones y acceso directo a Mi perfil. Foxy AI aparece para docentes y Mi estudio para estudiantes. «Tus aulas» muestra hasta tres accesos con puntos de color y nombres completos, tanto en la barra expandida como al abrir el menú móvil. Dentro del chat móvil, el menú se integra en su barra de contexto.

Inicio abre con el banner pintado del rol, la fecha local, el saludo y las acciones. Debajo del resumen, el recorrido muestra como mucho tres eventos o entregas que quedan hoy, y se oculta si no hay ninguno. La burbuja del zorro indica lo más urgente: la primera entrega para revisar o la primera actividad abierta con su cierre. Cada actividad docente muestra «X de Y corregidas», cada actividad del estudiante con preguntas muestra cuántas respondió, y las aulas son destinos circulares con el avance del plan. El docente alterna entregas agrupadas por actividad y consultas, puede ordenar cada lista y confirma el aula al crear una actividad. El estudiante encuentra pendientes y acceso a Mi estudio. Ambos roles tienen una agenda del día y tarjetas de aulas. El contenido se centra con un máximo de 1200 px. En móvil, el plazo de una entrega estudiantil queda debajo del título. [Reglas de Inicio](../engineering/home/README.md) · [Capturas](current/README.md#inicio-búsqueda-y-notificaciones)

## Mis aulas

| Rol | Secciones |
|---|---|
| Docente | Plan, Muro, Biblioteca, Actividades, Progreso, Estudiantes, Historial y Ajustes |
| Estudiante | Plan, Muro, Biblioteca, Actividades, Mi progreso y Compañeros |

La lista abre con el banner clay de Foxy saludando junto a la escuelita, y debajo muestra el aviso del último borrador, las pestañas Activas, Archivadas y Borradores con contador y la búsqueda. Cada aula es una tarjeta con su portada, el grupo y «X de Y temas dados» como sendero. Los borradores se llaman siempre «Borrador», muestran «Paso N de 4» y se eliminan con «Eliminar borrador». El interior abre con un banner sobre la portada del aula, los accesos «por revisar» o «por hacer» y «temas trabajados», y la acción del rol (Invitar o Mi progreso). Las secciones son paradas en una barra desplazable. Plan presenta las unidades como un sendero de temas (dados en pino, el actual con aro naranja) y el tema seleccionado en una tarjeta con sus materiales y actividades. En móvil, Elegir tema abre un diálogo. Marcar como dado permanece en la cabecera del tema. Biblioteca empieza preguntando qué se quiere compartir: subir un archivo o escribir un apunte. El apunte tiene título y contenido, se publica como material de lectura y el estudiante lo lee en la app. En ambos casos se revisan descripción, organización y vínculos antes de publicar. Ajustes muestra el ciclo lectivo como dato de sólo lectura y la corrección asistida como un interruptor con su estado escrito («Activada» o «Desactivada») y lo que hace: con cada entrega nueva, Foxy prepara una propuesta privada que usa el saldo de IA del docente. Si el servicio no está disponible no se puede activar, y se explica por qué. Progreso docente muestra entregas por actividad, distribución de notas publicadas y recorrido individual. Mi progreso muestra avance y devoluciones publicadas con una gráfica circular. [Reglas de Aulas](../engineering/classrooms/README.md) · [Capturas](current/README.md#mis-aulas)

### Crear y entrar

Crear aula se recorre en una ventana amplia: el riel lago muestra las cuatro paradas como sendero y la vista previa de la tarjeta, el escenario muestra el paso actual y el pie queda fijo con Guardar y salir, Atrás y la acción principal. Ofrece el catálogo completo de 7 portadas, con los mismos nombres que Ajustes. En celular la ventana ocupa la pantalla y las paradas forman una fila. Crear carpeta conserva su asistente de cuatro pasos con vista previa y revisión editable. Los datos, permisos y mensajes son propios de cada dominio. Estudio permite vincular un aula en El programa, importar su plan y editar la copia. Guardar y salir permite volver desde Borradores. El aula se crea al confirmar. El estudiante que se une por código revisa el destino y confirma la inscripción. Puede aceptar o rechazar una invitación desde Mis aulas o al abrir su aviso. [Capturas de los asistentes](current/README.md#creación-e-ingreso)

### Actividades y devolución

Crear actividad abre directamente el espacio enfocado Alcance → Contenido → Revisión. El primer paso reúne temas o unidades, tipo y modo manual/Foxy. La generación requiere la idea docente y abre su resultado como borrador privado editable. Lectura y resolución mantienen una cabecera compacta y acciones inferiores; el cuestionario presenta una pregunta a la vez. El estudiante puede volver a editar desde la revisión. La confirmación emite un comprobante compacto y permite consultar lo entregado. La corrección docente prioriza trabajo, rúbrica y devolución; la sugerencia de Foxy se abre a demanda y no genera al abrir la pantalla. Sólo publicar revela la versión revisada al estudiante. [Autoría](../engineering/activities/authoring.md) · [Participación](../engineering/activities/participation.md) · [Calificación](../engineering/grading/README.md)

## Foxy y Carpetas de estudio

El chat ocupa el espacio disponible y reúne contexto, historial, herramientas, creaciones y biblioteca en una barra compacta. Nuevo chat tiene etiqueta visible. Los paneles conservan el borrador. Los mensajes muestran el avatar o las iniciales de la cuenta y el avatar de Foxy. La espera distingue envío, cola y procesamiento. En el chat general docente sin fuentes, el texto de una respuesta compatible aparece por partes. Detener conserva el foco mientras crece el texto. Cuando se cancela una operación, el chat retira el parcial y muestra el estado confirmado.

| Superficie | Docente | Estudiante |
|---|---|---|
| Contexto | Elige General, aula completa o un conjunto acotado de temas y fuentes | Trabaja en su carpeta, elige temas y consulta la procedencia de las fuentes |
| Adjuntos | Incorpora PDF, DOC, DOCX, PPT o PPTX privados, con un máximo de seis archivos y 20 MB acumulados | Puede guardar además una copia como material de carpeta mediante una elección explícita |
| Herramientas | Ofrece planes de clase, actividades, quizzes con formato, rúbricas, apuntes y visuales. Cada propuesta exige una idea y revisión | Ofrece ayuda para entender temas, apuntes, esquemas e imágenes, prácticas, preparación de evaluaciones y organización del repaso |
| Creaciones | Lee, edita y descarga. Compartir abre los pasos de Biblioteca o el traspaso a un borrador de TP | Lee y descarga recursos privados, incluidas las imágenes. Las prácticas incluyen consignas descargables y devolución al finalizar |

Materiales y Plan ofrece filtros, procedencia, compatibilidad con Foxy, apertura y descarga. Estudiar prepara una consulta para un tema. Abrir un DOCX muestra el texto disponible y Descargar conserva el original. Quitar material, eliminar carpeta y agregar sesiones a Agenda abren confirmaciones dentro de FoxMind. Cancelar o Escape conserva el contexto y devuelve el foco. [Foxy](../engineering/ai/foxy.md) · [Estudio](../engineering/study/README.md) · [Capturas](current/README.md#foxy-y-carpetas-de-estudio)

Mi estudio abre con el banner clay de Foxy leyendo sobre sus libros y «Seguí donde quedaste»: la carpeta activa más reciente con su próximo repaso agendado y su tema más flojo. El tema más flojo usa el mismo umbral que el riel (menos de 0,8 de promedio). Se oculta mientras se busca o filtra. Cada tarjeta muestra «N de M temas practicados» como sendero en pino. Separa Activas, Borradores y Archivadas. Crear carpeta recorre identidad, origen del recorrido, unidades y temas, y revisión. El origen es una sola pregunta («Del aula», «De mi programa» o «A mano»). La única aula disponible queda elegida si no se llegó desde un enlace, y «A mano» no pide archivo: arranca con una unidad vacía. Guardar y salir conserva el paso para retomarlo.

En la carpeta, «Herramientas» abre un menú en la cabecera con el mismo catálogo que la bienvenida: «Para estudiar» y «Más herramientas». Se usa con flechas y Escape y sigue disponible después de enviar un mensaje. El riel (temas, materiales y próximo repaso) se pliega a una tira de 76 px y la elección se recuerda en el dispositivo. El formulario de una herramienta se monta sobre el composer y comparte su cuadro de texto. El botón dice la acción («Preparar práctica») y, si el cuadro queda vacío, se envía la idea de partida. Los temas elegidos aparecen como fichas en el composer, y el aviso de material legible aparece antes de escribir. La práctica presenta una pregunta por pantalla con un sendero de paradas: pino si salió bien, sendero si hay que repasarla, celeste si está respondida y anillo lago en la actual. Al finalizar, «¿Y ahora?» ofrece «Practicar lo que falló» y «Organizar mi repaso» con esos temas. El repaso va en tres pasos (Fecha, Temas, Horarios) que validan antes de avanzar, y las sesiones se revisan antes de agregarlas a Agenda. El historial permite renombrar conversaciones sin alterar sus mensajes.

Foxy dice con qué trabaja: «Trabajando con» y el aula (aula completa o los temas elegidos), o «Ideas generales · tu biblioteca». La bienvenida y el menú agrupan las herramientas en «Para tu clase» (plan, actividad, quiz y rúbrica) y «Para explicar» (apunte y esquemas), y «Retomá» lista las tres últimas creaciones. El formulario ocupa el lugar del composer mientras está abierto, salvo debajo de 720 px, donde se abre como diálogo. El quiz es una herramienta propia, con «Formato de preguntas» (opción múltiple, verdadero o falso o mixto) y cantidad.

## Agenda

La agenda abre con el banner clay (Foxy en su escritorio señalando el calendario) y la acción Crear evento debajo del texto. Mes, Semana y Día se eligen con pestañas segmentadas; el día elegido se marca en lago, con su contador en sol, y el panel del día lleva una banda celeste. Los títulos de día respetan la ortografía («Martes, 24 de noviembre») y «Día completo» no se corta en la columna de la hora. Los colores de los eventos son los que elige cada persona. Mes es la vista inicial en escritorio y móvil. Mes, Semana y Día comparten la fecha seleccionada. Un enlace explícito puede abrir otra vista. El panel de Mes se muestra a la derecha en escritorio y debajo del calendario en pantallas angostas. Al elegir una fecha, el foco llega al panel. Las fichas reúnen hora, tipo y color. El detalle y su confirmación se abren sobre el calendario. El editor presenta categorías reales como tarjetas, fecha y horas, repetición y anticipación del aviso. La vista previa muestra azul, verde, naranja, rosa, violeta o pizarra. Los eventos antiguos conservan sus colores adicionales. Los repasos confirmados desde Estudio enlazan al examen y a su carpeta. [Reglas de Agenda](../engineering/agenda/README.md) · [Capturas](current/README.md#agenda)

## Notificaciones

La bandeja abre con el banner clay (Foxy con un sobre abierto) y el resumen de avisos sin leer en una píldora blanca. «Todas» y «No leídas» son pestañas segmentadas; la elegida va en lago con su contador en sol. Los tipos son chips y el elegido también va en lago. Cada aviso sin leer lleva una franja lago a la izquierda y la etiqueta «Sin leer» en sol. La bandeja vacía muestra al zorro con su caja. El centro de ambos roles muestra los totales de la cuenta, filtros por lectura y tipo y avisos agrupados por fecha. En celular, el texto y las acciones se distribuyen en filas separadas y los controles conservan un área táctil cuadrada. La lectura se puede revertir y conserva las páginas abiertas. Si una lectura ya se guardó y falla la actualización de la bandeja, se conserva la confirmación y aparece un reintento de consulta.

Los avisos de Agenda y de invitación abren su detalle sobre la bandeja; cerrar devuelve el foco a la acción de origen o al filtro activo cuando la fila ya no se muestra. Revisar una invitación no inscribe al estudiante. El aviso de un recurso retirado presenta una explicación en rojo sin navegar al destino. [Reglas de la bandeja](../engineering/home/README.md#bandeja-unificada) · [Registro de paridad](../work-log/2026-11-16-root-notifications-exact.md)

## Perfil y configuración de cuenta

Mi perfil y Configuración abren con un banner clay: Foxy con el marco del avatar en Mi perfil y Foxy con el escudo y el candado en Configuración. La vista previa del perfil va en cielo, con el avatar enmarcado en lago. Los campos usan el mismo borde de 3:1 que el acceso, y los de sólo lectura (correo y rol) se distinguen con borde punteado. En el selector de avatar, la opción elegida va en lago. La tarjeta de Configuración de cuenta muestra la escena del escudo. El selector ofrece iniciales y cuatro avatares Foxy. Guardar cambios aplica nombres y avatar juntos. En móvil, las iniciales ocupan una fila y los avatares se distribuyen en dos columnas. Configuración contiene contraseña y cierre de sesión. [Identidad](../engineering/identity/README.md) · [Capturas](current/README.md#cuenta-y-acceso)

## Componentes y estados

Pestañas, calendarios y diálogos ajustan los controles compartidos a cada flujo. [Controles compartidos](../../apps/web/src/application/shell/styles/brujula-controls.css)

| Elemento | Implementación |
|---|---|
| Selector Activas, Archivadas y Borradores | [Filtros de aulas](../../apps/web/src/features/classrooms/collection/ClassroomCollectionFilters.tsx) y [colección de carpetas](../../apps/web/src/features/study/folders/study-folder-collection.tsx) |
| Navegación y chat | [AppNavbar](../../apps/shared-ui/AppNavbar.tsx) y [FoxyChatLayout](../../apps/shared-ui/FoxyChatLayout.tsx) |
| Herramientas y espera | [FoxyToolPicker](../../apps/shared-ui/FoxyToolPicker.tsx) y [AsyncFeedback](../../apps/shared-ui/AsyncFeedback.tsx) |
| Posición de lectura y mensajes nuevos | [useChatFollow](../../apps/shared-ui/use-chat-follow.ts) |
| Pasos, portadas y revisión | [Asistente de aula](../../apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx) y [estilos del asistente](../../apps/web/src/features/classrooms/styles/brujula-wizard.css) |
| Carga de programa y análisis al crear aula | [ClassroomProcessing](../../apps/web/src/features/classrooms/creation/ClassroomProcessing.tsx), estados reales e indeterminados; [comparación con UI Lab](../verification/product-parity/classrooms-collection/README.md#carga-del-programa-y-análisis-de-foxy) |
| Confirmaciones de Estudio | [StudyConfirmation](../../apps/web/src/features/study/ui/study-confirmation.tsx) |

Los estados de carga y guardado indican la operación. Un vacío explica qué falta y ofrece la acción permitida. Los errores recuperables conservan los datos ingresados. Para verificar un cambio, comprobá foco, teclado, contraste, tamaño de controles, movimiento reducido y ajuste al ancho real. [Evidencia](../verification/README.md) · [Política documental](../documentation-policy.md)

## Saldo mensual de IA

La barra lateral muestra «Saldo de IA» con el porcentaje disponible y una barra. En la barra plegada queda el porcentaje y, en pantallas angostas, el botón compacto «IA N %». El nombre accesible sigue siendo «IA · N % disponible». Al abrirlo se presentan saldo disponible, límite mensual, consumo imputado, reservas en curso, desglose por herramienta y renovación en hora de Buenos Aires. Escape cierra el diálogo y devuelve el foco al botón. Durante la reconexión el estado indica que el saldo se está actualizando. [Reglas del saldo](../engineering/ai/README.md) · [Capturas](current/README.md#cuota-mensual-de-ia)
