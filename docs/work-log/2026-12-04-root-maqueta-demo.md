# 2026-12-04 · Maqueta navegable de FoxMind para demostraciones

## Alcance

- Pedido del usuario: una maqueta en HTML, CSS y JS que muestre cómo se ve FoxMind hoy, con cada sección, datos y flujos simulados (Foxy AI, carpetas de estudio), para presentarla sin levantar el entorno local.
- Rol: coordinador único escritor. Rama `main`, commit inicial `2d81f4e1`. Sesión no expuesta.
- No autoriza cambios de producto, commits, push ni despliegue. La maqueta vive en `design/maqueta-demo/` y no la consume la app.

## Fuentes

- Capturas vigentes de `docs/design/current/` (escritorio 1440 y móvil 390).
- Matriz de [funcionalidades por rol](../product/features-by-role.md) y [propuesta de herramientas](../product/foxy-estudio-herramientas-propuesta.md) (F0–F4 integradas en main).
- Imágenes y tipografía copiadas de `apps/web/public/` (Nunito con su licencia OFL).

## Decisiones

- Sin build ni dependencias: se abre con doble clic en `index.html` o desde cualquier hosting estático.
- Router por hash y selector de rol (docente / estudiante) para recorrer ambas experiencias.
- Todos los datos son ficticios y se declaran como tales en la interfaz; Foxy responde con textos pregrabados, sin llamar a ningún proveedor.

## Cambios

- Nueva carpeta `design/maqueta-demo/` (42 archivos, 3,9 MB, casi todo imágenes copiadas): `index.html`, `styles.css`, `data.js`, `core.js`, `views.js`, `foxy.js`, `schema.js`, `README.md` y `assets/`.
- `.claude/launch.json` con un servidor estático (`python -m http.server 4780`) para la vista previa del escritorio; no lo usa la app.
- La app, sus pruebas y sus contratos no cambiaron.

## Verificación (local, navegador del escritorio sobre `http://localhost:4780`)

- `node --check` sobre los cinco scripts: sin errores de sintaxis.
- Barrido de 31 rutas en ambos roles a 1440 px: sin errores de consola. Repetido tras los ajustes finales: sin errores.
- Flujos ejecutados: inicio de sesión; asistente Crear aula de punta a punta (portada → archivo → extracción simulada → revisión → aula nueva en el menú con su código); Foxy docente (quiz, aclaración de formato y material teórico, esquema con Presentar, Compartir en aulas); carpeta del estudiante (Entender un tema con streaming, «Con un esquema», «Ponete a prueba»); práctica de 5 preguntas con los cuatro tipos, corrección por niveles del desarrollo, informe 4/5 y paso de Exposición a «En camino»; plan de repaso confirmado que aparece en la Agenda.
- 390 px: sin desborde horizontal en las rutas principales; menú lateral y carpeta revisados con capturas.
- `npm run docs:check`: 264 archivos, 1377 enlaces, 0 problemas.

## Fallos encontrados y corregidos

- La sugerencia de Foxy al abrir la carpeta quedaba fuera de vista porque el chat se desplazaba al fondo estando vacío.
- El pie del asistente Crear aula (Continuar) quedaba fuera de la ventana con contenido largo.
- En 390 px el contenido desbordaba a la derecha y la barra de la maqueta no entraba.

## Límites

- No hay pruebas automatizadas de la maqueta: la evidencia es el recorrido manual y los barridos por script descritos arriba.
- No se verificó en Safari ni en Firefox.
## Commit

El mismo día el usuario autorizó commitear los cambios del árbol de trabajo en `main`. No autorizó push ni despliegue.

## Primer paso pendiente

Decidir si se hace push y dónde publicarla para compartirla (hosting estático o zip).
