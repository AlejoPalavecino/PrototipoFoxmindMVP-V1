# Accesibilidad, etapa 1: el panel y las preferencias en la cuenta

- **Fecha:** 2026-12-30
- **Agente:** root
- **Rama:** `claude/funny-meitner-0p3wvc`
- **Autorización:** el usuario aprobó la maqueta y pidió la etapa 1 («Si comencemos con la etapa 1»). Autoriza commit y push a la rama. No concede pull request, push a main, despliegue, correr `local:up` ni las etapas 2 y 3.
- **Tablero:** [odd/tasks/accesibilidad.md](../../odd/tasks/accesibilidad.md), TASK-007 a TASK-012.

## Punto de partida

- La rama partía de `3e0f9a9` y `main` tenía tres commits más. Se trajeron con un merge: corrigen las dos pruebas que en la etapa 0 quedaron rojas y no eran de este trabajo (`frontend-boundaries` y `frontend-study-step-views`).
- En la etapa 0 se anotó que el contenedor no tenía Docker. No era exacto: el programa está instalado y sólo estaba apagado. Encendido, las pruebas con base real corren acá. Antes de tocar nada, `test-p33-registration-profile.mjs --group=account` terminó con salida 0.

## TASK-007: preferencias en la cuenta

**Qué cambió**

- Migración aditiva `202612300001_account_accessibility`: `users.accessibility`, `NULL` por defecto, con un CHECK que repite el catálogo cerrado.
- `PATCH /account` acepta `accessibility`; `/account`, `/auth/session` y el inicio de sesión la devuelven. OpenAPI y su guía quedaron al día.
- La velocidad de lectura (recomendación 5) ya tiene su lugar en la cuenta. Nada la usa hasta la etapa 3.
- El borrado de la cuenta la vacía.

**Decisiones**

- El conjunto va siempre completo. Con cambios sueltos, una clave que falta podría leerse como «volver al valor de fábrica».
- `null` es «nunca eligió». Hace falta para saber si la cuenta puede adoptar lo elegido antes de entrar.

**Pruebas** (Node 24, Postgres 17 en contenedores propios que se borran al terminar)

- La prueba nueva y la de la lista de campos fallaron primero porque el perfil no tenía `accessibility`.
- Perfil y registro, grupos `account`, `registration` y `sessions`; `test-p33-identity-http` y los tres grupos de recuperación: salida 0.
- Borrado de cuenta, permisos del rol, tipos generados y SQL preparado: 11 de 11, con el cargador de la suite.
- Catálogo, contrato y servicio sin base: 29 de 29. `tsc` de la web, compilación de la API, límites y `docs:check`: sin errores.

## TASK-008: la copia del navegador sigue a la cuenta

**Qué cambió**

- `apps/web/src/application/accesibilidad/preferencias.ts` guarda las reglas, sin React: recibe el almacén, el reloj y el guardado, y por eso se prueba sin navegador. `usar-preferencias.ts` lo conecta a la aplicación.
- El cliente de la cuenta avisa cada sesión que lee, con el id, si el correo está verificado y las preferencias. Así ninguna pantalla tuvo que cambiar.
- La copia anota de qué cuenta es y si le falta guardarse.
- «Automático» de contraste lo resuelve el script previo al dibujo: si el sistema pide más contraste, pone `data-fm-contrast="high"`. El tema queda escrito una sola vez.

**Decisiones**

- Se guarda 1,5 segundos después del último cambio, o al cerrar el panel. La API admite 30 cambios de perfil cada 15 minutos y cada guardado son cinco pedidos.
- Un guardado que falla se reintenta a los 30 segundos, o cuando lo pide la API, y también al volver la conexión o en la página siguiente. Un `422` no se repite.
- Con el correo sin verificar la API no admite cambios: quedan en el navegador y se guardan al verificarlo.

**Fallas encontradas en el camino**

- Cerrar la sesión con un guardado en camino no limpiaba el dispositivo. La prueba falló primero y ahora pasa.
- El aviso nuevo rompía la lectura de una sesión sin datos de usuario. Lo encontró `folder-platform`; ahora esa respuesta se ignora.

**Pruebas:** `tests/accesibilidad-copia.test.mjs` 16 de 16 y `accesibilidad-preferencias` con el caso de «Automático».


## TASK-009 y TASK-011: contraste alto, fuentes, espaciado y los cuatro arreglos

Van juntas: los arreglos H5, H6, H7 y H9 son los que hacían falta para que la galería aguante las preferencias.

**Qué cambió**

- Hoja nueva `apps/shared-ui/rediseno/accesibilidad.css`, la última de la cascada. Cada preferencia pisa variables; las reglas sueltas son lo que una variable no alcanza.
- **Contraste alto:** los valores de la maqueta. Las sombras de las tarjetas pasan a borde, lo deshabilitado pasa de transparente a punteado, la escena de Inicio va al costado y la cabecera del aula pierde la textura y el color de la portada (queda la foto).
- **Fuentes:** Atkinson Hyperlegible Next y OpenDyslexic salen de `apps/web/public/fonts/`, cada una con su licencia OFL. Alcanzan también a los títulos y a los apuntes.
- **Espaciado:** 122 interlineados escritos a mano pasaron a `max(valor, var(--fmr-il-…))`. Con la variable en 0 valen lo mismo que antes.
- **H5:** los esquemas no desbordan la página; sus anchos crecen con el texto y el dibujo se desplaza dentro de su marco. **H6:** los rótulos de los esquemas miden 24 px. **H7:** el ancho del menú crece con el texto, hasta un tercio de la pantalla, y si no entra a lo alto se desplaza. **H9:** los dos textos pálidos usan el gris siguiente.
- La línea base de axe baja de 20 a 16. Lo que queda son nombres para el lector y una zona que se desplaza, de la etapa 2.

**Pruebas**

- Contraste medido por tema: el alto llega a 7:1 en el texto, también sobre los fondos suaves, y a 3:1 en los bordes. Fuentes propias con licencia, cada opción con estilos y ningún interlineado fuera del alcance de la preferencia.
- La galería se recorre con ocho combinaciones en seis páginas a 375 y 1280 px: sin desborde, sin texto cortado, sin controles de menos de 24 px y, en contraste alto, sin texto a menos de 7:1 (axe).
- Con los valores de fábrica se compararon los estilos calculados y la caja de cada elemento de la galería contra el commit anterior: sólo cambia lo de H6, H7 y H9, la zona de clic de la casilla (de 20 a 24 px) y el desplazamiento del menú.

**Límite:** la galería no tiene todas las pantallas. Agenda, Foxy, Corregir y Mi estudio reciben los temas por las mismas variables, pero esta medición no las recorre.


## TASK-010: el panel y sus accesos

**Qué cambió**

- `PanelAccesibilidad` y `BotonAccesibilidad` en `apps/shared-ui/rediseno/accesibilidad.tsx`, sin red ni cuenta. `apps/web/src/application/accesibilidad/panel.tsx` los conecta; el panel se dibuja una sola vez, en la raíz.
- Accesos con la palabra escrita: pie del menú (arriba del saldo), barra superior del celular, esquina de las pantallas de acceso y una tarjeta en Mi perfil.
- Cada cambio se aplica y se anuncia («Tamaño: 130 %»). «Restablecer» vuelve a los valores de fábrica y lleva el foco al primer grupo. Al cerrar se guarda sin esperar la pausa.
- Si el guardado falla, el panel lo dice y aclara que quedó en el navegador.

**Diferencias con la maqueta**

- La pantalla se corre desde 1600 px y con letra de hasta 115 %. La maqueta la corría desde 1100 px, pero a 1280 px el texto de Inicio quedaba encima de la ilustración y el Semáforo se aplastaba. En los demás casos el panel va encima, sin velo en escritorio, y muestra «Así se ve».
- No aparece la velocidad de lectura: llega con «Escuchar», en la etapa 3.

**Pruebas**

- `tests/accesibilidad-panel.test.mjs`: 7 de 7, después de fallar las 7 antes de escribir los componentes.
- `tests/helpers/rediseno/verificar-panel.mjs`, en navegador real sobre la galería: botón a la vista a 375, 1000 y 1280 px, recorrido con teclado, anuncios, Escape y foco, recarga, falla de guardado, y el panel de fábrica y con todo elegido a 375 y 1280 px sin desborde y sin fallas de axe. El guardado lo simula la prueba.
- `tests/helpers/rediseno/acceso.mjs`: 51 de 51, con «Accesibilidad» entre el logo y el correo.

## Recorrido con la aplicación real

`tests/accesibilidad-browser.test.mjs` usa la web y la API compiladas y una base propia. Comprueba:

- lo elegido se guarda en la cuenta y aparece en otro dispositivo sin parpadeo;
- una respuesta de la API para el docente no trae las preferencias del estudiante;
- con el texto al 150 %, OpenDyslexic, espaciado amplio y contraste alto, las pantallas de docente y estudiante a 375 y 1280 px no desbordan, no cortan texto y no lo dejan de a una o dos letras por renglón;
- al cerrar sesión el dispositivo vuelve a los valores de fábrica, y al entrar de nuevo la cuenta recupera los suyos;
- de fábrica, el chat entra debajo de la barra del celular sin desplazar la página.

Fallas que encontró y que la galería no mostraba, ya corregidas:

- la barra del celular pasó de 52 a 64 px con el botón nuevo, y Foxy y Mi estudio se desplazaban 12 px **aun de fábrica**: la altura del chat estaba calculada con 52 px fijos y ahora toma lo que queda;
- Agenda: selector y nombres de los días fuera de su caja, y el círculo de «hoy» corrido;
- cabecera del aula, pestañas, plan, Biblioteca, bienvenida y redactor de Foxy, y estados vacíos;
- Progreso del docente: el nombre del estudiante quedaba de a dos letras por renglón. El medidor no lo detectaba, así que se le agregó esa comprobación, que falló antes del arreglo.

**Límite del entorno:** el antivirus de las pruebas descarga firmas al arrancar y su contenedor no confiaba en el proxy de esta máquina. Se resolvió con un envoltorio de `docker` fuera del repositorio, que sólo agrega el certificado. No se cambió ningún archivo del proyecto por eso.

## TASK-012: cierre de la etapa

**Suites** (30 de diciembre, en el contenedor de la sesión, repartidas en copias del repositorio para que no se pisen)

| Grupo | Resultado |
|---|---|
| fast | 4057 de 4057, sobre el código final |
| owned-services | salida 0 |
| wrappers | salida 0, con los grupos de perfil y registro, `lifecycle` incluido |
| owned-db | los 189 archivos pasan |
| owned-browser | los 55 archivos pasan, con una repetición |
| critical | no se corrió aparte: es un subconjunto de owned-db y wrappers |

`accesibilidad-browser` y la galería (323 comprobaciones) se repitieron al final, sobre el código que se publica.

**Lo que falló y qué se hizo**

- Tres pruebas del rediseño describían lo anterior. `rediseno-foxy-cascara` tenía razón: la altura del chat tocaba el armazón desde la hoja de Foxy, y la regla pasó a `armazon.css`. `platform-glass` (la casilla mide 24 px por H6), `rediseno-estudio-carpeta` e `identity-composition` (el panel vive en la raíz) se pusieron al día.
- `p9-practical-journey-integration` recibió un 503 al leer un archivo mientras corrían tres carriles a la vez. Sola pasó dos de dos. Esta etapa no toca archivos y no se investigó la causa más allá de eso.
- Las pruebas con Postgres nativo no arrancan como root. Seis archivos (cuatro de owned-db y dos de owned-browser) corrieron con el usuario `postgres`, sin cambiar código.

**Límites**

- Las tandas de owned-db y parte de owned-browser corrieron antes de mover la regla de altura entre hojas de estilo y de ajustar esas pruebas. No tocan esas hojas o miden otras pantallas; las dos pruebas que sí las miden se repitieron.
- Nadie recorrió la aplicación con un lector de pantalla real ni en un teléfono: es la etapa 2.
- El recorrido real no abre Corregir, resolver una actividad ni una carpeta de Mi estudio con datos.
- `axe` corre sobre la galería, no sobre los recorridos de la aplicación.
- El CI de GitHub corre con pull request o con push a `main`; esta rama todavía no lo tuvo.

**Pendiente:** las etapas 2 y 3, sin autorizar. La migración llega a su entorno local cuando corra `local:up`.

## Pull request (31 de diciembre)

El usuario autorizó abrir el pull request contra `main`. `main` había sumado las herramientas nuevas de Mi estudio (#236), con conflictos en `chat.css`, `carpeta.css` y `practica.css`. Se trajo con un merge:

- se conserva la versión de `main` en los tres;
- la práctica nueva cumple las reglas de accesibilidad: colores a variables con el mismo valor, interlineado con su piso y la hoja para tocar en unidades relativas. Las tres medidas en píxeles que quedan son miniaturas ocultas al lector;
- la prueba del interlineado ahora mira también la forma corta `font:`, que se le escapaba;
- con texto grande, la hoja de la práctica pasa abajo de la pregunta.

Sobre el código unido: `fast` 4072 de 4072, galería 323 de 323 y `accesibilidad-browser` en verde. **Límite:** la práctica nueva con texto grande no se miró en pantalla ni la mide la galería.

Se integró en `main` el 31 de diciembre (`d28799e`), con la corrida completa en verde. El detalle está en el [registro de la etapa 2](2026-12-31-root-accesibilidad-etapa-2.md).
