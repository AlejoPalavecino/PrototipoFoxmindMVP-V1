# 2026-12-22 — Campos, herramientas, temas y estilo de los esquemas

- **Estado:** implementado y verificado localmente; commit y push a `main` autorizados el 2026-12-23
- **Autoría:** root (coordinador), sesión no expuesta
- **Pedido:** cinco puntos para docente y estudiante: la unidad larga que tapa el campo Tema; campos de texto que crezcan solos; íconos en las herramientas; esquemas para el docente con un estilo propio de FoxMind, «no plano»; y temas ordenados al elegirlos en una herramienta.
- **Punto de partida:** `main`, commit `e1109f44`, checkout principal
- **Tablero:** [odd/tasks/herramientas-esquemas.md](../../odd/tasks/herramientas-esquemas.md)

## Cambios

- **Superposición:** la columna de `.fmr-campo` se estiraba al texto (727 px en un campo de 312) y tapaba el de al lado. Ahora el texto termina en «…». Una unidad llamada «Unidad 3: …» no repite el número (`rotuloUnidad`). En la lista del desplegable, la tilde de la opción elegida vuelve a su renglón.
- **Campos de texto:** los de varias líneas crecen con lo escrito y no llevan manija (`field-sizing: content`). Se quitaron las reglas `resize` por pantalla.
- **Herramientas:** ícono y color por herramienta en el menú y en la bienvenida, en Foxy y en Mi estudio.
- **Temas:** `ListaTemas` los agrupa por unidad, en el orden del plan, con «Elegir todos».
- **Esquemas:** dibujo nuevo en Explorar, «Ponete a prueba», Presentar, imagen descargada y PDF. La herramienta docente toma su nombre de lo habilitado (`nombreVisual`).
- El límite de tamaño de tres archivos bajó en `scripts/frontend-size-baseline.json`, porque quedaron más chicos.

## Verificación

- `tsc` de la web, `lint:boundaries` y `docs:check`: sin errores.
- Pruebas relacionadas: 194 archivos, 1435 pruebas, 0 fallas. La corrida final es posterior al último cambio de código.
- Galería (`tests/helpers/rediseno/verificar.mjs`): 273 de 273 comprobaciones.
- App local reconstruida, con las cuentas sintéticas, a 1280 y 390 px: menú de herramientas, Planificar una clase, Subir material y Practicar, sin desborde ni errores de página. El plan con la unidad larga y la capacidad de esquemas se simularon en la respuesta que recibe el navegador; no se escribió en la base ni se llamó a la IA.
- Campos medidos en la app: redactor de Foxy y de Mi estudio (36 px vacío, tope de 180 px con desplazamiento), muro, Agenda, material, plan de clase y práctica. La devolución de Corregir usa la misma regla, sin medirla en la app.
- Un salto de la ventana al tocar «Cambiar» apareció sólo con el clic automático de Playwright. Con el clic del navegador, 12 intentos sin salto.
- PDF de mapa, árbol, causa y consecuencia y línea de tiempo, revisados a la vista.

Suite completa, 22 y 23 de diciembre, sobre el candidato final:

- `fast`: 3943 pruebas, 0 fallas. Un primer intento frenó porque las dos pruebas nuevas no estaban en el inventario, y otro se cortó al suspenderse la máquina.
- `owned-db` y `owned-services`: 198 archivos, 1062 pruebas, 0 fallas, corridos en paralelo con las mismas opciones de la suite.
- `wrappers`: los 20 en verde.
- `owned-browser`: 53 de 54 archivos en verde. Falla `tests/brujula-material-agenda-browser.test.mjs:47`: 503 al descargar el PDF que el lector acaba de abrir. La misma falla aparece en una copia limpia de `e1109f44`, sin estos cambios. El CI no corre este grupo.

## Límites

- Causa probable de ese 503, sin probar: `FileService.slot` atiende una sola lectura a la vez en todo el proceso y rechaza la segunda. No se corrigió acá.
- La herramienta de esquemas del docente sigue oculta: la capacidad está apagada en la configuración local y no se tocó.
- No se generó un esquema nuevo con IA.
- El PNG que guarda el servidor conserva el dibujo anterior.
- Un navegador sin `field-sizing` conserva la manija; no se probó en uno.
- Una corrida mal configurada dejó contenedores de prueba. Se quitaron los 31 `foxmind-ai-test`, `foxmind-agenda` y `foxmind-p5` creados en ese horario, con datos sólo en memoria. No se comprobó uno por uno que todos vinieran de esta sesión.

## Primer paso pendiente

Probar la causa del 503 del recorrido de archivos y corregirla en un cambio aparte, si el usuario lo autoriza. Decidir si se habilitan los esquemas docentes.
