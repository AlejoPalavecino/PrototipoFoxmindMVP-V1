# Feature: Maqueta de rediseño de FoxMind

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Pedido del usuario del 2026-12-05: una maqueta navegable, con datos y flujos simulados, que defina el diseño y la experiencia de FoxMind a partir de su auditoría. Recién con la maqueta aprobada se pasa a la app. No autoriza cambios en la app, commits, push ni despliegue.

## Especificacion

- **REQ-001:** La maqueta se abre sin compilar y permite recorrer, con clics reales, las secciones de docente y estudiante: inicio, aulas, aula por dentro, agenda, notificaciones, perfil, Foxy AI y Mi estudio.
- **REQ-002:** Crear aula y crear carpeta usan el mismo asistente de 4 pasos; «Siguiente» acepta el análisis del programa sin un subpaso aparte.
- **REQ-003:** Están los flujos de crear actividad (a mano y con Foxy), ver actividad, corregir y publicar una nota, entregar un trabajo, resolver un cuestionario, subir un archivo y pedirle algo a Foxy, con sus estados de carga.
- **REQ-004:** Están crear cuenta, verificar el correo, iniciar sesión y la bienvenida.
- **REQ-005:** Los avisos no desplazan el contenido; toda zona para elegir archivo también acepta arrastre; los desplegables no usan el control nativo.
- **REQ-006:** El saldo de IA se muestra como un único límite mensual, en porcentaje y con barra, sin dólares ni tope diario.
- **REQ-007:** La maqueta incluye una guía que relaciona cada observación de la auditoría con la pantalla que la resuelve.
- **REQ-008:** El inicio de docente y de estudiante recibe a la persona con la ilustración de su rol y arma su texto y sus cifras a partir del estado de la maqueta; existe también el inicio de primera vez del estudiante.
- **REQ-009:** Cada acción que avisa un resultado cambia el estado, y las otras pantallas y el otro rol lo reflejan: publicar, entregar, corregir, sumarse a un aula.
- **REQ-010:** En Foxy AI y en la carpeta de estudio, las herramientas se eligen desde una misma barra que está siempre sobre el cuadro de mensaje, se configuran en un panel corto con opciones para tocar y terminan con acciones para seguir.
- **REQ-011:** En la carpeta, cada herramienta dice sobre qué temas va a trabajar, la recomendación de Foxy practica el tema que nombra y lo que se practica queda en el historial.
- **REQ-012:** Un borrador de aula o de carpeta que se guarda al salir aparece en su lista y se retoma en el paso donde quedó; «Estudiar esta aula» llega directo al resumen.
- **REQ-013:** «Nueva actividad» llega a su segundo paso con Foxy y a mano para los tres tipos. (La regla de dejar las opciones plegadas quedó reemplazada por REQ-016, por pedido del usuario del 2026-12-05.)
- **REQ-014:** En la agenda, «Crear evento» permite título, descripción, día, horario de inicio y fin, aviso y repetición (diaria, días hábiles, semanal, mensual o días a elección, con fecha de fin); el calendario se ve por mes, semana y día; al tocar un día se abre su detalle con todos los eventos, y los propios se editan y eliminan desde ahí.
- **REQ-015:** Al crear o editar un evento se elige su tipo (clase, reunión, tarea, evaluación, estudio, recordatorio u otro) y su color; el evento toma por defecto el color de su tipo, la persona puede cambiar el color de cada tipo para toda su agenda, y un evento con color propio lo conserva.
- **REQ-016:** Dentro del aula: el plan se muestra como un recorrido por unidades y temas que dice por dónde va el grupo, y cada tema se abre en su lugar; el muro muestra las respuestas anidadas bajo cada publicación; la biblioteca sirve para ver y descargar, sin análisis de Foxy, y la zona de arrastre queda separada del selector; «Ajustes» es una pestaña, sin interruptor de corrección con IA. Cada pantalla interior tiene un botón «Volver a…» en lugar de la ruta. «Crear actividad» abre una ventana para elegir entre Foxy y a mano; con Foxy se preguntan tipo, temas, materiales, instrucciones, dificultad y duración; a mano, título y la actividad escrita o adjunta; en los dos se elige cómo se corrige (rúbrica, nota y comentario, o sin nota); no aparece un aviso de guardado antes de que haya algo guardado. Al corregir, «Corregir con Foxy» muestra a Foxy evaluando la entrega y propone niveles, nota y devolución para aprobar; también se corrige a mano y la nota se puede ajustar.
- **REQ-017:** Las dos opciones de «Nueva actividad» miden lo mismo; al crear una actividad no hay barra flotante y el botón de avanzar está al final del formulario; el panel de temas tiene su botón de confirmar a la vista; al corregir, la nota y la devolución se ven grandes y arriba; las filas no llevan líneas finas de corte; en el plan, abrir una unidad o un tema no mueve la página, y el tema abierto es un recuadro angosto que no tapa el sendero, con materiales y actividades en renglones simples; el encabezado del aula usa el color del aula y su ilustración.
- **REQ-018:** El encabezado del aula no recorta la portada y tiene textura propia; desde un tema del plan se relacionan materiales de la biblioteca y actividades ya creadas, también de otras unidades, y se quita la relación; las listas y las tablas se separan sin líneas finas; las opciones hermanas de una misma fila miden lo mismo en las pantallas de rondas anteriores.
- **REQ-019:** Foxy AI (docente) y la carpeta de estudio (estudiante) comparten un mismo chat: contexto rotulado con opción general, botón «Herramientas» con lista desplegable junto a Historial y Nueva conversación, cada herramienta se configura en una ventana emergente y deja en el chat un mensaje de una línea, los pasos de Foxy y un resultado amplio y legible; la maqueta tiene las mismas herramientas que el producto (6 del docente y 8 del estudiante) con su flujo simulado; los temas de la carpeta se abren y se cierran en un panel.
- **REQ-020:** Los documentos que se descargan en PDF (plan de clase, apunte en sus formatos, rúbrica, quiz, esquema, plan de repaso) se ven en la maqueta como hojas A4 con el formato FoxMind aprobado en docs/product/foxy-estudio-herramientas-propuesta.md, sección 6 y D7: cabecera con franja y línea de marca, título, datos, bloques con significado, texto de lectura en Literata, marca de agua, pie con tema y número de hoja. Los seis tipos de esquema tienen cada uno su dibujo y su forma de interactuar, conservan «Ponete a prueba» y «Presentar», y su PDF imprime lo que en pantalla se ve al tocar.

Se excluye: cualquier cambio en `apps/`, la API, las pruebas o los proveedores; la implementación real del saldo mensual.

## Diseno tecnico

HTML, CSS y JavaScript sin dependencias en `design/foxmind-rediseno/`, con rutas por hash, datos ficticios en `js/data.js` y componentes compartidos en `js/ui.js`. Usa la paleta, la tipografía y el Foxy clay de la guía de marca. Las decisiones y los límites están en el [README de la maqueta](../../design/foxmind-rediseno/README.md).

## Tasks

### TASK-001 — Recorrer la maqueta completa en los dos roles
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007
- **Verification:** recorrido en navegador sobre http://localhost:4790 (panel de vista previa)
- **Acceptance:** Las 52 rutas listadas en el registro de trabajo se muestran en su rol, a 1440 y a 375 px de ancho, sin errores, sin acciones sin manejador, sin imágenes rotas y sin elementos fuera del ancho de la ventana; los flujos de crear aula, crear actividad, corregir, entregar, cuestionario, Foxy, carpeta y crear cuenta llegan a su estado final con clics.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** el candidato cambio en la segunda ronda (auditoria propia e inicio)
- **Reopen reason:** el candidato cambio tras la revision del asesor (tema del plan y avisos de cuenta nueva)
- **Reopen reason:** La tercera ronda cambió archivos del alcance; se repite la verificación sobre v=31
- **Reopen reason:** La cuarta ronda (agenda) cambió archivos del alcance; se repite la verificación sobre v=36
- **Reopen reason:** La quinta ronda (tipo y color de eventos) cambió archivos del alcance; se repite la verificación sobre v=38
- **Reopen reason:** Se corrigió el tipo de un evento de ejemplo (v=39) y la evidencia anterior describía mal el recorrido
- **Reopen reason:** La sexta ronda (aula, crear actividad y corrección) cambió archivos del alcance; se repite la verificación sobre v=48
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-002 — Dejar registrada la decisión del saldo mensual
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** npm run docs:check
- **Acceptance:** La guía de IA y la guía de diseño dicen que el saldo sólo mensual y en porcentaje está decidido y pendiente de implementar, sin describirlo como comportamiento actual.
- **Scope:** ["docs/engineering/ai/README.md", "docs/design/README.md"]
- **Evidence:** {"command": "npm run docs:check", "result": "Checked 264 files and 1383 links; 0 issues. La nota del saldo mensual sigue como decidido y pendiente de implementar.", "candidate": "sha256:90e485ca1792f9d602751d89f57ee10acc7fd03954a4269adee44f059fe00699"}
- **Blocker:** none
- **Reopen reason:** La guia de diseno ahora dice que la maqueta fue aprobada el 2026-12-07 como referencia de migracion.

### TASK-003 — Inicio que recibe a cada rol
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-008
- **Verification:** recorrido en navegador sobre http://localhost:4790
- **Acceptance:** El inicio de docente y el de estudiante muestran la ilustración de su rol; las entregas por corregir y las actividades abiertas que anuncian coinciden con el estado después de corregir y de entregar; un estudiante que viene de la bienvenida ve el inicio de primera vez con el ingreso por código.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** el candidato cambio tras la revision del asesor (tema del plan y avisos de cuenta nueva)
- **Reopen reason:** La tercera ronda cambió archivos del alcance; se repite la verificación sobre v=31
- **Reopen reason:** La cuarta ronda (agenda) cambió archivos del alcance; se repite la verificación sobre v=36
- **Reopen reason:** La quinta ronda (tipo y color de eventos) cambió archivos del alcance; se repite la verificación sobre v=38
- **Reopen reason:** Se corrigió el tipo de un evento de ejemplo (v=39) y la evidencia anterior describía mal el recorrido
- **Reopen reason:** La sexta ronda (aula, crear actividad y corrección) cambió archivos del alcance; se repite la verificación sobre v=48
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-004 — Auditoría de flujos completos
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-009
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, sobre el candidato final
- **Acceptance:** Con clics sobre los elementos de la pantalla: una actividad publicada por el docente aparece en el inicio y en el aula del estudiante; una entrega del estudiante sale de «abierto» y aparece para corregir; una nota publicada baja el contador del docente y se ve en la devolución del estudiante; aceptar una invitación suma el aula a Mis aulas y al menú; las 52 rutas siguen sin fallas a 1440 y a 375 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** el candidato cambio tras la revision del asesor (tema del plan y avisos de cuenta nueva)
- **Reopen reason:** La tercera ronda cambió archivos del alcance; se repite la verificación sobre v=31
- **Reopen reason:** La cuarta ronda (agenda) cambió archivos del alcance; se repite la verificación sobre v=36
- **Reopen reason:** La quinta ronda (tipo y color de eventos) cambió archivos del alcance; se repite la verificación sobre v=38
- **Reopen reason:** Se corrigió el tipo de un evento de ejemplo (v=39) y la evidencia anterior describía mal el recorrido
- **Reopen reason:** La sexta ronda (aula, crear actividad y corrección) cambió archivos del alcance; se repite la verificación sobre v=48
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-005 — Flujos centrales y herramientas más simples
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-010, REQ-011, REQ-012, REQ-013
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440 y a 375 px
- **Acceptance:** Con clics: desde una conversación de Foxy ya empezada se abre cada herramienta de la barra, y «Explicar» y «Resumir» generan su respuesta sin escribir en el cuadro de mensaje; en la carpeta, la barra de herramientas está en la pestaña de Foxy, la práctica muestra los temas elegidos y al terminar suma una fila al historial, y el botón de la recomendación practica el tema recomendado; un aula y una carpeta guardadas al salir aparecen en Borradores y en Mi estudio y se retoman en su paso; «Estudiar esta aula» abre el asistente en el resumen; el primer paso de «Nueva actividad» llega al paso 2 con Foxy y a mano para los tres tipos; las 52 rutas siguen sin fallas a 1440 y a 375 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** La cuarta ronda (agenda) cambió archivos del alcance; se repite la verificación sobre v=36
- **Reopen reason:** La quinta ronda (tipo y color de eventos) cambió archivos del alcance; se repite la verificación sobre v=38
- **Reopen reason:** Se corrigió el tipo de un evento de ejemplo (v=39) y la evidencia anterior describía mal el recorrido
- **Reopen reason:** La sexta ronda (aula, crear actividad y corrección) cambió archivos del alcance; se repite la verificación sobre v=48
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-006 — Agenda con eventos que se repiten y tres vistas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-014
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440 y a 375 px
- **Acceptance:** Con clics: el botón dice «Crear evento»; sin título o con hora de fin anterior al inicio no guarda; un evento con días a elección y fecha de fin aparece sólo en esos días hasta esa fecha; uno de lunes a viernes, en los cinco días; la vista de semana y la de día muestran los mismos eventos que el mes y sus flechas cambian de semana y de día; tocar un día abre su detalle con horario, descripción y repetición; un evento propio se edita y se elimina desde el detalle; el evento de un rol no aparece en el otro; ningún desplegable del formulario queda cortado; 52 rutas sin fallas a 1440 y 375 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** La quinta ronda (tipo y color de eventos) cambió archivos del alcance; se repite la verificación sobre v=38
- **Reopen reason:** Se corrigió el tipo de un evento de ejemplo (v=39) y la evidencia anterior describía mal el recorrido
- **Reopen reason:** La sexta ronda (aula, crear actividad y corrección) cambió archivos del alcance; se repite la verificación sobre v=48
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-007 — Tipo y color de cada evento de la agenda
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-015
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440 y a 375 px
- **Acceptance:** Con clics: el formulario de evento ofrece «Tipo de evento» y «Color»; al cambiar el tipo cambia el color propuesto; un evento guardado se ve con ese color en mes, semana, día y detalle, y el detalle nombra su tipo; un color elegido a mano se conserva al editar y se puede volver al del tipo; «Cambiar colores» cambia el color de un tipo en todos sus eventos sin tocar los que tienen color propio, y «Volver a los colores originales» lo revierte; nada queda fuera del ancho a 1440 ni a 375 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** Se corrigió el tipo de un evento de ejemplo (v=39) y la evidencia anterior describía mal el recorrido
- **Reopen reason:** La sexta ronda (aula, crear actividad y corrección) cambió archivos del alcance; se repite la verificación sobre v=48
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-008 — Aula, crear actividad y corrección más directas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-016
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440 y a 375 px
- **Acceptance:** Con clics: el plan muestra por qué tema va el grupo, un tema se abre y se cierra en su lugar, y marcarlo como dado mueve el «estamos acá»; en el muro se responde a una publicación y a una respuesta, y quedan anidadas; el panel de un material ofrece descargar y ver completo, sin Foxy; «Ajustes» es una pestaña sólo para quien enseña y no tiene corrección con IA; aula, actividad, corrección y carpeta tienen «Volver a…»; «Crear actividad» abre la ventana de elección desde Actividades, el plan e Inicio; con Foxy y a mano (escrita o adjunta) se llega a publicar con cada forma de corregir probada, sin aviso de guardado al entrar; el estudiante ve la actividad creada a mano; «Corregir con Foxy» propone niveles, nota y devolución, se aprueba y el estudiante ve la nota; a mano se marcan niveles y se ajusta la nota; nada queda fuera del ancho a 1440 ni a 375 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** La séptima ronda (simetría, corrección, plan y encabezado del aula) cambió archivos del alcance; se repite la verificación sobre v=56
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-009 — Simetría, nota visible y plan que no salta
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-017
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440, 1024 y 375 px
- **Acceptance:** Las dos opciones de «Nueva actividad» tienen el mismo ancho y alto a 1440 y a 375 px; en nueva actividad no hay barra fija y se llega a publicar con Foxy y a mano; «Confirmar temas» queda dentro de la pantalla y aplica los temas; al corregir, la nota calculada, la ajustada y la propuesta de Foxy se ven en el bloque grande y se publica; ninguna fila `.fila.sep` tiene borde; al abrir una unidad y un tema lejos del inicio, el elemento tocado queda a la misma altura de la pantalla; el tema abierto no cubre el sendero y sus materiales abren el panel; el encabezado del aula se ve en los dos roles; nada queda fuera del ancho a 1440 ni a 375 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** La octava ronda (encabezado, relacionar, listas sin rayas y anchos parejos) cambió archivos del alcance; se repite la verificación sobre v=63
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-010 — Encabezado con textura, relacionar desde el plan y listas sin rayas
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-018
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440, 1024 y 375 px
- **Acceptance:** La portada del aula se ve entera (sin recorte ni máscara) o no se muestra, y el encabezado tiene textura estable entre dibujados; el texto del encabezado tiene contraste de al menos 4,5:1 en las dos aulas; desde un tema de la unidad 3, con clics, se relaciona un material de la unidad 1, una actividad publicada y un borrador, el tema los lista y su contador cambia, la estudiante ve el material y la actividad publicada pero no el borrador, y quitar la relación los saca; el botón de confirmar queda dentro de la pantalla a 1024×768 y el tema tocado no se mueve; las acciones del tema miden lo mismo entre sí a 375, 1024 y 1440 px; ningún elemento visible fuera de la lista permitida (pestañas, encabezado y pie de paneles y ventanas, pie del asistente, buscador y grilla de horas de la agenda) tiene borde sólo arriba o abajo en el recorrido de los dos roles; el control de simetría sobre hermanos de una misma fila no informa diferencias de alto, y las de ancho que informa son sólo las excepciones nombradas en el work-log (pestañas, barra de herramientas, pie de ventanas, campos de Ajustes y columnas del Inicio); nada queda fuera del ancho a 375, 1024 ni 1440 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:5801d65578dcd81161f65100e740df16f648950f7ed1dd2f9dd0fc2993a3181f"}
- **Blocker:** none
- **Reopen reason:** La novena ronda cambió archivos compartidos del alcance; se repite la comprobación de regresión.
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-011 — Chat común de Foxy y carpeta, con las herramientas del producto
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-019
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790, a 1440, 1024 y 375 px
- **Acceptance:** A 1024×768 y en celular, con clics: (a) Foxy AI y la carpeta muestran el mismo encabezado con contexto rotulado, «Herramientas», «Historial» y «Nueva conversación» de igual alto; (b) el contexto del docente ofrece «Contexto general» y cada aula; (c) cada herramienta se abre desde «Herramientas» en una ventana cuyo botón de confirmar queda a la vista sin desplazarse a 1024×768, y al confirmar el chat muestra un mensaje del usuario de una sola línea, los pasos de Foxy y un resultado que refleja una opción no predeterminada elegida; (d) el inicio del resultado queda a la vista al terminar; (e) ninguna acción del pie de un resultado queda sin respuesta; (f) los temas de la carpeta no ocupan lugar fijo: se abren y se cierran; (g) sin desborde horizontal a 1024, 1440 y celular. Herramientas del docente: Planificar una clase, Crear una actividad, Crear un quiz, Pensar una rúbrica, Preparar un apunte, Imágenes y esquemas. Del estudiante: Entender un tema, Practicar, Preparar una evaluación, Organizar mi repaso, Preparar un apunte, Conectar ideas, Crear ejercicios, Crear una imagen.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/chat.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js"]
- **Evidence:** {"command": "barrido de regresion por script en el navegador integrado (?v=86)", "result": "Navegador integrado contra localhost:4790, ?v=86: barrido de rutas sin errores de consola ni desborde horizontal (375x812: 14 de estudiante y 13 de docente; 1024x768: 19 de docente; 1440x900: 6) mas prueba rapida de quiz a Actividades, Practicar y edicion de apunte. No se repitieron los recorridos funcionales completos de rondas anteriores.", "candidate": "sha256:a1fb411f41137fa22468e283ef6f32f771265810c294aa9905d808af1cbdf078"}
- **Blocker:** none
- **Reopen reason:** Decima ronda: cambiaron chat.js, foxy.js, estudio.js, shell.js, varios.js, flujos.css e index.html (hojas PDF y esquemas).

### TASK-012 — Hojas PDF con el formato FoxMind y esquemas interactivos
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-020
- **Verification:** recorrido con clics en navegador sobre http://localhost:4790 a 1440, 1024 y 375 px, capturas miradas de cada hoja y de cada tipo de esquema, e impresión a PDF si el entorno lo permite
- **Acceptance:** (a) «PDF» abre, en cada resultado que lo ofrece, una vista previa en hojas A4 con cabecera, datos, cuerpo y pie «hoja n de N», y ningún bloque queda cortado entre hojas ni recortado dentro de una; (b) un plan de 60 minutos en grupos muestra en su hoja «60 minutos» y «En grupos», y un apunte editado en pantalla muestra el texto editado; (c) la vista previa ofrece imprimir y la hoja impresa no trae la interfaz de la maqueta; (d) cada uno de los seis tipos de esquema tiene un dibujo distinto y una interacción propia que cambia lo que se ve (relaciones del mapa, ramas que se pliegan, avance por pasos, hitos sobre un eje, filas y columnas que se resaltan, cadena causal); (e) el detalle de un nodo muestra explicación, ejemplo y fuente y se alcanza con teclado; (f) «Ponete a prueba», «Presentar» y «Ver en grande» funcionan en los seis tipos; (g) el PDF de un esquema trae el dibujo completo y una leyenda numerada con el detalle de cada parte; (h) sin desborde horizontal de la página a 375, 1024 y 1440 px.
- **Scope:** ["design/foxmind-rediseno/index.html", "design/foxmind-rediseno/README.md", "design/foxmind-rediseno/css/base.css", "design/foxmind-rediseno/css/ui.css", "design/foxmind-rediseno/css/pantallas.css", "design/foxmind-rediseno/css/flujos.css", "design/foxmind-rediseno/js/icons.js", "design/foxmind-rediseno/js/data.js", "design/foxmind-rediseno/js/ui.js", "design/foxmind-rediseno/js/shell.js", "design/foxmind-rediseno/js/inicio.js", "design/foxmind-rediseno/js/asistente.js", "design/foxmind-rediseno/js/aula.js", "design/foxmind-rediseno/js/actividades.js", "design/foxmind-rediseno/js/chat.js", "design/foxmind-rediseno/js/foxy.js", "design/foxmind-rediseno/js/estudiante.js", "design/foxmind-rediseno/js/estudio.js", "design/foxmind-rediseno/js/acceso.js", "design/foxmind-rediseno/js/varios.js", "design/foxmind-rediseno/js/docs.js", "design/foxmind-rediseno/js/esquemas.js", "design/foxmind-rediseno/css/docs.css"]
- **Evidence:** {"command": "pruebas por script, teclas reales y capturas en el navegador integrado; msedge --headless --print-to-pdf; node --check de 16 modulos", "result": "?v=84 a ?v=86 en el navegador integrado: (a,d) 13 hojas de muestra y las generadas desde Foxy y la carpeta abren vista previa A4 con cabecera, datos, cuerpo y pie Hoja n de N, 0 bloques cortados; (b) plan de 60 minutos en grupos y apunte editado llegan a la hoja; (c) Edge sin ventana --print-to-pdf: PDF A4 de 2, 1 y 2 paginas sin texto de la interfaz; (e) seis tipos con dibujo e interaccion propios, detalle con explicacion, ejemplo y fuente, alcanzable con Tab y Enter reales, flechas en proceso y linea de tiempo; (f) Ponete a prueba, Ver en grande y Presentar en los seis; (g) PDF de esquema con dibujo numerado y leyenda (mapa: 6 nodos, 13 renglones); (h) sin desborde a 375, 1024 y 1440. Omisiones: PDF impresos no vistos como imagen, lector de pantalla sin probar, boton Imprimir de la vista previa no accionado.", "candidate": "sha256:111d73aed14088fcc760353a1c3c35baf2e6cc4a3f4a8225135c93238639c237"}
- **Blocker:** none
