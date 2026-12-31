import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { calendarRange, dateAt, dayLabel, groupAgendaItemsByDay, monthDays, onDay, shiftDay, type AgendaItem } from '../model/calendar.ts';
import { claveItem, diaCorto, filasDia, ordenar, rango, tipoItem, tonoItem } from '../model/modelo.ts';
import { useColoresTipo } from '../../../shared/colores-tipo-agenda.ts';

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const PASOS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const cuantos = (n: number) => `${n} ${n === 1 ? 'evento' : 'eventos'}`;
/** Lo que la celda muestra: hasta dos títulos y cuántos más hay. */
const avance = (del: AgendaItem[]) => `${del.slice(0, 2).map(titulo).join(', ')}${del.length > 2 ? ` y ${del.length - 2} más` : ''}`;

type PropsVista = { day: string; zone: string; items: AgendaItem[]; onDia: (day: string) => void };

/** Mes: una grilla de cinco semanas, o seis si el mes las ocupa; cada día muestra hasta dos eventos y abre su día completo. Las flechas mueven el foco. */
export function MesAgenda({ month, ...props }: PropsVista & { month: string }) {
  const { day, zone, items, onDia } = props;
  const colores = useColoresTipo();
  const dias = useMemo(() => { const seis = monthDays(month); return seis[35]?.startsWith(month) ? seis : seis.slice(0, 35); }, [month]);
  const porDia = useMemo(() => groupAgendaItemsByDay(items, dias, zone), [items, dias, zone]);
  const hoy = dateAt(Date.now(), zone);
  const grilla = useRef<HTMLDivElement>(null);
  const [enfocado, setEnfocado] = useState<string>();
  const conTab = enfocado && dias.includes(enfocado) ? enfocado : dias.includes(day) ? day : `${month}-01`;
  function mover(event: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const paso = PASOS[event.key];
    if (paso === undefined && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const destino = paso !== undefined ? indice + paso : indice - (indice % 7) + (event.key === 'End' ? 6 : 0);
    if (dias[destino]) grilla.current?.querySelector<HTMLButtonElement>(`[data-dia="${dias[destino]}"]`)?.focus();
  }
  return <div className="fmr-ag-mes" ref={grilla} role="group" aria-label="Calendario del mes">
    {DIAS.map(nombre => <span key={nombre} className="fmr-ag-dn" aria-hidden="true">{nombre}</span>)}
    {dias.map((valor, indice) => {
      const del = ordenar(porDia.get(valor) ?? []), fuera = !valor.startsWith(month);
      return <button key={valor} type="button" data-dia={valor} className="fmr-ag-celda" data-otro-mes={fuera || undefined} data-hoy={valor === hoy || undefined}
        aria-pressed={valor === day} aria-current={valor === hoy ? 'date' : undefined} tabIndex={valor === conTab ? 0 : -1}
        aria-label={`${dayLabel(valor)}${valor === hoy ? ', hoy' : ''}${del.length ? `, ${cuantos(del.length)}: ${avance(del)}` : ''}. Ver el día`}
        onFocus={() => setEnfocado(valor)} onKeyDown={event => mover(event, indice)} onClick={() => onDia(valor)}>
        <b className="fmr-ag-num">{Number(valor.slice(8))}</b>
        {del.slice(0, 2).map(item => <span key={claveItem(item)} className={`fmr-ag-ev fmr-ag-${tonoItem(item, colores)}`} aria-hidden="true">{titulo(item)}</span>)}
        {del.length > 2 ? <span className="fmr-ag-mas" aria-hidden="true">y {del.length - 2} más</span> : null}
      </button>;
    })}
  </div>;
}

/** Semana: siete columnas de lunes a domingo, con los eventos de cada día; en pantallas angostas, una debajo de otra. */
export function SemanaAgenda({ month, ...props }: PropsVista & { month: string }) {
  const { day, zone, items, onDia } = props;
  const { startDate } = calendarRange('WEEK', day, month, zone);
  const dias = Array.from({ length: 7 }, (_, i) => shiftDay(startDate, i));
  const porDia = groupAgendaItemsByDay(items, dias, zone), hoy = dateAt(Date.now(), zone);
  return <div className="fmr-ag-semana" role="group" aria-label="Calendario de la semana">
    {dias.map(valor => {
      const del = ordenar(porDia.get(valor) ?? []);
      return <div key={valor} className="fmr-ag-col" data-hoy={valor === hoy || undefined}>
        <button type="button" className="fmr-ag-col-cab" aria-pressed={valor === day} aria-current={valor === hoy ? 'date' : undefined}
          aria-label={`${dayLabel(valor)}${valor === hoy ? ', hoy' : ''}, ${cuantos(del.length)}. Ver el día`} onClick={() => onDia(valor)}>
          <span>{diaCorto(valor)}</span><b className="fmr-ag-num">{Number(valor.slice(8))}</b>
        </button>
        <div className="fmr-ag-col-evs">
          {del.length ? del.map(item => <Ficha key={claveItem(item)} item={item} onClick={() => onDia(valor)} />) : <span className="fmr-ag-libre">Libre</span>}
        </div>
      </div>;
    })}
  </div>;
}

/** Día: «Todo el día» y una fila por hora. Tocar un evento lo abre: el día completo sería repetir esta misma vista. */
export function DiaAgenda({ day, zone, items, onItem, ocupado }: { day: string; zone: string; items: AgendaItem[]; ocupado: boolean; onItem: (item: AgendaItem) => void }) {
  const del = items.filter(item => onDay(item, day, zone));
  const { todoDia, horas } = filasDia(del, day, zone);
  const fichas = (lista: AgendaItem[]) => lista.map(item => <Ficha key={claveItem(item)} item={item} ancha disabled={ocupado} onClick={() => onItem(item)} />);
  return <ol className="fmr-ag-dia" aria-label={`Horario del ${dayLabel(day)}`}>
    {todoDia.length ? <li><span className="fmr-ag-hora">Todo el día</span><div>{fichas(todoDia)}</div></li> : null}
    {horas.map(fila => <li key={fila.hora}>
      <time className="fmr-ag-hora">{String(fila.hora).padStart(2, '0')}:00</time><div>{fichas(fila.items)}</div>
    </li>)}
  </ol>;
}

function titulo(item: AgendaItem) { return item.kind === 'PRIVATE_EVENT' ? item.event.title : item.title; }

function Ficha({ item, onClick, ancha = false, disabled }: { item: AgendaItem; onClick: () => void; ancha?: boolean; disabled?: boolean }) {
  const colores = useColoresTipo();
  const detalle = item.kind === 'ACADEMIC_DEADLINE' ? item.classroomName : item.event.description.trim();
  return <button type="button" className={`fmr-ag-ficha fmr-ag-${tonoItem(item, colores)}`} data-ancha={ancha || undefined} disabled={disabled}
    onClick={onClick}>
    <small>{rango(item)}</small><span>{titulo(item)}</span><small>{tipoItem(item)}</small>{ancha && detalle ? <small>{detalle}</small> : null}
  </button>;
}
