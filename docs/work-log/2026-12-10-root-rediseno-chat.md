# 2026-12-10 · Chat común con el rediseño

- **Alcance autorizado:** el corte 8 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Dale, autorizo el corte 8» el 2026-12-10. Autoriza commit, push de rama y un pull request por parte. No autoriza push a `main`, merge ni despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto).
- **Tablero:** [odd/tasks/rediseno-chat.md](../../odd/tasks/rediseno-chat.md).
- **Decisiones del usuario (2026-12-10):**
  - **FX-7, «Como la maqueta»:** la barra queda con Herramientas, Historial y Nueva conversación. Las creaciones pasan a una sección del Historial, con sus filtros. Las fuentes (biblioteca y adjuntos) se eligen desde el redactor.
  - **Saldo, «Sí, saldo y aviso previo»:** el redactor muestra el saldo de IA usado. Con el saldo agotado, avisa antes de enviar con la fecha en que se renueva y conserva lo escrito. Usa el contrato de cuota actual, sin cambios en la API, y el rechazo del servidor queda como respaldo.
- **Por las reglas del mapa:**
  - la espera muestra sólo las etapas que prueba el servidor (FX-5), sin pasos inventados;
  - FX-4 (fuentes sólo en un aula propia) y FX-6 (guardar en el aula con destino, revisión y confirmación) se aplican en el corte 9, que conecta las fuentes y el guardado.
- **Especificación:** el párrafo de la barra compartida (`docs/foxmind-v1-functional-spec.md`, §Foxy) todavía enumera las creaciones y la biblioteca en la barra. Este corte no cambia pantallas, así que la especificación se actualiza en el corte que cambia cada una: el 9 para Foxy y el 11 para Mi estudio. Así no se adelanta al comportamiento real.
- **Partes previstas:**
  - **8a:** la cáscara, la barra, la bienvenida, el hilo, la espera y el redactor con saldo;
  - **8b:** la ventana de herramienta;
  - **8c:** la tarjeta de resultado y el Historial con Creaciones.

## Parte 8a · Cáscara del chat y redactor con saldo

Rama `claude/rediseno-chat-registro`, apilada sobre la 7e. Tarea TASK-001. También trae este registro, el tablero, la autorización en `AGENTS.md` y la fila de decisiones del mapa.

### Qué se hizo

- **`apps/shared-ui/rediseno/chat.tsx`, tomado de `design/foxmind-rediseno/js/chat.js`:**
  - `ChatCascara`: la cabecera con título, `ContextoChat` y la barra; el hilo con su propio desplazamiento; el redactor al pie.
  - `BarraChat`: el menú «Herramientas», agrupado, más Historial y Nueva conversación. En pantallas angostas los dos últimos muestran sólo su ícono y conservan su nombre accesible.
  - `BienvenidaChat`: las herramientas en tarjetas, con los grupos del menú, y las preguntas para empezar.
  - `MensajePropio`: la burbuja propia. Un pedido a una herramienta ocupa una sola línea.
  - `MensajeFoxy`: lleva la marca de Foxy.
  - `EsperaChat`: muestra las etapas que recibe, el tiempo pasado (desde los 5 s), el aviso de demora a los 12 s y Detener. No muestra porcentajes.
  - `RedactorChat` y `SaldoChat`: el texto crece, Enter envía, Shift+Enter agrega una línea, la composición de tildes no envía, y hay un lugar para Fuentes con su cantidad. El chip muestra el saldo usado con los niveles de `nivelSaldo`. Sin saldo, el diálogo dice «Usaste todo tu saldo de IA de este mes» y da la fecha de renovación, con «Entendido» y «Ver en qué lo usé».
  - `decidirEnvio`, `enviaConTecla`, `tiempoEspera` e `itemsHerramientas` son funciones puras, probadas sin DOM.
- **`Menu`** suma `clase`, para un botón con texto, y `grupo` por opción, para el título de cada tramo, con `role="group"`. Quien ya lo usaba no cambia.
- **`chat.css`** entra en la cascada desde `product.css`. Todas sus reglas cuelgan de `.fmr` y usan sólo variables `--fmr-`. La animación de los puntos se apaga con movimiento reducido, por la regla general de `tokens.css`.

### Pruebas

- Nueva: `tests/rediseno-chat-cascara.test.mjs`, con 10 pruebas. Está registrada en el inventario y en las rutas de la suite completa.

### Resultados

- Las 10 pruebas nuevas pasan. También pasan las de capas, componentes y armazón, que usan `Menu` y el saldo.
- `tsc` de `apps/web` no da errores.
- La revisión de límites y tamaños del frontend pasa. Para eso se partieron cuatro líneas de más de 200 caracteres; la línea base no cambió.
- Suite rápida: 3610 pruebas pasan y ninguna falla. El inventario y las rutas pasan (`--check`).
- No se corrieron pruebas de navegador, porque ninguna pantalla usa todavía estos componentes. Se suman en el corte 9, cuando Foxy los adopte.

### Límites

- **Sin pantallas:** los componentes todavía no se ven en ninguna pantalla. Por eso falta la evidencia visual y de teclado en el navegador (el foco del menú, el diálogo sin saldo y el tamaño del redactor), que llega con el corte 9.
- **Sin detalle del saldo:** el chip del saldo no abre el panel por sí mismo. La pantalla le pasa `onVerSaldo`, que hoy vive en el menú principal (`SaldoIA`).

## Parte 8b · Ventana de herramienta

Rama `claude/rediseno-chat-herramienta`, apilada sobre la 8a. Tarea TASK-002.

### Qué se hizo

- **`apps/shared-ui/rediseno/chat-herramienta.tsx`**, tomado de `FM.herramienta` en la maqueta. `VentanaHerramienta` recibe las etapas, los valores iniciales, el contexto, el texto de la acción final y, si hay plan, sus temas. Devuelve los valores con `onEnviar`.
- **Etapas:** se ven numeradas y marcadas como hecha, en curso o pendiente, con `aria-current="step"`. Con una sola etapa no se muestra la lista.
- **Campos, con controles nativos en lugar de los botones con rol de la maqueta:**
  - los temas del plan son casillas; sin plan, el tema se escribe;
  - una opción usa `TarjetasOpcion`, con radios;
  - varias opciones son casillas, y la última no se puede desmarcar;
  - el número tiene − y +, que se desactivan en los bordes;
  - la fecha y el texto usan `Campo`.
- **Validación:** `faltaEnEtapa` frena el avance. El mensaje queda en el campo, se anuncia y el foco vuelve al campo. En la maqueta era un aviso flotante. La regla propia de la herramienta (`valida`) se consulta al final.
- **`Dialogo`** suma `ancho` (760 px). Quien ya lo usaba no cambia.

### Pruebas

- Nueva: `tests/rediseno-chat-herramienta.test.mjs`, con 6 pruebas. Está registrada en el inventario y en las rutas.

### Resultados

- Pruebas: las 6 nuevas pasan, y también las de la cáscara y las de capas.
- `tsc` de `apps/web` y la revisión de límites y tamaños pasan sin errores. La línea base no cambió.
- Suite rápida: 3616 pruebas pasan y ninguna falla. `--check` pasa.
- No hubo pruebas de navegador, porque la ventana todavía no está en ninguna pantalla. El foco al avanzar y al fallar se comprueba en el navegador cuando Foxy la adopte, en el corte 9.

### Límites

- Elegir temas en un plan grande muestra todas las casillas juntas. La maqueta abría un selector aparte; si el plan de un aula real lo pide, se suma al adoptarla.

## Parte 8c · Tarjeta de resultado, fuentes, acciones e Historial

Rama `claude/rediseno-chat-resultado`, apilada sobre la 8b. Tarea TASK-003. Cierra el corte 8.

### Qué se hizo

- **`apps/shared-ui/rediseno/chat-resultado.tsx`**, tomado de `FM.resultado`, `FM.fuentesHtml`, `FM.accionesMsg` y los paneles de Historial de la maqueta.
- **`TarjetaResultado`:**
  - un `article` nombrado por su título;
  - el encabezado oscuro tiene su propio anillo de foco;
  - «Ver en grande» abre un diálogo ancho sólo cuando se pide.
- **`FuentesChat`:** cada fuente se nombra «Fuente N: nombre» y abre su extracto en un diálogo, en lugar de la alerta de la maqueta.
- **`AccionesMensaje`:** Copiar y Otra versión. Otra versión se puede desactivar mientras Foxy responde. La pantalla hace la copia y el pedido.
- **`PanelHistorial` (FX-7):**
  - las creaciones pasan a una sección del Historial, junto a las conversaciones;
  - la búsqueda, y los filtros por contexto, tipo y estado, siguen la regla vigente de Conversaciones y Creaciones de la especificación;
  - cada creación muestra las aulas donde está, y el filtro por aula la encuentra aunque se haya compartido desde otra conversación;
  - cada filtro tiene un rótulo visible, sin repetirlo al lector;
  - un filtro sin opciones, como el contexto en una carpeta de estudio, no se muestra.

### Pruebas

- Nueva: `tests/rediseno-chat-resultado.test.mjs`, con 7 pruebas. Está registrada en el inventario y en las rutas.

### Resultados

- Pruebas: las 7 nuevas pasan, y también las de la cáscara.
- `tsc` de `apps/web` y la revisión de límites y tamaños pasan sin errores. La línea base no cambió.
- Suite rápida: 3623 pruebas pasan y ninguna falla. `--check` pasa.
- No hubo pruebas de navegador, porque ninguna pantalla usa todavía estos componentes.

### Límites

- **Nada en pantalla todavía:** el corte 8 deja los componentes listos, sin uso en ninguna pantalla. En el corte 9, Foxy los adopta y se suman:
  - la evidencia en el navegador: el foco, las dos capas abiertas y el ancho en celular;
  - la actualización de la especificación;
  - la conexión de las fuentes del redactor, con FX-4;
  - el guardado en el aula, con FX-6.
- **Datos ya armados:** el Historial recibe los datos listos para mostrar: contexto, tipo, estado y aulas. Armarlos desde las lecturas actuales de Conversaciones y Creaciones es trabajo de cada pantalla.

## Cierre del corte 8

- Partes y pull requests, ninguno integrado:
  - 8a (#96), con CI en verde;
  - 8b (#97);
  - 8c (este).
- No se tocaron contratos, migraciones ni pantallas existentes.
- **Primer paso pendiente:** el corte 9 (Foxy con el diseño nuevo), que necesita su propia autorización.
