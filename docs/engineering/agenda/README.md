# Agenda personal y contexto académico

## Selección y navegación

Mes, Semana y Día conservan la fecha seleccionada. Sin una vista explícita en la URL, Agenda abre en Mes tanto en escritorio como en móvil. Desde el corte 12 del rediseño la pantalla usa el menú nuevo (`ArmazonRediseno`) y el calendario de `features/agenda/rediseno/`. Mes muestra hasta dos eventos por día y «y N más»; debajo de 700 px los eventos pasan a puntos. Elegir un día abre el diálogo «día completo» con todos sus eventos y plazos y el botón «Crear evento este día», que usa esa fecha. Semana muestra siete columnas y Día una fila «Todo el día» más una fila por hora. Al costado del calendario (debajo de 1100 px) están «Hoy» y «Lo que viene»: una segunda lectura de `GET /agenda` sobre los 31 días desde hoy, no `GET /agenda/upcoming`. Cada ficha identifica horario, tipo, título y color; los colores siguen la paleta del rediseño (Clase azul, Reunión violeta, Tarea verde, Evaluación rojo, Estudio rosa, Recordatorio ámbar, Otro gris y cierres de actividad naranja). Los eventos privados abren su detalle; los plazos académicos conservan su destino autorizado. Desde la parte 12a.2, el detalle (`DetalleEvento`) y el editor (`EditorEvento`, con `CamposEvento`) también son del rediseño, en diálogos nuevos. Notificaciones los abre en una capa `.fmr` sobre `document.body`, para que las hojas de su pantalla anterior no les lleguen. La agenda anterior se retiró: el calendario, el detalle, el formulario, sus hojas y el banner con sus escenas. La lógica se conserva: `useAgenda`, `useAgendaView`, `useAgendaResult` y `useAgendaEventTarget` en `calendar/`, y `useEventEditor` con el borrador, la validación y las zonas en `event-editor/`. Un acceso revocado que llega después de cambiar de período vuelve a leer el período que se ve, no el de cuando se pidió.

El editor reúne datos, color y anticipación del aviso con etiquetas explícitas. Los colores se eligen con muestras con nombre: «Automático» muestra el color del tipo, y el dorado sólo aparece si el evento ya lo tiene. Un error lleva el foco al primer campo que lo tiene cuando el editor deja de guardar. Los avisos de solapamiento informan sin imponer una prohibición nueva; errores se muestran en rojo y confirmaciones en verde. Se mantienen repetición, zona horaria, día completo y límites de ocurrencias. La interfaz y evidencia del candidato se describen en la [guía de diseño](../../design/README.md) y el [registro de implementación](../../work-log/2026-11-15-agenda-notifications-product-parity.md). Los ensayos del 12 de noviembre corresponden al diseño anterior.

Agenda es global y privada por cuenta. Muestra mes, semana o día y los eventos del período visible. El bloque «Después de este día» ya no se muestra en Agenda; Inicio conserva su agenda del día y sus propios accesos. Puede incluir plazos académicos autorizados; un evento personal no publica una actividad ni modifica una nota.

Desde la parte 12b (AG-1) hay siete tipos: `CLASS` (Clase), `MEETING` (Reunión), `ACTIVITY` (Tarea), `EVALUATION` (Evaluación), `STUDY` (Estudio), `REMINDER` (Recordatorio) y `OTHER` (Otro). La migración `202612100001_agenda_event_types` sólo amplía el CHECK de `agenda_events.category` (agregado `NOT VALID` y validado después); no reescribe filas. `ACTIVITY` conserva su valor y se presenta como «Tarea», así ningún evento guardado cambia ni un cliente anterior deja de leerlo. Los repasos de Mi estudio se crean como `STUDY`. Los guardados antes como `EVALUATION` se muestran como Estudio en Agenda, en el detalle y en Inicio, porque `reviewSession` los identifica; al volver a sincronizarlos desde la carpeta pasan a `STUDY`, como cualquier cambio de la propuesta. Un evento nuevo empieza como Reunión para el docente y como Estudio para el estudiante, en «Automático»: toma el color de su tipo, no el verde fijo de antes. La leyenda muestra los siete tipos y el cierre; al estudiante no le muestra Clase salvo que tenga alguna en el período.

Crear evento reúne título, tipo, fecha, todo el día u horas de inicio/fin, repetición, color y notas. El detalle identifica el evento como personal y permite editar o solicitar eliminación. Cancelar un editor con cambios abre una confirmación; seguir editando conserva valores y foco. Eliminar exige confirmar después de elegir alcance, si corresponde. Las series admiten repetición diaria/semanal/mensual, límite temporal y como máximo 53 ocurrencias.

Editar una serie advierte su alcance, incluidas fechas pasadas. Eliminar una ocurrencia de serie ofrece Solo este evento o Toda la serie; no documentar la versión anterior de eliminación exclusivamente completa. Las excepciones se conservan en el modelo. Los calendarios usan fechas y zona declaradas. Una hora inexistente por DST se rechaza. Una hora individual ambigua requiere un offset explícito válido. En una serie se valida cada ocurrencia: una hora futura inexistente o ambigua rechaza toda la serie; el offset explícito sólo desambigua la primera ocurrencia, no las futuras.

La repetición mensual conserva el día original y omite meses sin ese día. No afirmar esa variante como ensayada en el recorrido actual: la [matriz](../../verification/flows.md) distingue implementación y prueba.

Fuentes: [Agenda](../../../apps/web/src/features/agenda/rediseno/AgendaRediseno.tsx), [detalle](../../../apps/web/src/features/agenda/rediseno/DetalleEvento.tsx), [editor](../../../apps/web/src/features/agenda/rediseno/EditorEvento.tsx), [servicio](../../../apps/api/src/modules/agenda/), [modelo](../data-model.md). Se comprobó crear, consultar, editar a serie semanal y eliminar la serie, con aislamiento entre cuentas.

## Organización por responsabilidades

Reglas y contratos neutrales: `src/core/domain/agenda`. Backend: `apps/api/src/modules/agenda/{application,infrastructure,presentation}`, entrada pública `public.ts`; composición de identidad/proyección académica y montaje HTTP en `bootstrap/agenda-composition.ts` y `bootstrap/agenda-transport.ts`. La fábrica académica recibe el mismo tx/actor y no abre una segunda transacción.

Frontend: `apps/web/src/features/agenda/{rediseno,calendar,event-editor,model,api}` (pantalla y diálogos del rediseño, estado del calendario, lógica del editor, modelo y cliente), entrada pública `index.ts`, pantalla en `screens` y adaptadores de sesión/proxy en `application`. Las rutas anteriores de Agenda están retiradas. El [registro del piloto](../../work-log/2026-11-10-root-agenda-pilot.md) conserva evidencia de ese corte; la aceptación actual se consulta en el [tablero](../../../odd/tasks/architecture-migration.md).

## Verificación conjunta del contrato cliente/servidor

`tests/agenda-client-http.test.mjs` conecta `createWebAgendaClient` con `installAgendaTransport` y `AgendaService` sobre HTTP de loopback. Reutiliza los helpers productivos de solicitud, error y CSRF, el transporte de identidad para obtener CSRF y los validadores del servicio. Sólo identidad, persistencia/UoW y proyección académica son puertos sintéticos en memoria; no se replica la serialización ni la validación productiva.

| Contrato conectado | Evidencia |
|---|---|
| Payload y CRUD | Día completo/serie semanal → horario con zona/sin repetición; categorías, texto plano, título normalizado y color explícito/omitido. PUT nuevo 201, reintento idéntico 200, GET/PATCH/listado 200 y DELETE 204 vacío convertido en `undefined` por el cliente. |
| Revisión y rechazos | Revisiones string 0→1; PUT incompatible y PATCH/DELETE obsoletos devuelven 409/CONFLICT. Revisiones coercibles/negativas/fraccionarias y payload inválido devuelven 400/INVALID_INPUT. |
| Autorización | 401/AUTH_REQUIRED; 403/EMAIL_VERIFICATION_REQUIRED, FORBIDDEN, ORIGIN_NOT_ALLOWED y CSRF_INVALID. IDs ajenos/inexistentes no se distinguen. Tras cada rechazo de evento se releen payload, revisión y colección del dueño; no hay reintento implícito. |
| Contexto académico | Envelope de próximos plazos y apertura autorizada; revocar el destino devuelve 403/FORBIDDEN. La proyección académica es sintética, no una prueba SQL de obligaciones. |

Ejecutar desde la raíz, sin DB ni APIs externas:

```bash
node --test tests/agenda-client.test.mjs tests/agenda-http.test.mjs tests/agenda-contracts.test.mjs tests/agenda-client-http.test.mjs
```

Son pruebas de caracterización: no requieren un fallo previo del producto. Complementan las pruebas individuales del cliente, transporte y dominio; no acreditan el proxy Next, montaje Nest, sesiones persistidas, transacciones SQL, excepciones por ocurrencia, paginación ni todas las variantes de calendario. Resultado y fallos de la auditoría S4: [registro propio](../../work-log/2026-11-13-agenda-contract-audit.md).

## Avisos personales y accesos directos

El editor permite configurar Sin aviso, Al momento, 5, 15 o 30 minutos antes, 1 hora antes o 1 día antes. Un aviso hace visible la ocurrencia en Notificaciones cuando llega su fecha, sin correo ni servicio externo. En eventos con hora el cálculo parte del inicio en la zona del evento. En eventos de día completo, parte de la medianoche en la zona guardada con el aviso. Si el día comienza con un salto de reloj, se usa el primer instante válido. Un día de anticipación equivale a 24 horas.

Cada ocurrencia tiene su propio aviso. Una edición usa el horario y la anticipación efectivos, y conserva la lectura si conserva la identidad de la ocurrencia. Las excepciones aplican a una sola fecha de la serie. Quitar un aviso, cancelar una ocurrencia o eliminar el evento lo retira de la bandeja. Una configuración ya vencida al crear un evento futuro queda visible en cuanto se guarda. Los eventos anteriores a la incorporación de avisos siguen sin aviso.

Inicio puede abrir el día seleccionado con `/agenda?date=AAAA-MM-DD&view=day` y el formulario con `/agenda?create=1` o con `date` adicional. Los avisos usan el ID de evento y la fecha estable de la ocurrencia. Un evento de repaso vigente ofrece acceso a la carpeta y al examen de origen. [Reglas del dominio](../../../src/core/domain/agenda/reminders.ts) · [Pruebas PostgreSQL](../../../tests/agenda-notification-parity-database.test.mjs).


La caracterización de esta distribución está en `apps/api/src/modules/agenda/academic-projection/application/academic-agenda-service.test.mjs`: misma transacción y actor, tres autenticaciones alrededor del bloqueo/operación, límites previos al UoW y revocación de destinos. Usa SQL sintético; la persistencia real se comprueba en las suites PostgreSQL de Agenda.
