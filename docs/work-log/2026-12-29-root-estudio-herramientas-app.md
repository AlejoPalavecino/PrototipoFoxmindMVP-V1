# 2026-12-29 — Las herramientas de Mi estudio en la aplicación

- **Fecha:** 2026-12-29
- **Rol:** root, coordinador y único escritor
- **Rama:** `claude/upbeat-turing-ww41nt`, desde `3de66f3` con `origin/main` (`34bf35e`) integrado
- **Pedido:** «Sí, empezá a pasar la maqueta a la aplicación», en respuesta a la propuesta de hacerlo en esa rama, con la corrección de los botones superpuestos de «Organizar mi repaso».
- **Alcance:** `apps/web`, `apps/shared-ui`, `src/core`, el título de la imagen en `apps/api`, pruebas y documentación. Sin contratos, migraciones, datos, IA real ni despliegue.
- **Autorizaciones posteriores:** el 2026-12-30 el usuario autorizó abrir el pull request hacia `main` («Si abri el pull»), seguirlo y lanzar a mano las pruebas que faltaban («Sí, seguí el pull request y lanzá las pruebas»). El 2026-12-31 autorizó integrarlo («Sí, integrá el pull request en main») y pidió cerrar la issue («Cerrá la issue #233»).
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

## Integración en main

- **Pull request:** [#236](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/pull/236), integrado el 2026-12-31 a las 03:05 UTC con el merge commit `01f153f`. El contenido es el mismo que se probó en `cbd5d21`.
- **Antes de integrar, sobre `cbd5d21`:** el CI del pull request y la [corrida manual con `full-suite`](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/actions/runs/52848037154), en verde. `fast`, 4.028 pruebas; `owned-db`, 1.011; `owned-browser`, 220; `wrappers`, `critical`, `owned-services`, `integration-owned`, `verify` y el escaneo de secretos, sin fallas.
- **Después de integrar, sobre `01f153f`:** «FoxMind checks» (`verify`) y «Secret scan», en verde.
- Las corridas del 30 de diciembre esperaron unas dos horas en cola por un incidente de GitHub Actions.
- No hay despliegue.
- **Issue [#233](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/issues/233):** cerrada como completada el 2026-12-31, a pedido del usuario. Tiene marcadas sus doce tareas: once se revisaron contra el código y la última, la prueba con IA real, se marcó por lo que informó el usuario.
- **Prueba con IA real:** la hizo el usuario, que lo informó el 2026-12-31 («Ya probé con IA real, marcá la última casilla»). No detalló qué herramientas probó ni informó fallas. El agente no la presenció y no tiene evidencia propia.

## Fallos encontrados

- Con la API sin compilar, 169 pruebas fallan. No es una falla del código: `npm run api:build` las deja en verde. Tres pruebas del correo piden además `tsc -p apps/api/tsconfig.p33-security.json` y `tsconfig.p33-mail.json`.
- La primera lista de pruebas que se usó era parcial. Al correr la ruta `fast` entera aparecieron dos fallas reales, ya corregidas: la hoja de estilos compartida estaba fuera de una carpeta `rediseno/` y cinco reglas quitaban el contorno de foco con `outline: 0`.
- En el celular, el texto del botón principal se cortaba con tres botones en el pie.

## Límites

- El agente no probó con IA real: ese gasto se autoriza aparte. La prueba la hizo el usuario, sin resultados por herramienta en este registro.
- La comparación en el navegador usa una API de mentira. No acredita permisos ni persistencia.
- `rediseno-estudio-coleccion-browser` no se pudo correr en este entorno: su antivirus no arranca con firmas de más de siete días y el sitio que las actualiza responde 403. Pasó en GitHub, dentro de `owned-browser`.
- El resto de `owned-db`, de navegador y `wrappers` no se corrió en este entorno. Pasó en GitHub.
- No se probó con lector de pantalla, ni en Firefox o Safari.

## Primer paso pendiente

Ninguno en este registro. Si aparece una falla al usar las herramientas con IA, va en una issue nueva.
