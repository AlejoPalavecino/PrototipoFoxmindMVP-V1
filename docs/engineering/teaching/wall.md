# Muro y conversaciones

El docente publica avisos; el estudiante puede hacer consultas. Las publicaciones incluyen título/cuerpo y tienen alcance de aula, no son mensajes privados. Ambos roles pueden responder según sus permisos.

Las acciones de autoría/moderación permiten editar o eliminar sólo cuando la regla lo admite. La eliminación conserva las relaciones/historia necesarias; no suponer borrado en cascada de respuestas. En aula archivada se conservan lecturas y desaparecen las acciones de publicación.

Las consultas y respuestas alimentan avisos y el seguimiento docente de Inicio. Abrir una notificación revalida el destino; el identificador recibido en UI no es autoridad de acceso.

El Muro comparte tarjetas, autoría, fecha y respuestas anidadas entre docente y estudiante. Publicar y responder abren diálogos; una publicación exige título y cuerpo. Los estados de carga, vacío y error se distinguen junto al contexto. Si el POST confirma y el refresco falla, se ofrece recuperar la lectura sin repetir la publicación ya guardada.

### Fijar (AU-7)

El docente fija una publicación del muro con la operación `pin` y la suelta con `unpin`, las dos con la revisión vigente del aula. Hay una sola fijada por aula: fijar otra primero desfija la anterior, en la misma transacción. Se puede fijar un aviso o una consulta, pero no una publicación borrada; borrar la fijada la desfija. Un estudiante recibe `FORBIDDEN`. Desfijar una publicación que no está fijada, o cambiar algo en un aula archivada, da `CONFLICT`. Fijar no genera avisos.

La columna `wall_posts.pinned_at` guarda cuándo se fijó (migración `202612090002_wall_pinned_post`, aditiva). El índice único parcial `wall_posts_one_pinned` impide dos fijadas en la misma aula aunque se escriba directo en la base. Cada publicación devuelve `pinnedAt` y `canPin` (docente, aula activa, publicación sin borrar). La primera página del muro trae además `pinned`, la publicación fijada si coincide con el filtro de tipo, que sigue también en su lugar de la lista; las páginas con cursor traen `pinned: null`.

Fuentes: [Wall](../../../apps/web/src/features/communication/ui/Wall.tsx), [servicios académicos](../../../apps/api/src/modules/communication/). [Flujos actuales](../../verification/flows.md): aviso docente, respuesta estudiantil, consulta y respuesta docente.
