# Feature: Fidelidad del rediseño con la maqueta

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Los 10 cortes que propone la [revisión de fidelidad](../../docs/verification/2026-12-18-rediseno-fidelidad.md). El usuario pidió el primero el 2026-12-18 y el resto el 2026-12-19, con un pull request por corte que se mergea en main antes del siguiente. Las decisiones están en `AGENTS.md`. Se conservan las reglas vigentes y se ajusta el diseño. Ningún corte cambia contratos ni datos.

## Especificacion

- **REQ-001:** La capa común se ve como la maqueta:
  - sin clases duplicadas;
  - diálogo de 1080 px;
  - avisos con salida y reloj;
  - velo con fundido;
  - flecha del desplegable;
  - pestañas subrayadas y selector en píldora.
- **REQ-002:** Un solo cargador «Foxy trabajando» reemplaza las esperas de `AsyncFeedback` y `AiProgress`, con sólo las etapas reales (FX-5).
- **REQ-003:** Las confirmaciones de Aulas, Actividades, Corregir, Foxy, Notificaciones y Perfil usan el aviso emergente común.
- **REQ-004:** El hilo de la carpeta de Mi estudio usa el pedido en una línea, la espera y la tarjeta de resultado comunes. Temas va como panel, y la práctica y el repaso siguen la maqueta.
- **REQ-005:** «Imágenes y esquemas» de Foxy usa el chat común, y los esquemas siguen el dibujo y «Explorar» de la maqueta.
- **REQ-006:** El cuerpo de las tarjetas (plan, rúbrica, quiz, apunte) y el lector del apunte siguen la maqueta sin cambiar la salida de la IA.
- **REQ-007:** Actividades por dentro sigue la maqueta:
  - tarjetas de opción;
  - selector de temas;
  - editor de preguntas;
  - subida del estudiante;
  - encabezado y nota de Corregir.
- **REQ-008:** La ficha del estudiante, Mi progreso y Progreso docente siguen la maqueta.
- **REQ-009:** El asistente (editor del recorrido y análisis del programa) sigue la maqueta.
- **REQ-010:** Detalles de Acceso, Inicio, Agenda y Perfil, y se retira el CSS que quede sin uso.
- **REQ-011:** Se corrige lo que encontró la revisión visual de las pantallas del corte 10, sin cambiar contratos ni las decisiones abiertas de la sección 8.
- **REQ-012:** Entregas y Consultas de Inicio se ordenan en ambas direcciones, con elección independiente.
- **REQ-013:** Los íconos Lucide usan trazo 1,8, como la maqueta.
- **REQ-014:** Al responder Foxy, la vista deja arriba el inicio del intercambio, sin seguir el final.
- **REQ-015:** «Copiar» y «Otra versión» en las respuestas de Mi estudio y en la respuesta libre de Foxy docente, sin cambiar contratos.
- **REQ-016:** El diálogo «Agregar material» de Mi estudio usa la zona de subida y los botones comunes.
- **REQ-017:** El selector de aula del Semáforo queda alineado al borde derecho de su tarjeta.
- **REQ-018:** Una respuesta libre de Foxy docente se convierte en un borrador de actividad por el traspaso existente, sin cambiar contratos.
- **REQ-019:** Una respuesta libre de Foxy docente se guarda en Biblioteca con destino, preparación, revisión y confirmación, sin cambiar contratos.
- **REQ-020:** La base común se ve como la maqueta: bordes, sombras, tipografía, medidas de página, menú, componentes compartidos y páginas sueltas.
- **REQ-021:** Mi estudio, Foxy y el chat siguen la maqueta en respuestas, creaciones, temas, práctica, repaso, historial y contexto.
- **REQ-022:** Los esquemas en pantalla usan el dibujo de cada tipo, y el lector del apunte y los bloques del PDF siguen la maqueta.
- **REQ-023:** Biblioteca y la creación de actividades siguen la maqueta.
- **REQ-024:** La página de la actividad, la entrega, el quiz, la corrección y la nota publicada siguen la maqueta.
- **REQ-025:** El aula, su asistente y la ficha del estudiante siguen la maqueta.
- **REQ-026:** Inicio, Agenda, Notificaciones, Perfil y Acceso siguen la maqueta.
- **REQ-027:** Todas las pantallas se revisan a 1366 y 390 px y no queda CSS sin uso.

## Diseno tecnico

- Una rama (`claude/gifted-ritchie-kcszsn`) y un pull request por tarea. Después del merge, la rama se reinicia desde main.
- Cada tarea:
  - lectura de la maqueta y de la revisión;
  - cambio y pruebas;
  - suite rápida y revisión en navegador;
  - registro propio;
  - pull request con el CI en verde y merge.

### TASK-001 — Capa común
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/helpers/rediseno/verificar.mjs
- **Scope:** ["apps/shared-ui/rediseno/componentes.css"]
- **Acceptance:** Clases separadas, diálogo de 1080 px, aviso con salida y reloj, velo, flecha y pestañas como la maqueta.
- **Evidence:** {"command": "run-complete-suite --group fast; verificar.mjs", "result": "3865 pasan; 204 de 204; registro docs/work-log/2026-12-18-root-rediseno-capa-comun.md"}
- **Blocker:** none

### TASK-002 — Cargador «Foxy trabajando»
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-components.test.mjs
- **Scope:** ["apps/shared-ui/rediseno/foxy-trabajando.tsx"]
- **Acceptance:** `AsyncFeedback` retirado; `AiProgress` y sus usos dibujan el cargador único, sólo con etapas reales.
- **Evidence:** {"command": "run-complete-suite --group fast; verificar.mjs", "result": "3867 pasan; 206 de 206; registro docs/work-log/2026-12-19-root-rediseno-foxy-trabajando.md"}
- **Blocker:** none

### TASK-003 — Avisos emergentes
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-components.test.mjs
- **Scope:** ["apps/web/src/features"]
- **Acceptance:** Las confirmaciones de esas pantallas usan `useAvisos`; los errores que piden acción siguen junto a lo que fallan.
- **Evidence:** {"command": "run-complete-suite --group fast; verificar.mjs", "result": "3868 pasan; 207 de 207; registro docs/work-log/2026-12-19-root-rediseno-avisos-emergentes.md"}
- **Blocker:** none

### TASK-004 — Hilo de la carpeta de Mi estudio
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-estudio-carpeta.test.mjs
- **Scope:** ["apps/web/src/features/study"]
- **Acceptance:** Pedido, espera y resultado comunes; Temas como panel; práctica y repaso como la maqueta.
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-hilo-carpeta.md
- **Blocker:** none

### TASK-005 — Imágenes y esquemas de Foxy
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-foxy-cascara.test.mjs
- **Scope:** ["apps/web/src/features/foxy/visuals"]
- **Acceptance:** La vista de visuales usa la cáscara del chat; los esquemas siguen el dibujo y «Explorar».
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-imagenes-esquemas.md
- **Blocker:** none

### TASK-006 — Cuerpo de las tarjetas y lector del apunte
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-foxy-resultado-cuerpo.test.mjs
- **Scope:** ["apps/web/src/features/foxy/conversations", "apps/web/src/features/foxy/resources"]
- **Acceptance:** Plan, rúbrica, quiz y apunte como la maqueta, con la misma salida de la IA.
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-cuerpo-tarjetas.md
- **Blocker:** none

### TASK-007 — Actividades por dentro
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-007
- **Verification:** tests/rediseno-actividades-por-dentro.test.mjs
- **Scope:** ["apps/web/src/features/activity-authoring", "apps/web/src/features/grading/editing", "apps/web/src/features/participation/practical", "apps/shared-ui/rediseno"]
- **Acceptance:** Tarjetas, temas, preguntas, subida y Corregir como la maqueta, con las reglas de AT-*.
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-actividades-por-dentro.md
- **Blocker:** none

### TASK-008 — Ficha, Mi progreso y Progreso docente
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** orchestrator
- **Requirements:** REQ-008
- **Verification:** tests/rediseno-progreso-fidelidad.test.mjs
- **Scope:** ["apps/web/src/features/grading/progress", "apps/web/src/features/grading/styles/rediseno", "apps/web/src/features/teacher-support", "apps/shared-ui/rediseno", "apps/web/src/application/shell/styles"]
- **Acceptance:** Las tres vistas como la maqueta, sin cambiar qué datos se muestran.
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-progreso.md
- **Blocker:** none

### TASK-009 — Asistente
- **State:** DONE
- **Depends on:** TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-009
- **Verification:** tests/rediseno-asistente-fidelidad.test.mjs
- **Scope:** ["apps/web/src/application/workflows/classroom-creation", "apps/web/src/features/curriculum/plan", "apps/shared-ui/rediseno"]
- **Acceptance:** Editor del recorrido y análisis del programa como la maqueta, con las reglas de AU-3.
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-asistente.md
- **Blocker:** none

### TASK-010 — Detalles y retiro del CSS sin uso
- **State:** DONE
- **Depends on:** TASK-009
- **Owner:** orchestrator
- **Requirements:** REQ-010
- **Verification:** tests/rediseno-detalles.test.mjs
- **Scope:** ["apps/web/src/features/identity", "apps/web/src/screens/identity-screen.tsx", "apps/web/src/features/home/inicio", "apps/web/src/features/agenda", "apps/shared-ui/rediseno", "apps/web/src/features/foxy/workspace/foxy-workspace.module.css", "apps/web/src/features/study/ui", "apps/web/src/application/shell/styles/product.css"]
- **Acceptance:** Detalles de Acceso, Inicio, Agenda y Perfil; ninguna hoja retirada tiene consumidores.
- **Evidence:** docs/work-log/2026-12-19-root-rediseno-detalles.md
- **Blocker:** none

### TASK-011 — Correcciones de la revisión visual
- **State:** DONE
- **Depends on:** TASK-010
- **Owner:** orchestrator
- **Requirements:** REQ-011
- **Verification:** tests/rediseno-revision-visual.test.mjs
- **Scope:** ["apps/web/src/features/identity", "apps/web/src/screens", "apps/web/src/features/home/inicio", "apps/web/src/features/agenda", "apps/shared-ui/rediseno"]
- **Acceptance:** «Crear una carpeta de estudio» abre el asistente, y los defectos visuales de Acceso, Inicio, Agenda y Perfil quedan como la maqueta en 1366 y 390 px.
- **Evidence:** docs/work-log/2026-12-21-root-rediseno-revision-visual.md
- **Blocker:** none

### TASK-012 — Orden de Entregas y Consultas
- **State:** DONE
- **Depends on:** TASK-011
- **Owner:** orchestrator
- **Requirements:** REQ-012
- **Verification:** tests/rediseno-inicio-docente.test.mjs
- **Scope:** ["apps/web/src/features/home/inicio", "apps/shared-ui/rediseno/inicio.css"]
- **Acceptance:** Cada pestaña ordena toda su lista en ambas direcciones, sin cambiar la API.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-orden-inicio.md
- **Blocker:** none

### TASK-013 — Trazo de los íconos
- **State:** DONE
- **Depends on:** TASK-012
- **Owner:** orchestrator
- **Requirements:** REQ-013
- **Verification:** tests/rediseno-iconos.test.mjs
- **Scope:** ["apps/shared-ui/FoxmindIcon.tsx", "apps/shared-ui/HomeReferenceIcon.tsx", "apps/shared-ui/rediseno/asistente.css", "apps/web/public/brujula/icons.svg"]
- **Acceptance:** Todos los íconos usan trazo 1,8 y los tildes, trazo 3, como la maqueta.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-iconos.md
- **Blocker:** none

### TASK-014 — La vista del chat queda en el inicio del intercambio
- **State:** DONE
- **Depends on:** TASK-013
- **Owner:** orchestrator
- **Requirements:** REQ-014
- **Verification:** apps/shared-ui/chat-follow.test.mjs
- **Scope:** ["apps/shared-ui/use-chat-follow.ts", "apps/web/src/features/foxy/workspace", "apps/web/src/features/study/ui"]
- **Acceptance:** Al enviar, la pregunta queda arriba y la vista no se mueve mientras llega la respuesta.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-vista-chat.md
- **Blocker:** none

### TASK-015 — Copiar y Otra versión en las respuestas
- **State:** DONE
- **Depends on:** TASK-014
- **Owner:** orchestrator
- **Requirements:** REQ-015
- **Verification:** tests/rediseno-estudio-acciones.test.mjs
- **Scope:** ["apps/shared-ui/rediseno", "apps/web/src/features/foxy", "apps/web/src/features/study"]
- **Acceptance:** Las respuestas de Mi estudio y las libres de Foxy docente se copian y se piden de nuevo, con aviso de saldo y sin cambiar contratos.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-acciones-respuesta.md
- **Blocker:** none

### TASK-016 — Diálogo «Agregar material»
- **State:** DONE
- **Depends on:** TASK-015
- **Owner:** orchestrator
- **Requirements:** REQ-016
- **Verification:** tests/rediseno-estudio-acciones.test.mjs
- **Scope:** ["apps/web/src/features/study"]
- **Acceptance:** El diálogo se ve con el diseño común, muestra el archivo elegido y sus avisos, y carga con las mismas reglas.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-agregar-material.md
- **Blocker:** none

### TASK-017 — Alineación del selector del Semáforo
- **State:** DONE
- **Depends on:** TASK-016
- **Owner:** orchestrator
- **Requirements:** REQ-017
- **Verification:** tests/helpers/rediseno/verificar.mjs
- **Scope:** ["apps/shared-ui/rediseno/inicio.css"]
- **Acceptance:** El selector llega al borde derecho y su lista queda dentro de la tarjeta, en celular y escritorio.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-selector-semaforo.md
- **Blocker:** none

### TASK-018 — Convertir en actividad desde una respuesta libre
- **State:** DONE
- **Depends on:** TASK-017
- **Owner:** orchestrator
- **Requirements:** REQ-018
- **Verification:** tests/rediseno-foxy-resultado.test.mjs
- **Scope:** ["apps/web/src/features/foxy", "apps/web/src/application/workflows/foxy-workspace"]
- **Acceptance:** La respuesta libre ofrece «Convertir en actividad», pide aula, unidad, temas y criterios, y crea un borrador privado tras la revisión.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-respuesta-actividad.md
- **Blocker:** none

### TASK-019 — Guardar en la biblioteca desde una respuesta libre
- **State:** DONE
- **Depends on:** TASK-018
- **Owner:** orchestrator
- **Requirements:** REQ-019
- **Verification:** tests/rediseno-foxy-resultado.test.mjs
- **Scope:** ["apps/web/src/features/foxy", "apps/web/src/application/workflows/foxy-workspace"]
- **Acceptance:** La respuesta libre ofrece «Guardar en la biblioteca» y publica un PDF en el aula elegida sólo tras revisar y confirmar.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-respuesta-biblioteca.md
- **Blocker:** none

### TASK-020 — Base común
- **State:** DONE
- **Depends on:** TASK-019
- **Owner:** orchestrator
- **Requirements:** REQ-020
- **Verification:** tests/helpers/rediseno/verificar.mjs
- **Scope:** ["apps/shared-ui/rediseno", "apps/web/src/screens"]
- **Acceptance:** La base común se ve como la maqueta: bordes, sombras, tipografía, medidas de página, menú, componentes compartidos y páginas sueltas.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-base-comun.md
- **Blocker:** none

### TASK-021 — Mi estudio y Foxy
- **State:** DONE
- **Depends on:** TASK-020
- **Owner:** orchestrator
- **Requirements:** REQ-021
- **Verification:** tests/rediseno-chat-resultado.test.mjs
- **Scope:** ["apps/web/src/features/study", "apps/web/src/features/foxy", "apps/shared-ui"]
- **Acceptance:** Mi estudio, Foxy y el chat siguen la maqueta en respuestas, creaciones, temas, práctica, repaso, historial y contexto.
- **Evidence:** docs/work-log/2026-12-22-estudio-rediseno-terminacion.md
- **Blocker:** none

### TASK-022 — Esquemas y documentos
- **State:** DONE
- **Depends on:** TASK-020
- **Owner:** orchestrator
- **Requirements:** REQ-022
- **Verification:** tests/rediseno-documentos-esquema.test.mjs
- **Scope:** ["apps/shared-ui", "src/core/render"]
- **Acceptance:** Los esquemas en pantalla usan el dibujo de cada tipo, y el lector del apunte y los bloques del PDF siguen la maqueta.
- **Evidence:** docs/work-log/2026-12-22-esquemas-rediseno-terminacion.md
- **Blocker:** none

### TASK-023 — Biblioteca y crear una actividad
- **State:** DONE
- **Depends on:** TASK-020
- **Owner:** orchestrator
- **Requirements:** REQ-023
- **Verification:** tests/rediseno-actividades-crear-con-foxy.test.mjs
- **Scope:** ["apps/web/src/features/materials", "apps/web/src/features/activity-authoring"]
- **Acceptance:** Biblioteca y la creación de actividades siguen la maqueta.
- **Evidence:** docs/work-log/2026-12-22-actividades-rediseno-terminacion.md
- **Blocker:** none

### TASK-024 — Entregar, corregir y ver la nota
- **State:** DONE
- **Depends on:** TASK-020
- **Owner:** orchestrator
- **Requirements:** REQ-024
- **Verification:** tests/rediseno-actividades-corregir.test.mjs
- **Scope:** ["apps/web/src/features/grading", "apps/web/src/application/workflows/activity-session"]
- **Acceptance:** La página de la actividad, la entrega, el quiz, la corrección y la nota publicada siguen la maqueta.
- **Evidence:** docs/work-log/2026-12-22-actividades-rediseno-terminacion.md
- **Blocker:** none

### TASK-025 — Aulas
- **State:** DONE
- **Depends on:** TASK-020
- **Owner:** orchestrator
- **Requirements:** REQ-025
- **Verification:** tests/rediseno-aulas-cabecera.test.mjs
- **Scope:** ["apps/web/src/features/classrooms", "apps/web/src/features/curriculum", "apps/web/src/features/communication"]
- **Acceptance:** El aula, su asistente y la ficha del estudiante siguen la maqueta.
- **Evidence:** docs/work-log/2026-12-22-aulas-rediseno-terminacion.md
- **Blocker:** none

### TASK-026 — Inicio, Agenda, Notificaciones, Perfil y Acceso
- **State:** DONE
- **Depends on:** TASK-020
- **Owner:** orchestrator
- **Requirements:** REQ-026
- **Verification:** tests/helpers/rediseno/verificar.mjs
- **Scope:** ["apps/web/src/features"]
- **Acceptance:** Inicio, Agenda, Notificaciones, Perfil y Acceso siguen la maqueta.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-inicio-agenda-avisos-perfil.md
- **Blocker:** none

### TASK-027 — Revisión final y retiro
- **State:** DONE
- **Depends on:** TASK-021, TASK-022, TASK-023, TASK-024, TASK-025, TASK-026
- **Owner:** orchestrator
- **Requirements:** REQ-027
- **Verification:** tests/helpers/rediseno/verificar.mjs
- **Scope:** ["apps"]
- **Acceptance:** Todas las pantallas se revisan a 1366 y 390 px y no queda CSS sin uso.
- **Evidence:** docs/work-log/2026-12-22-root-rediseno-cierre-visual.md
- **Blocker:** none
