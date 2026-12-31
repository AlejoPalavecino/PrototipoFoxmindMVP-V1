import type { ReactNode } from 'react';
import { Boton, EstadoCarga, EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { dateAt, onDay, type AgendaItem } from '../model/calendar.ts';
import { claveItem, fechaLarga, mesCorto, ordenar, rango, tipoItem, tonoItem } from '../model/modelo.ts';
import { useColoresTipo } from '../../../shared/colores-tipo-agenda.ts';

export const PROXIMOS = 4;
const titulo = (item: AgendaItem) => item.kind === 'PRIVATE_EVENT' ? item.event.title : item.title;
const inicioEn = (item: AgendaItem, zone: string) => {
  if (item.kind === 'ACADEMIC_DEADLINE') return dateAt(item.deadlineAt, zone);
  return item.startAt ? dateAt(item.startAt, zone) : item.startDate;
};
/** «08:00 a 09:20» en dos partes: la hora va en su columna y el final, con el detalle. */
const HORAS = /^(\d{2}:\d{2}) a (\d{2}:\d{2})$/;
const desde = (item: AgendaItem) => HORAS.exec(rango(item))?.[1] ?? rango(item);
const hasta = (item: AgendaItem) => { const fin = HORAS.exec(rango(item))?.[2]; return fin ? ` · hasta las ${fin}` : ''; };

/**
 * «Hoy» y «Lo que viene» (parte 12a.1). Leen 31 días desde hoy con la misma consulta que el calendario, así que muestran
 * eventos propios, repasos y cierres de actividad. «Lo que viene» son los próximos cuatro que empiezan después de hoy.
 */
export function Laterales({ hoy, zone, items, cargando, error, ocupado, onReintentar, onDia, onItem }: {
  hoy: string; zone: string; items: AgendaItem[]; cargando: boolean; error: boolean; ocupado: boolean;
  onReintentar: () => void; onDia: (day: string) => void; onItem: (item: AgendaItem) => void;
}) {
  const colores = useColoresTipo();
  const deHoy = ordenar(items.filter(item => onDay(item, hoy, zone)));
  const proximos = ordenar(items.filter(item => inicioEn(item, zone) > hoy))
    .sort((a, b) => inicioEn(a, zone).localeCompare(inicioEn(b, zone))).slice(0, PROXIMOS);
  const estado = (contenido: () => ReactNode) => error ? <EstadoError titulo="No pudimos cargar tu agenda." onReintentar={onReintentar} />
    : cargando ? <EstadoCarga texto="Cargando tu agenda…" filas={2} /> : contenido();
  return <aside className="fmr-ag-lado" aria-label="Hoy y lo que viene">
    <section className="fmr-tarjeta fmr-ag-tarjeta" aria-labelledby="ag-hoy-titulo">
      <p className="fmr-ag-sobre">Hoy</p>
      <h2 id="ag-hoy-titulo">{fechaLarga(hoy)}</h2>
      {estado(() => deHoy.length ? <ul className="fmr-ag-renglones">{deHoy.map(item => <li key={claveItem(item)}>
        <button type="button" className="fmr-ag-renglon" disabled={ocupado} onClick={() => onItem(item)}>
          <span className="fmr-ag-renglon-hora">{desde(item)}</span>
          <span className="fmr-ag-crece">
            <strong><i className={`fmr-ag-pt fmr-ag-${tonoItem(item, colores)}`} aria-hidden="true" />{titulo(item)}</strong>
            <small>{tipoItem(item)}{hasta(item)}</small>
          </span>
        </button>
      </li>)}</ul> : <p className="fmr-ag-nota">No tenés nada agendado para hoy.</p>)}
      <Boton tamano="ch" className="fmr-ag-ver-dia" onClick={() => onDia(hoy)}><FoxmindIcon name="eye" />Ver el día completo</Boton>
    </section>
    <section className="fmr-tarjeta fmr-ag-tarjeta" aria-labelledby="ag-viene-titulo">
      <h2 id="ag-viene-titulo">Lo que viene</h2>
      {estado(() => proximos.length ? <ul className="fmr-ag-renglones">{proximos.map(item => {
        const dia = inicioEn(item, zone);
        return <li key={claveItem(item)}>
          <button type="button" className="fmr-ag-renglon" aria-label={`${titulo(item)}, ${fechaLarga(dia)}, ${rango(item)}, ${tipoItem(item)}. Ver el día`} onClick={() => onDia(dia)}>
            <b className="fmr-ag-fecha" aria-hidden="true">{Number(dia.slice(8))}<small>{mesCorto(dia)}</small></b>
            <span className="fmr-ag-crece">
              <strong><i className={`fmr-ag-pt fmr-ag-${tonoItem(item, colores)}`} aria-hidden="true" />{titulo(item)}</strong>
              <small>{rango(item)} · {tipoItem(item)}</small>
            </span>
          </button>
        </li>;
      })}</ul> : <p className="fmr-ag-nota">Nada más en los próximos 30 días.</p>)}
    </section>
  </aside>;
}
