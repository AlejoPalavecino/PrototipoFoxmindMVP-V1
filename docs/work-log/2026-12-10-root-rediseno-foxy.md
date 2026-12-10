# 2026-12-10 · Foxy docente con el rediseño

- **Alcance autorizado:** corte 9 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Seguí con el 9» el 2026-12-10. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-foxy.md](../../odd/tasks/rediseno-foxy.md).
- **Decisiones del usuario (2026-12-10):**
  - **FX-2:** «Crear una actividad» lleva a Actividades. Foxy pide el aula y abre «Crear con Foxy» ahí, con el contexto cargado. Se actualiza la especificación.
  - **Producto nuevo:**
    - FX-1: campos del plan y de la rúbrica;
    - FX-3: quiz mixto con cuatro formatos y texto libre opcional;
    - FX-8: sumar el plan a la agenda;
    - FX-9: «Copiar» y «Otra versión».
  - **Recomendaciones del mapa:**
    - FX-10: renombrar y borrar desde el Historial;
    - FX-11: `/foxy-ai/<id>` con redirección desde `?chat=`;
    - FX-12: el recurso nace en la primera acción;
    - el extracto en las fuentes, en su propia parte.
- **Por las reglas del mapa:** se conservan FX-4 (en contexto general, sólo adjuntos), FX-5 (sólo etapas reales) y FX-6 (guardar en el aula con destino, preparación, revisión y confirmación). Cada cambio de contrato va en su propia parte.
- **Partes previstas:**
  - 9.0: dirección;
  - 9a: cáscara, redactor y fuentes;
  - 9b: Fuentes e Historial con el diseño nuevo, con FX-10;
  - 9c: herramientas, con FX-1 y FX-2;
  - 9d: quiz mixto (FX-3);
  - 9e: extracto (contrato);
  - 9f: resultado en el hilo, con FX-8, FX-9 y FX-12;
  - 9g: retiro de lo anterior.

## Parte 9.0 · Una dirección por conversación

Rama `claude/rediseno-foxy-registro`, apilada sobre la 8c. Tarea TASK-001.

### Qué se hizo

- **`foxy-rutas.ts`** reúne la dirección de Foxy:
  - `foxyHref` arma `/foxy-ai/<id>` en minúsculas;
  - `rutaFoxy` la lee y rechaza consultas y segmentos de más;
  - `foxyThreadId` lee la forma vieja;
  - `foxyDestino` decide adónde redirigir.
- **La página:** `pages/foxy-ai.tsx` pasa a `pages/foxy-ai/[[...conversacion]].tsx`. Con `foxyPageProps`, la página responde del lado del servidor, sin caché, y redirige `?chat=` y las direcciones inválidas. El segmento se llama `conversacion` y no `chat`: Next mezcla los parámetros de la ruta con la consulta, y con el mismo nombre la redirección no veía el `?chat=` viejo. Lo detectó la prueba de navegador.
- **Entrada al documento:** `isFoxyDocument` acepta entrar por una conversación, así recargar `/foxy-ai/<id>` no vuelve a `/foxy-ai`.
- **La sesión:**
  - abre la conversación de la dirección;
  - reemplaza la dirección cuando cambia la conversación;
  - vuelve a `/foxy-ai` en un borrador nuevo.
- **Caché del navegador:** volver desde la caché del navegador restaura la misma dirección.
- **Iniciar sesión** vuelve a la conversación. `safeDestination` admite sólo `/foxy-ai/<id>` exacto.

### Pruebas

- **Nueva:** `tests/rediseno-foxy-rutas.test.mjs`, con 5 pruebas.
- **Ajustadas:** la prueba de la página, que ahora lee la página nueva, y la del puente, que ahora restaura `/foxy-ai/<id>`.
- **Navegador:** `brujula-responsive-browser` comprueba que el servidor redirige `/foxy-ai?chat=<id>` a `/foxy-ai/<id>` y `/foxy-ai/no-es-un-id` a `/foxy-ai`, y que la pantalla abre.

### Resultados

- Pruebas puntuales (rutas, navegación, puente, flujos y espacio de Foxy): 73 de 73.
- `tsc` de la web, sin errores. Límites y tamaño del frontend, en verde.
- `run-complete-suite --check`, en verde. Grupo `fast`: 3628 pruebas, ninguna falla.
- Navegador, con la página compilada en este commit: `brujula-responsive-browser`, `brujula-browser` y `p9-home-integration`, en verde.
- **Fallos en el camino:**
  - la primera corrida de `fast` falló en `identity-composition`, que no listaba `foxyPageProps`; se agregó;
  - la primera corrida de navegador falló porque el segmento se llamaba `chat` y tapaba la consulta; se renombró a `conversacion`.

### Límites

- Una conversación que no existe redirige del lado del servidor a su dirección y después la pantalla vuelve a `/foxy-ai`, como antes con `?chat=`.
- No hay cambios de contrato ni de API.

### Primer paso pendiente

Parte 9a: la cáscara del chat en Foxy.

## Parte 9a · La cáscara del chat en Foxy

Rama `claude/rediseno-foxy-cascara`, apilada sobre la 9.0. Tarea TASK-002.

### Qué se hizo

- **Armazón:** `/foxy-ai` entra al menú del rediseño (`ArmazonRediseno`). La ruta se suma a `rediseno-routes.ts`.
  - El menú navega por el puente de Foxy, que avisa si hay algo sin guardar (`onNavigate`).
  - Cerrar sesión sale por `/auth/logout` y vuelve a iniciar sesión con la dirección actual.
  - Lo que todavía no migró queda en la isla `#foxmind-product.fm3d-theme`, que toma la letra y el fondo del rediseño.
- **Saldo compartido:** el armazón publica el saldo que ya escucha (`saldo-compartido.ts`) y su detalle (`PanelSaldo`). El chat lo lee sin abrir otra conexión.
- **Cáscara (`foxy-workspace.tsx`):**
  - `ChatCascara` con el título de la conversación y `ContextoChat`, que se bloquea mientras se sube un archivo o se espera una respuesta;
  - `BarraChat` con Herramientas, Historial y Nueva conversación. El menú y la bienvenida ofrecen las mismas herramientas en el mismo orden;
  - `BienvenidaChat` («¿Qué preparamos hoy?») con «Retomá» (`foxy-retoma.tsx`), las tres últimas creaciones;
  - `RedactorChat` con el saldo, «Fuentes» (abre la biblioteca vigente) y el aviso sin saldo del corte 8;
  - el Historial es un `Panel` que por ahora reúne los paneles vigentes de conversaciones y creaciones;
  - la creación abierta va al costado y, por debajo de 1100 px, encima del chat.
- **Hilo (`foxy-transcript.tsx`):**
  - el pedido es `MensajePropio`;
  - la respuesta va en `MensajeFoxy`, con la tarjeta de creación vigente hasta la parte 9f;
  - la espera es `EsperaChat`, con sólo las etapas reales;
  - tras una falla o al detener, «Retomar mensaje» devuelve el texto al redactor.
- **Retiro:** `foxy-composer.tsx` y `foxy-welcome.tsx` quedan sin uso y se borran, con su prueba del redactor, que ya cubre `RedactorChat`.
- **Chat común:** `ChatCascara` acepta el desplazamiento del hilo; `ContextoChat` acepta `deshabilitado`; `PanelSaldo` se exporta.

### Pruebas

- **Nueva:** `tests/rediseno-foxy-cascara.test.mjs`, con 5 pruebas.
- **Ajustadas:** las del espacio de Foxy, que leían `FoxyChatLayout`, ahora leen la barra, el contexto y el Historial. Se suman `chatToolButtons` y la expansión de `RespuestaFoxy` en `agenda-ui-helpers`.
- **Sesión:** el contexto del saldo vive en un módulo sin el enrutador de Next, para que las pruebas de la sesión no lo carguen.

