# Accesibilidad: etapa 0 y maqueta

- **Fecha:** 2026-12-29. **Rol:** coordinador, único escritor del tablero y de este registro. **Rama:** `claude/funny-meitner-0p3wvc`, base `d8bcad9`. Sesión en la nube, con un contenedor descartable.
- **Pedido:** «Sí, arrancá con la etapa 0 y la maqueta», después del [plan](2026-12-29-root-accesibilidad-plan.md) y de la issue [#235](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/235).
- **Alcance:** los cimientos (mecanismo de preferencias, tamaños relativos, colores a variables, axe en la suite y contraste por tema) y la maqueta en `design/accesibilidad/`. No incluye la etapa 1, contratos, migraciones, pull request, push a `main` ni despliegue.
- **Tablero:** [odd/tasks/accesibilidad.md](../../odd/tasks/accesibilidad.md).
- **Delegación:** la maqueta la arma un fork que sólo escribe en `design/accesibilidad/`, sin commits. El coordinador revisa su informe y sus capturas antes de darla por hecha.

## Entorno de esta sesión

- Sin Docker: no se pueden correr las suites que necesitan base (`integration-owned` y los grupos con base de `test:complete`).
- El CI del repositorio corre en pull requests y en push a `main`. Un push a esta rama no lo dispara.
- Playwright está fijado en una versión que espera otra revisión de Chromium que la instalada en el contenedor. Para correr las comprobaciones con navegador se apuntó `PLAYWRIGHT_BROWSERS_PATH` a una carpeta fuera del repositorio con enlaces al navegador instalado. No se cambió ningún archivo del proyecto por esto.

## Falla previa, ajena a este trabajo

`npm run lint:boundaries` termina en error en la base `d8bcad9`, antes de cualquier cambio de esta sesión: la línea base de tamaño del frontend quedó desactualizada («size baseline can shrink») en `foxy-workspace-actions.ts`, `foxy-workspace-runtime.ts`, `foxy-workspace.tsx` y `PublishedResult.tsx`. Se comprobó guardando los cambios y corriendo `node scripts/check-frontend-architecture.mjs` sobre la base. No se corrigió: no es de este alcance. Las otras dos partes del comando (límites de arquitectura e interpolación de SQL) pasan.

## TASK-001. Mecanismo de preferencias

**Qué cambió**

- `src/core/domain/identity/accessibility-preferences.ts`: el catálogo cerrado de las cinco preferencias. El primer valor de cada una es el de fábrica.
- `apps/web/src/application/server/accessibility-script.ts`: el script que corre antes de dibujar. Lee la copia del navegador (`foxmind.accessibility`) y pone en `<html>` un atributo `data-fm-*` por cada valor válido que no sea el de fábrica.
- `apps/web/pages/_document.tsx`: el script va en su propia etiqueta, con el nonce de la página, después de la captura del token.
- `apps/shared-ui/rediseno/base.css`: el tamaño (115, 130 y 150 %) escala la raíz.
- `apps/shared-ui/rediseno/tokens.css`: «reducido» apaga el movimiento con las mismas declaraciones que el pedido del sistema.
- Contraste, fuente y espaciado ya reciben su atributo, pero no tienen estilos: llegan en la etapa 1, con la maqueta aprobada.
- Nada escribe todavía la copia del navegador, así que la aplicación se ve igual.

**Comprobación**

- `tests/accesibilidad-preferencias.test.mjs`: falló primero porque el catálogo no existía; después, 9 de 9. Cubre el catálogo, los valores de fábrica, cada atributo, datos rotos o de otro tipo, un navegador que bloquea el almacenamiento, que el script no salga a la red, su lugar en el documento y las reglas de tamaño y movimiento.
- Pruebas vecinas (`rediseno-foundation`, `rediseno-retiro-tema`, `brand-foundation`, `identity-composition` y `p3-web-proxy`): 38 de 38.
- `node tests/helpers/rediseno/verificar.mjs`, con Chromium: 287 de 287. Las 14 nuevas corren el mismo script en el navegador y miden que al 130 % la raíz pasa de 16 a 20,8 px y los títulos crecen 1,3 veces, que «reducido» deja la animación de Foxy en 0,00001 s, y que al 150 % no hay desborde horizontal a 375 ni a 1280 px en componentes, armazón, los dos Inicio y el chat.
- `npx tsc --noEmit -p apps/web/tsconfig.json`: sin errores.
- `node scripts/run-ci-suite.mjs --check`: el inventario reconoce la prueba nueva (902 entradas).

**Límites**

- La galería no usa `_document.tsx`. Que el script corra antes del primer dibujado en la aplicación real se comprueba en la etapa 1, con la aplicación levantada.
- `PlanRecorrido.tsx` decide por código si el desplazamiento es suave, mirando sólo el pedido del sistema. Hay que sumarle la preferencia en la etapa 1.
- Los esquemas a 375 px siguen desbordando con el texto ampliado (H5). La comprobación nueva no los incluye; se arreglan en la etapa 1.

## TASK-002. Tamaños de letra relativos

**Qué cambió**

- 24 declaraciones pasaron de píxeles a `rem`: 19 en «Organizar mi repaso» de Mi estudio (`carpeta.css`), 3 en la base de la página (`base.css`) y 2 en la vista previa del PDF (`componentes.css`).
- El relevamiento había contado 27 declaraciones `font-size`. La prueba nueva mira también el atajo `font`, y encontró dos más en `carpeta.css`.
- Quedan 6 en píxeles, como excepciones escritas en la prueba: cuatro miniaturas de hoja de Foxy, que son dibujos ocultos al lector de pantalla, y dos rótulos del gráfico de notas, que están dentro de un SVG.

**Comprobación**

- `tests/accesibilidad-hojas.test.mjs`: falló primero listando las 24 declaraciones; después pasó. Lee la cascada real y los módulos de estilos, y compara lo que encuentra con la lista de excepciones, así que una excepción vieja tampoco puede quedar.
- Las 24 líneas cambiadas, con cada `rem` multiplicado por 16, son idénticas a las de antes. Se comparó línea por línea contra `git diff`.
- Las 20 pruebas que leen esas hojas o la cascada: 146 de 146.

**Límite:** no se miró la pantalla «Organizar mi repaso» en el navegador. Necesita la aplicación con datos.

## TASK-003. Colores a variables

**Qué cambió**

- Las 21 hojas que tenían colores escritos a mano ahora usan variables. No quedó ninguno, así que la prueba no necesita línea base.
- `tokens.css` suma 106 variables y no cambia ninguna de las que había. Los colores que ya tenían variable usan la existente; los demás conservan el valor que tenía la hoja.
- El blanco se separó en tres variables con el mismo valor, para que un tema las pueda distinguir:
  - `--fmr-sup`, la superficie, que ya existía;
  - `--fmr-txt-sobre`, el texto y las marcas sobre un color fuerte;
  - `--fmr-blanco`, para aros, bordes y trazos.
- Las sombras difusas conservan su transparencia escrita: no llevan información. Un aro dibujado con sombra sí usa variable.
- Dos pruebas leían el color escrito en la hoja para medir contraste (`esquemas-estilo` y `rediseno-agenda-presentacion`). Ahora lo leen a través de su variable, con `tests/helpers/rediseno/variables.mjs`. Siguen comprobando lo mismo.

**Comprobación**

- `tests/accesibilidad-hojas.test.mjs`: la prueba de colores falló primero con 280 usos; después pasó.
- Las 21 hojas, con cada variable reemplazada por su valor, son idénticas a las del commit anterior. `tokens.css` sólo suma líneas.
- Ninguna variable usada en los reemplazos se vuelve a declarar en otra hoja ni se pone en línea desde el código, así que vale lo mismo en todos lados.
- En el navegador se comparó el estilo calculado de cada elemento de la galería, antes y después: 14 propiedades de color y el tamaño de letra, en 9 páginas y 2 anchos. Fueron 9.210 elementos y ninguna diferencia.
- Las 58 pruebas que leen hojas de estilo: 434 pasan y 1 falla. La que falla es la línea base de tamaño, que ya fallaba antes de este trabajo (ver «Falla previa»).
- `verificar.mjs`: 287 de 287. `tsc` de la web: sin errores. Inventario de la suite: sin archivos sin clasificar.

**Límites**

- La galería no cubre Agenda, Corregir, Mi estudio ni las herramientas de Foxy. Para esas hojas la prueba es la comparación de texto con las variables resueltas.
- Quedan colores escritos en código, fuera de las hojas: 65 usos en 7 archivos. De esos, 40 son del PDF y de la imagen que se exportan, que son documentos. Los otros 25 pintan pantalla: el color de la materia, la cabecera del aula y los dibujos de Foxy. La etapa 1 tiene que decidir qué hace el tema de contraste con ellos.

## TASK-004. axe en la suite

**Qué cambió**

- `axe-core` 4.14.1 entra como dependencia de desarrollo, con la versión fija. Su licencia es MPL-2.0 y sólo la usan las pruebas. `npm install` con npm 10 quitaba además 26 campos `libc` del archivo de versiones; se dejó sólo la entrada de axe.
- `verificar.mjs` corre axe con las reglas de WCAG 2.2 AA en las seis páginas de la galería, a 375 y 1280 px.
- Las violaciones conocidas quedan en `tests/helpers/rediseno/axe-linea-base.json`. La comprobación falla si aparece una nueva, y también si se arregla una y la línea base no se achica.
- Quedan fuera dos reglas, el idioma y el título de la página, porque los pone la aplicación y la galería no los tiene. El idioma de la aplicación está en `_document.tsx`.

**La línea base: 20 elementos**

| Página | Regla | Elementos |
| --- | --- | --- |
| Componentes | texto con poco contraste | 1 |
| Componentes | el nombre accesible no contiene el texto visible | 2 |
| Armazón | el nombre accesible no contiene el texto visible | 3 |
| Inicio docente | el nombre accesible no contiene el texto visible | 10 |
| Inicio estudiante | texto con poco contraste | 2 |
| Chat | zona con desplazamiento que no se alcanza con el teclado | 1 |
| Esquemas | control de menos de 24 px | 1 |

Las dos últimas no estaban en el relevamiento: salieron con las reglas de WCAG 2.2, que el relevamiento no había pedido todas. Se arreglan en la etapa 1.

**Comprobación**

- Con la línea base vacía, `verificar.mjs` falló en las seis páginas, con esas 20 violaciones.
- Con la línea base, 299 de 299.
- `tests/accesibilidad-preferencias.test.mjs` comprueba que la línea base sólo nombra páginas que axe revisa y que suma 20: agregarle una violación se ve en la revisión.
- `tests/dependency-security.test.mjs`: pasa.

**Límite:** axe encuentra una parte de los problemas. No reemplaza recorrer la aplicación con un lector de pantalla, y la galería no es la aplicación con datos.

## TASK-005. Contraste por tema

**Qué cambió**

- `tests/helpers/rediseno/contraste.mjs` lee de `tokens.css` el tema de fábrica y cada tema de contraste: el que elige la persona y el que pide el sistema. Mide 35 pares de color por tema.
- El mínimo del texto es 4,5:1, o 7:1 con contraste alto. Los bordes de controles y el aro de foco necesitan 3:1 en cualquier tema.
- Hoy sólo existe el tema de fábrica, y pasa. El de contraste alto llega en la etapa 1 y entra solo en la medición.

**Comprobación**

- Una prueba le da a la medición un tema «alto» que deja los colores de fábrica: informa 15 pares que no llegan a 7:1. Esa es la lista de lo que el tema alto tiene que resolver.
- La misma prueba comprueba que un tema que oscurece esos colores pasa, que un borde claro falla con 3:1 y que un valor que no es un color no se da por bueno.
- `tests/accesibilidad-hojas.test.mjs`: 5 de 5.

**Límite:** la medición cubre los pares de texto, borde y foco de la capa, no cada combinación que arma cada pantalla. Para eso está axe.

## Cierre de las partes de código (TASK-001 a TASK-005)

**La etapa entera no cambia lo que se ve.** Se comparó la galería en el commit anterior a la etapa (`d8bcad9`) y en `55207fb`: el estilo calculado de cada elemento, con 14 propiedades de color y el tamaño de letra, en 9 páginas y 2 anchos. Fueron 9.210 elementos y ninguna diferencia.

**Grupo completo sin base de datos** (`npm run test:complete -- --group fast`, sobre `55207fb`, con Node 24): 638 de 640 archivos pasan. Los dos que fallan ya fallaban igual en `d8bcad9`, antes de este trabajo, y no se corrigieron porque no son de este alcance:

- `tests/frontend-boundaries.test.mjs`: la línea base de tamaño del frontend (ver «Falla previa»).
- `tests/frontend-study-step-views.test.mjs`: la devolución de la práctica no muestra «Próximo paso» en negrita como espera la prueba.

Cómo se corrió:

- El corredor se detiene en el primer archivo que falla. Corrió 460 archivos y paró en `frontend-boundaries`; los 180 que seguían se corrieron uno por uno con la misma línea de comando.
- El contenedor trae Node 22 por defecto y el proyecto pide Node 24. La primera corrida salió con Node 22 y dio 7 archivos en rojo, más uno intermitente (`tests/ai-text-execution.test.mjs`). Los 7 fallaban igual en `d8bcad9` con Node 22, y 5 de ellos pasan con Node 24. Vale la corrida con Node 24.
- Con Node 24 se repitieron también `verificar.mjs` (299 de 299), `tsc` de la web y `docs:check`.

**No se corrió**

- Las suites con base de datos (`owned-db`, `integration-owned` y los wrappers): este entorno no tiene Docker.
- `web:build`.
- El CI: corre con un pull request o con un push a main, y ninguno de los dos está autorizado.

**Pendiente de la etapa 0**

- axe en los recorridos con navegador de la aplicación, que necesitan base de datos. Hoy corre sólo sobre la galería.
- La maqueta (TASK-006) y su aprobación.

## TASK-006. Maqueta

La construyó un agente aparte, que escribió sólo en `design/accesibilidad/`. El coordinador revisó su informe, repitió parte de las comprobaciones y corrigió un texto.

**Qué tiene**

- Cinco pantallas navegables: Acceso, Inicio del estudiante, un aula, Foxy en Mi estudio y Mi perfil.
- El panel «Accesibilidad» con vista previa, tamaño, contraste, fuente, espaciado, movimiento, velocidad de lectura y «Restablecer».
- El tema de contraste alto sobre fondo claro.
- «Escuchar» en la respuesta de Foxy, con pausa, detener, velocidad y la oración resaltada.
- Usa la clave y los atributos del mecanismo de TASK-001.
- Se abre con doble clic en `index.html` o con un servidor estático. No pide nada a la red. Pesa 580 kB.

**Lo que informó el agente** (detalle en el [README](../../design/accesibilidad/README.md#verificación))

| Prueba | Alcance | Resultado |
| --- | --- | --- |
| Desborde, recorte y superposición | 144 estados, a 375 y 1280 px | 0 con problemas |
| Palabras partidas | 192 estados | sólo el correo del perfil, a propósito |
| Teclado | 97 comprobaciones | 0 fallas |
| axe, WCAG 2.2 AA | 54 corridas | 0 violaciones |
| axe, texto a 7:1 con contraste alto | 26 corridas, 1.266 textos | 0 por debajo |
| Pares de color del tema alto | 45 pares | mínimo 7,20:1 en texto y 5,49:1 en bordes |
| «Escuchar» | 26 comprobaciones con una voz simulada | 0 fallas |
| Red | 27 pedidos | 0 fuera de la carpeta |

**Lo que repitió el coordinador**

- `node design/accesibilidad/contraste.mjs`: 45 pares, 0 fallas.
- Un guion propio con Chromium: 5 pantallas, a 375 y 1280 px, de fábrica, con contraste alto y con todo junto (150 %, alto, dislexia y amplio). Fueron 30 corridas, con 0 violaciones de axe, 0 desbordes horizontales, 0 pedidos fuera de la carpeta y 0 errores de consola.
- Miró cinco capturas: Foxy con el panel, Inicio con contraste alto, Acceso con el panel, y Foxy en celular a 150 % con el reproductor.

**Corrección del coordinador:** el pie del panel, antes de iniciar sesión, decía que lo elegido «pasa a tu cuenta». Por A9 pasa sólo si la cuenta todavía no tiene preferencias. Ahora lo dice, en el panel y en el README.

**Falla que encontró el coordinador:** «Saltar al contenido» cambiaba la dirección a `#contenido` y la maqueta mostraba «Esta pantalla no está en la maqueta». Las 97 comprobaciones de teclado del agente no activaban ese enlace. Ahora lleva el foco al contenido sin tocar la dirección. Se reprodujo antes y se comprobó después, con un guion de navegador.

**Rutas:** las pantallas pasaron de `#/inicio` a `#inicio`, para poder publicar la maqueta como página; la forma anterior sigue funcionando. Después de estos cambios se repitieron los guiones del agente: teclado, 97 de 97; «Escuchar», 26 de 26; red, 27 pedidos y ninguno fuera de la carpeta. Y el guion del coordinador, con las dos formas de ruta: 30 corridas sin problemas.

**Dato corregido:** la maqueta decía que OpenDyslexic ocupa cerca de un 30 % más de ancho. Medido en el navegador con una oración, ocupa un 54 % más que Nunito, ya con el ajuste de tamaño. Atkinson Hyperlegible Next ocupa lo mismo que Nunito. Se corrigió en el README y en los comentarios de la hoja.

**Licencias de las fuentes**, leídas de los archivos de cada paquete: Atkinson Hyperlegible Next y OpenDyslexic son SIL Open Font License 1.1. OpenDyslexic tiene nombre reservado y se sirve sin modificar. Los cuatro textos de licencia están en `design/accesibilidad/fonts/`.

**No probado**

- «Escuchar» con una voz real: el Chromium del contenedor no tiene voces.
- Lectores de pantalla (NVDA, VoiceOver, TalkBack).
- Safari y Firefox.
- Anchos entre 375 y 1280 px.
- Nadie con baja visión o con dislexia la usó.

**Para la etapa 1, salió de la maqueta**

- El script de la aplicación no pone ningún atributo para contraste «Automático». Hay que resolverlo ahí o repetir el tema dentro de `@media (prefers-contrast: more)`. La medición de TASK-005 ya lee las dos formas.
- La velocidad de lectura no está en el catálogo de preferencias de la cuenta. La maqueta la guarda aparte.
- La maqueta usa variables que la aplicación no tiene: pesos por familia, ritmo de lectura, bordes de control y de estado, subrayado y resalte. El README las lista.
- En el tema normal, los bordes de tarjeta y de botón secundario tienen entre 1,19 y 1,87:1. Se distinguen por la sombra. Queda fuera de este alcance.

**Estado:** la maqueta espera la aprobación del usuario y sus respuestas a las siete preguntas del README. La etapa 1 no empieza sin eso.
