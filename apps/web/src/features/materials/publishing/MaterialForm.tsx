import { useEffect, useId, useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { MaterialMetadata as Metadata, MaterialsOperations } from '../model/materials-operations.ts';
import { Boton, Campo, Desplegable, Marca, Nota, rotuloUnidad } from '../../../../../shared-ui/rediseno/index.ts';
import type { MaterialKind } from './material-draft.ts';

const situacion = (activity: ActivitySummary) => activity.locked ? 'Ya tiene respuestas · vínculo protegido'
  : activity.status === 'DRAFT' ? 'Borrador privado'
    : activity.status === 'WITHDRAWN' ? 'Retirada del aula' : 'Compartida con el aula';

/**
 * Los datos del material dentro de «Subir material» (aula.js: subir-material de la maqueta): título, unidad, tema, descripción
 * y, como ya permitía la aplicación, las actividades vinculadas. El botón que publica está en el pie del diálogo y envía
 * este formulario por su `id`; por eso las reglas para publicar se revisan acá.
 */
export function MaterialForm({ id, api, room, draft, kind, busy, blocked = false, oculto = false, onSave, onDraft }: {
  id: string;
  api: MaterialsOperations;
  room: Detail;
  draft: Metadata;
  kind: MaterialKind;
  busy: boolean;
  /** Todavía no hay un archivo aprobado: se pueden escribir los datos, pero no publicar. */
  blocked?: boolean;
  /** Sin archivo elegido no hay nada que describir. */
  oculto?: boolean;
  onSave: (metadata: Metadata) => Promise<void>;
  onDraft: (metadata: Metadata) => void;
}) {
  const base = useId();
  const [lectura, setLectura] = useState<{ intento: number; actividades: ActivitySummary[]; error: boolean } | null>(null);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void api.listActivities(room.id, controller.signal)
      .then(actividades => { if (!controller.signal.aborted) setLectura({ intento, actividades, error: false }); })
      .catch(() => { if (!controller.signal.aborted) setLectura({ intento, actividades: [], error: true }); });
    return () => controller.abort();
  }, [api, room.id, intento]);
  const { title, unitId, topicId, body = '', description = '', activityIds = [] } = draft;
  const update = (next: Partial<Metadata>) => onDraft({ ...draft, ...next });
  const topics = room.units.find(unit => unit.id === unitId)?.topics ?? [];
  const larga = [...(description ?? '').trim()].length > 2000;
  const incompleto = materialIncompleto(draft, kind);
  return <form id={id} className="fmr-mat-form" aria-label="Datos del material" aria-busy={busy} hidden={oculto} noValidate onSubmit={event => {
    event.preventDefault();
    if (busy || blocked || incompleto) return;
    void onSave({
      title: title.trim(), unitId: unitId || null, topicId: topicId || null,
      ...(kind === 'TEXT' ? { body: body ?? '' } : {}),
      description: description?.trim() || null, activityIds: draft.activityIds, resourceUse: draft.resourceUse,
    });
  }}>
    <fieldset className="fmr-mat-campos" disabled={busy}>
      <legend className="fmr-solo-lector">Datos del material</legend>
      <Campo id={`${base}-titulo`} label="Título" aria-label="Título del material" required maxLength={200} placeholder="Cómo lo va a ver tu grupo"
        value={title} onChange={event => update({ title: event.target.value })} />
      {kind === 'TEXT' ? <div className="fmr-campo">
        <label htmlFor={`${base}-apunte`}>Apunte</label>
        <textarea id={`${base}-apunte`} className="fmr-entrada fmr-mat-apunte" required maxLength={20000} rows={6}
          placeholder="Escribí un texto breve que tu grupo lee en la app." value={body ?? ''} onChange={event => update({ body: event.target.value })} />
      </div> : null}
      <div className="fmr-mat-dos">
        <div className="fmr-campo">
          <label htmlFor={`${base}-unidad-boton`}>Unidad</label>
          <Desplegable ancho id={`${base}-unidad`} botonId={`${base}-unidad-boton`} label="Unidad del material" disabled={busy} value={unitId ?? ''}
            options={[{ value: '', label: 'Sin unidad' }, ...room.units.flatMap((unit, index) => unit.id ? [{ value: unit.id, label: rotuloUnidad(index + 1, unit.name) }] : [])]}
            onChange={value => update({ unitId: value || null, topicId: null })} />
        </div>
        <div className="fmr-campo">
          <label htmlFor={`${base}-tema-boton`}>Tema</label>
          <Desplegable ancho id={`${base}-tema`} botonId={`${base}-tema-boton`} label="Tema del material" disabled={busy || !unitId} value={topicId ?? ''}
            options={[{ value: '', label: unitId ? 'Toda la unidad' : 'Sin tema' }, ...topics.flatMap(topic => topic.id ? [{ value: topic.id, label: topic.name }] : [])]}
            onChange={value => update({ topicId: value || null })} />
        </div>
      </div>
      <div className="fmr-campo">
        <label htmlFor={`${base}-descripcion`}>Descripción <span className="fmr-opc">· opcional</span></label>
        <textarea id={`${base}-descripcion`} className="fmr-entrada" rows={2} placeholder="Para qué sirve o cuándo usarlo" value={description ?? ''}
          aria-invalid={larga || undefined} aria-describedby={larga ? `${base}-larga` : undefined} onChange={event => update({ description: event.target.value })} />
        {larga ? <small className="fmr-falla" id={`${base}-larga`} role="alert">Usá hasta 2000 caracteres para guardar la descripción.</small> : null}
      </div>
      {lectura?.error ? <Nota tono="error">No pudimos cargar las actividades. Podés publicar el material sin vincularlo.
        <Boton tamano="ch" onClick={() => setIntento(actual => actual + 1)}>Reintentar</Boton></Nota> : null}
      {lectura?.actividades.length ? <fieldset className="fmr-mat-acts">
        <legend>Actividades vinculadas <span className="fmr-opc">· opcional</span></legend>
        {lectura.actividades.map(activity => <Marca key={activity.id} checked={activityIds.includes(activity.id)}
          disabled={activity.locked || (activity.status === 'WITHDRAWN' && !activityIds.includes(activity.id))}
          onChange={event => update({ activityIds: event.target.checked ? [...activityIds, activity.id] : activityIds.filter(actual => actual !== activity.id) })}>
          {activity.title || 'Borrador sin título'} <small>{situacion(activity)}</small></Marca>)}
      </fieldset> : null}
    </fieldset>
  </form>;
}

/** Lo que falta para poder publicar: un título, el texto del apunte y una descripción que entre. */
export function materialIncompleto(draft: Metadata, kind: MaterialKind) {
  return !draft.title.trim() || (kind === 'TEXT' && !draft.body?.trim()) || [...(draft.description ?? '').trim()].length > 2000;
}
