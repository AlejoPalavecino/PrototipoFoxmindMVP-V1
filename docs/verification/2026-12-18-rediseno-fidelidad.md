# Fidelidad del rediseño: la aplicación frente a la maqueta

- **Fecha y candidato:** 2026-12-18, sobre `d671db8` (`main`), rama `claude/gifted-ritchie-kcszsn`.
- **Qué es:** una revisión de sólo lectura. Compara la maqueta aprobada (`design/foxmind-rediseno/`) con la aplicación y separa cada diferencia en **por decisión** (hay una regla o una decisión tuya que la explica) o **por omisión** (no hay ninguna: se pasó por alto o quedó a medias). **No cambia código de producto.**
- **Estado:** borrador sin commit. Ningún arreglo está autorizado todavía.

## Cómo se hizo y qué no cubre

- Ocho relevadores de sólo lectura cruzaron cada módulo de la maqueta con el código de la app y con las decisiones de `AGENTS.md`, el [mapa de migración](rediseno-migracion-mapa.md), sus anexos y los tableros `odd/tasks/rediseno-*.md`.
- Después levanté la app en un entorno descartable (`scripts/documentation-preview.mjs`, IA sintética, dos cuentas y un aula de prueba) y la maqueta, y saqué capturas a 1366 px de 22 pantallas de la app y 20 de la maqueta.
- **Confirmado en pantalla:** Acceso, Inicio, Plan del aula, Progreso (docente y estudiante), Mi estudio (listado), y el estado vacío roto de la sección 2.3.
- **Sólo leído en código, sin ver en pantalla:** todo lo que necesita datos o IA: el hilo de Foxy y de la carpeta con resultados, la práctica, corregir, crear actividad, la ficha del estudiante, los esquemas y los PDF. Tampoco probé celular ni las animaciones en movimiento.
- El entorno de prueba tenía un aula casi vacía, así que no sirve para juzgar pantallas con muchos datos.
- Para arrancar el escáner de archivos en este contenedor (sin salida a la red de firmas) usé un envoltorio propio fuera del repositorio que le permite usar las firmas que trae la imagen. No toqué `scripts/` ni `config/`.
- Las capturas de Foxy y Agenda de la app salieron con error porque mi propia secuencia de capturas agotó el límite de intentos. No son un hallazgo.

## 1. Resumen

**La estructura está migrada; lo que falta es el interior y el carácter.**

- **Bien logrado:** variables de marca (calcadas), tipografía, armazón y menú, Acceso, banda y tarjetas de Inicio, Mis aulas, cabecera del aula, Plan, Muro, Agenda (casi regla por regla), Notificaciones, Perfil, la cáscara del chat, el menú de herramientas y las ventanas de plan, quiz, rúbrica y apunte.
- **Lo que más se aleja de la maqueta, sin decisión que lo explique:**
  1. **El interior del chat en Mi estudio.** Pedido, espera y resultado de seis de las ocho herramientas siguen con las piezas anteriores. El código lo admite (`apps/web/src/features/study/conversations/presentation/study-hilo.tsx:29-31`).
  2. **«Imágenes y esquemas» en Foxy** conserva el flujo anterior completo: formulario, espera y resultado.
  3. **Los esquemas por dentro.** El dibujo y «Explorar» son los de antes; sólo se hizo «Ponete a prueba».
  4. **Las tarjetas de resultado** muestran texto plano donde la maqueta dibuja el plan, la rúbrica, el quiz y el apunte.
  5. **Actividades por dentro:** editor de preguntas, tarjetas de tipo, selector de temas, pedido a Foxy y subida del estudiante.
  6. **Ficha del estudiante, Mi progreso y Progreso docente** tienen la estructura y los colores anteriores (confirmado en pantalla).
  7. **El movimiento «de carácter»:** el cargador de Foxy, el sendero que late, la salida y el reloj de los avisos, y casi todas las microtransiciones.
- **Dos defectos de CSS** (sección 2.3), uno confirmado en pantalla.
- **Cuatro tableros marcan como hecho algo que el código no muestra** (sección 5).

## 2. Causas que se repiten

Arreglar estas seis cosas resuelve buena parte de las tablas de la sección 3.

### 2.1 Avisos que empujan

La maqueta confirma todo con un aviso arriba a la derecha, casi siempre con «Deshacer». En la app sólo Agenda, «Retirar» de Biblioteca y el borrador de carpeta lo usan. Aulas (plan, muro, biblioteca), Actividades, Corregir, Foxy, Notificaciones y Perfil muestran una nota dentro de la página, que empuja el contenido. El componente existe (`apps/shared-ui/rediseno/Avisos.tsx`); falta usarlo.

Donde la operación no se puede revertir, la falta de «Deshacer» es por decisión (publicar, descartar una propuesta, marcar todas como leídas, eliminar un evento).

### 2.2 No hay cargador «Foxy trabajando»

La maqueta tiene un solo cargador: Foxy que se balancea, un título, el paso y un sendero (`design/foxmind-rediseno/css/ui.css:180-194`). La app tiene tres esperas distintas y ninguna es esa:

- `EsperaChat`: puntos y etapas. Sólo en el chat de Foxy docente.
- `AsyncFeedback` (`apps/shared-ui/interaction-feedback.module.css`): colores lavanda del tema anterior y la mascota vieja. Lo usan unas 15 pantallas.
- `AiProgress` (`apps/shared-ui/AiProgress.tsx`): **sus clases `education-ai-progress` y `education-indeterminate` no tienen ninguna regla CSS en el repositorio** (lo verifiqué con una búsqueda). Se usa al crear aula, extraer el plan, generar una actividad y crear una carpeta.

Mostrar sólo etapas reales es decisión tuya (FX-5); el aspecto del cargador no lo es.

### 2.3 Dos clases definidas dos veces

En `apps/shared-ui/rediseno/componentes.css`:

- **`.fmr-estado`** es el estado vacío con Foxy (línea 28) y también una etiqueta de estado (línea 169). La segunda pisa a la primera. **Confirmado en pantalla:** «Todavía no tenés carpetas» en Mi estudio sale como una caja chica con fondo beige en vez del vacío a todo el ancho.
- **`.fmr-tarjeta`** es la tarjeta de opción (línea 152) y la tarjeta de contenido (línea 211). La segunda le cambia relleno, radio y sombra a la primera. Afecta a las opciones de las ventanas de herramientas y al rol del registro. Sin confirmar en pantalla.

### 2.4 Componentes del rediseño que existen y no se usan

`TarjetasOpcion`, `Pestanas`, `Desplegable`, `ZonaSubida`, `Panel`, `EstadoCarga`, `EstadoVacio` y `vista-previa-pdf` existen en `apps/shared-ui/rediseno/`. Actividades, el asistente, la práctica y «Organizar mi repaso» siguen con `<select>`, casillas y radios nativos y botones sin clase.

### 2.5 Unas 3.900 líneas de CSS del tema anterior

Ninguna usa las variables nuevas. Mover esas reglas a `heredado-*` sin cambiar su aspecto fue una decisión del cierre; que sigan pintando con la paleta vieja es el gap.

| Archivo | Líneas | Qué pinta |
| --- | --- | --- |
| `apps/web/src/features/foxy/workspace/foxy-workspace.module.css` | 426 | Chat libre, esquemas y «Editar y guardar» de Foxy |
| `apps/web/src/features/grading/ui/grading.module.css` | 282 | Nota y devolución publicadas, progreso |
| `apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.module.css` | 241 | Crear y generar actividad |
| `apps/web/src/features/teacher-support/teacher-support.module.css` | 237 | Ficha del estudiante |
| `apps/shared-ui/rediseno/heredado-progreso.css` | 231 | Progreso docente y Mi progreso |
| `apps/shared-ui/rediseno/heredado-carpetas.css` | 170 | Asistentes de aula y carpeta |
| `apps/shared-ui/rediseno/heredado-academico.css` | 163 | Editor de preguntas, revisión del plan |
| `apps/web/src/features/materials/*.module.css` | 272 | Subir y leer material |
| `apps/shared-ui/{interactive-diagram,typed-diagram}.module.css` | 372 | Esquemas |
| `apps/web/src/features/study/styles/rediseno/carpeta.css:107-740` | ~630 | Hilo, espera, práctica y repaso de la carpeta |

Candidatos a código muerto, sin confirmar: `features/study/ui/study.module.css` (171 líneas, sin importadores), `heredado-aula-actividades.css` (apunta a `#classroom-main`, que el aula ya no usa), las reglas `.workspace` de Foxy y `MaterialCatalog.tsx`.

### 2.6 Detalles de la capa común

- **Diálogos:** el ancho mayor es 760 px; la maqueta usa 1080 × 760 para «Ver en grande» y la vista previa del PDF. Hoy «Ver en grande» abre algo más angosto que la tarjeta.
- **Pestañas:** el componente común es una caja con píldoras y la activa en naranja; la maqueta usa subrayado en las pestañas y una píldora blanca en los selectores (Mes/Semana/Día).
- **Tarjetas:** borde de 1,5 px en Plan, Muro, Biblioteca y Actividades; la maqueta usa sombra sin borde.
- **Íconos:** la app usa Lucide a trazo 1,5; la maqueta, 56 íconos propios a 1,8. Sin decisión escrita.
- **Tipografía:** Nunito se sirve como TTF de 277 kB (la maqueta, WOFF2 de 39 kB) y no hay cursiva: el navegador la inventa.
- **Imágenes sin copiar:** `empty-320`, `success-320`, `unavailable-320` y varios paisajes. La app usa equivalentes de `public/foxmind-3d/`; falta confirmar que sean el mismo dibujo.
- **Clases duplicadas por pantalla:** tres contadores y dos etiquetas casi iguales.

## 3. Por dominio

Cada tabla lista sólo las diferencias **por omisión**. «Contrato» indica si el arreglo cambia la API.

### 3.1 Mi estudio

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | Resultado de apunte, esquema, imagen, plan y explicación | Tarjeta ancha en el chat, con cuerpo, «Ver en grande» y acciones | Botón chico «tipo · título · abrir» que abre un diálogo. La tarjeta sólo se usa en prácticas | Grande |
| Alto | «Entender un tema» | El texto se lee en el chat, con «Practicar este tema» y «Guardar como apunte» | No se lee en el hilo; falta «Practicar este tema» | Medio |
| Alto | Pedido de una herramienta | Una línea: píldora con el nombre y lo elegido | Burbuja con el texto largo | Medio |
| Alto | Espera | Puntos y renglones | Caja «Foxy está trabajando en tu idea» con barra | Medio |
| Alto | Panel «Temas» | Panel lateral con unidades, punto de dominio y «Listo» | Diálogo centrado con el riel anterior adentro | Medio a grande |
| Medio | Sesión de práctica | Opciones como tarjetas, verdadero o falso en dos botones, barra | Radios y casillas nativos | Grande |
| Medio | Historial | Agrupado por día | Dos listas; `createdAt` se agregó para esto y sólo se muestra como texto | Medio |
| Medio | «Organizar mi repaso» | Tarjetas, contador −/+ y franja del día | Radios nativos, número y hora exacta | Medio |
| Medio | Temas en la ventana | Fichas y «Cambiar» | Lista plana de casillas | Medio |
| Medio | «Copiar» y «Otra versión» | En toda respuesta | No están (FX-9 se decidió sólo para Foxy docente) | Chico a medio |
| Medio | PDF y Word en las tarjetas | En sesión, informe y esquema | Sólo dentro de la práctica | Medio |
| Bajo | Menú «⋯», preguntas sugeridas, destacado de la bienvenida, paso 4 del asistente, diálogo de compartir | — | Piezas anteriores | Chico c/u |

Ninguno cambia el contrato.

### 3.2 Foxy AI

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | «Imágenes y esquemas» | Ventana común, pedido en una línea, tarjeta ancha con Presentar, Imagen y PDF | Formulario anterior con texto obligatorio, espera con giro y un renglón «Explorar esquema» | Grande |
| Alto | Respuesta de texto libre | Copiar, Otra versión, «Convertir en actividad», «Guardar en la biblioteca», fuentes | Sólo el texto. Copiar y Otra versión quedaron en las tarjetas, al revés que la maqueta | Medio; convertir o guardar puede tocar contrato |
| Alto | Cuerpo de las tarjetas | Plan con barra de tiempos y momentos; rúbrica en grilla; quiz con «Revisión docente / Vista estudiante»; apunte en bloques | Texto plano; quiz en lista simple | Grande; plan y rúbrica piden salida estructurada |
| Medio | Avisos | Al copiar, cambiar de contexto, agendar y con Foxy ocupada | Ninguno; con Foxy ocupada las herramientas no responden ni avisan | Chico a medio |
| Medio | Selector de contexto | Lista, un toque | Diálogo ancho en pasos | Medio |
| Medio | Temas tras «Nueva conversación» | Ofrece los temas del plan | Pide escribir el tema | Medio |
| Medio | «Ver en grande» | 1080 px | 760 px | Chico |
| Bajo | Pedido en una línea, aviso de saldo al abrir una herramienta, íconos del menú, textos («Ideas generales» frente a «Contexto general») | — | — | Chico c/u |

### 3.3 Documentos y esquemas

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | Dibujo de los seis esquemas | Tarjetas con sombra, nodo central, trazos punteados, línea de tiempo horizontal | SVG genérico con la paleta anterior; línea de tiempo vertical | Grande |
| Alto | «Explorar» por tipo | Atenuar lo no vecino, abrir y cerrar ramas, paso a paso, «Resaltar diferencias», cadena completa | Sólo seleccionar y ver el detalle | Grande |
| Alto | Lector del apunte | Bloques con rótulo y fondo por tipo; «Leer / Editar» | Prototipo anterior: banda tricolor, mayúsculas, filetes | Medio |
| Medio | Esquema en papel | Dibujo numerado con leyenda cruzada | Imagen «Figura 1» y texto aparte | Medio |
| Medio | Bloques de la hoja PDF | Rótulo con ícono al costado, fondo redondeado | Rótulo arriba, rectángulo con barra | Medio |
| Medio | Celular | Proceso, árbol y causa se reacomodan | Todo se desplaza hacia el costado | Sale con el dibujo |
| Bajo | Fila de datos, plan y rúbrica en hoja, renglón de nombre en la práctica, marca de agua | — | — | Chico c/u |

Ninguno cambia el contrato. La hoja PDF en general está cerca: sus diferencias grandes son por decisión.

### 3.4 Actividades y Corregir

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | Espera de «Crear con Foxy» | Cargador de Foxy | `AiProgress` sin estilos (2.2) | Chico |
| Alto | Editor de preguntas | Tarjetas con campo y selector | `<select>` nativos y botones sin clase | Medio |
| Alto | Tipo y «Cómo se corrige» | Tarjetas con aro naranja y tilde | Lista del tema anterior, selección en durazno | Chico |
| Alto | Selector de temas | Fichas y panel lateral con búsqueda y «Confirmar temas» | Bloque en línea con todas las unidades abiertas | Medio |
| Alto | Subida del estudiante | Arrastrar, sube sola, fila con progreso | Sin arrastre y en dos pasos | Medio |
| Alto | Pedido a Foxy | Tarjetas de material, botones de dificultad | `<select>`, casillas y «puede consumir cuota» | Medio |
| Medio | Encabezado de corregir | Avatar, «Entrega i de N», Anterior y Siguiente | Cinco botones planos, sin contador | Chico |
| Medio | Nota en grande | Bloque oscuro arriba, con el ajuste al lado | Campo debajo de la rúbrica | Chico |
| Medio | Entrega en corregir | Vista previa del documento | Lista de enlaces «Descargar» | Medio a grande |
| Medio | Espera de «Corregir con Foxy» | Cargador y franja que recorre la entrega | Una línea de texto y «Actualizar» | Chico |
| Medio | Nota del estudiante | Tarjeta con Foxy, nota grande y enlaces a Mi progreso y Mi estudio | Bloques del módulo anterior, sin enlaces | Medio |
| Medio | Cuestionario | Sendero, opciones como tarjetas, «Antes de empezar» | Cuadrados, casillas nativas, revisión en diálogo | Medio |
| Medio | Archivo adjunto al crear «a mano» | Zona de subida opcional | No existe; el mapa lo marcaba «se crea» y la API lo admite | Medio |
| Medio | Lista de entregas, acciones de la actividad, rúbrica al crear y en la consigna, pantalla intermedia «Actividad asignada» | — | — | Chico c/u |
| Bajo | Textos: «Tu desafío», «Para qué lo hacemos», «Ideas que se ponen en práctica» | «Objetivo», «Cómo se evalúa» | Textos del tema anterior | Chico |

Ninguno cambia el contrato.

### 3.5 Aulas

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | Ficha del estudiante por dentro | KPI, gráfico de notas, tira de entregas, «Lectura de Foxy» en la página | Piezas del tema anterior; sin gráfico | Grande |
| Alto | «Pedir lectura» | Sección propia con botón | Escondida tras «Análisis con IA», botón sin estilo | Chico a medio |
| Alto | Mi progreso | Notas con gráfico y tabla con «Ver devolución» | Estructura anterior. **Confirmado en pantalla** | Medio a grande |
| Alto | Editor del recorrido (paso 3) | Unidades plegables, teclado, reordenar | Lista plana de áreas de texto | Medio |
| Alto | Análisis del programa | Dentro del asistente, con Foxy | Ventana aparte con barra y tres botones sin estilo | Medio |
| Medio | Aula recién creada | Ventana «Tu aula ya existe» con el código | Abre Ajustes sin más | Chico |
| Medio | Material abierto | Vista previa, «Descargar», «Ver completo» | Sin vista previa; desde el Plan abre **otro lector** con estilos viejos | Medio |
| Medio | Subir material | Un diálogo con zona de arrastre | Dos pasos con estilos anteriores | Medio |
| Medio | Acción del estudiante en la cabecera | «Mi carpeta de estudio» o «Estudiar esta aula» | «Mi progreso» | Chico |
| Medio | «Estudiar este tema con Foxy» | En cada tema abierto | No está | Medio |
| Medio | «Generar un código nuevo» | Siempre disponible | Sólo si no hay código visible | Chico |
| Medio | Lista de actividades del aula | Sin título, «N publicadas · M en borrador» | Títulos anteriores y filtro | Chico |
| Bajo | Tema en la dirección, resumen del paso 4, diálogo de invitar, filas de Biblioteca | — | — | Chico c/u |
| Bajo | «Guardado ayer» en borradores; tira de entregas por estudiante | — | — | **Cambian el contrato** |

**Visto en pantalla y no relevado por código:** Progreso docente también conserva la estructura anterior («Una mirada a tu grupo», «Cada estudiante, su recorrido»); la maqueta une plantel y progreso en Estudiantes. Que la pestaña exista es decisión (AU-6); su aspecto no.

### 3.6 Acceso, armazón e Inicio

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | Bienvenida tras verificar | Pasos por rol: «Crear mi primera aula», «Entrar con un código», «Crear una carpeta» | Un enlace «Ir a Inicio» | Chico |
| Alto | «Cómo sigue» de la primera vez | Tres paradas unidas por el sendero | Lista numerada | Chico |
| Medio | Errores de acceso | Aviso y el campo marcado | Recuadro arriba del formulario, sin marcar el campo | Medio |
| Medio | Ficha desde el semáforo | Lleva a la ficha en el aula | Abre un diálogo, aunque la ficha ya tiene página | Chico a medio |
| Medio | Tira semanal de «Hoy» | Siete días | Cinco; sábado y domingo no marcan «hoy». **Confirmado en pantalla** | Chico |
| Medio | Orden del estudiante | Devoluciones, Abierto, Seguí | Abierto, Devoluciones, Seguí | Chico |
| Medio | Vacío de «Lo que tenés abierto» | Ilustración | Renglón gris | Chico |
| Medio | Tarjetas de rol | En fila, con tilde | Ícono arriba, sin tilde | Chico |
| Medio | Entregas en «Por acompañar» | Un renglón por actividad con «Corregir» | Un renglón por estudiante con «Revisar» | Chico |
| Bajo | Reglas de contraseña en vivo; textos («Volvé a tu espacio» frente a «Iniciar sesión»); pestañas en píldora | — | — | Chico c/u |

### 3.7 Agenda, Notificaciones y Perfil

Es el dominio más cercano a la maqueta.

| Impacto | Diferencia | Maqueta | App | Tamaño |
| --- | --- | --- | --- | --- |
| Alto | Confirmaciones de Perfil y Notificaciones | Aviso emergente | Nota en la página que empuja el contenido | Chico |
| Medio | Selector Mes/Semana/Día | Píldora blanca | Pestañas en naranja | Chico |
| Medio | Color del evento | Ocho círculos con tilde | Ficha «A» y siete colores, sin tilde | Chico |
| Medio | «Volver a los colores originales» | Aviso con «Deshacer» | Sin aviso | Chico |
| Medio | Aviso al crear un evento | Título y detalle, «Ver el día» | Sólo el título | Chico |
| Medio | Saldo en Perfil | Resumen y enlace al panel | Detalle completo en la página | Chico |
| Bajo | Valores iniciales (18 a 19 h con aviso; la app, 9 a 10 h sin aviso), textos del editor, ancho de la página | — | — | Chico c/u |

## 4. Movimiento

Curva y duraciones base coinciden. Están: entrada de diálogo, panel, menú, paleta y aviso; mensaje y tarjeta del chat de Foxy; puntos de espera; tarjeta de aula al pasar el puntero; barra de saldo; botón al presionar; casillas; llegada de Foxy a la banda de Inicio; movimiento reducido.

Faltan, todas por omisión:

| Movimiento de la maqueta | Dónde |
| --- | --- |
| Foxy que se balancea, parada del sendero que late, paso que cambia | El cargador de 2.2: crear aula, crear actividad, corregir, carpeta |
| Franja que recorre la entrega mientras Foxy corrige | Corregir |
| Aviso: salida deslizando y barra de tiempo | Toda la app (hoy desaparece de golpe) |
| Velo del diálogo que aparece | Toda la app |
| Pasos de la espera que entran de a uno | Chat |
| Mensajes, espera y tarjetas que suben | Carpeta de Mi estudio (sí están en Foxy) |
| Tema del plan que se abre; renglón recién creado que se destaca | Aula |
| Zona de subida al arrastrar; fila del archivo con progreso | Subidas |
| Tilde que crece en las tarjetas de opción | Registro, crear actividad |
| Flecha del desplegable que gira; flecha de la herramienta al pasar el puntero | Controles |
| Nodos del esquema: atenuado, elevación y color | Esquemas (hoy sin ninguna transición) |
| Círculos de color y días de la semana | Agenda |
| Barras de progreso que crecen | Plan, práctica, informe |

A decidir, porque no hay nada escrito: el texto que se escribe de a poco (la app muestra el texto real en vivo) y dónde queda la vista al responder (la maqueta deja arriba el inicio del intercambio; la app sigue el final).

## 5. Lo que los documentos dicen y el código no muestra

- **`odd/tasks/rediseno-documentos.md`, TASK-006:** da por hecha la «interacción por tipo de esquema»; sólo está «Ponete a prueba».
- **`odd/tasks/rediseno-estudio.md`:** REQ-003 pide los temas en un panel y son un diálogo. La terminación da por hecho «Organizar mi repaso»; sólo migraron las etapas.
- **`odd/tasks/rediseno-actividades.md`, TASK-005 y TASK-006:** «con el diseño nuevo», pero `crear.css:3` aclara que tipo, alcance, preguntas y rúbrica conservan su módulo anterior.
- **`odd/tasks/rediseno-aulas.md`, TASK-022:** la ficha figura hecha; migraron la tabla y la dirección, no el interior.
- **`odd/tasks/rediseno-foxy.md`:** REQ-004 dice «cada herramienta»; TASK-004 cubre cuatro.
- **Orden de Entregas y Consultas en Inicio:** la especificación (`docs/foxmind-v1-functional-spec.md:31`) y `AGENTS.md` (corte 4) dicen que se conserva. El código no tiene el control y `docs/engineering/home/README.md:19` dice lo contrario. Hay que decidir cuál vale.

Diferencias que un agente eligió y anotó, sin decisión tuya: «Retomá» con tres creaciones en Foxy, el campo «Algo que quieras que tenga» en todas las herramientas de Mi estudio, la tira de cinco días, quitar el mosaico «Crear aula», y los textos de Acceso.

## 6. Diferencias por decisión

No se listan una por una: están en el [mapa](rediseno-migracion-mapa.md) y en `AGENTS.md`. Las que más se notan:

- **Acceso:** contraseña de 16 a 128, verificación por enlace, nombre y apellido, sin «Recordarme» ni casilla de 13 años.
- **Armazón:** quiebre en 1000 px, aulas ocultas con el menú plegado, color del aula derivado de la portada.
- **Inicio:** semáforo de tres niveles, muestra de tres aulas, «Hoy» igual para los dos roles.
- **Aulas:** asistente con división, año y archivo obligatorios; pestañas Progreso, Historial y Compañeros; muro con título y tipo.
- **Actividades:** publicar con confirmación, guardado explícito, temas y objetivo obligatorios, entrega bloqueada, resultado del quiz sólo al publicar, notas de 0 a 10.
- **Foxy y Mi estudio:** sólo etapas reales en la espera; guardar en el aula con revisión; compartir apagado por defecto; herramientas sin fuentes no se envían; temas obligatorios para practicar.
- **Documentos:** acento del color de la materia, vista previa con el PDF real, texto justificado, quiz docente sin descarga, Presentar a pantalla completa.
- **Agenda:** final de serie obligatorio, «Solo este evento / Toda la serie», sin «Deshacer» al eliminar.
- **Notificaciones y Perfil:** filtro por tipo y «Cargar más», correo de sólo lectura, avatar de catálogo, sin avisos por correo.

## 7. Orden propuesto

Ninguno está autorizado. Van de mayor efecto por esfuerzo a menor.

1. **Capa común** (chico): las dos clases duplicadas, estilos de `AiProgress`, diálogo de 1080 px, salida y reloj del aviso, velo del diálogo, flecha del desplegable, pestañas con subrayado y selector en píldora.
2. **Cargador «Foxy trabajando»** como componente único, reemplazando `AsyncFeedback` y `AiProgress`.
3. **Avisos emergentes** en Aulas, Actividades, Corregir, Foxy, Notificaciones y Perfil.
4. **Hilo de la carpeta de Mi estudio:** pedido en una línea, espera y tarjeta de resultado comunes; después Temas como panel, práctica y repaso.
5. **«Imágenes y esquemas» de Foxy** al chat común, y el dibujo y «Explorar» de los esquemas.
6. **Cuerpo de las tarjetas** (plan, rúbrica, quiz, apunte) y el lector del apunte. Es el único con riesgo de tocar la salida de la IA.
7. **Actividades por dentro:** tarjetas de opción, selector de temas, editor de preguntas, subida del estudiante, encabezado y nota de corregir.
8. **Ficha, Mi progreso y Progreso docente.**
9. **Asistente:** editor del recorrido y análisis del programa.
10. **Detalles** de Acceso, Inicio, Agenda y Perfil, y retiro del CSS que quede sin uso.

## 8. Decisiones que hacen falta

1. El orden de Entregas y Consultas en Inicio (sección 5).
2. Si las diferencias que eligió un agente se quedan o se alinean con la maqueta (sección 5).
3. Íconos: los de la maqueta o Lucide a trazo 1,5.
4. Texto que se escribe de a poco y posición de la vista al responder.
5. Si «Copiar» y «Otra versión» entran en Mi estudio.
6. «Convertir en actividad» y «Guardar en la biblioteca» desde una respuesta libre de Foxy, que puede cambiar el contrato.
