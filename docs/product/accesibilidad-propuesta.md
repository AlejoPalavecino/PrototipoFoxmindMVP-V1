# Accesibilidad en FoxMind: relevamiento y plan por etapas

**Estado:** propuesta del 29 de diciembre de 2026. Ese mismo día el usuario decidió A2 (las preferencias se guardan en la cuenta), que leer en voz alta entra en este plan, y autorizó la etapa 0. El 30 de diciembre aprobó la maqueta y autorizó la etapa 1. Las dos se integraron en `main` el 31 de diciembre, y ese día autorizó las etapas 2 y 3. Las dos se integraron en `main` ese mismo día (#240 y #243). Falta que una persona pruebe con un lector de pantalla real y oiga la voz en cada navegador y dispositivo. No está desplegado. Las reglas vigentes siguen en la [especificación](../foxmind-v1-functional-spec.md) y la presentación actual, en la [guía de diseño](../design/README.md). El relevamiento y sus límites están en el [registro](../work-log/2026-12-29-root-accesibilidad-plan.md). El alcance y los criterios de aceptación están en la issue [#235](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/235).

## 1. Qué se busca

Que una persona con baja visión, dislexia, ceguera o que no usa mouse pueda usar FoxMind completo, como docente o como estudiante. Son dos trabajos distintos:

- **Opciones que la persona elige:** contraste, tamaño, fuente, espaciado y movimiento. Tienen que estar a la vista, no escondidas en un submenú.
- **Lo que la aplicación tiene que hacer bien sin que nadie elija nada:** que un lector de pantalla la lea entera y en orden, y que todo se pueda hacer con teclado.

La referencia propuesta es **WCAG 2.2 nivel AA**. Las opciones de preferencia van más allá de AA (el contraste alto apunta a 7:1, que es AAA).

## 2. Qué hay hoy

Se revisó el código de `apps/web` y `apps/shared-ui` sobre `1c104bc` y se midió la galería de componentes con un navegador (seis páginas, a 375 y 1280 px). No se levantó la aplicación con datos ni se usó un lector de pantalla real.

### 2.1 Lo que ya está resuelto

| Qué | Evidencia |
|---|---|
| Todos los colores, tamaños y fuentes del producto salen de variables `--fmr-*` (2.913 usos), bajo una sola capa. | `apps/shared-ui/rediseno/tokens.css` |
| El 96 % de los tamaños de letra está en unidades relativas (653 declaraciones contra 27 en píxeles). | hojas de `apps/` |
| Los componentes aguantan el texto al 200 % y el espaciado de WCAG 1.4.12 sin recortar ni tapar texto. | medición de la galería |
| Contraste de texto 4,5:1 y de bordes y foco 3:1, comprobado en cada corrida. | `tests/rediseno-foundation.test.mjs` |
| El foco siempre se ve, también con colores forzados del sistema. | `tokens.css`, sin ningún `outline: none` |
| Movimiento reducido cuando el sistema lo pide. | 14 reglas `prefers-reduced-motion` |
| Idioma de la página, «Saltar al contenido», foco en el título al cambiar de pantalla y diálogos nativos que devuelven el foco. | `_document.tsx`, `menu.tsx`, `ApplicationShell.tsx`, `capas.tsx` |
| Anuncios para lector de pantalla en el chat, la espera de Foxy y los avisos. | `chat.tsx`, `foxy-trabajando.tsx`, 87 `role="status"` |
| Las ilustraciones decorativas están ocultas al lector; el gráfico de notas trae su resumen en texto; cada nodo y relación de un esquema tiene nombre. | `grafico-notas.tsx`, `interactive-diagram.tsx` |
| Los PDF salen con etiquetas de estructura y orden de lectura. | [estado de la aplicación](../implementation-roadmap.md) |

### 2.2 Lo que falta

Es el relevamiento del 29 de diciembre. Las etapas 0 y 1 resolvieron H1 a H7, H9 y H11. La etapa 2 resolvió H8 y H13 y, de H12, todo menos escuchar con un lector real, que [queda para una persona](../verification/accesibilidad-guiones-lector.md). Queda H10. [Registro de la etapa 0](../work-log/2026-12-29-root-accesibilidad-etapa-0.md) · [Registro de la etapa 1](../work-log/2026-12-30-root-accesibilidad-etapa-1.md) · [Registro de la etapa 2](../work-log/2026-12-31-root-accesibilidad-etapa-2.md)

| # | Hallazgo | Evidencia |
|---|---|---|
| H1 | **No hay ninguna opción de accesibilidad para la persona.** Tampoco se guarda ninguna preferencia de este tipo. | el navegador guarda otras elecciones (menú plegado, colores de Agenda), ninguna de este tipo |
| H2 | La aplicación no responde a «más contraste» del sistema ni tiene un tema de contraste alto. | ninguna regla `prefers-contrast` |
| H3 | 256 colores están escritos a mano fuera de las variables. Un tema nuevo no los alcanza. Se concentran en las herramientas de Foxy, «Llevar al aula», el menú, los esquemas y Agenda. | `herramientas.css`, `llevar.css`, `armazon.css`, `esquemas.css`, `agenda.css` |
| H4 | 27 tamaños de letra en píxeles no crecen con el texto. Casi todos están en «Organizar mi repaso» de Mi estudio. | `features/study/styles/rediseno/carpeta.css` |
| H5 | En celular, los esquemas se salen del ancho al agrandar el texto: 7 px al 130 %, 43 al 150 % y 133 al 200 %. | medición a 375 px |
| H6 | 23 controles de los esquemas miden menos de 24 px, el mínimo de AA. | medición |
| H7 | En el menú, un ítem se sale de su caja desde el 130 %, y el saldo de IA al 200 %. | medición a 1280 px |
| H8 | El nombre que lee el lector no contiene el texto visible en el buscador y en los botones «Revisar» de Inicio docente (15 casos en la galería). Quien usa control por voz no puede nombrarlos. | axe, regla 2.5.3 |
| H9 | Dos textos no llegan a 4,5:1: la descripción de una tarjeta de opción, el componente que el registro usa para el rol, y el mes en la fecha de un pendiente lejano del estudiante. | axe |
| H10 | Las imágenes que genera la IA usan el título como texto alternativo. El título no describe lo que muestra la imagen. | `foxy-visual-reader.tsx`, `study-resultado.tsx` |
| H11 | No hay una comprobación automática de accesibilidad en la suite, más allá del contraste de las variables. | `scripts/`, `tests/` |
| H12 | Nunca se recorrió la aplicación con un lector de pantalla. Ninguna de las siete tablas tiene `caption`, y no se comprobó si tienen otro nombre. Hay tres lugares con arrastrar y soltar cuya alternativa por teclado no se comprobó. | `PracticalAttempt.tsx`, `document-editor.tsx`, `Subida.tsx` |
| H13 | Varios estados se distinguen por color: el semáforo, el sendero de la práctica y los eventos de Agenda, cuyo color elige cada persona. No se comprobó que cada uno tenga además texto o forma. | guía de diseño |

Lo que la medición no cubre: las pantallas reales con datos. Hay 361 alturas fijas en las hojas de pantalla que pueden recortar texto ampliado, y sólo se ven con la aplicación en marcha.

## 3. Plan

Cada etapa se parte en cortes de unas 400 líneas, con sus pruebas, como el resto del proyecto.

### Etapa 0. Cimientos (no cambia lo que se ve)

1. **Mecanismo de preferencias.** Cinco atributos en `<html>` (contraste, tamaño, fuente, espaciado y movimiento) que pisan las variables `--fmr-*`. Se aplican antes de dibujar la página, con un script con nonce como el que ya existe, para que no parpadee. De dónde salen los valores está en la sección 3.1.
2. **Colores sueltos a variables** (H3), hoja por hoja, sin cambiar ningún color.
3. **Tamaños en píxeles a relativos** (H4).
4. **axe en la suite** (H11): sobre la galería y sobre los recorridos con navegador, con una línea base congelada que no puede crecer, como el tope de complejidad.
5. **Contraste por tema:** la prueba actual pasa a correr por cada tema.

### Etapa 1. Panel «Accesibilidad» (lo primero que se ve)

Un botón con ícono y la palabra «Accesibilidad», siempre visible en tres lugares: el pie del menú, la esquina de las pantallas de acceso (para quien todavía no entró) y una tarjeta en Mi perfil. Abre un panel lateral con vista previa. Los cambios se aplican al instante.

| Opción | Valores | Cómo |
|---|---|---|
| Tamaño | 100, 115, 130 y 150 % | Escala el texto y, con él, los controles. El 200 % se suma cuando H5 esté resuelto. |
| Contraste | Automático, Normal y Alto | Automático sigue al sistema. Alto lleva el texto a 7:1, marca bordes de tarjetas y controles, subraya enlaces y engrosa el foco. |
| Fuente | FoxMind, Alta legibilidad y Para dislexia | Atkinson Hyperlegible Next y OpenDyslexic, las dos con licencia libre y servidas desde FoxMind. Se aplican también a títulos y documentos en pantalla. |
| Espaciado | Normal y Amplio | Interlineado 1,5, más aire entre letras, palabras y párrafos (valores de WCAG 1.4.12). |
| Movimiento | Automático y Reducido | Automático sigue al sistema. |

El panel trae «Restablecer». Los cambios se guardan solos en la cuenta, sin botón de guardar. Las preferencias no dicen nada sobre un diagnóstico, no se muestran al docente y no se usan para otra cosa.

Sobre la fuente para dislexia: los estudios publicados no encuentran que mejore la velocidad ni la precisión de lectura; lo que sí ayuda de forma medible es el espaciado. Se ofrece igual porque hay personas que la prefieren y la piden, y por eso el espaciado va como opción aparte.

En este mismo corte se arreglan H5, H6, H7 y H9, que son los que rompen las opciones nuevas.

### 3.1 Preferencias guardadas en la cuenta (decisión A2)

Quien configuró la accesibilidad una vez la encuentra igual cada vez que inicia sesión, en cualquier dispositivo.

| Tema | Propuesta |
|---|---|
| Datos | Una columna nueva en la cuenta, con una migración que sólo suma. Guarda las cinco preferencias; una cuenta sin elegir nada queda con los valores de fábrica. |
| Contrato | La cuenta devuelve las preferencias junto con el nombre y el avatar, y se cambian por el mismo pedido que hoy cambia el avatar. La API valida cada valor contra un catálogo cerrado. Se actualiza el contrato de identidad en la misma parte. |
| Sin parpadeo | Hoy la página se dibuja antes de saber quién es la cuenta. Por eso el navegador guarda una copia de las preferencias de la sesión abierta, que se aplica antes de dibujar. La cuenta manda: la copia se renueva al iniciar sesión y con cada cambio. |
| Cerrar sesión | La copia se borra y el dispositivo vuelve a los valores de fábrica. En una computadora compartida, la siguiente persona no hereda nada, y al entrar recibe las suyas. |
| Antes de iniciar sesión | El panel funciona igual en las pantallas de acceso, y lo elegido vale mientras dure esa visita. Al entrar, si la cuenta ya tiene preferencias, se usan las de la cuenta. Si no tiene ninguna, se le guarda lo que la persona acaba de elegir. |
| Si falla el guardado | El cambio queda aplicado en pantalla, se avisa y se reintenta. No se pierde lo elegido. |
| Borrado de cuenta | Las preferencias se borran con los demás datos personales. |
| Privacidad | No se muestran al docente, no entran en reportes ni en registros, y la [política de privacidad](politica-de-privacidad.md) las nombra cuando se implementen. |

Cambia el contrato y suma una migración, así que va en su propia parte, como en el resto del proyecto. La migración llega al entorno local del usuario cuando corre `local:up`.

Orden de las partes de la etapa 1: el mecanismo con su copia en el navegador, el contrato con su migración, el panel y, al final, los arreglos H5, H6, H7 y H9.

### Etapa 2. Lector de pantalla y teclado, recorrido por recorrido

1. Arreglar lo que ya encontró axe (H8).
2. Recorrer la aplicación con NVDA en Windows, VoiceOver en iPhone y TalkBack en Android. El agente escribe el guion de cada recorrido y comprueba en el navegador lo que la página le expone al lector; escuchar con el lector real lo hace una persona. El orden: Acceso; menú e Inicio; Aula (muro, plan y biblioteca); resolver y entregar una actividad; Corregir; Foxy; Mi estudio (práctica y esquemas); Agenda; Notificaciones y perfil. Cada recorrido deja un registro con lo que se oyó y un corte con sus arreglos.
3. Puntos a mirar en cada uno, además de lo que aparezca:
   - **Chat:** que la respuesta progresiva no se lea de a pedazos y que se avise cuando Foxy termina.
   - **Esquemas:** orden de lectura y una versión en lista.
   - **Arrastrar y soltar:** que siempre haya otra forma de hacer lo mismo.
   - **Agenda:** recorrer el mes con flechas y que cada día diga cuántos eventos tiene.
   - **Color** (H13): que cada estado tenga además texto o forma, y que el texto sobre un color elegido por la persona se lea.
   - **Formularios:** que cada error se anuncie y quede unido a su campo.
   - **Tablas:** título y encabezados.
4. **PDF:** ensayo con lector real, que el estado de la aplicación ya anota como pendiente.

### Etapa 3. Leer en voz alta

Un botón «Escuchar» en los textos largos, para quien lee con dificultad, se cansa de leer en pantalla o entiende mejor escuchando. No reemplaza al lector de pantalla, que lee la interfaz entera: esto lee el contenido.

| Tema | Propuesta |
|---|---|
| Dónde aparece | Apuntes y documentos, respuestas de Foxy (junto a «Copiar»), consignas de actividades, devoluciones y materiales de texto de la biblioteca. Está a la vista para todas las cuentas, sin activarlo antes. |
| Voz | La del navegador, en español. No cuesta y no necesita proveedor. Se usan sólo las voces instaladas en el dispositivo, para que el texto no salga de él: algunas voces de Chrome mandan el texto a los servidores de Google, y ésas se descartan. |
| Controles | Pausar, seguir, detener y velocidad (de 0,75 a 1,5). La oración que se lee va resaltada y la página la acompaña. |
| Qué se lee | El texto limpio, sin signos de formato. Una imagen se lee por su descripción; un esquema, por su versión en lista. |
| Preferencias | La velocidad se guarda en la cuenta, con las demás. La voz elegida se guarda en el dispositivo, porque cada uno tiene las suyas. |
| Si no hay voz en español | El botón no aparece y el panel de Accesibilidad explica cómo instalar una. |
| Convivencia | La lectura se detiene al cambiar de pantalla. No dispara anuncios para el lector de pantalla mientras suena. |

**Implementada el 31 de diciembre**, con una voz simulada en las pruebas. Falta que una persona la escuche en cada navegador y dispositivo. [Registro](../work-log/2026-12-31-root-accesibilidad-etapa-3.md)

No cambia contratos de contenido: lee lo que ya está en pantalla. Usa el mecanismo de preferencias de la etapa 1 y no depende de la etapa 2, así que puede ir antes o en paralelo.

Límite conocido: la calidad de la voz depende del dispositivo. En un celular reciente suena bien; en una computadora vieja puede sonar robótica. Una voz de un proveedor pago sonaría igual en todos lados, pero cuesta, manda el texto a un tercero y necesita su propia autorización.

### Después

En el orden sugerido, cada una con su decisión:

- descripción de las imágenes generadas por IA, pedida al generarlas (H10; cambia el pedido a la IA y el contrato);
- tema oscuro;
- regla de lectura, que resalta el renglón que se está leyendo;
- declaración de accesibilidad pública con un canal para reportar barreras;
- prueba con personas que usan estas ayudas, dentro del [piloto](../verification/piloto-con-participantes.md) ya previsto.

## 4. Decisiones

**Tomadas el 2026-12-29.**

- A2: las preferencias se guardan en la cuenta y persisten entre sesiones. Reemplaza la recomendación original, que era guardarlas en el dispositivo y pasarlas a la cuenta más adelante.
- Leer en voz alta entra en este plan, como etapa 3. Estaba en la lista de lo que venía después.

**Tomadas el 2026-12-30**, al aprobar la maqueta y la etapa 1 con las recomendaciones de su [README](../../design/accesibilidad/README.md): A1 y A3 a A11, como las recomienda la tabla. Se suman estas:

- los títulos también cambian con la fuente elegida;
- OpenDyslexic se queda, aunque ensancha el texto cerca de un 54 %;
- hay cuatro tamaños, hasta 150 %;
- la velocidad de lectura va a la cuenta y «Escuchar» empieza por las respuestas de Foxy, las dos en la etapa 3;
- con contraste alto, la ilustración de Inicio va al costado.

| # | Decisión | Recomendación |
|---|---|---|
| A1 | Nivel de referencia | WCAG 2.2 AA. |
| A3 | Computadoras compartidas | Al cerrar sesión, el dispositivo vuelve a los valores de fábrica. En una escuela, el siguiente estudiante no debería heredar las del anterior. Con A2, cada persona recupera las suyas al entrar. |
| A4 | Fuentes | Atkinson Hyperlegible Next y OpenDyslexic. |
| A5 | Contraste | Sólo el tema Alto sobre fondo claro por ahora. El oscuro es un rediseño aparte. |
| A6 | Dónde va el acceso | Menú, pantallas de acceso y Mi perfil. |
| A7 | Maqueta antes del código | Sí: el panel y el contraste alto sobre tres pantallas (Inicio, un aula y Foxy), en `design/`, para aprobar antes de tocar `apps/`. La maqueta está en [design/accesibilidad](../../design/accesibilidad/README.md) y está aprobada. |
| A8 | Por dónde empezar | Etapa 0 y la maqueta en paralelo; después la etapa 1. |
| A10 | Voz de leer en voz alta | La del navegador, sólo con voces instaladas en el dispositivo. Una voz de proveedor pago queda para después, con su propia autorización. |
| A11 | Dónde aparece «Escuchar» | En los textos largos (apuntes, respuestas de Foxy, consignas, devoluciones y materiales de texto), no en toda la interfaz. |
| A9 | Antes de iniciar sesión | El panel funciona en las pantallas de acceso y lo elegido se guarda en la cuenta al entrar, sólo si la cuenta todavía no tiene preferencias. |

Queda por confirmar en la revisión legal si a FoxMind le alcanza la Ley 26.653 de accesibilidad web, que rige para el Estado y para quienes reciben fondos o contratos públicos. Importa si se ofrece a escuelas de gestión estatal.
