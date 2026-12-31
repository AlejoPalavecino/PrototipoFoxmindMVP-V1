# Maqueta de accesibilidad de FoxMind

Maqueta navegable del panel «Accesibilidad» y de cómo se ve FoxMind con cada opción. Es una **propuesta para validar** antes de tocar la aplicación: no cambia el producto. Corresponde a la etapa de diseño del plan de accesibilidad (issue #235, `docs/product/accesibilidad-propuesta.md`). Todos los datos y las personas son ficticios.

## Cómo abrirla

Desde la raíz del repositorio:

```
python -m http.server 53411 --directory design/accesibilidad
```

Después abrí `http://localhost:53411/`. También funciona con doble clic en `index.html`. No necesita compilación, dependencias ni red: las fuentes y las imágenes están en la carpeta.

Lo que elegís queda guardado en ese navegador. Para empezar de cero, usá «Restablecer» en el panel.

## Qué mirar

La barra oscura de abajo es de la maqueta, no de FoxMind: cambia de pantalla y no se modifica con las opciones.

| Pantalla | Dirección | Qué muestra |
| --- | --- | --- |
| Acceso | `#acceso` | «Accesibilidad» en la esquina, antes de iniciar sesión. Si enviás el formulario vacío, aparece un aviso de error. |
| Inicio del estudiante | `#inicio` | Saludo sobre la ilustración, aviso, tarjetas, botones primario y secundario, fichas de estado, tira de la semana. |
| Un aula | `#aula` | Cabecera de color, pestañas, campo de búsqueda, segmentado, tabla de actividades con los cinco estados, botón deshabilitado. |
| Foxy en Mi estudio | `#foxy` | Una respuesta larga con títulos, lista y cita, «Copiar», «Escuchar» y el redactor. |
| Mi perfil | `#perfil` | La tarjeta «Accesibilidad», con lo que tenés elegido y un botón que abre el mismo panel. |

Para probarlo con teclado: Tab hasta «Accesibilidad», Enter, Tab entre los grupos, flechas para cambiar la opción y Escape para cerrar.

## Dónde está el botón

El pedido fue que las opciones estén a la vista. En la maqueta, «Accesibilidad» siempre lleva ícono y palabra, y nunca hay que abrir otra cosa para encontrarlo:

- **Escritorio, con sesión:** en el pie del menú lateral, arriba del saldo de IA. Está en todas las pantallas.
- **Celular y pantallas angostas:** en la barra de arriba, a la derecha, con la palabra escrita. En un celular el menú es un cajón cerrado, así que el botón del pie quedaría escondido. Por eso va en la barra, que siempre se ve. También sigue estando dentro del cajón.
- **Sin sesión:** en la esquina superior derecha de la pantalla de acceso.
- **Mi perfil:** una tarjeta que resume lo elegido y abre el mismo panel. No hay una segunda pantalla de ajustes que mantener.

## Qué hace cada opción

Cada opción es un atributo en `<html>`. Los pone `js/pref-inicial.js` antes de que la página se dibuje, así no hay parpadeo. Los nombres de los atributos, de las preferencias y de la clave del navegador son los que ya usa la aplicación (`src/core/domain/identity/accessibility-preferences.ts`).

| Opción | Valores | Atributo | Qué cambia |
| --- | --- | --- | --- |
| Tamaño | 100, 115, 130 y 150 % | `data-fm-text-size` | El tamaño de letra de la raíz. Todo mide en `rem`, así que también crecen botones, campos, íconos y el menú. |
| Contraste | Automático, Normal, Alto | `data-fm-contrast` | Alto pisa las variables de color, de borde, de sombra y de foco. Automático sigue a `prefers-contrast: more`. |
| Fuente | FoxMind, Alta legibilidad, Para dislexia | `data-fm-font` | La familia y los pesos del texto y de los títulos. |
| Espaciado | Normal, Amplio | `data-fm-spacing` | Interlineado, separación entre letras, entre palabras y entre párrafos. |
| Movimiento | Automático, Reducido | `data-fm-motion` | Reducido quita animaciones y transiciones. Automático sigue a `prefers-reduced-motion`. |
| Leer en voz alta | Velocidad 0,75, 1, 1,25 y 1,5 | no lleva | La velocidad de «Escuchar». Se guarda aparte, en `foxmind.reading-rate`. |

El panel es un `<dialog>` modal. El foco queda adentro y Tab da la vuelta sin salir, Escape lo cierra y el foco vuelve al botón que lo abrió. Cada grupo es un `fieldset` con radios, y cada cambio se anuncia a los lectores de pantalla. En escritorio el panel se acomoda al costado y la pantalla se corre, para que lo que estás cambiando quede a la vista. En celular ocupa la pantalla y trae una vista previa propia.

## Contraste alto

Es un tema sobre fondo claro. Las reglas:

- el texto, principal y secundario, tiene 7:1 o más contra su fondo;
- los bordes de tarjetas, campos y botones tienen bastante más que 3:1, y las sombras suaves pasan a ser contornos;
- los enlaces van subrayados, y la opción elegida, la pestaña actual y el botón deshabilitado no dependen sólo del color;
- los estados (correcto, aviso, error, información) suman borde, y siempre llevan ícono y palabra;
- el aro de foco es más grueso;
- no hay texto sobre imágenes: el saludo de Inicio pasa a un fondo liso con la ilustración al costado, y la cabecera del aula pierde su textura.

Todo el tema son valores que pisan variables `--fmr-*` en `css/tokens.css`, más unas pocas reglas de componentes marcadas con `html[data-fm-contrast="high"]`.

La tabla sale de `node design/accesibilidad/contraste.mjs --md`, que lee los valores de `css/tokens.css`. La última columna es el mismo par con los valores de fábrica.

| Uso | Con contraste alto | Contraste | Piso | De fábrica |
| --- | --- | ---: | ---: | ---: |
| Texto principal sobre el fondo de la página | `#0F1722 sobre #FFFFFF` | 18,01:1 | 7:1 | 13,16:1 |
| Texto principal sobre una tarjeta | `#0F1722 sobre #FFFFFF` | 18,01:1 | 7:1 | 14,10:1 |
| Texto principal sobre un pozo o un renglón | `#0F1722 sobre #F4EEE6` | 15,63:1 | 7:1 | 12,08:1 |
| Texto secundario sobre el fondo de la página | `#2B3544 sobre #FFFFFF` | 12,39:1 | 7:1 | 6,73:1 |
| Texto secundario sobre una tarjeta | `#2B3544 sobre #FFFFFF` | 12,39:1 | 7:1 | 7,21:1 |
| Texto secundario sobre un pozo o un renglón | `#2B3544 sobre #F4EEE6` | 10,75:1 | 7:1 | 6,18:1 |
| Texto secundario sobre el riel de una barra | `#2B3544 sobre #E9DFD2` | 9,41:1 | 7:1 | 5,66:1 |
| Texto de ejemplo de un campo | `#3D4757 sobre #FFFFFF` | 9,39:1 | 7:1 | 5,00:1 |
| Texto de un botón deshabilitado | `#3D4757 sobre #F4EEE6` | 8,14:1 | 7:1 | 4,28:1 |
| Enlace sobre una tarjeta | `#8A2F06 sobre #FFFFFF` | 8,43:1 | 7:1 | 5,49:1 |
| Enlace sobre el fondo de la página | `#8A2F06 sobre #FFFFFF` | 8,43:1 | 7:1 | 5,13:1 |
| Enlace sobre un pozo | `#8A2F06 sobre #F4EEE6` | 7,32:1 | 7:1 | 4,71:1 |
| Fecha cercana (brasa sobre naranja suave) | `#8A2F06 sobre #FFE9DA` | 7,20:1 | 7:1 | 4,69:1 |
| Botón primario: texto sobre brasa | `#FFFFFF sobre #8A2F06` | 8,43:1 | 7:1 | 5,49:1 |
| Botón primario al pasar el cursor | `#FFFFFF sobre #6F2504` | 10,81:1 | 7:1 | 6,76:1 |
| Estado correcto: texto sobre su fondo | `#0E4A3A sobre #E2F0EA` | 8,69:1 | 7:1 | 5,43:1 |
| Estado de aviso: texto sobre su fondo | `#5C3B00 sobre #FFF1CC` | 8,99:1 | 7:1 | 5,28:1 |
| Estado de error: texto sobre su fondo | `#7A140C sobre #FBE7E3` | 9,13:1 | 7:1 | 5,96:1 |
| Estado informativo: texto sobre su fondo | `#12293B sobre #E3F0FB` | 12,89:1 | 7:1 | 10,22:1 |
| Texto de un aviso correcto | `#0F1722 sobre #E2F0EA` | 15,34:1 | 7:1 | 12,01:1 |
| Texto de un aviso de atención | `#0F1722 sobre #FFF1CC` | 16,04:1 | 7:1 | 12,56:1 |
| Texto de un aviso de error | `#0F1722 sobre #FBE7E3` | 15,13:1 | 7:1 | 11,85:1 |
| Texto de un evento o aviso informativo | `#0F1722 sobre #E3F0FB` | 15,54:1 | 7:1 | 12,17:1 |
| Detalle de un evento (secundario sobre info) | `#2B3544 sobre #E3F0FB` | 10,69:1 | 7:1 | 6,23:1 |
| Oración que suena en «Escuchar» | `#0F1722 sobre #FFE08A` | 13,96:1 | 7:1 | 12,56:1 |
| Opción elegida en el panel (normal: naranja suave) | `#0F1722 sobre #FFE9DA` | 15,37:1 | 7:1 | 12,03:1 |
| Menú: ítem | `#FFFFFF sobre #0F2536` | 15,69:1 | 7:1 | 7,66:1 |
| Menú: rótulo y detalle | `#E6EEF5 sobre #0F2536` | 13,39:1 | 7:1 | 6,39:1 |
| Menú: ítem actual y «Accesibilidad» | `#FFFFFF sobre #0F2536` | 15,69:1 | 7:1 | 11,84:1 |
| Parada actual y contador (noche sobre sol) | `#0F1722 sobre #FFC94D` | 11,76:1 | 7:1 | 9,21:1 |
| Mensaje propio y cabecera del aula (blanco sobre lago) | `#FFFFFF sobre #0F2536` | 15,69:1 | 7:1 | 11,84:1 |
| Día elegido y opción activa (blanco sobre noche) | `#FFFFFF sobre #0F1722` | 18,01:1 | 7:1 | 14,10:1 |
| Velocidad elegida en «Escuchar» (blanco sobre info) | `#FFFFFF sobre #12293B` | 14,94:1 | 7:1 | 11,84:1 |
| Borde de tarjeta sobre el fondo | `#3F4A5A sobre #FFFFFF` | 8,98:1 | 3:1 | 1,30:1 |
| Borde de renglón o divisor sobre una tarjeta | `#3F4A5A sobre #FFFFFF` | 8,98:1 | 3:1 | 1,39:1 |
| Borde de un pozo | `#3F4A5A sobre #F4EEE6` | 7,79:1 | 3:1 | 1,19:1 |
| Borde de un campo | `#0F1722 sobre #FFFFFF` | 18,01:1 | 3:1 | 4,10:1 |
| Borde de un botón secundario | `#0F1722 sobre #FFFFFF` | 18,01:1 | 3:1 | 1,87:1 |
| Borde de la opción elegida | `#8A2F06 sobre #FFFFFF` | 8,43:1 | 3:1 | 5,49:1 |
| Pestaña actual (trazo de acento) | `#B8420A sobre #FFFFFF` | 5,49:1 | 3:1 | 2,46:1 |
| Viñeta de una lista (acento sobre tarjeta) | `#B8420A sobre #FFFFFF` | 5,49:1 | 3:1 | 2,63:1 |
| Barra de avance sobre su riel | `#0E4A3A sobre #E9DFD2` | 7,75:1 | 3:1 | 5,00:1 |
| Borde del menú y de sus piezas | `#E6EEF5 sobre #0F2536` | 13,39:1 | 3:1 | 6,39:1 |
| Aro de foco sobre claro | `#0B1D2B sobre #FFFFFF` | 17,14:1 | 3:1 | 17,14:1 |
| Aro de foco sobre el menú (sol sobre lago) | `#FFC94D sobre #0F2536` | 10,25:1 | 3:1 | 7,73:1 |

Son 45 pares: 33 de texto, con un mínimo de 7,20:1, y 12 de bordes y piezas sin texto, con un mínimo de 5,49:1. Ninguno queda por debajo de su piso.

La columna «De fábrica» deja ver tres cosas del tema normal que no son parte de esta maqueta: las tarjetas y los botones secundarios se distinguen por sombra y no por borde (1,19 a 1,87:1), el trazo de la pestaña actual tiene 2,46:1 contra el fondo (la pestaña también cambia el color del texto), y el texto de un botón deshabilitado tiene 4,28:1 (WCAG no le exige contraste a un control deshabilitado).

## Escuchar

En la respuesta de Foxy, «Escuchar» está al lado de «Copiar». Al tocarlo pasa a ser un reproductor con Pausar o Seguir, Detener y Velocidad, y la oración que suena queda resaltada.

- Usa `speechSynthesis` del navegador, sólo con voces instaladas en el dispositivo (`localService`) y en español. Prefiere es-AR y después otras variantes. El texto no sale del equipo.
- Si el navegador no tiene una voz así, el botón no se dibuja y el panel explica por qué. «Simular sin voz», en la barra de la maqueta, muestra ese caso.
- Lee de a una oración. Por eso el resaltado no depende de eventos que no todos los navegadores mandan, y Pausar o cambiar la velocidad retoman desde el comienzo de la oración que estaba sonando.
- La respuesta se arma con cada oración en su propio `span`. En la aplicación, ese corte por oraciones es trabajo nuevo.

## Decisiones tomadas en la maqueta

Son las que conviene mirar al aprobar.

1. **El botón del celular va en la barra de arriba, con la palabra.** Ocupa cerca de un tercio de la barra.
2. **El panel es modal.** Mientras está abierto no se puede usar la pantalla de atrás. En escritorio se ve y se puede desplazar con la rueda, pero no tocar.
3. **Alta legibilidad y Para dislexia cambian también los títulos**, como se pidió. Bricolage Grotesque queda sólo en la opción FoxMind.
4. **OpenDyslexic se muestra un 12 % más chica** (`size-adjust: 88%`), porque dibuja las letras más grandes que Nunito al mismo cuerpo. Aun así el texto ocupa cerca de un 50 % más de ancho: una oración de prueba midió un 54 % más que con Nunito. Con esa fuente el menú lateral se ensancha de 15,5 a 18 rem para que «Notificaciones» no se parta.
5. **Espaciado amplio va más allá del piso de WCAG 1.4.12 en el texto corrido**: interlineado 1,75 (el normal ya es 1,5), letras 0,12 em, palabras 0,16 em y párrafos a 2 em. En los títulos las letras suman 0,06 em y el interlineado sube a 1,4. En las piezas de una línea (menú, botones, fichas, pestañas) las letras suman 0,06 em, para que no se partan.
6. **Para dislexia y Amplio juntos suman menos entre letras** (0,05 em en el texto), porque OpenDyslexic ya las separa mucho.
7. **Con el texto a 130 % o 150 %, las barras pegadas se sueltan**: la cabecera y el redactor del chat, y el pie del panel. Si quedan fijas, en un celular tapan casi toda la pantalla y «Escuchar» no se puede alcanzar.
8. **Ninguna palabra se parte a mitad.** Cuando el texto no entra al lado de una portada o de una hora, baja a la línea siguiente. En un celular, el texto del menú, el título del panel y las fichas del aula tienen un tope de tamaño según el ancho de la pantalla: con 150 % y la fuente para dislexia, «Notificaciones» se ve a 18 px en vez de 24. La única excepción es el correo del perfil, que se corta donde haga falta.
9. **La tabla del aula pasa a tarjetas cuando no entra.** Depende del ancho de la tabla y no del de la ventana, así también responde al tamaño del texto.
10. **«Automático» es el valor de fábrica de Contraste y de Movimiento.** Quien ya configuró su dispositivo no tiene que hacer nada.
11. **Antes de iniciar sesión, el panel dice que se guarda en el navegador** y que pasa a la cuenta al entrar, salvo que la cuenta ya tenga una configuración guardada. Con sesión dice que se guarda en la cuenta y que el docente no ve lo elegido.
12. **La velocidad de lectura está en el panel y en el reproductor**, y es el mismo valor.

## Decisiones que quedan para vos

1. ¿El botón del celular va en la barra de arriba, o preferís sólo dentro del menú?
2. ¿«Para dislexia» cambia también los títulos? Con OpenDyslexic los títulos largos ocupan bastante más.
3. ¿OpenDyslexic es la fuente para dislexia que querés? La alternativa es ofrecer sólo Atkinson Hyperlegible Next, que es más angosta y no cambia tanto el diseño.
4. ¿Alcanza con cuatro tamaños, hasta 150 %? El zoom del navegador sigue funcionando encima.
5. ¿La velocidad de lectura se guarda en la cuenta, junto con las otras cinco preferencias? Hoy el catálogo de la aplicación no la tiene.
6. ¿«Escuchar» aparece sólo en las respuestas de Foxy, o también en materiales y consignas?
7. Con contraste alto la ilustración de Inicio queda en un recuadro al costado y la cabecera del aula pierde su textura. ¿Te parece bien, o preferís quitar la ilustración?

## Para llevarlo a la aplicación

- Las variables nuevas que la aplicación todavía no tiene: pesos por familia (`--fmr-p-texto`, `--fmr-p-medio`, `--fmr-p-fuerte`, `--fmr-p-titulo`), ritmo de lectura (`--fmr-il-texto`, `--fmr-il-titulo`, `--fmr-il-compacto`, `--fmr-il-cifra`, `--fmr-letras`, `--fmr-letras-titulo`, `--fmr-letras-compacto`, `--fmr-palabras`, `--fmr-parrafo`), `--fmr-borde-control`, `--fmr-borde-estado`, `--fmr-subrayado`, `--fmr-acento`, `--fmr-resalte` y las del menú (`--fmr-nav-*`). Donde hoy hay un peso o un interlineado escrito a mano, las preferencias no llegan.
- **Automático de contraste.** En la maqueta lo resuelve el script: si el sistema pide más contraste, pone `data-fm-contrast="high"`. El script de la aplicación hoy no pone ningún atributo para `auto`. Hay que elegir entre resolverlo en ese script o repetir el tema dentro de `@media (prefers-contrast: more)`.
- La maqueta mide los controles en `rem`. Donde la aplicación tenga alturas o anchos en píxeles, «Tamaño» agranda la letra pero no la pieza.
- Las fuentes de las opciones se descargan recién cuando se eligen o cuando se abre el panel, que las usa en sus muestras. En total pesan 133 kB.

## Fuentes y licencias

Los archivos son los subconjuntos latinos en woff2, sin modificar. Cada licencia está copiada en `fonts/`.

| Fuente | Origen | Campo `license` del paquete | Archivo de licencia |
| --- | --- | --- | --- |
| Atkinson Hyperlegible Next, variable, peso 200 a 800, normal e itálica | `@fontsource-variable/atkinson-hyperlegible-next` 6.0.0 | `OFL-1.1` | `fonts/OFL-Atkinson-Hyperlegible-Next.txt`: «Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors», SIL Open Font License 1.1 |
| OpenDyslexic, pesos 400 y 700, más 400 itálica | `@fontsource/opendyslexic` 6.0.0 | `OFL-1.1` | `fonts/OFL-OpenDyslexic.txt`: «Copyright (c) 2019-07-29, Abbie Gonzalez, with Reserved Font Name OpenDyslexic», SIL Open Font License 1.1 |
| Nunito, variable | `apps/web/public/fonts/`, la que ya usa la aplicación | no aplica | `fonts/OFL-Nunito.txt`, SIL Open Font License 1.1 |
| Bricolage Grotesque, variable | `apps/web/public/fonts/`, la que ya usa la aplicación | no aplica | `fonts/OFL-Bricolage-Grotesque.txt`, SIL Open Font License 1.1 |

La licencia OFL permite usarlas, incluirlas y redistribuirlas con el producto, siempre con su aviso de licencia. OpenDyslexic tiene nombre reservado: una versión modificada no puede llamarse así. Acá se sirve sin modificar. `size-adjust` es una regla de CSS y no toca el archivo. OpenDyslexic no trae una versión variable ni un peso intermedio, así que los textos seminegrita pasan a 400 y los títulos a 700.

## Verificación

Corrida con Chromium y Playwright sobre la maqueta servida en el puerto 53411, el 29 de diciembre de 2026. Los guiones quedaron fuera del repositorio, en la carpeta temporal de la sesión.

| Prueba | Alcance | Resultado |
| --- | --- | --- |
| Desborde, recorte y superposición | 144 estados: 5 pantallas, a 375 y 1280 px, con valores de fábrica, 130 %, 150 %, Alto, cada fuente, Amplio y todo junto (150 %, Alto, dislexia y Amplio), con y sin el panel, más el menú abierto en celular y el reproductor de «Escuchar» | 0 estados con problemas |
| Control del revisor | 4 fallas provocadas a propósito | Detectó las 4 |
| Palabras partidas | 192 estados: las mismas pantallas y opciones, con el panel y con el menú del celular abiertos | Sólo el correo del perfil, a propósito |
| Título del panel en una línea | 50 estados: 375, 768, 1100, 1280 y 1920 px con diez combinaciones | 0 partidos |
| Teclado | 97 comprobaciones: llegar con Tab, abrir con Enter, recorrer los grupos, flechas, foco atrapado en 60 pulsaciones, Escape, foco de vuelta, persistencia al recargar, Restablecer, Automático siguiendo al sistema y valores fuera del catálogo | 0 fallas |
| axe-core, WCAG 2.0, 2.1 y 2.2 A y AA | 54 corridas: 5 pantallas, a 375 y 1280 px, en normal, en Alto y con todo junto, con el panel abierto y con el reproductor a la vista | 0 violaciones |
| axe-core, contraste 7:1 | 26 corridas en Alto | 1266 textos medidos, 0 por debajo de 7:1 |
| «Escuchar» | 26 comprobaciones, con una voz simulada y sin voces | 0 fallas |
| Red | Las cinco pantallas, las tres fuentes y el panel | 0 pedidos fuera de la carpeta, 0 errores |

axe dejó 137 textos sin decidir en contraste, porque no puede medirlos solo. Son de cinco tipos, revisados a mano:

- el saludo de Inicio en el tema normal, sobre el velo claro de la ilustración: 13,30:1 el título y el texto, y 5,18:1 la fecha. Con Alto no hay texto sobre la imagen;
- la cabecera del aula, por su textura: blanco sobre lago, 11,84:1;
- el contador de la pestaña actual: noche sobre sol, 9,21:1;
- la muestra «Automático» del panel, que es un dibujo oculto a los lectores de pantalla;
- textos tapados en ese momento por el redactor pegado o por la barra de la maqueta, con los mismos colores que axe sí midió en otros lugares.

### Lo que no se probó

- **La voz real.** El Chromium de la prueba no tiene voces instaladas. «Escuchar» se probó con una voz simulada que registra lo que se le pide decir: orden, velocidad, pausa, corte y resaltado. Falta escucharlo en un navegador con una voz en español, y probarlo en Safari y en Android, donde `speechSynthesis` se comporta distinto.
- **Lectores de pantalla.** No se probó con NVDA, VoiceOver ni TalkBack. axe y la prueba de teclado no los reemplazan.
- **Otros navegadores.** Sólo Chromium. El panel usa `:has()`, `<dialog>`, consultas de contenedor y `size-adjust`, que Safari y Firefox actuales admiten, pero no se corrió en ellos.
- **Anchos intermedios.** Las pantallas se revisaron sólo a 375 y 1280 px. A otros anchos se midió nada más que el título del panel.
- **Personas.** Nadie con baja visión o con dislexia la usó todavía.
- **Los esquemas y documentos de Foxy** no están en la maqueta.

## Archivos

```
index.html            la página; carga pref-inicial.js antes que las hojas de estilo
contraste.mjs         calcula la tabla de contraste a partir de css/tokens.css
css/tokens.css        variables --fmr-* y lo que cada preferencia pisa
css/ui.css            base, menú y componentes
css/pantallas.css     las cinco pantallas
css/panel.css         el panel y la barra de la maqueta
js/pref-inicial.js    lee lo guardado y pone los atributos en <html>
js/iconos.js          íconos, con el de accesibilidad
js/pantallas.js       el contenido de las pantallas
js/panel.js           el panel
js/escuchar.js        «Escuchar»
js/app.js             rutas y gestos de la maqueta
fonts/                fuentes y sus licencias
img/                  imágenes copiadas de design/foxmind-rediseno
```
