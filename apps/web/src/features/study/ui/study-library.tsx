import type { StudyRun } from '../model/study-commands.ts';
import { useState, type ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton, Dialogo, EstadoVacio, Nota, Segmentado, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyCollection, StudyDetail, StudySource, StudyTopic } from '../model/study-contracts.ts';
import { canManageStudyMaterial } from '../model/study-discovery';
import { StudyUpload } from './study-upload';
import { StudyDocxPreview } from './study-docx-preview';
import { StudyConfirmation } from './study-confirmation';
import { StudyMaterialEditor } from './study-material-editor';

export function StudyLibrary({
  detail,
  catalog,
  busy,
  run,
  onContext,
  onStudyTopic,
  onClose,
  attachments,
}: {
  detail: StudyDetail;
  catalog: StudyCollection;
  busy: boolean;
  run: StudyRun;
  onContext: () => void;
  onStudyTopic: (topic: StudyTopic) => void;
  onClose: () => void;
  attachments?: ReactNode;
}) {
  const [tab, setTab] = useState('materials'),
    [query, setQuery] = useState(''),
    [origin, setOrigin] = useState('');
  const [upload, setUpload] = useState(false),
    [working, setWorking] = useState(false),
    [error, setError] = useState('');
  const [pending, setPending] = useState<{ fileId: string; title: string }>(),
    [reading, setReading] = useState<StudySource>(),
    [removing, setRemoving] = useState<StudySource>();
  const [editId, setEditId] = useState<string>();
  const { folder } = detail,
    room = catalog.classrooms.find(item => item.id === folder.linkedClassroomId),
    writable = folder.status === 'ACTIVE' && !busy && !working;
  const editing = folder.materials?.find(material => material.id === editId);
  const materials = detail.sources.filter(source => source.kind !== 'PLAN');
  const plan = detail.sources.find(
    source => source.kind === 'PLAN' && source.fileId === folder.planFileId && source.available,
  );
  const matches = materials.filter(
    source =>
      (!origin || source.origin === origin) &&
      source.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const href = (source: StudySource) =>
    source.origin === 'OWN'
      ? `/api/v1/study-folders/${folder.id}/uploads/${source.fileId}/file`
      : `/api/v1/files/${source.fileId}/content`;
  async function add(material: { fileId: string; title: string }) {
    setPending(material);
    setWorking(true);
    setError('');
    try {
      await run('ADD_MATERIAL', material);
      setPending(undefined);
      setUpload(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'El archivo está listo. Volvé a intentar agregarlo.');
    } finally {
      setWorking(false);
    }
  }
  return (
    <div className="fmr-estudio-biblio">
      <div className="fmr-estudio-biblio-aula">
        <span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name={room ? 'layers' : 'lock'} /></span>
        <p><b>{room?.name ?? 'Tu biblioteca privada'}</b><small>{room ? 'Materiales del aula + tus archivos' : 'Archivos de esta carpeta'}</small></p>
        <Boton tamano="ch" onClick={onContext}>{room ? 'Cambiar' : 'Vincular aula'}</Boton>
      </div>
      <Segmentado como="nav" etiqueta="Contenido de la biblioteca" clase="fmr-estudio-seg" valor={tab} onElegir={setTab}
        opciones={[{ valor: 'materials', contenido: `Materiales · ${materials.length}` }, { valor: 'plan', contenido: 'Plan de estudio' }]} />
      {error && !upload && <Nota tono="error">{error}</Nota>}
      {tab === 'materials' ? (
        <>
          <div className="fmr-estudio-biblio-barra">
            <label className="fmr-coleccion-buscar">
              <span className="fmr-solo-lector">Buscar material</span>
              <FoxmindIcon name="search" />
              <input type="search" className="fmr-entrada" placeholder="Buscar en tus materiales" value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <Boton variante="primario" disabled={!writable} onClick={() => setUpload(true)}><FoxmindIcon name="plus" />Agregar material</Boton>
          </div>
          <Segmentado etiqueta="Filtrar materiales" clase="fmr-estudio-seg" valor={origin} onElegir={setOrigin}
            opciones={[{ valor: '', contenido: 'Todos' }, { valor: 'CLASSROOM', contenido: 'Del aula' }, { valor: 'OWN', contenido: 'Mis materiales' }]} />
          <ul className="fmr-estudio-biblio-lista">
            {matches.map(source => (
              <li key={source.id} className="fmr-hist-fila" data-origin={source.origin.toLowerCase()}>
                <button type="button" className="fmr-renglon" disabled={!source.available} onClick={() => setReading(source)}>
                  <span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name="file-text" /></span>
                  <span className="fmr-renglon-t">
                    <strong>{source.title}</strong>
                    <small>{[source.extension?.toUpperCase() ?? 'Archivo', source.origin === 'OWN' ? 'Propio · Esta carpeta' : `Del aula · ${room?.name ?? 'Aula vinculada'}`].join(' · ')}</small>
                  </span>
                  <span className="fmr-etq" data-tipo={!source.available ? 'ahora' : source.readable === false ? undefined : 'dado'}>
                    {!source.available ? 'Sin acceso' : source.readable === false ? 'Guardado · sin lectura IA' : 'En contexto'}
                  </span>
                </button>
                {canManageStudyMaterial(folder, source) && (
                  <>
                    <button type="button" className="fmr-icono" disabled={!writable} aria-label={`Editar ${source.title}`} title="Editar material"
                      onClick={() => setEditId(source.id)}><FoxmindIcon name="edit" /></button>
                    <button type="button" className="fmr-icono" disabled={!writable} aria-label={`Quitar ${source.title}`} title="Quitar material"
                      onClick={() => setRemoving(source)}><FoxmindIcon name="trash" /></button>
                  </>
                )}
              </li>
            ))}
          </ul>
          {!matches.length && (
            <EstadoVacio foxy={materials.length ? 'pensando' : 'libros'} titulo={materials.length ? 'No encontramos ese material' : 'Tus ideas también tienen fuentes'}>
              {materials.length ? 'Probá otro nombre o cambiá el filtro.' : 'Agregá un PDF, Word o PowerPoint. Foxy lo tendrá como referencia en tus próximas consultas.'}
            </EstadoVacio>
          )}
          <p className="fmr-ayuda">
            {room ? 'Los materiales del aula se consultan actualizados. Tus archivos propios no se comparten.'
              : 'Los archivos propios se incluyen sin necesidad de volver a adjuntarlos.'}
          </p>
          {attachments}
        </>
      ) : (
        <div className="fmr-estudio-biblio">
          {plan && (
            <div className="fmr-estudio-biblio-aula">
              <span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name="file" /></span>
              <p><b>Documento original del plan</b></p>
              {['pdf', 'docx'].includes(plan.extension ?? '') && <Boton tamano="ch" onClick={() => setReading(plan)}>Abrir plan</Boton>}
              <a className={claseBoton({ tamano: 'ch' })} href={href(plan) + '?mode=download'}>Descargar plan</a>
            </div>
          )}
          {folder.units.map((unit, index) => (
            <section key={unit.id} aria-label={unit.title}>
              <div className="fmr-estudio-u-cab"><b aria-hidden="true">{index + 1}</b><div><h3>{unit.title}</h3></div></div>
              <ul className="fmr-estudio-biblio-lista">
                {unit.topics.map(topic => (
                  <li key={topic.id}><button type="button" className="fmr-renglon" disabled={!writable} onClick={() => onStudyTopic(topic)}>
                    <span className="fmr-renglon-t"><strong>{topic.title}</strong></span>
                    <span className="fmr-estudio-biblio-ir">Estudiar<FoxmindIcon name="chevron-right" /></span>
                  </button></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {upload && (
        <Dialogo
          titulo="Agregar material"
          onClose={() => {
            if (!working) setUpload(false);
          }}
        >
          <p>El archivo queda en tu carpeta privada.</p>
          {pending ? (
            <>
              {error && <Nota tono="error">{error}</Nota>}
              <Boton variante="primario" ocupado={working} onClick={() => void add(pending)}>
                {working ? 'Agregando el material…' : 'Reintentar agregar material'}
              </Boton>
            </>
          ) : (
            <StudyUpload
              purpose="material"
              ensureFolder={async () => folder}
              onBusyChange={setWorking}
              onReady={(fileId, title) => void add({ fileId, title })}
            />
          )}
        </Dialogo>
      )}
      {reading &&
        (reading.extension === 'docx' ? (
          <StudyDocxPreview
            folderId={folder.id}
            sourceId={reading.id}
            title={reading.title}
            downloadHref={href(reading) + '?mode=download'}
            onClose={() => setReading(undefined)}
          />
        ) : (
          <Dialogo titulo={reading.title} ancho onClose={() => setReading(undefined)}
            sub={reading.origin === 'OWN' ? 'Material privado · Esta carpeta' : `Del aula · ${room?.name ?? 'Aula vinculada'}`}
            pie={<>
              <Boton onClick={() => setReading(undefined)}><FoxmindIcon name="arrow-left" />Volver a la biblioteca</Boton>
              <a className={claseBoton()} href={href(reading) + '?mode=download'}><FoxmindIcon name="download" />Descargar</a>
            </>}>
            {reading.extension === 'pdf' || ['png', 'jpg', 'jpeg'].includes(reading.extension ?? '')
              ? <iframe className="fmr-estudio-visor" title={`Vista previa: ${reading.title}`} src={href(reading) + '?mode=preview'} />
              : <p>Podés descargar el original para consultar este formato.</p>}
          </Dialogo>
        ))}
      {removing && (
        <StudyConfirmation
          title="¿Quitamos este material?"
          description={`«${removing.title}» dejará de usarse en las próximas consultas de esta carpeta. Las conversaciones anteriores se conservan.`}
          confirmLabel="Quitar material"
          destructive
          busy={!writable}
          onClose={() => setRemoving(undefined)}
          onConfirm={async () => {
            await run('REMOVE_MATERIAL', { materialId: removing.id });
          }}
        />
      )}
      {editing && (
        <StudyMaterialEditor
          key={editing.id}
          material={editing}
          units={folder.units}
          busy={!writable}
          onClose={() => setEditId(undefined)}
          onSave={async (title, topicIds) => {
            await run('EDIT_MATERIAL', { materialId: editing.id, title, topicIds });
            setEditId(undefined);
          }}
        />
      )}
    </div>
  );
}
