import type { StudyRun } from '../model/study-commands.ts';
import { useState, type ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from './estudio-nota.tsx';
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
    <div className="fmr-estudio-library">
      <div className="fmr-estudio-library-scope">
        <span className={`fmr-estudio-tool-icon ${room ? 'fmr-es-mint' : 'fmr-es-sky'}`}>
          <FoxmindIcon name={room ? 'layers' : 'lock'} />
        </span>
        <div>
          <b>{room?.name ?? 'Tu biblioteca privada'}</b>
          <small>{room ? 'Materiales del aula + tus archivos' : 'Archivos de esta carpeta'}</small>
        </div>
        <button onClick={onContext}>{room ? 'Cambiar' : 'Vincular aula'}</button>
      </div>
      <nav className="fmr-estudio-dialog-tabs" aria-label="Contenido de la biblioteca">
        <button aria-pressed={tab === 'materials'} onClick={() => setTab('materials')}>
          Materiales<span>{materials.length}</span>
        </button>
        <button aria-pressed={tab === 'plan'} onClick={() => setTab('plan')}>
          Plan de estudio
        </button>
      </nav>
      {error && <Notice error>{error}</Notice>}
      {tab === 'materials' ? (
        <>
          <div className="fmr-estudio-library-actions">
            <button className={claseBoton({ variante: 'primario' })} disabled={!writable} onClick={() => setUpload(true)}>
              <FoxmindIcon name="plus" />
              Agregar material
            </button>
            <span>
              <FoxmindIcon name="lock" />
              Sólo en tu carpeta
            </span>
          </div>
          <label className="fmr-estudio-search">
            <FoxmindIcon name="search" />
            <span className="fmr-solo-lector">Buscar material</span>
            <input
              type="search"
              placeholder="Buscar en tus materiales"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </label>
          <div className="fmr-estudio-filter-row" aria-label="Filtrar materiales">
            {[
              ['', 'Todos'],
              ['CLASSROOM', 'Del aula'],
              ['OWN', 'Mis materiales'],
            ].map(([value, label]) => (
              <button key={value} aria-pressed={origin === value} onClick={() => setOrigin(value)}>
                {label}
              </button>
            ))}
          </div>
          <div className="fmr-estudio-library-list">
            {matches.map(source => (
              <article key={source.id} className="fmr-estudio-library-file" data-origin={source.origin.toLowerCase()}>
                <button
                  type="button"
                  className="fmr-estudio-library-file-main"
                  disabled={!source.available}
                  onClick={() => setReading(source)}
                >
                  <span
                    className={`fmr-estudio-document-icon ${source.extension?.startsWith('ppt') ? 'fmr-es-peach' : source.extension?.startsWith('doc') ? 'fmr-es-mint' : 'fmr-es-sky'}`}
                  >
                    <FoxmindIcon name="file" />
                    <small>{source.extension?.toUpperCase() ?? 'Archivo'}</small>
                  </span>
                  <span>
                    <b>{source.title}</b>
                    <small>
                      {source.origin === 'OWN'
                        ? 'Propio · Esta carpeta'
                        : `Del aula · ${room?.name ?? 'Aula vinculada'}`}
                    </small>
                    <span className={`fmr-estudio-source-status${!source.available ? " fmr-es-error" : source.readable === false ? " fmr-es-processing" : ""}`}>
                      <FoxmindIcon name={source.available ? 'check' : 'warning'} />
                      {!source.available
                        ? 'Sin acceso'
                        : source.readable === false
                          ? 'Guardado · sin lectura IA'
                          : 'En contexto'}
                    </span>
                  </span>
                </button>
                {canManageStudyMaterial(folder, source) && (
                  <>
                    <button
                      type="button"
                      className="fmr-estudio-icon"
                      disabled={!writable}
                      aria-label={`Editar ${source.title}`}
                      title="Editar material"
                      onClick={() => setEditId(source.id)}
                    >
                      <FoxmindIcon name="edit" />
                    </button>
                    <button
                      type="button"
                      className="fmr-estudio-icon"
                      disabled={!writable}
                      aria-label={`Quitar ${source.title}`}
                      title="Quitar material"
                      onClick={() => setRemoving(source)}
                    >
                      <FoxmindIcon name="trash" />
                    </button>
                  </>
                )}
              </article>
            ))}
          </div>
          {!matches.length && (
            <div className="fmr-estudio-library-empty">
              <FoxmindIcon name="book" />
              <h3>{materials.length ? 'No encontramos ese material' : 'Tus ideas también tienen fuentes'}</h3>
              <p>
                {materials.length
                  ? 'Probá otro nombre o cambiá el filtro.'
                  : 'Agregá un PDF, Word o PowerPoint. Foxy lo tendrá como referencia en tus próximas consultas.'}
              </p>
            </div>
          )}
          <p className="fmr-estudio-library-footnote">
            <FoxmindIcon name={room ? 'check' : 'lock'} />
            {room
              ? 'Los materiales del aula se consultan actualizados. Tus archivos propios no se comparten.'
              : 'Los archivos propios se incluyen sin necesidad de volver a adjuntarlos.'}
          </p>
          {attachments}
        </>
      ) : (
        <div className="fmr-estudio-folder-plan">
          {plan && (
            <div className="fmr-estudio-plan-file">
              <span>
                <FoxmindIcon name="file" /> Documento original del plan
              </span>
              <div>
                {['pdf', 'docx'].includes(plan.extension ?? '') && (
                  <button type="button" onClick={() => setReading(plan)}>
                    Abrir plan
                  </button>
                )}
                <a href={href(plan) + '?mode=download'}>Descargar plan</a>
              </div>
            </div>
          )}
          {folder.units.map((unit, index) => (
            <section key={unit.id}>
              <h3>
                <span>{index + 1}</span>
                {unit.title}
              </h3>
              {unit.topics.map(topic => (
                <button key={topic.id} disabled={!writable} onClick={() => onStudyTopic(topic)}>
                  <FoxmindIcon name="book" />
                  <span>{topic.title}</span>
                  <b>Estudiar</b>
                  <FoxmindIcon name="chevron-right" />
                </button>
              ))}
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
            <button disabled={working} onClick={() => void add(pending)}>
              Reintentar agregar material
            </button>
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
          <Dialogo titulo={reading.title} ancho onClose={() => setReading(undefined)}>
            <div className="fmr-estudio-reader">
            <p>
              {reading.origin === 'OWN'
                ? 'Material privado · Esta carpeta'
                : `Del aula · ${room?.name ?? 'Aula vinculada'}`}
            </p>
            {reading.extension === 'pdf' || ['png', 'jpg', 'jpeg'].includes(reading.extension ?? '') ? (
              <iframe title={`Vista previa: ${reading.title}`} src={href(reading) + '?mode=preview'} />
            ) : (
              <p>Podés descargar el original para consultar este formato.</p>
            )}
            <footer className="fmr-estudio-dialog-footer">
              <button onClick={() => setReading(undefined)}>
                <FoxmindIcon name="arrow-left" />
                Volver a la biblioteca
              </button>
              <a href={href(reading) + '?mode=download'}>Descargar</a>
            </footer>
            </div>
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
          modal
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
