import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import type { Topic } from '../../../../../../src/core/contracts/curriculum.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Boton, EstadoCarga, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import type { ResourcePresentation, TipoRelacion } from './recorrido.ts';
import { dado, pesoArchivo } from './recorrido.ts';

export type RecursosTema = { materials: Material[]; activities: ActivitySummary[] } | undefined;

/** Lo que se abre debajo de un tema del recorrido: sus materiales, sus actividades y, para el docente, marcarlo. */
export function TemaRecorrido({ api, topic, recursos, error, onRetry, teacher, writable, busy, creationContext, canPreviewMaterial, activityTypeLabels,
  estudiarHref, onOpenMaterial, onOpenActivity, onAddMaterial, onCreateActivity, onTopicState, onRelate }: ResourcePresentation & {
  api: ClassroomClient; topic: Topic; recursos: RecursosTema; error: string; onRetry: () => void; teacher: boolean; writable: boolean; busy: boolean;
  creationContext: ClassroomCreationContext | null; onOpenMaterial?: (id: string) => void; onOpenActivity: (id: string) => void;
  onAddMaterial?: (context: ClassroomCreationContext) => void; onCreateActivity?: (context: ClassroomCreationContext) => void;
  onTopicState?: (id: string, status: 'PENDING' | 'TAUGHT') => void | Promise<void>;
  /** AU-5 (5d.4): relacionar con el tema materiales o actividades que ya existen. */
  onRelate?: (tipo: TipoRelacion) => void;
  /** Estudiante: la carpeta de Mi estudio de esta aula, o cómo crearla. */
  estudiarHref?: string;
}) {
  const relacionar = writable && topic.id && onRelate ? onRelate : null;
  const subir = writable && creationContext && onAddMaterial ? creationContext : null;
  const crear = writable && creationContext && onCreateActivity ? creationContext : null;
  const recursosTema = error
    ? <Nota como="div" tono="error">{error} <Boton tamano="ch" onClick={onRetry}>Reintentar materiales y actividades</Boton></Nota>
    : !recursos ? <EstadoCarga texto="Cargando materiales y actividades" filas={2} />
      : <div className="fmr-paso-cols">
        <div>
          <h4>Materiales</h4>
          {recursos.materials.length ? <ul>{recursos.materials.map(material => <li key={material.id}>{filaMaterial(api, material, canPreviewMaterial, onOpenMaterial)}</li>)}</ul>
            : <p className="fmr-paso-vacio">{teacher ? 'Todavía no tiene materiales.' : 'Tu docente todavía no sumó materiales.'}</p>}
          <div className="fmr-paso-botones">
            {subir ? <Boton tamano="ch" disabled={busy} aria-label={`Subir archivo para ${topic.name}`} onClick={() => onAddMaterial!(subir)}><FoxmindIcon name="upload" />Subir</Boton> : null}
            {relacionar ? <Boton tamano="ch" disabled={busy} aria-label={`Relacionar un material de la biblioteca con ${topic.name}`} onClick={() => relacionar('materiales')}>
              <FoxmindIcon name="link" />Relacionar</Boton> : null}
          </div>
        </div>
        <div>
          <h4>Actividades</h4>
          {recursos.activities.length ? <ul>{recursos.activities.map(activity => <li key={activity.id}>{filaActividad(activity, activityTypeLabels, onOpenActivity)}</li>)}</ul>
            : <p className="fmr-paso-vacio">{teacher ? 'Todavía no tiene actividades.' : 'No hay actividades por ahora.'}</p>}
          <div className="fmr-paso-botones">
            {crear ? <Boton tamano="ch" disabled={busy} aria-label={`Crear una actividad para ${topic.name}`} onClick={() => onCreateActivity!(crear)}><FoxmindIcon name="plus" />Crear</Boton> : null}
            {relacionar ? <Boton tamano="ch" disabled={busy} aria-label={`Relacionar una actividad ya creada con ${topic.name}`} onClick={() => relacionar('actividades')}>
              <FoxmindIcon name="link" />Relacionar</Boton> : null}
          </div>
        </div>
      </div>;
  return <>
    {recursosTema}
    {writable && onTopicState && topic.id ? <div className="fmr-paso-acc">
      <Boton tamano="ch" variante={dado(topic) ? undefined : 'oscuro'} disabled={busy}
        onClick={() => void onTopicState(topic.id!, dado(topic) ? 'PENDING' : 'TAUGHT')}>
        <FoxmindIcon name={dado(topic) ? 'refresh' : 'check'} />{dado(topic) ? 'Volver a pendiente' : 'Marcar como dado en clase'}
      </Boton>
    </div> : null}
    {estudiarHref ? <div className="fmr-paso-acc">
      <a className={claseBoton({ tamano: 'ch' })} href={estudiarHref}><FoxmindIcon name="lightbulb" />Estudiar este tema con Foxy</a>
    </div> : null}
  </>;
}

function filaMaterial(api: ClassroomClient, material: Material, canPreview: ResourcePresentation['canPreviewMaterial'], onOpen?: (id: string) => void) {
  const tipo = material.extension?.toUpperCase() || 'Archivo';
  const contenido = <>
    <span className="fmr-tipo" data-ext={material.extension?.toLowerCase()}>{tipo}</span>
    <strong>{material.title}</strong><small id={`mini-${material.id}`}>{material.topicId ? pesoArchivo(material.sizeBytes) : 'De la unidad'}</small>
  </>;
  const nombre = { 'aria-label': `Abrir material: ${material.title}`, 'aria-describedby': `mini-${material.id}` };
  return onOpen
    ? <button type="button" className="fmr-mini" {...nombre} onClick={() => onOpen(material.id)}>{contenido}</button>
    : <a className="fmr-mini" {...nombre} href={api.fileUrl(material.fileId, canPreview(material) && material.previewable)} target="_blank" rel="noreferrer">{contenido}</a>;
}

function filaActividad(activity: ActivitySummary, labels: ResourcePresentation['activityTypeLabels'], onOpen: (id: string) => void) {
  const titulo = activity.title ?? 'Borrador sin título';
  const fecha = activity.deadlineAt ? new Date(activity.deadlineAt).toLocaleDateString('es-AR', { timeZone: activity.zone, day: 'numeric', month: 'short' }) : '';
  const estado = activity.status === 'DRAFT' ? 'Borrador' : activity.status === 'WITHDRAWN' ? 'Retirada' : '';
  return <button type="button" className="fmr-mini" aria-label={`Abrir actividad: ${titulo}`} aria-describedby={`mini-${activity.id}`} onClick={() => onOpen(activity.id)}>
    <FoxmindIcon name="clipboard" />
    <strong>{titulo}</strong><small id={`mini-${activity.id}`}>{[estado || labels[activity.type], fecha].filter(Boolean).join(' · ')}</small>
  </button>;
}
