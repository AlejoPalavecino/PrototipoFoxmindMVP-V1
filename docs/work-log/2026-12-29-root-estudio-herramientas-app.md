# 2026-12-29 — Las herramientas de Mi estudio en la aplicación

- **Fecha:** 2026-12-29
- **Rol:** root, coordinador y único escritor
- **Rama:** `claude/upbeat-turing-ww41nt`, desde `3de66f3` con `origin/main` (`34bf35e`) integrado
- **Pedido:** «Sí, empezá a pasar la maqueta a la aplicación», en respuesta a la propuesta de hacerlo en esa rama, con la corrección de los botones superpuestos de «Organizar mi repaso».
- **Alcance:** `apps/web`, `apps/shared-ui`, `src/core`, el título de la imagen en `apps/api`, pruebas y documentación. Sin contratos, migraciones, datos, IA real, main ni despliegue. El 2026-12-30 el usuario autorizó abrir el pull request hacia `main` («Si abri el pull»), sin integrarlo.
- **Tablero:** [odd/tasks/estudio-herramientas-app.md](../../odd/tasks/estudio-herramientas-app.md)

## Qué cambió

- **Piezas comunes.** La capa, los campos, los dibujos, la hoja, el menú y la bienvenida de las herramientas pasaron de `features/foxy` a `apps/shared-ui/rediseno/herramientas/`. Las usan Foxy docente y Mi estudio.
- **Siete ventanas.** Entender un tema, Preparar un apunte, Conectar ideas, Crear una imagen, Practicar, Crear ejercicios y Preparar una evaluación. Cada una pide el tema, los materiales y lo propio, con «Así va a quedar» al lado. Lo que falta lleva a su parte.
- **Materiales a la vista.** El estudiante ve cuáles va a leer Foxy, los suma, los saca o sube uno. Viajan en `sourceIds`, que ya existía en el contrato.
- **Opciones nuevas.** Cómo viene con el tema, el largo y el contenido del apunte y el estilo de la imagen viajan en una última línea del pedido (`src/core/domain/study/study-tool-lines.ts`). «Volver a preparar» las recupera.
- **Bienvenida, menú, pedido, espera, fallo y resultados.** Como en la maqueta. Debajo de cada creación van «Cambiar el pedido» y los ajustes rápidos, que avisan que usan saldo.
- **Resolver y ver el informe.** Una pregunta por vez, con la hoja al lado. El informe dice cómo quedó cada tema antes y después, sin nota.
- **«Organizar mi repaso».** Conserva su pantalla. «Elegir toda la carpeta» ya no tapa «Elegir todos».
- **Textos.** Se quitaron los puntos medios sueltos de la carpeta. «Las preguntas que lo muestran» es un botón propio y no un desplegable del sistema.
- **Retiro.** Salieron la ventana y la vista de práctica anteriores, y `BienvenidaChat` y el menú propio de `BarraChat`, que ya no usaba ninguna pantalla.

## Decisiones

- El nombre de una conversación nueva y el título de una imagen salen de lo que escribió el estudiante, sin la línea de lo elegido. En la imagen eso se arma en la API (`study-image.ts`). No cambia el contrato.
- Para terminar una práctica hay que haber respondido todo: el botón lleva a lo que falta. Antes se podía terminar con preguntas vacías después de confirmar.
- Volver a empezar una práctica ya no muestra «Cambios guardados.», porque no había nada que guardar.

## Cambios visibles en Foxy docente

Se compararon 36 pantallas de Foxy docente con la versión anterior, a 1440 y 375 px, con la misma API de mentira. Quedaron iguales, salvo:

- En el celular, el botón principal de la ventana pasa a su propio renglón. Antes su texto se cortaba («Preparar el apunte»).
- El botón de fuentes del redactor dice «Fuentes (1)» en vez de llevar un punto medio.

## Comprobación

- **Suite `fast`:** los 638 archivos que ya tenía, 4.021 de 4.021. El archivo nuevo, `tests/estudio-herramientas-app.test.mjs`, 7 de 7.
- **Con base de datos propia:** las diez de Estudio de `owned-db`, 27 de 27. `study-shared-strategy-db` arranca su PostgreSQL y no acepta correr como administrador: se corrió con envoltorios de `initdb` y `pg_ctl` para el usuario `postgres`, fuera del repositorio.
- **En navegador, con la aplicación y la base reales:** `teacher-support-sharing-flow`, 6 de 6. Abre una carpeta de estudio, usa su menú y comparte una estrategia.
- **Controles:** TypeScript, ESLint, límites de arquitectura, `web:build`, `docs:check` y `--check` de las dos suites, sin observaciones.
- **Pruebas reescritas.** Cambiaron las que describían las pantallas anteriores: ventanas, práctica, informe, bienvenida y barra del chat. Las de guardado, intentos, permisos y límites conservan lo que afirman.

- En el navegador, con datos inventados y sin IA: bienvenida, menú, las siete ventanas, pedido, espera, fallo, resultados, práctica, informe, historial, temas y el paso Temas del repaso, a 1440, 1024 y 375 px. Sin errores de página ni desborde horizontal.

## Fallos encontrados

- Con la API sin compilar, 169 pruebas fallan. No es una falla del código: `npm run api:build` las deja en verde. Tres pruebas del correo piden además `tsc -p apps/api/tsconfig.p33-security.json` y `tsconfig.p33-mail.json`.
- La primera lista de pruebas que se usó era parcial. Al correr la ruta `fast` entera aparecieron dos fallas reales, ya corregidas: la hoja de estilos compartida estaba fuera de una carpeta `rediseno/` y cinco reglas quitaban el contorno de foco con `outline: 0`.
- En el celular, el texto del botón principal se cortaba con tres botones en el pie.

## Límites

- No se probó con IA real: ese gasto se autoriza aparte. Falta ver cómo responde Foxy a las opciones nuevas y a los ajustes rápidos.
- La comparación en el navegador usa una API de mentira. No acredita permisos ni persistencia.
- `rediseno-estudio-coleccion-browser` no se pudo correr: su antivirus no arranca con firmas de más de siete días y el sitio que las actualiza responde 403 en este entorno. La lista de carpetas que cubre no cambió.
- No se corrió acá el resto de `owned-db`, de navegador ni `wrappers`: el único cambio en la API es el título de la imagen. El CI del pull request cubre `verify`, `integration-owned`, `fast`, `owned-services` y `critical`, que incluye `wrappers`. El resto de `owned-db` y `owned-browser` se lanza a mano con el trabajo `full-suite` de «FoxMind checks».
- No se probó con lector de pantalla, ni en Firefox o Safari.

## Primer paso pendiente

Revisar el CI del pull request y, si el usuario lo autoriza, lanzar `full-suite` y probar las siete herramientas con IA real en la app local.
