# Feature: la maqueta de las herramientas docentes en la aplicación

- **Spec:** #especificacion
- **Design:** ../../design/foxy-herramientas/README.md
- **Approval:** approved
- Decisión: el 2026-12-28 el usuario aprobó toda la maqueta y pidió pasarla a la aplicación «para que Foxy AI se vea igual que la maqueta», pulir los textos con símbolos sueltos y probar cada herramienta con IA real en la app local, con un aula y un perfil de prueba. Autoriza `apps/web`, `apps/shared-ui`, `src/core` y gastar IA local. No autoriza commit, push ni despliegue, ni activar Claude.
- Trabajo ajeno en el árbol: la comparación de modelos. No se tocan sus archivos, en particular las instrucciones de la IA (`foxy-prompt.ts`) y `foxy-quiz.ts`.

## Especificacion

- **REQ-001:** Ningún texto que lee una persona muestra marcas de formato (`**`, `#`, `|`, comillas invertidas, `\(`): ni en el chat, ni mientras Foxy escribe, ni en una consigna, ni al copiar.
- **REQ-002:** La bienvenida, el menú de herramientas, los mensajes, la espera y el redactor se ven y se mueven como la maqueta, con movimiento reducido respetado.
- **REQ-003:** Cada herramienta abre una ventana de tres partes tocables en cualquier orden, con dibujos, fuentes a la vista y la hoja que muestra cómo va a quedar. Lo elegido llega a Foxy y vuelve con «Volver a preparar».
- **REQ-004:** Los resultados se leen por bloques, con su cabecera, sus fuentes y sus acciones a la vista.
- **REQ-005:** «Llevar al aula» resuelve en una ventana qué se lleva, a qué aulas, con qué tema y fecha, y qué ve el alumno. Dice por aula qué quedó asignado, qué quedó en borrador y qué falló.
- **REQ-006:** La pantalla no promete lo que el servidor no hace: etapas, fuentes y alcance son los reales.

## Diseño

Lo nuevo va en archivos propios de Foxy; Mi estudio conserva su ventana y su chat. Las opciones nuevas viajan como texto del pedido, sin cambiar el contrato del turno. «Llevar al aula» usa las operaciones existentes de Actividades y Biblioteca, en ese orden y aula por aula.

## Tasks

### TASK-001 — Textos sin símbolos sueltos
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-001
- **Acceptance:** Con respuestas reales, el texto visible del hilo, de la conversión y de la vista del alumno no tiene marcas de formato.
- **Evidence:** [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md): `tests/foxy-exact-resource.test.mjs` y respuestas reales con 0 símbolos.
- **Blocker:** none

### TASK-002 — Bienvenida, menú, mensajes, espera y redactor
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** root
- **Requirements:** REQ-002, REQ-006
- **Acceptance:** La pantalla real coincide con la maqueta en escritorio y a 375 px. Mi estudio no cambia.
- **Evidence:** [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md): `tests/foxy-workbench.test.mjs`, `tests/rediseno-foxy-cascara.test.mjs` y capturas a 1440 y 375 px.
- **Blocker:** none

### TASK-003 — Ventanas de las herramientas
- **State:** DONE
- **Depends on:** TASK-002
- **Owner:** root
- **Requirements:** REQ-003, REQ-006
- **Acceptance:** Las herramientas abren la ventana nueva, envían lo elegido y lo recuperan. Los pedidos guardados antes se siguen leyendo.
- **Evidence:** [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md): `tests/rediseno-foxy-herramientas.test.mjs` y las siete ventanas usadas con IA real.
- **Blocker:** none

### TASK-004 — Resultados
- **State:** DONE
- **Depends on:** TASK-003
- **Owner:** root
- **Requirements:** REQ-004
- **Acceptance:** Plan, apunte, rúbrica y quiz reales se leen por bloques, con acciones y fuentes.
- **Evidence:** [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md): `tests/rediseno-foxy-resultado.test.mjs` y resultados reales revisados.
- **Blocker:** none

### TASK-005 — Llevar al aula
- **State:** DONE
- **Depends on:** TASK-004
- **Owner:** root
- **Requirements:** REQ-005
- **Acceptance:** Un estudiante ve lo asignado y lo publicado con su fecha y su tema. Si una parte falla, la ventana dice en qué quedó cada aula.
- **Evidence:** [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md): `tests/brujula-foxy-handoff.test.mjs`, `tests/brujula-foxy-handoff-ui.test.mjs` y envíos reales a dos aulas.
- **Blocker:** none

### TASK-006 — Prueba con IA real y cierre
- **State:** DONE
- **Depends on:** TASK-005
- **Owner:** root
- **Requirements:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006
- **Acceptance:** Cada herramienta se usó con IA real en un aula nueva y en una existente, en escritorio y celular, y lo encontrado quedó corregido o informado.
- **Evidence:** [registro](../../docs/work-log/2026-12-28-root-foxy-herramientas-app.md): 1526 pruebas, todas en verde.
- **Blocker:** none
