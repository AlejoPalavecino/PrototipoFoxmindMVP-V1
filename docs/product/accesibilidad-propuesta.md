# Accesibilidad en FoxMind: relevamiento y plan por etapas

**Estado:** propuesta del 29 de diciembre de 2026, pendiente de aprobación. No autoriza implementar, cambiar contratos ni desplegar. Las reglas vigentes siguen en la [especificación](../foxmind-v1-functional-spec.md) y la presentación actual, en la [guía de diseño](../design/README.md). El relevamiento y sus límites están en el [registro](../work-log/2026-12-29-root-accesibilidad-plan.md).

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

1. **Mecanismo de preferencias.** Cinco atributos en `<html>` (contraste, tamaño, fuente, espaciado y movimiento) que pisan las variables `--fmr-*`. Se leen del navegador y se aplican antes de dibujar la página, con un script con nonce como el que ya existe, para que no parpadee.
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

El panel trae «Restablecer». Las preferencias no dicen nada sobre un diagnóstico, no se muestran al docente y no se usan para otra cosa.

Sobre la fuente para dislexia: los estudios publicados no encuentran que mejore la velocidad ni la precisión de lectura; lo que sí ayuda de forma medible es el espaciado. Se ofrece igual porque hay personas que la prefieren y la piden, y por eso el espaciado va como opción aparte.

En este mismo corte se arreglan H5, H6, H7 y H9, que son los que rompen las opciones nuevas.

### Etapa 2. Lector de pantalla y teclado, recorrido por recorrido

1. Arreglar lo que ya encontró axe (H8).
2. Recorrer la aplicación con NVDA en Windows, VoiceOver en iPhone y TalkBack en Android, en este orden: Acceso; menú e Inicio; Aula (muro, plan y biblioteca); resolver y entregar una actividad; Corregir; Foxy; Mi estudio (práctica y esquemas); Agenda; Notificaciones y perfil. Cada recorrido deja un registro con lo que se oyó y un corte con sus arreglos.
3. Puntos a mirar en cada uno, además de lo que aparezca:
   - **Chat:** que la respuesta progresiva no se lea de a pedazos y que se avise cuando Foxy termina.
   - **Esquemas:** orden de lectura y una versión en lista.
   - **Arrastrar y soltar:** que siempre haya otra forma de hacer lo mismo.
   - **Agenda:** recorrer el mes con flechas y que cada día diga cuántos eventos tiene.
   - **Color** (H13): que cada estado tenga además texto o forma, y que el texto sobre un color elegido por la persona se lea.
   - **Formularios:** que cada error se anuncie y quede unido a su campo.
   - **Tablas:** título y encabezados.
4. **PDF:** ensayo con lector real, que el estado de la aplicación ya anota como pendiente.

### Etapa 3. Escalar

En el orden sugerido, cada una con su decisión:

- preferencias guardadas en la cuenta, para que sigan a la persona entre dispositivos (cambia el contrato y suma una migración);
- descripción de las imágenes generadas por IA, pedida al generarlas (H10; cambia el pedido a la IA y el contrato);
- tema oscuro;
- leer en voz alta con la voz del navegador, con el texto resaltado, y una regla de lectura;
- declaración de accesibilidad pública con un canal para reportar barreras;
- prueba con personas que usan estas ayudas, dentro del [piloto](../verification/piloto-con-participantes.md) ya previsto.

## 4. Decisiones abiertas

| # | Decisión | Recomendación |
|---|---|---|
| A1 | Nivel de referencia | WCAG 2.2 AA. |
| A2 | Dónde se guardan las preferencias | En el dispositivo al principio: funciona antes de iniciar sesión y no toca el contrato. En la cuenta, en la etapa 3. |
| A3 | Computadoras compartidas | Al cerrar sesión, las preferencias vuelven a los valores de fábrica. En una escuela, el siguiente estudiante no debería heredar las del anterior. |
| A4 | Fuentes | Atkinson Hyperlegible Next y OpenDyslexic. |
| A5 | Contraste | Sólo el tema Alto sobre fondo claro por ahora. El oscuro es un rediseño aparte. |
| A6 | Dónde va el acceso | Menú, pantallas de acceso y Mi perfil. |
| A7 | Maqueta antes del código | Sí: el panel y el contraste alto sobre tres pantallas (Inicio, un aula y Foxy), en `design/`, para aprobar antes de tocar `apps/`. |
| A8 | Por dónde empezar | Etapa 0 y la maqueta en paralelo; después la etapa 1. |

Queda por confirmar en la revisión legal si a FoxMind le alcanza la Ley 26.653 de accesibilidad web, que rige para el Estado y para quienes reciben fondos o contratos públicos. Importa si se ofrece a escuelas de gestión estatal.
