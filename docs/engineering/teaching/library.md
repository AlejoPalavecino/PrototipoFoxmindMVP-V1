# Biblioteca: archivos, texto y revisiones

«Subir material» es un solo diálogo ([`MaterialPublishing`](../../../apps/web/src/features/materials/publishing/MaterialPublishing.tsx)): el docente elige «Un archivo» o «Un apunte escrito» y completa los datos debajo ([`MaterialForm`](../../../apps/web/src/features/materials/publishing/MaterialForm.tsx)). El archivo se sube y se revisa al elegirlo, y «Publicar material» se habilita recién cuando está aprobado. Los datos son título, unidad, tema, descripción y actividades vinculadas; sólo el título es obligatorio.

Publicar contenido escrito genera DOCX y lo procesa por el pipeline privado de validación/escaneo antes de crear el material. FILE y TEXT comparten organización académica y lectura, pero no la misma operación de revisión.

Seleccionar un archivo no lo publica. La UI distingue carga, validación y publicación, con errores recuperables. Filtros y contexto del tema se conservan al abrir o cerrar el lector. Ambos roles comparten la lectura; sólo el docente puede abrir el flujo de carga. Escribir, editar y eliminar no son acciones visibles en el interior del aula de UI Lab; los recursos existentes y las operaciones de backend se conservan.

El flujo de carga y el lector también se abren encima del Plan. La carga conserva el tema elegido; al descartar o publicar se vuelve al mismo lugar. La publicación actualiza las asociaciones del Plan.

La validación real admite PDF, DOC, DOCX, PPT y PPTX hasta 20 MB e imágenes JPG/PNG, XLSX y ZIP según la política del servicio. La maqueta simula adicionalmente XLS, OpenDocument, TXT, CSV y WebP: estos formatos no están habilitados por el escáner y la restricción de archivos del producto.

## Cambiar o eliminar

FILE conserva bytes inmutables; sus metadatos admitidos pueden editarse. Para TEXT, cambiar título o cuerpo crea una revisión con material/archivo nuevos. Cambiar organización/uso no exige reemplazar contenido. La versión reemplazada se oculta de la colección corriente; vínculos ya guardados conservan identidad. Revisar no libera cuotas ni sobrescribe bytes históricos.

La operación de eliminación exige confirmación y que el material no esté vinculado a actividades ni comparta archivo. El cupo se libera una vez confirmado el borrado de bytes.

## Contrato de organización

`publish`, `edit` y `organize` admiten `description` de hasta 2000 caracteres y `activityIds` con IDs únicos del aula. Omitir esos campos conserva valores previos al editar. `description: null` elimina la descripción y `activityIds: []` solicita retirar vínculos. Sólo se agregan o quitan vínculos en actividades elegibles sin participaciones. Las asociaciones y los metadatos se confirman juntos bajo la revisión del aula. El listado estudiantil muestra únicamente vínculos a actividades publicadas.

Los archivos legados muestran la descripción guardada originalmente en el cuerpo. Omitir la descripción conserva el texto completo, incluso cuando supera los 2000 caracteres. Para reemplazarlo, usá hasta 2000 caracteres. Vaciar ese campo elimina la descripción. En materiales escritos, descripción y cuerpo conservan sus funciones independientes.

## Temas relacionados (AU-5)

Además de su tema de origen (`topicId`), un material puede relacionarse con otros temas del plan, de cualquier unidad del aula. La operación es `relate` en `POST /:id/library`, con `{id, topicIds}`:

- sólo la usa el docente del aula, con un aula activa y la revisión vigente; avanza la revisión;
- deja relacionados exactamente esos temas: hasta 50, sin repetidos, sin el tema de origen y todos del aula (si no, `INVALID_INPUT` o `FORBIDDEN`); `topicIds: []` los quita todos;
- un material borrado o ya reemplazado por una revisión responde `CONFLICT`.

El listado devuelve `relatedTopicIds` en el orden del plan, para ambos roles. Si `organize` o `edit` cambian el tema de origen a uno relacionado, ése deja de figurar como relacionado. Una revisión de un apunte conserva los temas relacionados. Borrar el material los quita.

Los guarda la tabla `material_topics` (migración `202612090001_material_topics`, aditiva). Sus claves compuestas impiden relacionar un material con un tema de otra aula aunque se escriba directo en la base. Las actividades ya admiten varios temas con la acción `metadata`; no usan esta tabla.

### Desde un tema del plan

El plan relaciona con un tema lo que ya existe en el aula, materiales y actividades de cualquier unidad (parte 5d.3). Son dos operaciones, cada una atómica y con la revisión vigente del aula, sólo para el docente de un aula activa:

- `relateTopic` en `POST /:id/library`, con `{topicId, materialIds}`: deja relacionados con el tema exactamente esos materiales (hasta 200, sin repetidos). No cambia los otros temas relacionados de cada material. Un material de otra aula o desconocido responde `FORBIDDEN`; uno que nace en ese tema, `INVALID_INPUT`; uno borrado o reemplazado, `CONFLICT`.
- `relateTopic` en `POST /:id/activities`, con `{topicId, activityIds}` (hasta 100): a cada actividad pedida le suma el tema al final de sus temas; a las que lo tenían y no se piden, se lo quita. El primer tema de una actividad es donde nace: pedir una actividad que nace en ese tema es `INVALID_INPUT`, y no pedirla no se lo quita. Una actividad sin temas pasa a nacer en él. Usa `activity_topics`, que ya admite temas de varias unidades.

## Leer

Ambos roles autorizados pueden buscar y abrir un recurso. El panel del lector muestra el PDF o la imagen, su ficha y las asociaciones autorizadas; las acciones («Descargar», «Ver completo» y, para el docente, «Retirar») están en el pie. Un formato sin vista previa se lee después de descargarlo. Puede abrirse desde Biblioteca o desde Plan.

Fuentes: [UI](../../../apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx), [lector](../../../apps/web/src/features/materials/reader/LectorMaterial.tsx), [servicio](../../../apps/api/src/bootstrap/academic-materials-composition.ts). En el [ensayo actual](../../verification/flows.md) se verificaron TEXT, revisión con otra identidad de archivo, eliminación y lectura estudiantil; los formatos no ensayados no se dan por verificados.
