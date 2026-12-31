# Accesibilidad: relevamiento y plan

- **Fecha:** 2026-12-29. **Rol:** coordinador, único escritor. **Rama:** `claude/funny-meitner-0p3wvc`, base `1c104bc`. Sesión en la nube, con un contenedor descartable.
- **Pedido:** «quiero que hagamos un plan de ver qué es lo que podemos implementar ahora para ir comenzando»: contraste, tamaño de componentes y letras, fuente para dislexia, opciones a la vista y la aplicación lista para un lector de pantalla.
- **Alcance:** relevamiento de sólo lectura y la [propuesta](../product/accesibilidad-propuesta.md). No incluye código de `apps/`, contratos, datos ni despliegue.
- **Git:** el usuario no autorizó commit ni push en el chat. El entorno de la sesión tiene una regla de cierre que pide subir los cambios sin commit a la rama de la sesión, porque el contenedor se descarta. Por esa regla, la propuesta y este registro se suben a `claude/funny-meitner-0p3wvc`. No hay pull request, integración en `main` ni despliegue, y siguen necesitando la autorización del usuario.

## Qué cambió

- Se agregó `docs/product/accesibilidad-propuesta.md` y su enlace en `docs/product/README.md`.
- No se tocó `apps/`, `tests/` ni `scripts/`.

## Cómo se relevó

- Conteos con `grep` sobre `apps/web/src`, `apps/web/pages` y `apps/shared-ui`, sin pruebas: variables, unidades, colores escritos a mano, atributos ARIA, regiones, diálogos y reglas de preferencia del sistema.
- `npm ci`, para poder levantar la galería descartable de `tests/helpers/rediseno/harness.mjs`.
- Un guion fuera del repositorio recorrió las seis páginas de la galería (componentes, armazón, Inicio docente, Inicio estudiante, chat y esquemas) con Chromium, a 375 y 1280 px. En cada una midió, con el texto al 100, 130, 150 y 200 % y con el espaciado de WCAG 1.4.12:
  - desborde horizontal de la página;
  - textos recortados o salidos de su caja;
  - controles de menos de 24 y de 44 px.
- A 1280 px corrió axe-core con las reglas de WCAG 2.0, 2.1 y 2.2 hasta AA. axe se instaló fuera del repositorio y no se sumó a `package.json`.

## Resultados

- Ninguna de las seis páginas recorta texto con el texto ampliado ni con el espaciado.
- Desborde horizontal: sólo en esquemas a 375 px (7, 43 y 133 px al 130, 150 y 200 %).
- Texto salido de su caja: un ítem del menú desde el 130 %, el saldo de IA al 200 % y una relación de esquema al 200 %.
- Controles de menos de 24 px: 23, todos en esquemas y sólo al 100 %.
- axe:
  - nombre accesible que no contiene el texto visible: 2 casos en componentes, 3 en el armazón y 10 en Inicio docente;
  - contraste: 1 caso en componentes y 2 en Inicio estudiante;
  - contraste sin poder decidir: 173 nodos en esquemas, 6 en componentes y 4 en cada Inicio. Hay que mirarlos a mano.
- axe marcó en todas las páginas la falta de idioma y de título. Es propio de la galería, que no usa `_document.tsx`; la aplicación declara `lang="es"`.

## Comprobación

- `npm run docs:check`: 279 archivos y 1.474 enlaces, sin problemas.
- No se corrió ninguna suite: no cambió código.

## Límites

- No se levantó la aplicación con base ni con datos. Las pantallas reales no se midieron.
- No se usó ningún lector de pantalla. Lo que la propuesta dice sobre lectores sale de leer el código.
- axe encuentra una parte de los problemas. Que no marque algo no prueba que esté bien.
- Los archivos de `apps/web/src/screens/` declaran su título. No se comprobó que cambie al pasar de una pestaña del aula a otra.
- La licencia de Atkinson Hyperlegible Next y de OpenDyslexic se citó de memoria. Hay que confirmarla con el archivo de cada fuente antes de sumarlas.
- La nota sobre la Ley 26.653 no es una opinión legal.

## Decisión del usuario sobre A2

Después de leer el plan, el usuario decidió que las preferencias quedan asociadas a la cuenta: «cuando el usuario inicia sesión, si en algún momento realizó la configuración de accesibilidad […] las mismas deben persistir en el tiempo y no cada vez que inicie esa sesión tenga que realizar la configuración».

- La propuesta suma la sección 3.1, con datos, contrato, copia en el navegador, cierre de sesión, pantallas de acceso, borrado de cuenta y privacidad.
- Para escribirla se leyó cómo se guarda hoy el avatar: columna `avatar_key` de la cuenta, `PATCH /account`, el contrato OpenAPI y el borrado de cuenta, que la restablece.
- Las páginas no conocen la cuenta al dibujarse en el servidor (`apps/web/src/application/server/account-page.ts` devuelve propiedades vacías). De ahí sale la copia en el navegador para evitar el parpadeo.
- No se decidió la forma de la columna (una sola con las cinco preferencias o una por preferencia). Queda para la parte del contrato.
- La decisión no autoriza implementar. Siguen abiertas A1 y A3 a A11.

## Leer en voz alta entra en el plan

El usuario pidió sumarlo: «La parte de leer en voz alta, creo que sí lo tendríamos que incluir en esta planificación también».

- La propuesta lo pasa de la lista de después a una etapa 3 propia, con las decisiones A10 (voz) y A11 (dónde aparece) abiertas.
- No hay lectura en voz alta en el código hoy: ningún uso de `speechSynthesis` en `apps/`.
- La política de seguridad de contenido (`default-src 'self'`, `connect-src 'self'`) no cambia con la voz del navegador. Una voz de proveedor necesitaría pasar por la API.
- Lo que se afirma sobre las voces de Chrome que mandan el texto a Google y sobre la calidad según el dispositivo no se ensayó en esta sesión. Hay que comprobarlo al implementar.
- La etapa 2 aclara ahora quién hace cada cosa: el agente escribe el guion y comprueba lo que la página expone; escuchar con un lector real lo hace una persona. Esta sesión no puede correr NVDA, VoiceOver ni TalkBack.
- La issue #235 se actualizó con la etapa 3 y sus criterios.

## Issue

El usuario pidió una issue asociada a esta rama, con qué se va a hacer, cómo y los criterios de aceptación. Es la [#235](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/235), con las etiquetas `accessibility` y `type:feature` y el formato de las issues anteriores.

- Cubre las etapas 0 a 3. Lo que viene después queda fuera, con una issue propia para cada punto cuando se decida.
- Describe las decisiones abiertas según su recomendación y lo dice. Si el usuario decide otra cosa, hay que actualizarla.
- No se pudo enlazar la rama desde el panel de la issue: la sesión sólo tiene la API REST de GitHub. La issue nombra la rama y enlaza la propuesta y este registro.

## Primer paso pendiente

Que el usuario decida A1 y A3 a A11 de la propuesta. Con su autorización, abrir el tablero en `odd/tasks/` y empezar por la etapa 0 y la maqueta.
