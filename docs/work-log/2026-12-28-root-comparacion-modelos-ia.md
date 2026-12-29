# Claude preparado y comparación de modelos

- **Estado:** terminado; ver «Paso 4»
- **Agente:** coordinador (root), único escritor
- **Pedido:** el 2026-12-28 el usuario autorizó el paso 1: «Arrancá el paso 1 / Adapto formatos, texto progresivo y comparación; sin commit ni clave».
- **Límites:** sin commit ni activación de Claude; el paso 1, además, sin clave ni gasto de API.
- **Punto de partida:** `main`, commit `884df495`, árbol limpio
- **Tablero:** [ai-provider-comparison](../../odd/tasks/ai-provider-comparison.md)

## Cambios

- El transporte de Claude adapta los formatos a sus reglas, transmite el texto por partes y convierte el razonamiento pedido en `effort`. Gemini recibe lo mismo que antes.
- El texto progresivo estaba limitado a Gemini en tres lugares: el ejecutor, el adaptador de Foxy y su worker. Ya no depende del proveedor.
- Un quiz de verdadero o falso con más de dos opciones se rechaza en el dominio. Antes sólo lo impedía el formato.
- El armado del pedido de Mi estudio se separó de la admisión y el gasto, para que la comparación use el mismo. Por eso su excepción de complejidad sobraba y se retiró.
- `npm run ai:compare` muestra once casos y su costo máximo; la corrida real exige `--live`, `--max-usd` y las claves.

## Comprobaciones

- Pruebas nuevas: 45 en tres archivos, primero en rojo.
- Grupo `fast`, en dos tandas: 1751 pasaron y falló el control de complejidad por la excepción sobrante; corregido, los 395 archivos desde ese punto pasaron (2255 pruebas). Se corrió con el mismo ejecutor y sin regenerar Prisma, porque la app local estaba en marcha.
- `owned-db`, sólo lo relacionado con Foxy, Mi estudio e IA: 103 archivos, 640 pruebas, sin fallas.
- Después de esas corridas cambiaron la comparación, sus pruebas y las de formatos. Se repitieron junto con documentación, complejidad y tipos de quiz: 64 pasaron, desde el código y desde la compilación.
- `tsc` de la API, `lint:boundaries`, `docs:check` y los inventarios de suites, sin errores.

## Límites

- Al cerrar el paso 1 ningún pedido se había enviado a Claude; la medición de abajo lo cubre.
- No se corrieron el resto de `owned-db`, `owned-services`, `owned-browser` ni `wrappers`.
- Algunos de los archivos editados estaban en disco con CRLF y Git los guarda con LF; quedaron en LF.
- `docs/product/foxy-docente-calidad-propuesta.md` apareció durante el trabajo, no es de este registro y no se tocó.

## Paso 2: medición real

El 2026-12-28 el usuario autorizó medir con las claves de su `.env` y un tope de USD 2, y detenerse ahí. Hubo un pedido de prueba y tres vueltas de los once casos: 99 pedidos enviados y USD 1,318 contabilizados. De esos, USD 0,378 son el máximo reservado por seis pedidos que Gemini rechazó y que probablemente no se cobren. Una corrección de Sonnet no se envió porque no entraba en el tope de su grupo.

| Modelo | Válidas | Segundos | USD por respuesta | Puntaje 0-8 (sólo vuelta 1) |
|---|---|---|---|---|
| Claude Sonnet 5.6 | 31 de 32 | 9,9 | 0,0194 | 7,9 |
| Claude Haiku 5.5 | 31 de 33 | 10,7 | 0,0012 | 6,3 |
| Gemini 3.8 Flash | 27 de 33 | 15,2 | 0,0057 | 6,3 |

Segundos y costo salen de los nueve casos que los tres pudieron responder (promedio de las medianas y de los costos por caso). Con la tarifa de Gemini de enero, su costo sería el doble.

- **Gemini y los apuntes:** falló las seis veces, entre 1,3 y 3,7 s, con un error HTTP en los dos casos con documento FoxMind (apunte de Foxy y de Mi estudio). Los otros nueve casos salieron siempre. La causa y el arreglo están más abajo. La aplicación mandaba el mismo formato con el mismo adaptador, y desde F0 (2026-12-02) no hay registro de una prueba de ese formato con Gemini real, así que es probable que los apuntes fallen en la aplicación. No se comprobó en pantalla.
- **Primer texto en los chats (medianas, Foxy y Mi estudio):** Haiku 1,4 y 2,2 s; Sonnet 1,9 y 2,1 s; Gemini 4,5 y 5,6 s.
- **Variación de Gemini:** hasta 39 s en un plan y 20 s en un chat.
- **Respuestas rechazadas de Claude:** Haiku, una actividad y una cita de fuente en el chat de Mi estudio; Sonnet, un apunte de Foxy.
- Claude acepta los once formatos, también el de actividades, que era el dudoso.
- **Alcance:** tres vueltas en grupos simultáneos, sin PDF ni aulas con materiales. Los puntajes son de la primera vuelta y los puso a ciegas el agente, que también es un modelo Claude: orientan, no reemplazan la lectura de un docente. Las vueltas 2 y 3 se leyeron después, en el paso 3.
- Datos en `.test-artifacts/comparacion-ia/`, ignorado por Git.

## Arreglo de los apuntes con Gemini

El 2026-12-28 el usuario pidió buscar y corregir la falla, con uno o dos pedidos a Gemini y sin commit. Se mandaron dos.

- **Causa comprobada:** Gemini responde 400 «The specified schema produces a constraint that has too many states for serving» y nombra los topes de listas anidadas. El documento admite 12 secciones de 30 bloques con listas de 12 ítems, y esos topes viajaban en el formato desde F0.
- **Arreglo:** en `src/core/domain/documents/foxmind-document.ts` los topes de cantidad y largo del documento van como descripción. `parseFoxMindDocument` ya los controlaba y los sigue controlando con todos los proveedores; no cambian el contrato ni los límites.
- **Riesgo que queda:** si el modelo se pasa de un tope, el apunte se rechaza después de generarlo y ese pedido consume saldo.
- **Prueba:** `tests/foxmind-document.test.mjs` falló primero por los topes en el formato y ahora pasa; también comprueba que el validador rechaza ocho excesos.
- **Con Gemini real:** el apunte de Foxy salió válido en 20 s por USD 0,0096. El de Mi estudio usa el mismo documento y no se repitió, para respetar los dos pedidos. No se recorrió la pantalla.
- **Comprobaciones:** 29 archivos de pruebas relacionados (253 pruebas; una necesitaba la opción de mocks de Node y pasa con ella), tipos de la API, límites de arquitectura y `docs:check`. No se corrió la suite completa ni las pruebas con base de datos después de este arreglo.
- **Otros formatos:** ninguno anida topes en esa escala (el mayor es el simulacro, 180 combinaciones contra 4320). Simulacro, esquemas, plan de repaso y ejercicios de Mi estudio no se probaron con Gemini real.

## Paso 3: modelo por herramienta (aprobado el 2026-12-28)

El 2026-12-28 el usuario pidió elegir los modelos y proponerlos para su aprobación, con Claude apagado. Ese mismo día aprobó la tabla («Apruebo la tabla»), sin autorizar activación ni cambios de código o configuración. No se cambió configuración ni código. Antes se leyeron a ciegas las muestras de las vueltas 2 y 3 en siete casos (chats, quizzes, actividad, corrección e informe); los puntajes repitieron los de la primera. Plan de clase, apuntes y programa siguen con una sola lectura.

| Herramienta | Modelo aprobado | Motivo |
|---|---|---|
| Foxy docente: chat, plan, rúbrica, apunte y quiz | Claude Sonnet 5.6 | Mejor puntaje en los cuatro casos medidos (chat 7-8 contra 5-6); rúbrica, por parecido |
| Actividades | Claude Sonnet 5.6 | 8 contra 6-7; 3 de 3 válidas y Haiku 2 de 3 |
| Corrección | Claude Sonnet 5.6 | 8 contra 5-6; Haiku mezcla notas para el docente con la devolución |
| Mi estudio: apunte, quiz y demás creaciones | Claude Sonnet 5.6 | Apunte 8 contra 6; quiz 8 contra 6-7. Explicación, ejercicios, simulacro, esquema y plan de repaso, por parecido |
| Mi estudio: chat | Claude Haiku 5.5 | 7 contra 8, unas 20 veces más barato; las fuentes largas pesan en cada mensaje. Falló una cita de tres |
| Lectura del programa | Claude Haiku 5.5 | Los tres empatan; medido sólo con texto, no con PDF |
| Análisis del estudiante | Claude Haiku 5.5 | Empata con Sonnet (8) por una décima parte |
| Imágenes y visuales | Gemini, como hoy | Quedan fuera de los perfiles de texto y de esta medición |

- **Gemini en texto:** no ganó ningún caso. Fue el más lento, y desde el 2027-01-01 su quiz de Mi estudio costaría cerca de USD 0,030 contra 0,038 de Sonnet.
- **Qué hace falta:** la configuración actual ya asigna un modelo por tarea y cubre todo menos Mi estudio, donde chat y creaciones comparten perfil. Separarlos es un cambio de código y de la política guardada en la base.
- **Saldo mensual:** con los costos medidos y materiales cortos, 100 mensajes, 8 planes, 4 apuntes, 8 quizzes, 4 actividades y 90 correcciones suman unos USD 2,2 de los 5 del docente. 150 mensajes, 10 apuntes y 20 quizzes suman unos USD 1,2 de los 3 del estudiante. Con materiales largos o PDF sube.
- **Antes de activar:** más corridas de Haiku en el chat de Mi estudio, un programa en PDF, un simulacro y una lectura humana de las muestras. Activar Claude suma un proveedor que recibe datos de estudiantes: es una decisión aparte del usuario.

## Medición de lo que faltaba (2026-12-28)

Con autorización del usuario se corrieron 52 pedidos: chat de Mi estudio con tres materiales, un programa en PDF de tres páginas y un simulacro de 20 preguntas. Se contabilizaron USD 0,363, de los que 0,063 son la reserva de un pedido de Gemini que falló. Del tope de USD 2 quedan unos USD 0,24. Casos en `.test-artifacts/comparacion-ia/pendientes.mjs` (ignorado por Git). Claude sigue apagado; no se cambió código.

| Caso | Haiku | Sonnet | Gemini |
|---|---|---|---|
| Chat: aceptadas por FoxMind | 11 de 32 | 2 de 8 | 5 de 8 |
| Chat: rechazadas por repetir una fuente | 18 | 6 | 2 |
| Chat: rechazadas por título vacío | 3 | 0 | 1 |
| Chat: USD por mensaje, promedio | 0,0008 | 0,0176 | 0,0020 |
| Programa en PDF: válidas | 3 de 3 | 1 de 1 | 2 de 2 |
| Programa en PDF: segundos y USD | 2,8 a 4,5; 0,0009 | 3,1; 0,0158 | 6,6 a 11,9; 0,0063 |
| Simulacro de 20: válidos | 2 de 2 | 1 de 1 | 0 de 1 |
| Simulacro de 20: segundos y USD | 31; 0,0047 | 35; 0,0757 | falló a los 2,1 s |

- **Fuente repetida (comprobado):** las 26 respuestas rechazadas con `INVALID_STUDY_SOURCE` citaban sólo fuentes autorizadas, alguna más de una vez, para dar dos pasajes. Uniendo las repetidas, las 26 cumplen las demás reglas del chat. `references()` en `src/core/domain/study/engine.ts` las rechaza y la instrucción de CHAT no avisa. Afecta también a Gemini, que es lo que usa hoy la aplicación.
- **Título vacío (comprobado):** al decir que falta material, el modelo a veces deja `title` vacío y FoxMind rechaza la respuesta entera.
- **Simulacro con Gemini (sin confirmar):** el pedido devolvió `AI_UNAVAILABLE` a los 2,1 s, sin el motivo del proveedor. Se parece al rechazo de formato de los apuntes: el formato exige exactamente 20 preguntas y tiene topes de listas adentro. Un quiz de 5 sí funciona. Fue un solo pedido.
- **PDF:** los tres sacaron las 4 unidades y los 14 temas, sin confundir cronograma, criterios ni bibliografía.
- **Calidad:** en el chat, Sonnet es más claro y completo; Haiku y Gemini, correctos y parejos. En simulacro, uno de los dos de Haiku trae una pregunta de opción única con dos respuestas correctas (agua y dióxido de carbono); los de Haiku son sobre todo de memoria y el de Sonnet pide aplicar. Lectura hecha por el agente, con el origen oculto en el chat y visible en los simulacros.
- **Conclusión:** la tabla aprobada se mantiene. Los rechazos del chat no distinguen modelos: hay que corregirlos antes de activar.

## Paso 4: modelos configurados e integración

El 2026-12-28 el usuario pidió hacer las pruebas necesarias, elegir por calidad y velocidad, dejar cada tarea con su modelo e integrar todo en main, con aviso sólo al final. Eso reemplaza los límites de commit, push y activación de los pasos anteriores. No concede despliegue ni cambiar la clave de Gemini.

### Correcciones previas

- **Fuente repetida:** `references()` une las citas repetidas de una fuente autorizada y sigue rechazando las ajenas. Se conserva la primera cita con pasaje comprobado, con su propia página. La instrucción del chat pide citar cada material una vez, y por eso la versión del prompt pasa a `study-v9`.
- **Título vacío:** si el modelo avisa que falta material y deja el título vacío, se usa «Falta material». En una respuesta completa se sigue rechazando.
- **Simulacro con Gemini:** la cantidad de preguntas va como descripción y la exige el motor. Un simulacro real de 20 preguntas con Gemini 3.8 Flash salió válido en 28 s por USD 0,0147; antes fallaba a los 2,1 s. Fue un solo pedido. **Riesgo que queda:** si el modelo manda otra cantidad de preguntas, se rechaza después de generarla y ese pedido consume saldo, igual que con los apuntes.

### Gemini 4

La [lista de precios de Google](https://aistudio.google.com/docs/pricing) ya incluye Gemini 4. Se midió Gemini 4 Hydrogen (1,50/7,50 USD por millón) con un pedido por caso y salida máxima de 6000 tokens:

| Caso | Hydrogen: segundos y USD | Sonnet: segundos (mediana) |
|---|---|---|
| Plan | 26,2; 0,0384 | 22,7 |
| Quiz de Foxy | 16,8; 0,0308 | 14,9 |
| Chat de Foxy | 7,6; 0,0115 | 3,7 |
| Chat de Mi estudio | 8,5; 0,0164 | 4,0 |
| Quiz de Mi estudio | 20,1; 0,0400 | 18,2 |

Las cinco respuestas fueron válidas y buenas, sin superar a Sonnet, que fue más rápido en las cinco. En los dos chats los tiempos no son comparables: FoxMind pide razonamiento bajo sólo a la familia Gemini 3 y a Claude, así que Hydrogen razonó con su nivel de fábrica. Sí lo son en plan y quizzes, donde tampoco ganó. El chat de Foxy no usó voseo. La lectura la hizo el agente, sin ocultar el modelo. Actividad, corrección, programa e informe no se midieron con Hydrogen porque no entraban en el tope. Tampoco se midieron Helium (mismo precio), Neon (3/15) ni Carbon (4/20).

Gasto contabilizado total: USD 1,83 del tope de USD 2.

### Qué quedó configurado

- La tabla aprobada en el paso 3 se mantiene y está en `apps/api/src/platform/ai/recommended-profiles.ts`.
- `study_chat` separa el modelo del chat de Mi estudio del de las creaciones, con una migración aditiva.
- **Falta un paso del usuario:** Claude se enciende con `AI_ANTHROPIC_ENABLED=true` en su `.env`, que el agente no lee ni edita, y la migración llega a su entorno con `local:up`. Hasta entonces todas las tareas siguen con Gemini.
- Al encenderlo, Anthropic recibe textos y archivos de docentes y estudiantes.

### Integración

El árbol principal tenía a la vez trabajo de otra sesión sobre las pantallas de Foxy. Las pruebas y el commit se hicieron en un worktree aparte, sólo con los archivos de este registro.

Resultados sobre esos archivos, sin llamadas a proveedores:

- `fast`: 4000 pruebas en 638 archivos, 0 fallas.
- `owned-db`: 189 archivos. En la primera pasada falló una prueba, `study/folders/infrastructure/tests/integrations.test.mjs`, que todavía exigía la cantidad de preguntas como tope del formato. Se actualizó a la regla nueva y el archivo pasó entero al repetirlo (5 de 5).
- `owned-services`: 54 pruebas, 0 fallas.
- `wrappers`: los 20 en verde. `wrapper-backend` falló dos veces por tiempo (la compilación y el arranque de la API) con la máquina cargada; pasó con `FOXMIND_TEST_TIMEOUT_SCALE=3`, el ajuste local previsto para eso. Los otros 18 que faltaban corrieron con el mismo ajuste.
- `owned-browser`: 54 recorridos, 220 pruebas, en verde. A mitad de la corrida se cerró Docker: 13 fallaron juntos y 12 no llegaron a correr. Se repitieron esos 25 con Docker arriba y pasaron.
- Límites de arquitectura, SQL interpolado, documentación e inventario: sin problemas.

**No comprobado:** Claude nunca corrió dentro de la aplicación completa, con navegador, API y base a la vez. Lo medido usa los adaptadores reales por fuera de la pantalla.

### Primer paso pendiente

Que el usuario encienda Claude, corra `local:up` y pruebe un chat y un apunte de Mi estudio en pantalla. El 2027-01-01 sube la tarifa de Gemini 3.8 Flash a 1,50/7,50: hay que actualizar las tarifas de su `.env` y `defaultCandidates`.
