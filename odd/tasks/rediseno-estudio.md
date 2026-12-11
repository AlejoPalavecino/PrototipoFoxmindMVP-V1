# Feature: Mi estudio con el rediseño

- **Spec:** #especificacion
- **Design:** #diseno-tecnico
- **Approval:** approved
- **Evidence mode:** candidate-v1
- **Trace mode:** requirements-v1

Corte 11 del [mapa de migración](../../docs/verification/rediseno-migracion-mapa.md), autorizado por el usuario el 2026-12-10 («Seguí con el corte 11»). Va un pull request por parte, sin merge ni despliegue. Las decisiones están en `AGENTS.md` y en el [registro](../../docs/work-log/2026-12-10-root-rediseno-estudio.md).

## Especificacion

- **REQ-001:** La colección muestra las carpetas por secciones con la etiqueta «Compartida con tu docente» o «Sólo vos», y «Aulas que todavía no estudiás acá» con la materia, la portada y la cantidad de temas. «Estudiar esta aula» abre una vista previa de sólo lectura del plan; la carpeta se crea recién al confirmar (ES-11). Se conservan archivar y buscar (ES-7).
- **REQ-002:** El asistente de cuatro pasos sigue la maqueta con las reglas vigentes: compartir apagado por defecto, un solo consentimiento con versión y confirmación de edad (ES-1 a ES-4). El análisis del programa corre en segundo plano mientras el estudiante avanza (ES-10).
- **REQ-003:** La carpeta usa el chat común del corte 8: la herramienta en ventana, los temas en un panel y un historial unificado de conversaciones y creaciones, agrupado por día. Se conservan varias conversaciones, adjuntos, detener, la biblioteca, «Qué me está costando», los cinco estados del mapa y la estrategia compartida (ES-7).
- **REQ-004:** Las herramientas se abren en ventana con sus campos. «Explicame» suma «Cómo te lo explico» e Imagen suma el tema (ES-9). La práctica se resuelve en ventana y deja el informe en el chat. Foxy sólo sugiere temas débiles y practicar exige temas (ES-8); las herramientas que se apoyan en materiales no se envían sin fuentes (ES-6); la espera muestra sólo etapas reales (ES-5).
- **REQ-005:** Una respuesta muestra «Se apoyó en» con la página y el extracto, y una explicación se puede guardar como apunte. Descartar una creación ofrece «Deshacer» antes de borrarla (ES-10).
- **REQ-006:** Lo que la maqueta reemplaza se retira, con sus hojas y pruebas, sin perder capacidades.

## Diseno tecnico

- **Rutas:** se conservan `/carpetas-de-estudio[/<id>]`; las usan la API, Agenda y la navegación.
- **Contratos:** cada cambio va en su propia parte y sólo suma campos o comandos. Lo guardado antes se sigue leyendo.
- **Privacidad:** no cambia qué se comparte con el docente ni cómo se consiente (ES-1 a ES-4).
- **Chat:** la carpeta adopta la cáscara, la ventana de herramienta y la tarjeta de resultado de `apps/shared-ui/` (corte 8), como Foxy en el corte 9.

Las partes se detallan al abrirlas.

## Tasks

### TASK-001 — Resumen de carpeta con `progressShared`
- **State:** DONE
- **Depends on:** none
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-estudio-compartida.test.mjs
- **Acceptance:** Parte 11a. Contrato: el resumen de cada carpeta del listado suma `progressShared: boolean`, leído del permiso de compartir vigente. Sólo suma un campo. El módulo de compartir expone `sharedFolderIds` con la misma regla del permiso que ve el docente (`visibleShares`); el listado lo consulta una vez para toda la colección. La web lo declara opcional: una respuesta anterior sin el campo se lee como no compartida.
- **Scope:** ["apps/api/src/modules/study/sharing/application/service.ts", "apps/api/src/modules/study/sharing/infrastructure/repository.ts", "apps/api/src/modules/study/application/ports.ts", "apps/api/src/bootstrap/study-composition.ts", "apps/api/src/modules/study/folders/application/service.ts", "apps/api/src/modules/study/domain/state.ts", "apps/web/src/features/study/model/study-contracts.ts", "tests/rediseno-estudio-compartida.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; tests/sql-prepare-database.test.mjs", "result": "fast 3701/0; PREPARE 3/3", "candidate": "sha256:811d18eadf05663a56a62828e731c0630ab1e651f08b662f951184c99a47f9f8"}
- **Blocker:** none

### TASK-002 — Aulas del listado con materia, portada y temas
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-estudio-aulas-listado.test.mjs
- **Acceptance:** Parte 11b. Contrato: las aulas de `classrooms[]` del listado suman `subject`, `bannerKey` y `topicCount`. Sólo suma campos. La consulta sigue limitada a membresías vigentes y pasa el `PREPARE` contra la base migrada.
- **Scope:** ["apps/api/src/modules/study/sources/infrastructure/sources.ts", "apps/api/src/modules/study/application/ports.ts", "apps/web/src/features/study/model/study-contracts.ts", "tests/rediseno-estudio-aulas-listado.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3704 pasan, 0 fallan sobre 299b0c8", "candidate": "sha256:6e7001b518364e3c1bf4d1ceff9d0e0d7dfd591a0f23f8609bf8874150956205"}
- **Blocker:** none

### TASK-003 — Vista previa del plan de un aula
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-estudio-plan-aula.test.mjs
- **Acceptance:** Parte 11c. Contrato (ES-11): consulta nueva de sólo lectura del plan de un aula del estudiante, sin crear nada. `GET /study-folders/classroom-plans/<aulaId>`: sin bloqueo, `FORBIDDEN` fuera de una membresía vigente, sólo `GET` en el proxy.
- **Scope:** ["apps/api/src/modules/study/sources/infrastructure/sources.ts", "apps/api/src/modules/study/application/ports.ts", "apps/api/src/modules/study/folders/application/service.ts", "apps/api/src/modules/study/folders/presentation/http.ts", "apps/api/src/bootstrap/study-composition.ts", "apps/web/src/application/server/study-proxy.ts", "apps/web/src/features/study/folders/study-folder-persistence.ts", "apps/web/src/features/study/model/study-contracts.ts", "tests/rediseno-estudio-plan-aula.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3708 pasan, 0 fallan sobre 7248396", "candidate": "sha256:d32e82d27f8e06282d21d32b548df30d50ae7d45253cc24985354be8cefdc636"}
- **Blocker:** none

### TASK-004 — Colección con el diseño nuevo
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** orchestrator
- **Requirements:** REQ-001
- **Verification:** tests/rediseno-estudio-coleccion.test.mjs
- **Acceptance:** Parte 11d. La colección se ordena en secciones (activas con «Crear carpeta», «Carpetas a medio crear», «Aulas que todavía no estudiás acá», archivadas plegadas). La tarjeta muestra materia y «de tu aula», temas practicados, «Compartida con tu docente» o «Sólo vos» y la última actividad. Se conservan buscar y archivadas (ES-7); se retiran los filtros por año y vínculo, las pestañas y «Seguí donde quedaste». «Estudiar esta aula» abre la vista previa de sólo lectura y, al confirmar, el asistente con el aula elegida (ES-11). La colección entra en el menú del rediseño; el asistente y la carpeta quedan en la isla del tema anterior.
- **Scope:** ["apps/web/src/features/study/folders/study-folder-collection.tsx", "apps/web/src/features/study/folders/coleccion-estudio.ts", "apps/web/src/features/study/folders/vista-plan-aula.tsx", "apps/web/src/features/study/styles/rediseno/coleccion-estudio.css", "apps/web/src/features/study/model/study-contracts.ts", "apps/web/src/screens/study-screen.tsx", "apps/web/src/application/shell/rediseno-routes.ts", "apps/web/src/application/shell/styles/product.css", "tests/rediseno-estudio-coleccion.test.mjs", "tests/rediseno-estudio-coleccion-browser.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3713 pasan, 0 fallan sobre 0c3f378", "candidate": "sha256:b9e8ff6d7feaa777fc7db758fe66bb5d4f7e9846efa0c13f63787185009f10f6"}
- **Blocker:** none

### TASK-005 — Asistente y análisis del programa en segundo plano
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** orchestrator
- **Requirements:** REQ-002
- **Verification:** tests/rediseno-estudio-asistente.test.mjs, tests/rediseno-estudio-analisis.test.mjs
- **Acceptance:** Parte 11e, en dos PR. 11e.1: el asistente de carpetas con el diseño y el riel del asistente de aulas (riel movido a `apps/shared-ui/rediseno/`), dibujado con el rediseño sobre la colección y al retomar un borrador; «Crear mi carpeta con este plan» crea el borrador con los datos del aula, copia el plan y abre en la revisión (sin materia, empieza por el primer paso). Se conservan las reglas: materia libre, año numérico, compartir apagado y declaración de edad. 11e.2: «Seguir en Mi estudio» mientras Foxy analiza el programa; el borrador muestra el estado en la colección, queda en El recorrido al terminar y, si falla, se retoma para reintentar.
- **Scope:** ["apps/shared-ui/rediseno/riel-asistente.tsx", "apps/web/src/features/study/folders/study-folder-wizard.tsx", "apps/web/src/features/study/folders/wizard/study-folder-shell.tsx", "apps/web/src/features/study/styles/rediseno/asistente-estudio.css", "apps/web/src/screens/study-screen.tsx", "tests/rediseno-estudio-asistente.test.mjs", "apps/web/src/features/study/folders/analisis-en-curso.ts", "apps/web/src/features/study/folders/study-folder-collection.tsx", "tests/rediseno-estudio-analisis.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check; node scripts/run-complete-suite.mjs --group fast; node tests/rediseno-estudio-coleccion-browser; npm run lint:boundaries", "result": "3720 pass, 0 fail; navegador pasa; límites pasan", "candidate": "sha256:ca3a3eb6f83b089ecced581ca33c0ef5cf62e03884e4c7e47b75ab272afeb5ad"}
- **Blocker:** none

### TASK-006 — `createdAt` en turnos y creaciones
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** apps/api/src/modules/study/generation/application/tests/conversation-generation.test.ts
- **Acceptance:** Parte 11f. Contrato: turnos y creaciones suman `createdAt`, guardado en el estado de la carpeta sin migrar tablas; lo anterior sin fecha se sigue leyendo. Lo fechan el chat, la reserva de una generación, sus tarjetas, las creaciones y las imágenes.
- **Scope:** ["apps/api/src/modules/study/domain/state.ts", "apps/api/src/modules/study/generation/application/study-generation.ts", "apps/api/src/modules/study/generation/application/study-image.ts", "apps/web/src/features/study/model/study-contracts.ts", "apps/api/src/modules/study/generation/application/tests/conversation-generation.test.ts"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check; node scripts/run-complete-suite.mjs --group fast", "result": "3732 pass, 0 fail", "candidate": "sha256:001ed8fdbae2bb6938dc78ff7490be8516fc5ee01b5b80d13e65cb65572a7329"}
- **Blocker:** none

### TASK-007 — La carpeta con el chat común
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-estudio-carpeta.test.mjs
- **Acceptance:** Parte 11g. `/carpetas-de-estudio/[id]` entra al menú del rediseño con la cáscara del chat común: volver, nombre, «Compartida» o «Sólo vos» (abre qué ve el docente si hay aula), los temas como contexto, «Temas n/m», Herramientas, Historial, Nueva conversación y «⋯». El Historial une conversaciones y creaciones (con prácticas y planes de repaso) con filtro por tipo, renombrar, abrir y volver a preparar. El redactor muestra el saldo y abre la biblioteca; adjuntar queda a su lado. Un esquema o una práctica se leen al costado. Sin cambios de contrato; las respuestas y la herramienta abierta conservan sus piezas hasta 11i y 11j.
- **Scope:** ["apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/features/study/workspace/study-carpeta.tsx", "apps/web/src/features/study/workspace/study-historial.tsx", "apps/web/src/features/study/conversations/presentation/study-hilo.tsx", "apps/web/src/features/study/styles/rediseno/carpeta.css", "apps/web/src/screens/study-screen.tsx", "apps/web/src/application/shell/rediseno-routes.ts", "apps/shared-ui/rediseno/chat.tsx", "tests/rediseno-estudio-carpeta.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check; node scripts/run-complete-suite.mjs --group fast; tests de navegador de Mi estudio", "result": "3732 pass, 0 fail; navegador pasa", "candidate": "sha256:c8a9646f8e7f2dc5ebecf8273504a3476062a302e7a1299b32ac4c63179d1ddf"}
- **Blocker:** none

### TASK-008 — «Cómo te lo explico» y tema en Imagen
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-estudio-generar.test.mjs
- **Acceptance:** Parte 11h. Contrato (ES-9): `GENERATE` suma `explanationStyle` (`EXAMPLE`, `STEPS`, `ANALOGY`) sólo para EXPLANATION, que se guarda en el pedido y suma una oración a la indicación al modelo; IMAGE acepta un tema de la carpeta como máximo, que se guarda en el pedido y llega al dibujo como contexto. Valores inválidos, otro tipo, más de un tema o uno ajeno se rechazan con `INVALID_INPUT` antes de reservar. El cliente los manda y el reintento los repite; los controles van en 11i.
- **Scope:** ["src/core/domain/study/engine.ts", "apps/api/src/modules/study/domain/command-policy.ts", "apps/api/src/modules/study/domain/state.ts", "apps/api/src/modules/study/generation/application/pedagogy.ts", "apps/api/src/modules/study/generation/application/study-engine.ts", "apps/api/src/modules/study/generation/application/study-generation.ts", "apps/api/src/modules/study/generation/application/study-image.ts", "apps/api/src/bootstrap/study-images.ts", "apps/web/src/features/study/model/study-transitions.ts", "apps/web/src/features/study/model/study-generation.ts", "tests/rediseno-estudio-generar.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --check; node scripts/run-complete-suite.mjs --group fast", "result": "3732 pass, 0 fail", "candidate": "sha256:978b2817a9d85f1b100426e8d6c7a6776a88946419329feb0a8579a06fdcc244"}
- **Blocker:** none

### TASK-009 — Herramientas en ventana
- **State:** DONE
- **Depends on:** TASK-008
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-estudio-herramientas.test.mjs
- **Acceptance:** Parte 11i. Las herramientas (menos «Organizar mi repaso», que conserva su planificador) se abren en `VentanaHerramienta` con los campos de la maqueta: tema, «Cómo te lo explico» (ES-9), tipo de esquema, imagen con tema opcional y único, y en las prácticas, cantidad, corrección (no en el simulacro), dificultad y tipos. Empiezan con lo último elegido o con el pedido que se vuelve a preparar, salen como el `GENERATE` de siempre, no envían sin materiales (ES-6) ni practican sin temas (ES-8), y el borrador queda si el pedido falla. Sin cambios de contrato.
- **Scope:** ["apps/web/src/features/study/tools/study-tool-window.tsx", "apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/features/study/model/study-practice-options.ts", "apps/shared-ui/rediseno/componentes.css", "tests/rediseno-estudio-herramientas.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3737 pasan, 0 fallan", "candidate": "sha256:3c915fb09ee17ac61cc9cf6e5b438b3d80a8b1f9c07ec7e423d202bb66e125b1"}
- **Blocker:** none

### TASK-010 — Práctica en ventana e informe en el chat
- **State:** DONE
- **Depends on:** TASK-009
- **Owner:** orchestrator
- **Requirements:** REQ-004
- **Verification:** tests/rediseno-estudio-practica.test.mjs
- **Acceptance:** Parte 11j. El mensaje con una práctica se dibuja como tarjeta (`TarjetaPractica`): antes de terminar la abre en una ventana; al terminar es el informe del último intento, con «Practicar sólo lo que fallé», «Repasar este tema», «Agendar un repaso» y «Ver tus respuestas», sin nota (D2). La práctica se resuelve en un `Dialogo` con `StudyPracticeView`. Se retiran la vista previa «Tu creación» y la apertura al costado.
- **Scope:** ["apps/web/src/features/study/practice/presentation/study-practice-card.tsx", "apps/web/src/features/study/practice/presentation/StudyPracticeView.tsx", "apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/features/study/conversations/presentation/study-message-list.tsx", "apps/web/src/features/study/conversations/presentation/study-hilo.tsx", "apps/web/src/features/study/practice/use-study-practice.ts", "apps/web/src/features/study/styles/rediseno/carpeta.css", "tests/rediseno-estudio-practica.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3741 pasan, 0 fallan", "candidate": "sha256:84ce1feebcc44518d6fbc85d55b069d6dfad9dde9bfa25e2efa290c24838739a"}
- **Blocker:** none

### TASK-011 — Página y extracto en las fuentes
- **State:** DONE
- **Depends on:** TASK-010
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-estudio-fuentes.test.mjs
- **Acceptance:** Parte 11k. Contrato: en CHAT, EXPLANATION, NOTE y OUTLINE las fuentes citadas suman `locator` y `quote`, opcionales y validados como el extracto de Foxy; se guardan en el turno y la creación y se ven en «Fuentes consultadas». Sin migración.
- **Scope:** ["apps/api/src/modules/study/generation/application/study-citations.ts", "apps/api/src/modules/study/generation/application/study-engine.ts", "apps/api/src/modules/study/generation/application/study-generation.ts", "apps/api/src/modules/study/generation/infrastructure/providers/study-response-schema.ts", "apps/api/src/modules/study/domain/state.ts", "src/core/domain/study/engine.ts", "apps/web/src/features/study/model/study-contracts.ts", "apps/web/src/features/study/conversations/presentation/study-sources-dialog.tsx", "tests/rediseno-estudio-fuentes.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3745 pasan, 0 fallan", "candidate": "sha256:4d26ef47067f884721c6b6fc9c13c70e585c58df1bfd0a410b1cb9eb8f36a482"}
- **Blocker:** none

### TASK-012 — Comando `SAVE_TURN_AS_NOTE`
- **State:** DONE
- **Depends on:** TASK-011
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-estudio-guardar-apunte.test.mjs
- **Acceptance:** Parte 11l. Contrato (ES-10): `SAVE_TURN_AS_NOTE {conversationId, turnId}` guarda una respuesta de Foxy con texto o una explicación como apunte (`NOTE`), sin IA, con sus fuentes; la respuesta guarda `noteId` y repetir no duplica. Rechaza el mensaje del estudiante, prácticas y planes.
- **Scope:** ["apps/api/src/modules/study/conversations/application/commands.ts", "apps/api/src/modules/study/conversations/domain/turn-note.ts", "apps/api/src/modules/study/domain/command-policy.ts", "apps/api/src/modules/study/domain/state.ts", "apps/api/src/modules/study/folders/application/commands.ts", "apps/web/src/features/study/model/study-commands.ts", "apps/web/src/features/study/model/study-contracts.ts", "tests/rediseno-estudio-guardar-apunte.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3749 pasan, 0 fallan", "candidate": "sha256:ff6f675167aa85546de62a653d5d1e6dc5d4f0c9ef040a0dda374f8f1348e22c"}
- **Blocker:** none

### TASK-013 — «Se apoyó en», «Guardar como apunte» y «Deshacer»
- **State:** DONE
- **Depends on:** TASK-012
- **Owner:** orchestrator
- **Requirements:** REQ-005
- **Verification:** tests/rediseno-estudio-acciones.test.mjs
- **Acceptance:** Parte 11m, sin cambiar contratos. Las respuestas con pasajes muestran «Se apoyó en» y cada fuente abre su pasaje; las anteriores conservan «Fuentes consultadas». Las respuestas de texto y las explicaciones ofrecen «Guardar como apunte» (`SAVE_TURN_AS_NOTE`) y, guardadas, dicen «Guardado como apunte»; una carpeta archivada no lo ofrece. Descartar un borrador lo saca de la lista con «Deshacer»; deshacer no envía nada, y el `DELETE` sale al cerrarse el aviso o al salir de Mi estudio. Si falla, el borrador vuelve.
- **Scope:** ["apps/web/src/features/study/conversations/presentation/study-turn-actions.tsx", "apps/web/src/features/study/conversations/presentation/study-message-list.tsx", "apps/web/src/features/study/conversations/presentation/study-hilo.tsx", "apps/web/src/features/study/ui/study-workspace.tsx", "apps/web/src/features/study/folders/study-folder-collection.tsx", "apps/shared-ui/rediseno/Avisos.tsx", "apps/shared-ui/rediseno/index.ts", "apps/web/src/features/study/styles/rediseno/carpeta.css", "tests/rediseno-estudio-acciones.test.mjs", "tests/rediseno-estudio-coleccion-browser.test.mjs", "tests/agenda-ui-helpers.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3756 pasan, 0 fallan", "candidate": "sha256:996cb87691218c4f562111f80ee23a263e7e26a873ec6d2834575fefd133b272"}
- **Blocker:** none

### TASK-014 — Retiro de lo anterior
- **State:** DONE
- **Depends on:** TASK-013
- **Owner:** orchestrator
- **Requirements:** REQ-006
- **Verification:** tests/rediseno-estudio-retiro.test.mjs
- **Acceptance:** Parte 11n. Se retiran el dock, el panel de herramientas, la conversación y el redactor anteriores, los paneles de historial y creaciones, la bienvenida anterior y el riel plegado, con sus estilos y pruebas. Se conservan `StudyRail` (panel de temas) y `StudyFolderOptions` (archivar, reactivar y eliminar, ES-7), que siguen en uso.
- **Scope:** ["apps/web/src/features/study/workspace/study-rail.tsx", "apps/web/src/features/study/workspace/study-carpeta.tsx", "apps/web/src/features/study/conversations/presentation/study-hilo.tsx", "apps/web/src/features/study/styles/expedition-desk.css", "apps/web/src/features/study/styles/expedition-practice.css", "apps/web/src/features/study/styles/parity-study-exact.css", "apps/web/src/application/shell/styles/parity-ai-fidelity.css", "tests/rediseno-estudio-retiro.test.mjs"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast", "result": "3756 pasan, 0 fallan", "candidate": "sha256:7cdafb9c6ee7b663f4a900f43e06a01c22dc2f4148daa6359b2662cff33bdfbd"}
- **Blocker:** none

### TASK-015 — Los temas se ven en escritorio
- **State:** DONE
- **Depends on:** TASK-014
- **Owner:** orchestrator
- **Requirements:** REQ-003
- **Verification:** tests/rediseno-estudio-carpeta.test.mjs
- **Acceptance:** Arreglo autorizado por el usuario el 2026-12-11 («Sí, arreglalo»), en su propio pull request. En la carpeta, «Temas» y el contexto abren «El contexto de tu carpeta» con la lista de temas visible en todo ancho. Desde 11g esa lista vive sólo en el diálogo, pero `parity-study-exact.css` la ocultaba desde 1100 px. Ninguna hoja que carga `product.css` puede ocultar `.study-rail-sheet`.
- **Scope:** ["apps/web/src/features/study/styles/parity-study-exact.css", "apps/web/src/features/study/workspace/study-context-dialog.tsx", "tests/rediseno-estudio-carpeta.test.mjs", "odd/tasks/rediseno-estudio.md", "docs/work-log/2026-12-11-root-rediseno-estudio-temas-escritorio.md"]
- **Evidence:** {"command": "node scripts/run-complete-suite.mjs --group fast; resto con executeFastFile", "result": "fast: 2365 pasan; 3 fallan sólo en Windows (rutas C:\\C:\\ en tests/rediseno-estudio-retiro.test.mjs, sin relación con el cambio); los 303 archivos que no llegaron a correr más los que leen product.css: 1578 pasan, 0 fallan", "candidate": "sha256:d5d2a1fbc9dca4db617d16ec194649c8d4db08be358b8bc55c34ee84b632afe8"}
- **Blocker:** none
