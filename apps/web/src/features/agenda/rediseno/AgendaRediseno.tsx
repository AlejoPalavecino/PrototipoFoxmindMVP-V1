import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { expandAgendaEvent, seriesSchedules, type AgendaTarget, type PrivateEvent } from '../../../../../../src/core/domain/agenda/index.ts';
import { Boton, EstadoError, PanelPestana, Pestanas } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import type { AgendaClient } from '../api/api.ts';
import { calendarRange, dateAt, shiftDay, type AgendaItem, type CalendarMode } from '../model/calendar.ts';
import { useAgenda } from '../calendar/useAgenda.ts';
import { useAgendaView, type AgendaViewTarget } from '../calendar/useAgendaView.ts';
import { useAgendaResult } from '../calendar/useAgendaResult.ts';
import { useAgendaEventTarget, type AgendaEventRequest } from '../calendar/useAgendaEventTarget.ts';
import { EventDetails } from '../event-details/EventDetails.tsx';
import { EventForm } from '../event-editor/EventForm.tsx';
import surface from '../calendar/agenda-surface.module.css';
import polish from '../calendar/agenda-ux.module.css';
import exact from '../calendar/agenda-exact.module.css';
import { DiaAgenda, MesAgenda, SemanaAgenda } from './Calendario.tsx';
import { DiaCompleto } from './DiaCompleto.tsx';
import { Laterales } from './Laterales.tsx';
import { leyenda, tituloPeriodo } from './modelo.ts';

type Props = {
  api: AgendaClient;
  onOpen: (target: AgendaTarget) => void;
  requestedEvent?: AgendaEventRequest | null;
  onEventSelected?: (target: AgendaEventRequest | null) => void;
  requestedView?: AgendaViewTarget | null;
  onCreateLinkConsumed?: () => void;
  role?: 'student' | 'teacher';
  /** Avisos de la pantalla (sesión, enlace inválido), debajo de la cabecera. */
  avisos?: ReactNode;
};
type Editando = { event?: PrivateEvent; occurrenceDate?: string; scope?: 'single' | 'series' };
type Detalle = { event: PrivateEvent; occurrenceDate: string };
const VISTAS = [{ id: 'MONTH', label: 'Mes' }, { id: 'WEEK', label: 'Semana' }, { id: 'DAY', label: 'Día' }] as const;
const UNIDAD = { MONTH: 'Mes', WEEK: 'Semana', DAY: 'Día' } as const;
const fechaDe = (event: PrivateEvent) => event.schedule.kind === 'ALL_DAY' ? event.schedule.startDate : event.schedule.startLocal.slice(0, 10);

/**
 * Agenda con el rediseño (corte 12, parte 12a.1). Mismo contrato y mismas direcciones que la agenda anterior; cambian la
 * cabecera, la barra, las tres vistas, el día completo en un diálogo y los laterales «Hoy» y «Lo que viene». El detalle
 * y el editor siguen siendo los anteriores, dentro de una isla de su tema, hasta la parte 12a.2.
 */
export function AgendaRediseno({ api, onOpen, requestedEvent, onEventSelected, requestedView, onCreateLinkConsumed, role = 'student', avisos }: Props) {
  const [mode, setMode] = useState<CalendarMode>(requestedView?.view ?? 'MONTH');
  const view = useAgendaView();
  const data = useAgenda(api, calendarRange(mode === 'DAY' ? 'WEEK' : mode, view.day, view.month, view.zone), view.ready, undefined, true);
  // Los laterales leen 31 días desde hoy en la zona de la agenda; se calcula recién con la vista lista, para no hidratar distinto.
  const hoy = view.ready ? dateAt(Date.now(), view.zone) : view.day;
  const lado = useAgenda(api, useMemo(() => ({ startDate: hoy, endDateExclusive: shiftDay(hoy, 31), timeZone: view.zone }), [hoy, view.zone]), view.ready, undefined, true);
  const [diaAbierto, setDiaAbierto] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editando | null>(null);
  const [detallesPropios, setDetalles] = useState<Detalle | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);

  const recargar = async () => { const [a, b] = await Promise.all([data.reload(), lado.calendar.reload()]); return a && b; };
  const result = useAgendaResult(view, recargar, () => { setEditing(null); setDiaAbierto(null); });
  const requested = useAgendaEventTarget(api, requestedEvent, view.select);

  // Direcciones `?date&view=day` y `?create=1`, una vez por destino. Se aplican al dibujar, no en un efecto.
  const destino = requestedView ? `${requestedView.date ?? ''}:${requestedView.create ? 'create' : requestedView.view}` : '';
  const [destinoVisto, setDestinoVisto] = useState('');
  if (view.ready && destino !== destinoVisto) {
    setDestinoVisto(destino);
    if (requestedView?.date) view.select(requestedView.date);
    else if (requestedView?.create) view.today();
    if (requestedView?.view) setMode(requestedView.view);
    if (requestedView?.create) setEditing({});
  }
  const consumirCreacion = useEffectEvent(() => onCreateLinkConsumed?.());
  useEffect(() => { if (view.ready && requestedView?.create) consumirCreacion(); }, [view.ready, requestedView?.create]);

  // `?event&date`: el detalle de esa ocurrencia, si sigue existiendo. Si la dirección deja de pedirlo, se cierra el editor.
  const clavePedido = requestedEvent ? `${requestedEvent.eventId}:${requestedEvent.date}` : '';
  const [pedidoVisto, setPedidoVisto] = useState(clavePedido);
  if (pedidoVisto !== clavePedido) { setPedidoVisto(clavePedido); if (!clavePedido) setEditing(null); }
  const desdePedido = useMemo(() => ocurrenciaPedida(requested.event, requestedEvent, view.zone), [requested.event, requestedEvent, view.zone]);
  const details = requestedEvent ? desdePedido.detalle : detallesPropios;

  const pedido = useRef(0);
  useEffect(() => () => { pedido.current++; }, []);
  async function verEvento(event: PrivateEvent, occurrenceDate?: string) {
    const date = occurrenceDate ?? fechaDe(event);
    if (onEventSelected) { onEventSelected({ eventId: event.id, date }); return; }
    const actual = ++pedido.current; setBusy(true); setError('');
    try { const original = await api.get(event.id); if (actual === pedido.current) setDetalles({ event: original, occurrenceDate: date }); }
    catch (failure) { if (actual === pedido.current) setError((failure as Error).message); }
    finally { if (actual === pedido.current) setBusy(false); }
  }
  const bloqueo = useRef(false);
  async function abrir(target: AgendaTarget) {
    if (bloqueo.current) return; bloqueo.current = true; setBusy(true); setError('');
    try { onOpen(await api.open(target)); }
    catch (failure) {
      setError((failure as Error).message);
      if ((failure as { code?: string })?.code === 'FORBIDDEN') await recargar();
    } finally { bloqueo.current = false; setBusy(false); }
  }
  const alItem = (item: AgendaItem) => {
    if (item.kind === 'ACADEMIC_DEADLINE') void abrir(item.target);
    else void verEvento(item.event, item.occurrenceDate ?? item.occurrenceId.slice(item.event.id.length + 1));
  };
  const abrirDia = (day: string) => { view.select(day); setDiaAbierto(day); };
  const crear = (day?: string) => { if (day) view.select(day); setError(''); setEditing({}); };
  const cerrarDetalle = () => { setDetalles(null); onEventSelected?.(null); };
  const mover = (paso: number) => mode === 'MONTH' ? view.move(paso) : view.select(shiftDay(view.day, paso * (mode === 'WEEK' ? 7 : 1)));
  const unidad = UNIDAD[mode], cargando = data.calendar.loading;

  return <main id="agenda" className="fmr-ag" tabIndex={-1}>
    <header className="fmr-ag-cab">
      <div><h1>Agenda</h1><p>{role === 'teacher' ? 'Tus clases, los cierres de actividades y tus eventos.' : 'Los cierres de tus actividades y tus eventos de estudio.'}</p></div>
      <Boton variante="primario" onClick={() => crear()}><FoxmindIcon name="plus" />Crear evento</Boton>
    </header>
    {avisos}
    {result.notice ? <p className="fmr-ag-aviso" data-tipo="ok" role="status">{result.notice}{result.event ? <> <Boton tamano="ch" variante="plano"
      onClick={() => { if (mode === 'WEEK') setMode('DAY'); result.showEvent(); }}>{result.event.repeat.kind !== 'NONE' ? 'Ver inicio de la serie' : 'Ver evento'}</Boton></> : null}</p> : null}
    {(requestedEvent && !requested.error && !requested.event) || busy ? <p className="fmr-ag-nota" role="status">Abriendo en tu agenda…</p> : null}
    {error ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">{error}</p> : null}
    {requested.error ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">{requested.error}</p> : null}
    {requestedEvent && desdePedido.error ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">{desdePedido.error}</p> : null}
    <div className="fmr-ag-dos">
      <section className="fmr-ag-tarjeta fmr-ag-calendario" aria-labelledby="ag-periodo">
        <div className="fmr-ag-barra">
          <h2 id="ag-periodo" aria-live="polite">{tituloPeriodo(mode, view.day, view.month, view.zone)}</h2>
          <div className="fmr-ag-controles">
            <Pestanas id="ag-vista" label="Vista del calendario" tabs={VISTAS} value={mode} onChange={id => setMode(id as CalendarMode)} />
            <div className="fmr-ag-pasos">
              <Boton tamano="ch" onClick={view.today}>Hoy</Boton>
              <button type="button" className="fmr-icono" aria-label={`${unidad} anterior`} onClick={() => mover(-1)}><FoxmindIcon name="arrow-left" /></button>
              <button type="button" className="fmr-icono" aria-label={`${unidad} siguiente`} onClick={() => mover(1)}><FoxmindIcon name="arrow-right" /></button>
            </div>
          </div>
        </div>
        {VISTAS.map(vista => <PanelPestana key={vista.id} id="ag-vista" tab={vista.id} value={mode}>
          <div aria-busy={cargando}>
            {data.calendar.error ? <EstadoError titulo={data.calendar.error} onReintentar={() => void data.calendar.reload()} />
              : <>
                <p className="fmr-solo-lector" role="status">{cargando ? 'Consultando tu agenda…' : ''}</p>
                {mode === 'MONTH' ? <MesAgenda month={view.month} day={view.day} zone={view.zone} items={data.calendar.items} onDia={abrirDia} />
                  : mode === 'WEEK' ? <SemanaAgenda month={view.month} day={view.day} zone={view.zone} items={data.calendar.items} onDia={abrirDia} />
                    : <DiaAgenda day={view.day} zone={view.zone} items={cargando ? [] : data.calendar.items} ocupado={busy} onItem={alItem} />}
              </>}
          </div>
        </PanelPestana>)}
        <ul className="fmr-ag-leyenda" aria-label="Tipos de evento">
          {leyenda(role).map(tipo => <li key={tipo.label}><i className={`fmr-ag-pt fmr-ag-${tipo.tono}`} aria-hidden="true" />{tipo.label}</li>)}
        </ul>
      </section>
      <Laterales hoy={hoy} zone={view.zone} items={lado.calendar.items} cargando={!view.ready || lado.calendar.loading} error={!!lado.calendar.error}
        ocupado={busy} onReintentar={() => void lado.calendar.reload()} onDia={abrirDia} onItem={alItem} />
    </div>
    {diaAbierto && !details && !editing ? <DiaCompleto day={diaAbierto} zone={view.zone} items={data.calendar.items} cargando={cargando} ocupado={busy}
      enVistaDia={mode === 'DAY'} onCerrar={() => setDiaAbierto(null)} onCrear={() => crear(diaAbierto)}
      onVistaDia={() => { setDiaAbierto(null); setMode('DAY'); }}
      onEvento={item => void verEvento(item.event, item.occurrenceDate ?? item.occurrenceId.slice(item.event.id.length + 1))}
      onCierre={item => void abrir(item.target)} /> : null}
    {details || editing ? <IslaAgenda>
      {details && !editing ? <EventDetails api={api} event={details.event} occurrenceDate={details.occurrenceDate} onBack={cerrarDetalle}
        onEdit={scope => setEditing({ ...details, scope })}
        onRemoved={() => { cerrarDetalle(); setDiaAbierto(null); result.saved({ kind: 'removed', id: details.event.id }); }} /> : null}
      {editing ? <EventForm api={api} event={editing.event} occurrenceDate={editing.occurrenceDate} initialScope={editing.scope} day={view.day} zone={view.zone}
        onClose={() => setEditing(null)} onSaved={outcome => { cerrarDetalle(); result.saved(outcome); }} /> : null}
    </IslaAgenda> : null}
  </main>;
}

/**
 * Isla del tema anterior para el detalle y el editor, hasta la parte 12a.2. Reproduce los ancestros que esperan sus hojas
 * (`#foxmind-product`, `#agenda-main` y los ámbitos de los módulos). Sus cajas no ocupan lugar: los diálogos van a la capa superior.
 */
function IslaAgenda({ children }: { children: ReactNode }) {
  return <div id="foxmind-product" className="fm3d-theme fmr-ag-isla"><div className={`p5-app agenda-app ${surface.screen}`}>
    <div id="agenda-main" className={`p5-main agenda-main ${surface.scope} ${polish.scope} ${exact.scope}`}>{children}</div>
  </div></div>;
}

/** La ocurrencia que pide la dirección, cuando el evento ya llegó: la misma fecha, o la que la reemplaza ese día. */
function ocurrenciaPedida(evento: PrivateEvent | null, pedido: AgendaEventRequest | null | undefined, zone: string): { detalle: Detalle | null; error: string } {
  if (!pedido || !evento || evento.id !== pedido.eventId) return { detalle: null, error: '' };
  const date = pedido.date;
  const existe = seriesSchedules(evento).some(item => (item.kind === 'ALL_DAY' ? item.startDate : item.startLocal.slice(0, 10)) === date);
  const cancelada = evento.exceptions?.some(item => item.date === date && item.replacement === null);
  if (existe && !cancelada) return { detalle: { event: evento, occurrenceDate: date }, error: '' };
  const ocurrencia = cancelada ? undefined : expandAgendaEvent(evento, { startDate: date, endDateExclusive: shiftDay(date, 1), timeZone: zone })[0];
  if (ocurrencia) return { detalle: { event: evento, occurrenceDate: ocurrencia.occurrenceDate ?? ocurrencia.occurrenceId.slice(evento.id.length + 1) }, error: '' };
  return { detalle: null, error: 'Este evento ya no está disponible. Podés consultar tu agenda.' };
}
