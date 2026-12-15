# Contrato vigente de corrección asistida por IA

Esta ruta es un contrato actual consumido como marcador de cobertura por CI, no un registro histórico de issue. Su presencia conserva la exigencia de las pruebas finales de integración del workflow; no retirarla ni renombrarla sin adaptar y verificar ese contrato explícitamente. El corte 14 del rediseño la reescribió por decisión del usuario del 2026-12-10 (AU-1, AT-16 y D-C1 del [mapa](../../docs/verification/rediseno-migracion-mapa.md)).

## Capacidad y autorización

La corrección con IA es sólo a pedido. Confirmar una entrega ya no encola nada, en ninguna aula, y no hay interruptor por aula. En la corrección privada de una entrega de TP, cuestionario o evaluación, el docente pide «Corregir con Foxy» con `POST /classrooms/{aula}/attempts/{intento}/grading-ai` y el cuerpo `{requestId, revision}`. Consigna, puntajes y rúbrica opcional delimitan el análisis. Se minimizan datos personales, pero texto/archivos autorizados pueden contener identificadores: no afirmar anonimización completa.

Cada pedido descuenta del saldo mensual de IA del docente. Sin saldo, el pedido no crea trabajo y responde `FAILED` con `AI_MONTHLY_BUDGET_EXCEEDED` y `quota` con el saldo que queda y la fecha de renovación (P3 de la auditoría del 2026-12-13). Hay una propuesta vigente por entrega a la vez: mientras una está en cola, en curso o lista, pedir devuelve esa misma. Se puede volver a pedir después de usarla, descartarla o si falló. El mismo `requestId` devuelve el mismo trabajo y no descuenta otra vez. No se puede pedir con la entrega publicada, en una actividad sin nota, con otra revisión del aula ni con la IA global apagada.

Las propuestas automáticas creadas antes del corte se siguen mostrando y se pueden usar o descartar como hasta ahora.

La sugerencia propone nota y devolución. En una actividad «con rúbrica», el pedido congela los criterios de la rúbrica, el proveedor los recibe con su nombre, lo que se espera ver y su peso, y la propuesta (`grading-proposal-v2`) trae un nivel por criterio: Logrado, En proceso o Inicial. Usarla guarda esos niveles en la corrección privada como 10, 6,5 y 3. Si la rúbrica cambió desde el pedido, usarla es un conflicto. Las propuestas anteriores (`grading-proposal-v1`) siguen valiendo sin niveles. Preguntas objetivas conservan cálculo determinista.

En la web (14c), la mesa de corrección muestra la tarjeta «Corregir con Foxy» sólo cuando el servicio está disponible, la actividad lleva nota y la corrección no está publicada. La tarjeta explica que nada se publica y, mientras Foxy corrige, lo avisa y vuelve a consultar sola. Con la propuesta lista muestra la nota, un nivel por criterio y la devolución. «Usar la propuesta» la guarda como corrección privada, que el docente revisa y cambia antes de publicar; si hay cambios sin guardar, pide confirmar el reemplazo. Publicar sigue siendo explícito e independiente. «Descartar» se confirma, no modifica la corrección actual y no tiene «Deshacer», porque no hay operación inversa. Una falla o la falta de saldo se muestran con su motivo y la corrección manual sigue disponible. Ajustes del aula ya no muestra el interruptor y la web deja de enviar `aiGradingEnabled`; la API conserva el campo.

## Invariantes verificables

- Alumno no accede a sugerencia ni corrección privada.
- Permisos, pertenencia, versión, cuotas y propiedad de job se revalidan en servidor.
- Confirmar una entrega no crea trabajos de corrección con IA.
- Un pedido repetido no duplica el trabajo ni el descuento; dos pedidos a la vez sobre la misma entrega se ordenan con el bloqueo de la entrega.
- Trabajo repetido no duplica propuesta/publicación; resultado incierto no habilita reenviar silenciosamente.
- Una propuesta queda vigente mientras el aula no cambie de época de corrección ni se archive.
- Con rúbrica, una propuesta sin un nivel por criterio, con niveles repetidos o con un nivel desconocido se rechaza.
- Una falla de proveedor/archivo mantiene corrección manual.
- Aplicar no publica ni notifica resultado al estudiante.
- La tarjeta no se ofrece sin servicio, en una actividad sin nota ni con la corrección publicada.
- Publicar usa la corrección guardada por el docente y la operación académica habitual.

[Guía actual](../../docs/engineering/ai/grading-assistance.md), [motor de calificación](../../docs/engineering/grading/README.md), [matriz vigente](../../docs/verification/flows.md), [tablero del corte 14](rediseno-correccion-ia.md). En el ensayo actual no se generó una nueva propuesta IA con un proveedor real; no se hereda aceptación real de documentos retirados.
