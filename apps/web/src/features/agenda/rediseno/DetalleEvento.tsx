import { useEffect, useId, useRef, useState } from 'react';
import type { PrivateEvent } from '../../../../../../src/core/domain/agenda/index.ts';
import { Boton, Dialogo, Marca, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import type { AgendaClient } from '../api/api.ts';
import { categoryLabels, dayLabel } from '../model/calendar.ts';
import { reminderLabels } from '../model/event-reminders.ts';
import { studyReviewHref } from '../../../shared/study-review-link.ts';
import { eventOccurrence, horario } from './evento.ts';
import { tipoEvento, tonoEvento } from './modelo.ts';
import { useColoresTipo } from '../../../shared/colores-tipo-agenda.ts';

type Alcance = 'single' | 'series';
type Accion = 'edit' | 'remove';
const REPETICION = { DAILY: 'Todos los días', WEEKLY: 'Todas las semanas', MONTHLY: 'Todos los meses' } as const;

/**
 * Detalle de un evento propio (corte 12, parte 12a.2). Se abre desde la agenda y desde Notificaciones. Muestra la
 * ocurrencia de la fecha pedida, con su reemplazo si lo tiene. Editar o eliminar una fecha de una serie pide antes el
 * alcance; eliminar siempre pide confirmación y un error deja la confirmación abierta.
 */
export function DetalleEvento({ api, event, occurrenceDate, onBack, onEdit, onRemoved, focusEdit }: {
  api: AgendaClient; event: PrivateEvent; occurrenceDate: string;
  onBack: () => void; onEdit: (scope: Alcance) => void; onRemoved: () => void; focusEdit?: boolean;
}) {
  const [accion, setAccion] = useState<Accion | null>(null);
  const [alcance, setAlcance] = useState<Alcance>('single');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const bloqueado = useRef(false), ultima = useRef<Accion | null>(null);
  const editar = useRef<HTMLButtonElement>(null), eliminar = useRef<HTMLButtonElement>(null), conservar = useRef<HTMLButtonElement>(null);
  const grupo = useId(), colores = useColoresTipo();
  const serie = event.repeat.kind !== 'NONE';
  const valor = eventOccurrence(event, occurrenceDate);

  useEffect(() => {
    // El diálogo nativo se abre primero; después vuelve el foco a «Editar evento».
    if (focusEdit) queueMicrotask(() => editar.current?.focus({ preventScroll: true }));
  }, [focusEdit]);
  useEffect(() => {
    if (accion) conservar.current?.focus();
    else if (ultima.current) (ultima.current === 'edit' ? editar : eliminar).current?.focus({ preventScroll: true });
  }, [accion]);

  function empezar(siguiente: Accion) { ultima.current = siguiente; setError(''); setAlcance('single'); setAccion(siguiente); }
  function cerrar() { if (bloqueado.current) return; if (accion) setAccion(null); else onBack(); }
  function elegir(seleccion: Alcance) { setAccion(null); onEdit(seleccion); }

  async function quitar() {
    if (bloqueado.current || accion !== 'remove') return;
    bloqueado.current = true; setOcupado(true); setError('');
    try {
      if (alcance === 'single' && serie) {
        if (!api.changeOccurrence) throw Error('No pudimos eliminar este evento. Volvé a consultar tu agenda.');
        await api.changeOccurrence(event.id, event.revision, occurrenceDate, null);
      } else await api.remove(event.id, event.revision);
      onRemoved();
    } catch (failure) {
      const viejo = (failure as { code?: string } | null)?.code === 'CONFLICT';
      setError(viejo ? 'El evento cambió. Cerrá el detalle y volvé a abrirlo antes de eliminarlo.'
        : failure instanceof Error ? failure.message : 'No pudimos eliminar el evento. Podés volver a intentar.');
    } finally { bloqueado.current = false; setOcupado(false); }
  }

  const titulo = accion === 'remove' ? (alcance === 'series' ? '¿Eliminar toda la serie?' : '¿Eliminar este evento?')
    : accion === 'edit' ? 'Editar evento recurrente' : 'Tu evento';
  if (!valor) return <Dialogo titulo={titulo} onClose={onBack} pie={<Boton onClick={onBack}>Volver a la agenda</Boton>}>
    <p className="fmr-ag-aviso" data-tipo="error" role="alert">Este evento ya no está disponible.</p>
  </Dialogo>;

  const cuando = horario(valor.schedule), tono = tonoEvento({ ...valor, reviewSession: event.reviewSession }, colores);
  const aviso = reminderLabels.find(opcion => opcion.value === valor.reminder?.minutes)?.label;
  const repeticion = event.repeat.kind === 'NONE' ? null : `${REPETICION[event.repeat.kind]}, hasta el ${dayLabel(event.repeat.untilDate)}`;
  const resumen = <div className={`fmr-ag-resumen fmr-ag-${tono}`}>
    <i className="fmr-ag-pt" aria-hidden="true" />
    <p><strong>{valor.title}</strong><small>{dayLabel(cuando.date)} · {cuando.hours}</small></p>
  </div>;

  if (accion) return <Dialogo titulo={titulo} onClose={cerrar} pie={<>
    <button ref={conservar} type="button" className={claseBoton()} disabled={ocupado} onClick={cerrar}>{accion === 'remove' ? 'Conservar evento' : 'Cancelar'}</button>
    {accion === 'remove'
      ? <Boton variante="primario" className="fmr-ag-peligro" ocupado={ocupado} onClick={() => void quitar()}>
        <FoxmindIcon name="trash" />{ocupado ? 'Eliminando…' : alcance === 'series' ? 'Eliminar serie' : 'Eliminar evento'}</Boton>
      : <><Boton onClick={() => elegir('single')}>Solo este evento</Boton><Boton variante="primario" onClick={() => elegir('series')}>Toda la serie</Boton></>}
  </>}>
    <p>{accion === 'remove'
      ? (alcance === 'series' ? 'Se quitarán todas las fechas de la serie, incluidas las pasadas.' : 'Se quitará de tu agenda personal.')
      : 'Elegí si querés editar este evento o toda la serie, incluidas las fechas pasadas.'}</p>
    {resumen}
    {accion === 'remove' && serie ? <fieldset className="fmr-ag-alcance" disabled={ocupado}>
      <legend>¿Qué querés eliminar?</legend>
      <Marca radio name={grupo} value="single" checked={alcance === 'single'} onChange={() => setAlcance('single')}>Solo este evento</Marca>
      <Marca radio name={grupo} value="series" checked={alcance === 'series'} onChange={() => setAlcance('series')}>Toda la serie</Marca>
    </fieldset> : null}
    {error ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">{error}</p> : null}
  </Dialogo>;

  return <Dialogo titulo={titulo} sub={`${categoryLabels[tipoEvento({ category: valor.category, reviewSession: event.reviewSession })]} · Personal`} onClose={cerrar} pie={<>
    {event.reviewSession ? <a className={claseBoton({ variante: 'plano' })} href={studyReviewHref(event.reviewSession)}><FoxmindIcon name="book" />Abrir plan de repaso</a> : null}
    <span className="fmr-ag-crece" />
    <button ref={eliminar} type="button" className={claseBoton({ variante: 'plano' })} onClick={() => empezar('remove')}><FoxmindIcon name="trash" />Eliminar</button>
    <button ref={editar} type="button" className={claseBoton({ variante: 'primario' })} onClick={() => serie ? empezar('edit') : elegir('series')}>
      <FoxmindIcon name="edit" />Editar evento</button>
  </>}>
    <div className={`fmr-ag-evento fmr-ag-${tono}`}>
      <h3>{valor.title}</h3>
      <p><FoxmindIcon name="calendar" /><span>{dayLabel(cuando.date)}</span></p>
      <p><FoxmindIcon name="clock" /><span>{cuando.hours}{cuando.duration ? ` · ${cuando.duration}` : ''}</span></p>
    </div>
    <div className="fmr-ag-nota-ev">
      <h4>Para recordar</h4>
      <p>{valor.description.trim() || 'No agregaste un recordatorio para este evento.'}</p>
    </div>
    {valor.reminder || repeticion ? <dl className="fmr-ag-datos">
      {valor.reminder ? <div><dt>Aviso</dt><dd>{aviso}</dd></div> : null}
      {repeticion ? <div><dt>Se repite</dt><dd>{repeticion}</dd></div> : null}
    </dl> : null}
    <p className="fmr-ag-privado"><FoxmindIcon name="lock" />Sólo lo ves vos{cuando.zone ? ` · ${cuando.zone}` : ''}</p>
  </Dialogo>;
}
