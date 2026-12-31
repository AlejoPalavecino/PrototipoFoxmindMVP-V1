import { studyFolderSettings } from '../folders/study-folder-persistence.ts';
import { useEffect, useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { learningCover } from '../../../../../shared-ui/covers';
import { Nota, Segmentado, TarjetasOpcion } from '../../../../../shared-ui/rediseno/index.ts';
import { listaTexto } from '../tools/study-ventanas.ts';
import type { StudyCollection, StudyDetail } from '../model/study-contracts.ts';

export function StudyContext({
  detail,
  catalog,
  busy,
  onReload,
  onClose,
  onLibrary,
  onSaveAvailability,
  onWorkingChange,
}: {
  detail: StudyDetail;
  catalog: StudyCollection;
  busy: boolean;
  onReload: () => Promise<void>;
  onClose: () => void;
  onLibrary: () => void;
  onSaveAvailability?: (ready: boolean) => void;
  onWorkingChange?: (working: boolean) => void;
}) {
  const { folder } = detail;
  const [mode, setMode] = useState(folder.linkedClassroomId ? 'classroom' : 'general'),
    [link, setLink] = useState(folder.linkedClassroomId ?? '');
  const [section, setSection] = useState('plan'),
    [saving, setSaving] = useState(false),
    [error, setError] = useState('');
  const room = catalog.classrooms.find(item => item.id === link),
    unchanged = (mode === 'classroom' ? link : null) === folder.linkedClassroomId;
  const sources = detail.sources.filter(source => source.available && (unchanged || source.origin === 'OWN'));
  const creations = [...detail.creations, ...detail.practices];
  const groups = [
    {
      key: 'plan',
      title: 'Temas',
      count: folder.units.flatMap(unit => unit.topics).length,
    },
    { key: 'materials', title: 'Materiales', count: sources.length },
    { key: 'creations', title: 'Creaciones', count: creations.length },
  ] as const;
  const roomId = room?.id;
  useEffect(
    () => onSaveAvailability?.(!busy && !saving && folder.status === 'ACTIVE' && (mode !== 'classroom' || !!roomId)),
    [busy, saving, folder.status, mode, roomId, onSaveAvailability],
  );
  useEffect(() => onWorkingChange?.(saving), [saving, onWorkingChange]);
  async function save() {
    if (saving || busy) return;
    if (mode === 'classroom' && !room) {
      setError('Elegí un aula disponible para continuar.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await studyFolderSettings.save(folder.id, {
        revision: folder.revision,
        linkedClassroomId: mode === 'classroom' ? link : null,
      });
      await onReload();
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No pudimos guardar el vínculo. Tus materiales se conservan.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <form
      id="study-context-form"
      className="fmr-estudio-form"
      onSubmit={event => {
        event.preventDefault();
        void save();
      }}
    >
      <TarjetasOpcion name="estudio-contexto" label="Tipo de contexto" value={mode} onChange={valor => { if (busy || saving) return; setMode(valor); if (valor === 'general') setLink(''); }}
        options={[
          { value: 'general', titulo: 'Sin aula vinculada', desc: 'Tu biblioteca privada como referencia.', icono: 'folder' },
          { value: 'classroom', titulo: 'Vincular a un aula', desc: 'Plan y materiales actualizados.', icono: 'book' },
        ]} />
      {mode === 'classroom' && (catalog.classrooms.length
        ? <div className="fmr-estudio-ctx-aulas" role="group" aria-label="Elegir aula">
          {catalog.classrooms.map(item => (
            <button type="button" key={item.id} disabled={busy || saving} aria-pressed={link === item.id} onClick={() => setLink(item.id)}>
              <img src={learningCover(item.bannerKey)} alt="" width="52" height="52" />
              <span><strong>{item.name}</strong><small>{[item.academicYear, item.archived && 'archivada'].filter(Boolean).join(', ')}</small></span>
              {link === item.id && <FoxmindIcon name="check" />}
            </button>
          ))}
        </div>
        : <p className="fmr-ayuda">No tenés aulas disponibles. Podés seguir con tus materiales propios.</p>)}
      {mode === 'classroom' && !room ? (
        catalog.classrooms.length > 0 && <p className="fmr-ayuda">Elegí un aula para consultar lo que se incluye.</p>
      ) : (
        <section className="fmr-estudio-ctx-incluye" aria-label="Lo que se incluye">
          <p><strong>{room ? `Incluye el contexto vigente de ${room.name}.` : 'Tus temas, materiales y creaciones personales.'}</strong></p>
          {!unchanged && room && <p className="fmr-ayuda">Al guardar se consultarán los materiales disponibles del aula elegida.</p>}
          <Segmentado etiqueta="Información incluida" clase="fmr-estudio-seg" valor={section} onElegir={setSection}
            opciones={groups.map(group => ({ valor: group.key as string, contenido: `${group.title} (${group.count})` }))} />
          <ul>
            {section === 'plan'
              ? folder.units.map(unit => <li key={unit.id}><b>{unit.title}</b><span>{listaTexto(unit.topics.map(topic => topic.title))}</span></li>)
              : section === 'materials'
                ? sources.map(source => <li key={source.id}><b>{source.title}</b><span>
                  {source.origin === 'OWN' ? 'Propio' : (catalog.classrooms.find(item => item.id === folder.linkedClassroomId)?.name ?? 'Aula vinculada')}</span></li>)
                : creations.map(item => <li key={item.id}><b>{item.title}</b><span>Creación propia</span></li>)}
          </ul>
          <p className="fmr-ayuda">
            {room ? 'El contenido del aula se consulta actualizado, sin volver a subirlo.' : 'Los materiales propios se incluyen en tus próximas consultas.'}
          </p>
        </section>
      )}
      <p className="fmr-ayuda">El vínculo se aplica a esta carpeta. Cambiarlo o quitarlo conserva tus archivos y conversaciones.</p>
      {error && <Nota tono="error">{error}</Nota>}
    </form>
  );
}
