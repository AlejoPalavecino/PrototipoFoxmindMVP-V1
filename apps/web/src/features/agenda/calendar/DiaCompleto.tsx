import { Boton, Dialogo, EstadoVacio } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { dateAt, onDay, type AgendaItem } from '../model/calendar.ts';
import { claveItem, fechaLarga, fraseAviso, fraseRepeticion, ordenar, tipoItem, tonoItem } from '../model/modelo.ts';
import { useColoresTipo } from '../../../shared/colores-tipo-agenda.ts';
import { deadlineParts, eventTimeLabel } from '../model/agenda-presentation.ts';

const cuantos = (n: number) => `${n} ${n === 1 ? 'evento' : 'eventos'}`;

/**
 * El día completo (parte 12a.1): todo lo agendado ese día, con su horario, tipo, notas, repetición y aviso. Reemplaza al
 * panel del día. Un evento propio abre su detalle, que conserva el alcance «Solo este evento / Toda la serie»; un cierre
 * de actividad abre la actividad por el acceso autorizado.
 */
export function DiaCompleto({ day, zone, items, cargando, ocupado, enVistaDia, onCerrar, onEvento, onCierre, onCrear, onVistaDia }: {
  day: string; zone: string; items: AgendaItem[]; cargando: boolean; ocupado: boolean; enVistaDia: boolean;
  onCerrar: () => void; onEvento: (item: Extract<AgendaItem, { kind: 'PRIVATE_EVENT' }>) => void;
  onCierre: (item: Extract<AgendaItem, { kind: 'ACADEMIC_DEADLINE' }>) => void; onCrear: () => void; onVistaDia: () => void;
}) {
  const del = ordenar(items.filter(item => onDay(item, day, zone)));
  const hoy = dateAt(Date.now(), zone) === day;
  const sub = cargando ? 'Cargando…' : `${hoy ? 'Hoy · ' : ''}${cuantos(del.length)}`;
  return <Dialogo titulo={fechaLarga(day)} sub={sub} onClose={onCerrar} pie={<>
    {!enVistaDia ? <Boton variante="plano" onClick={onVistaDia}>Ver en la vista de día</Boton> : null}
    <span className="fmr-ag-crece" />
    <Boton variante="primario" disabled={ocupado} onClick={onCrear}><FoxmindIcon name="plus" />Crear evento este día</Boton>
  </>}>
    {cargando ? <p className="fmr-ag-nota" role="status">Cargando el día…</p>
      : del.length ? <ul className="fmr-ag-dia-lista">{del.map(item => <li key={claveItem(item)}>
        <Renglon item={item} ocupado={ocupado} onEvento={onEvento} onCierre={onCierre} />
      </li>)}</ul>
        : <EstadoVacio foxy="sillon" titulo="Día libre">No hay nada agendado para este día.</EstadoVacio>}
  </Dialogo>;
}

function Renglon({ item, ocupado, onEvento, onCierre }: {
  item: AgendaItem; ocupado: boolean;
  onEvento: (item: Extract<AgendaItem, { kind: 'PRIVATE_EVENT' }>) => void; onCierre: (item: Extract<AgendaItem, { kind: 'ACADEMIC_DEADLINE' }>) => void;
}) {
  const colores = useColoresTipo();
  if (item.kind === 'ACADEMIC_DEADLINE') return <article className={`fmr-ag-item fmr-ag-${tonoItem(item, colores)}`}>
    <div className="fmr-ag-item-hora">{deadlineParts(item.deadlineAt, item.timeZone).time}</div>
    <div className="fmr-ag-item-txt">
      <strong>{item.title}</strong>
      <p>{tipoItem(item)} · {item.classroomName}{item.resubmission ? ' · Reentrega' : ''}{item.pending ? '' : ' · Sin entrega pendiente'}</p>
      <button type="button" className="fmr-enlace" disabled={ocupado} onClick={() => onCierre(item)}>Abrir la actividad</button>
    </div>
  </article>;
  const [desde, hasta] = item.event.schedule.kind === 'ALL_DAY' ? ['Todo el día'] : eventTimeLabel(item).split(' – ');
  const notas = item.event.description.trim(), repeticion = fraseRepeticion(item), aviso = fraseAviso(item);
  return <article className={`fmr-ag-item fmr-ag-${tonoItem(item, colores)}`}>
    <div className="fmr-ag-item-hora">{desde}{hasta ? <small>a {hasta}</small> : null}</div>
    <div className="fmr-ag-item-txt">
      <strong>{item.event.title}</strong>
      <p>{tipoItem(item)} · Personal</p>
      {notas ? <p className="fmr-ag-item-notas">{notas}</p> : null}
      {repeticion ? <p className="fmr-ag-item-meta"><FoxmindIcon name="refresh" />{repeticion}</p> : null}
      {aviso ? <p className="fmr-ag-item-meta"><FoxmindIcon name="bell" />{aviso}</p> : null}
    </div>
    <Boton tamano="ch" disabled={ocupado} aria-haspopup="dialog" aria-label={`Ver ${item.event.title}`} onClick={() => onEvento(item)}>Ver</Boton>
  </article>;
}
