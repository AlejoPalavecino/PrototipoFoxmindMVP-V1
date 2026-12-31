# Feature: accesibilidad (etapas 0 a 3)

- **Spec:** #especificacion
- **Design:** ../../docs/product/accesibilidad-propuesta.md
- **Approval:** approved
- Decisión: el 2026-12-29 el usuario autorizó la etapa 0 y la maqueta («Sí, arrancá con la etapa 0 y la maqueta»), con las recomendaciones de la issue [#235](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/235). Antes había decidido que las preferencias se guardan en la cuenta (A2) y que leer en voz alta entra en el plan. Autoriza `apps/web`, `apps/shared-ui`, `src/core`, `tests`, `scripts`, `design/` y la documentación, con commit y push a la rama `claude/funny-meitner-0p3wvc`. No autoriza la etapa 1, contratos, migraciones, pull request, push a `main` ni despliegue.
- La etapa 0 no cambia lo que se ve: nada escribe todavía las preferencias.
- Decisión: el 2026-12-30 el usuario aprobó la maqueta con las siete recomendaciones de su [README](../../design/accesibilidad/README.md) y autorizó la etapa 1 («Si comencemos con la etapa 1»). No autorizó las etapas 2 y 3.
- Decisión: el 2026-12-31, con el pull request #237 integrado en `main`, el usuario autorizó la etapa 2 («Cuando esté integrado, arrancá con la etapa 2»), con commit y push a la rama. No autorizó la etapa 3, contratos, migraciones, pull request ni push a `main`.
- Decisión: ese mismo día pidió la etapa 3 («Cuando esté integrado, arrancá con la etapa 3») y su pull request («Cuando termines la etapa 3, abrí el pull request»). Después autorizó integrarla en `main` si queda todo en verde («Si queda todo en verde, integrá también la etapa 3»). No autorizó contratos, migraciones, un proveedor de voz ni despliegue.

## Especificacion

- **REQ-001:** Cinco preferencias con catálogo cerrado (tamaño, contraste, fuente, espaciado y movimiento). Se aplican como atributos de `<html>` antes de dibujar la página. Un valor desconocido o un dato roto se ignora sin romper la página.
- **REQ-002:** Con las preferencias en sus valores de fábrica, la página se ve igual que antes de este trabajo.
- **REQ-003:** Ningún tamaño de letra del producto está en píxeles, salvo excepciones justificadas por escrito.
- **REQ-004:** Ningún color del producto está escrito a mano fuera de `tokens.css`, salvo excepciones justificadas. Pasarlos a variables no cambia ningún color.
- **REQ-005:** axe corre en la suite y su línea base no puede crecer.
- **REQ-006:** La prueba de contraste corre por cada tema declarado.
- **REQ-007:** Una maqueta navegable muestra el panel «Accesibilidad» y cada opción sobre Inicio, un aula y Foxy, para que el usuario la apruebe antes de la etapa 1.
- **REQ-008:** Las preferencias se guardan en la cuenta: se leen con el nombre y el avatar, y cambian por el mismo pedido. La API rechaza lo que está fuera del catálogo. El borrado de la cuenta las elimina.
- **REQ-009:** La cuenta manda sobre la copia del navegador. La copia se renueva al entrar y con cada cambio, y al cerrar la sesión el dispositivo vuelve a los valores de fábrica. Lo elegido antes de entrar pasa a la cuenta sólo si ella todavía no eligió. Si falla el guardado, el cambio sigue aplicado, se avisa y se reintenta.
- **REQ-010:** Contraste alto con texto 7:1 y bordes 3:1, dos fuentes de lectura servidas desde FoxMind con su licencia, y espaciado amplio. «Automático» sigue al sistema.
- **REQ-011:** El panel «Accesibilidad» se abre desde un botón a la vista en escritorio, en el celular y en las pantallas de acceso. Cada opción se aplica al instante y se anuncia.
- **REQ-012:** A 150 %, con cada fuente, con espaciado amplio y con contraste alto, a 375 y 1280 px no hay texto cortado ni desborde horizontal en la galería, y ningún control mide menos de 24 px.
- **REQ-013:** Cada pantalla real tiene nombres que contienen lo que se ve, un título de página propio, títulos en orden, tablas con nombre y encabezados, y texto con el contraste de WCAG 2.2 AA.
- **REQ-014:** Cada recorrido se completa sólo con el teclado: todo lo que se usa recibe el foco, se ve cuál lo tiene, no queda atrapado y vuelve a su lugar al cerrar una ventana. Lo que se arrastra tiene otra forma de hacerse.
- **REQ-015:** La respuesta progresiva de Foxy no se lee de a pedazos, y el lector avisa cuando Foxy termina.
- **REQ-016:** Ningún estado se distingue sólo por color, y el texto sobre un color elegido por la persona se lee.
- **REQ-017:** Cada recorrido tiene un guion para que una persona lo escuche con NVDA, VoiceOver y TalkBack. Lo que se oyó lo anota esa persona; el agente no lo completa.
- **REQ-018:** «Escuchar» está a la vista, sin activarlo, en respuestas de Foxy, apuntes y documentos, consignas y preguntas, devoluciones y materiales de texto. Se alcanza con el teclado y tiene nombre.
- **REQ-019:** Sólo habla con voces en español que el navegador declara instaladas en el dispositivo. Sin una, el botón no aparece y el panel explica cómo sumarla. La política de seguridad de contenido no cambia.
- **REQ-020:** Se pausa, se sigue, se detiene y cambia de velocidad en el momento. La velocidad se guarda en la cuenta; la voz, en el navegador.
- **REQ-021:** La oración marcada es la que suena, y la página la acompaña sin pelear con la persona; con movimiento reducido, sin animación. Lo que suena no incluye signos de formato ni textos ocultos.
- **REQ-022:** Mientras suena no se dispara ningún anuncio, y al cambiar de pantalla se corta.

## Diseño técnico

- El catálogo vive en `src/core/domain/identity/accessibility-preferences.ts`, junto al de avatares, porque la API lo va a validar en la etapa 1.
- Claves y valores en inglés, como el contrato de identidad. Los atributos son `data-fm-text-size`, `data-fm-contrast`, `data-fm-font`, `data-fm-spacing` y `data-fm-motion`. El valor de fábrica no pone atributo.
- El script previo al dibujado va en `_document.tsx`, en su propia etiqueta con nonce, y lee la copia del navegador (`foxmind.accessibility`).
- Las reglas de la capa siguen empezando por `.fmr`: un tema se escribe `.fmr:is([data-fm-contrast="high"] *)`. El tamaño de la raíz es la única regla sobre `:root` y va en `base.css`, la hoja de la página.
- En la etapa 0 sólo tienen efecto el tamaño y el movimiento, que no dependen de la maqueta. Contraste, fuente y espaciado reciben su atributo, pero sus estilos llegan en la etapa 1, con la maqueta aprobada.

## Tasks

### TASK-001 — Mecanismo de preferencias
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-001, REQ-002
- **Acceptance:** El script pone los atributos de los valores válidos y nada más; el tamaño escala la raíz y «reducido» apaga el movimiento; sin copia guardada no hay ningún atributo.
- **Evidence:** [registro](../../docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md#task-001-mecanismo-de-preferencias): `tests/accesibilidad-preferencias.test.mjs` 9 de 9 y la galería en el navegador, 287 de 287.
- **Blocker:** none

### TASK-002 — Tamaños de letra relativos (H4)
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-003, REQ-002
- **Acceptance:** Una prueba falla si aparece un `font-size` en píxeles fuera de la lista de excepciones. A 16 px de raíz, cada tamaño convertido mide lo mismo que antes.
- **Evidence:** [registro](../../docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md#task-002-tamaños-de-letra-relativos): `tests/accesibilidad-hojas.test.mjs` y las 24 líneas cambiadas, idénticas a 16 px de raíz.
- **Blocker:** none

### TASK-003 — Colores a variables (H3)
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-004, REQ-002
- **Acceptance:** Una prueba falla si aparece un color escrito a mano fuera de `tokens.css`. Cada hoja, con sus variables resueltas, es idéntica a la de antes. No hizo falta línea base: se convirtieron todos.
- **Evidence:** [registro](../../docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md#task-003-colores-a-variables): 21 hojas idénticas con las variables resueltas y 9.210 elementos de la galería con los mismos colores calculados.
- **Blocker:** none

### TASK-004 — axe en la suite (H11)
- **State:** DONE
- **Depends on:** none
- **Owner:** root
- **Requirements:** REQ-005
- **Acceptance:** La comprobación de la galería corre axe con las reglas de WCAG 2.2 AA y falla si aparece una violación fuera de la línea base.
- **Evidence:** [registro](../../docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md#task-004-axe-en-la-suite): falló primero con las 20 violaciones conocidas; con la línea base, 299 de 299.
- **Blocker:** none

### TASK-005 — Contraste por tema
- **State:** DONE
- **Depends on:** TASK-001
- **Owner:** root
- **Requirements:** REQ-006
- **Acceptance:** La prueba de contraste recorre cada tema declarado en `tokens.css` y falla si un tema nuevo no llega a los mínimos.
- **Evidence:** [registro](../../docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md#task-005-contraste-por-tema): `tests/helpers/rediseno/contraste.mjs` y dos pruebas; una le da a la medición temas que no llegan y comprueba que lo dice.
- **Blocker:** none

### TASK-006 — Maqueta del panel y del contraste alto
- **State:** DONE
- **Depends on:** none
- **Owner:** fork de sólo `design/accesibilidad/`; el coordinador revisa y reconcilia
- **Requirements:** REQ-007
- **Acceptance:** La maqueta se abre sola, muestra el panel y cada opción sobre las tres pantallas a 375 y 1280 px sin desbordes ni recortes, se usa con teclado y axe no marca violaciones. El usuario la aprueba.
- **Evidence:** [registro](../../docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md#task-006-maqueta) y [README de la maqueta](../../design/accesibilidad/README.md). Construida y verificada en Chromium. El usuario la aprobó el 2026-12-30.
- **Blocker:** none

### TASK-007 — Preferencias en la cuenta
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** root
- **Requirements:** REQ-008
- **Acceptance:** `PATCH /account` guarda las preferencias y otra sesión las recibe; un valor fuera del catálogo da `422`; una cuenta sin elegir devuelve `null`; el borrado las elimina. Prueba con base real.
- **Evidence:** [registro](../../docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md).
- **Blocker:** none

### TASK-008 — La copia del navegador sigue a la cuenta
- **State:** DONE
- **Depends on:** TASK-007
- **Owner:** root
- **Requirements:** REQ-009
- **Acceptance:** Pruebas de entrar, cambiar, fallar, reintentar, salir y elegir antes de entrar.
- **Evidence:** [registro](../../docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md).
- **Blocker:** none

### TASK-009 — Contraste alto, fuentes y espaciado
- **State:** DONE
- **Depends on:** TASK-006
- **Owner:** root
- **Requirements:** REQ-010
- **Acceptance:** La prueba de contraste mide el tema alto con 7:1 y 3:1; las fuentes salen de FoxMind con su licencia; con los valores de fábrica no cambia nada.
- **Evidence:** [registro](../../docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md).
- **Blocker:** none

### TASK-010 — El panel y sus accesos
- **State:** DONE
- **Depends on:** TASK-008, TASK-009
- **Owner:** root
- **Requirements:** REQ-011
- **Acceptance:** El botón se ve sin abrir ningún menú, se llega con teclado y el lector lo nombra; cada cambio se aplica y se anuncia.
- **Evidence:** [registro](../../docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md).
- **Blocker:** none

### TASK-011 — Arreglos H5, H6, H7 y H9
- **State:** DONE
- **Depends on:** TASK-009
- **Owner:** root
- **Requirements:** REQ-012
- **Acceptance:** La galería no desborda ni recorta con ninguna combinación pedida; ningún control mide menos de 24 px; la línea base de axe baja.
- **Evidence:** [registro](../../docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md).
- **Blocker:** none

### TASK-012 — Cierre de la etapa
- **State:** DONE
- **Depends on:** TASK-007 a TASK-011
- **Owner:** root
- **Requirements:** REQ-008 a REQ-012
- **Acceptance:** Suites corridas y anotadas, documentación canónica, política de privacidad e issue al día.
- **Evidence:** [registro](../../docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md).
- **Blocker:** none

### TASK-013 — Nombres, títulos, tablas y contraste (H8, H12)
- **State:** DONE
- **Depends on:** TASK-012
- **Owner:** root
- **Requirements:** REQ-013
- **Acceptance:** La línea base de axe de la galería queda en cero y la prueba nueva no encuentra fallas en las pantallas reales a 375 y 1280 px.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md).
- **Blocker:** none

### TASK-014 — El chat con lector
- **State:** DONE
- **Depends on:** TASK-013
- **Owner:** root
- **Requirements:** REQ-015
- **Acceptance:** En Foxy docente y en Mi estudio la respuesta progresiva no se anuncia de a pedazos, y al terminar hay un solo aviso.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md).
- **Blocker:** none

### TASK-015 — Ventanas, menús y lo que se arrastra, con teclado (H12)
- **State:** DONE
- **Depends on:** TASK-013
- **Owner:** root
- **Requirements:** REQ-014
- **Acceptance:** Diálogos, paneles, menús y selectores se abren, se usan y se cierran con el teclado; la agenda se recorre con flechas.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md).
- **Blocker:** none

### TASK-016 — Estados que no dependen del color (H13)
- **State:** DONE
- **Depends on:** TASK-013
- **Owner:** root
- **Requirements:** REQ-016
- **Acceptance:** Semáforo, sendero de la práctica, eventos de Agenda y entregas tienen texto o forma además del color.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md).
- **Blocker:** none

### TASK-017 — Recorridos con contenido
- **State:** DONE
- **Depends on:** TASK-014, TASK-015, TASK-016
- **Owner:** root
- **Requirements:** REQ-013, REQ-014
- **Acceptance:** La prueba cubre resolver y entregar, corregir, una conversación de Foxy, la práctica y los esquemas.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md).
- **Blocker:** none

### TASK-018 — Guiones y cierre
- **State:** DONE
- **Depends on:** TASK-017
- **Owner:** root
- **Requirements:** REQ-017
- **Acceptance:** Un guion por recorrido, documentación canónica, issue al día y suites corridas y anotadas.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md).
- **Blocker:** none

### TASK-019 — El motor de lectura
- **State:** DONE
- **Depends on:** TASK-018
- **Owner:** root
- **Requirements:** REQ-019 a REQ-022
- **Acceptance:** Corta por oraciones, usa sólo voces del dispositivo y se puede pausar, seguir, detener y acelerar; con pruebas sin navegador.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-3.md).
- **Blocker:** none

### TASK-020 — «Escuchar» en cada texto largo
- **State:** DONE
- **Depends on:** TASK-019
- **Owner:** root
- **Requirements:** REQ-018, REQ-021
- **Acceptance:** Lee respuestas de Foxy, apuntes, esquemas, consignas, preguntas, devoluciones y materiales de texto en la aplicación real.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-3.md).
- **Blocker:** none

### TASK-021 — Leer en voz alta en el panel
- **State:** DONE
- **Depends on:** TASK-019
- **Owner:** root
- **Requirements:** REQ-019, REQ-020
- **Acceptance:** Velocidad guardada en la cuenta, voz del navegador y explicación cuando no hay voz.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-3.md).
- **Blocker:** none

### TASK-022 — Cierre de la etapa
- **State:** IN_PROGRESS
- **Depends on:** TASK-020, TASK-021
- **Owner:** root
- **Requirements:** REQ-018 a REQ-022
- **Acceptance:** Suites corridas y anotadas, documentación canónica, guion para una persona, issue al día y pull request abierto.
- **Evidence:** [registro](../../docs/work-log/2026-12-31-root-accesibilidad-etapa-3.md).
- **Blocker:** none
