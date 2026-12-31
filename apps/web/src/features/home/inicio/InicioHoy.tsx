import { useEffect, useEffectEvent, useState } from 'react';
import type { EventColor, EventKind } from '../../../../../../src/core/domain/agenda/index.ts';
import { useColoresTipo, type ColoresTipo } from '../../../shared/colores-tipo-agenda.ts';
import type { AgendaItem, HomeResponse, HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { claseBoton, EstadoCarga, EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import type { HomeAgendaReader } from '../api/home-api.ts';
import { readHomeDay } from '../dashboard/home-daily-agenda.ts';
import { homeAgendaTime, homeCalendarWeek, homeEventDuration, homeGreetingDate } from '../model/home-presentation.ts';

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const mesDe = (fecha: string) => new Date(`${fecha}T12:00Z`).toLocaleDateString('es-AR', { month: 'long', timeZone: 'UTC' });
const COLOR: Record<EventColor, string> = {
  BLUE: 'blue', GREEN: 'green', YELLOW: 'yellow', ORANGE: 'orange', RED: 'red', PINK: 'pink', PURPLE: 'purple', GRAPHITE: 'graphite',
};
/** Los siete tipos de la agenda (AG-1), con su nombre. El color de cada tipo es el de la agenda, con «Cambiar colores» (12c). */
const TIPO: Record<EventKind, string> = {
  CLASS: 'Clase', MEETING: 'Reunión', ACTIVITY: 'Tarea', EVALUATION: 'Evaluación', STUDY: 'Estudio', REMINDER: 'Recordatorio', OTHER: 'Otro',
};
const SESION = ['AUTH_REQUIRED', 'EMAIL_VERIFICATION_REQUIRED', 'FORBIDDEN'];

function color(item: AgendaItem, colores: ColoresTipo) {
  if (item.color) return COLOR[item.color];
  if (item.source === 'ACADEMIC_DEADLINE') return COLOR[colores.DEADLINE];
  return item.category ? COLOR[colores[item.category]] : 'graphite';
}
function detalle(item: AgendaItem, timeZone: string) {
  const partes = [item.source === 'ACADEMIC_DEADLINE' ? 'Entrega' : item.category ? TIPO[item.category] : 'Personal'];
  if (!item.allDay && item.startAt && item.endAt) {
    const duracion = homeEventDuration(item.startAt, item.endAt);
    if (duracion) partes.push(duracion);
    partes.push(`hasta las ${homeAgendaTime({ ...item, startAt: item.endAt }, timeZone)}`);
  }
  return partes.join(' · ');
}

/**
 * «Hoy» (corte 4, parte 4c.2), compartido por los dos roles como pide la especificación: tira de cinco días, los
 * eventos del día local con horario, duración y color (también los que ya pasaron), «Ver agenda» y «Crear evento».
 * Un error nunca se muestra como un día vacío.
 */
export function InicioHoy({ data, agendaClient, ocupado = false, onAction, onAgenda, onUnauthorized }: {
  data: Pick<HomeResponse, 'generatedAt' | 'timeZone' | 'subjectId'>; agendaClient?: HomeAgendaReader; ocupado?: boolean;
  onAction: (target: HomeTarget) => void; onAgenda: () => void; onUnauthorized: () => void;
}) {
  const [revision, setRevision] = useState(0), colores = useColoresTipo();
  // La carga se deduce: hay lectura para el día y el intento actuales o no. El efecto sólo cambia estado cuando responde la red.
  const clave = `${data.subjectId}|${data.generatedAt}|${data.timeZone}|${revision}`;
  const [lectura, setLectura] = useState<{ clave: string; dia?: { events: AgendaItem[]; dates: Set<string> }; fallo?: true } | null>(null);
  const vencida = useEffectEvent(() => onUnauthorized());
  useEffect(() => {
    if (!agendaClient) return;
    const controller = new AbortController();
    void readHomeDay(agendaClient, data.generatedAt, data.timeZone, controller.signal)
      .then(resultado => { if (!controller.signal.aborted) setLectura({ clave, dia: { events: resultado.events, dates: resultado.dates } }); })
      .catch(error => {
        if (controller.signal.aborted) return;
        setLectura({ clave, fallo: true });
        if (SESION.includes((error as { code?: string })?.code ?? '')) vencida();
      });
    return () => controller.abort();
  }, [agendaClient, data.generatedAt, data.timeZone, clave]);
  const actual = lectura?.clave === clave ? lectura : null;
  const dia = actual?.dia ?? null, fallo = !agendaClient || Boolean(actual?.fallo);

  return <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby="inicio-hoy-titulo" aria-busy={(!dia && !fallo) || undefined}>
    <header className="fmr-inicio-cabeza">
      <div><h2 id="inicio-hoy-titulo">Hoy</h2><p className="fmr-inicio-sub">{homeGreetingDate(data.generatedAt, data.timeZone)}</p></div>
      <button type="button" className="fmr-enlace" onClick={onAgenda}>Ver agenda</button>
    </header>
    <nav aria-label="Abrir un día en la agenda"><ol className="fmr-inicio-semana">
      {homeCalendarWeek(data.generatedAt, data.timeZone).map((d, indice) => <li key={d.date}>
        <a href={`/agenda?date=${d.date}&view=day`} aria-current={d.today ? 'date' : undefined}>
          <span>{DIAS[indice]}</span>{' '}<b>{d.day}</b>
          <span className="fmr-solo-lector">{` de ${mesDe(d.date)}, ver agenda${dia?.dates.has(d.date) ? ', con eventos' : ''}`}</span>
          {dia?.dates.has(d.date) ? <i className="fmr-inicio-dia-punto" aria-hidden="true" /> : null}
        </a>
      </li>)}
    </ol></nav>
    {fallo ? <EstadoError titulo="No pudimos cargar tu agenda." onReintentar={() => setRevision(valor => valor + 1)} />
      : !dia ? <EstadoCarga texto="Cargando tu día…" filas={2} />
        : !dia.events.length ? <p className="fmr-inicio-pozo">No tenés nada agendado para hoy.</p>
          : <ol className="fmr-inicio-horario">{dia.events.map((item, indice) => <li key={item.id}>
            <button type="button" className={`fmr-inicio-evento fmr-inicio-ev-${color(item, colores)}`} disabled={ocupado}
              onClick={() => onAction(item.target)} aria-label={`Ver evento ${item.title}`} aria-describedby={`hoy-${indice}-hora hoy-${indice}-detalle`}>
              <time id={`hoy-${indice}-hora`}>{homeAgendaTime(item, data.timeZone)}</time>
              <span className="fmr-inicio-crece"><strong>{item.title}</strong><small id={`hoy-${indice}-detalle`}>{detalle(item, data.timeZone)}</small></span>
            </button>
          </li>)}</ol>}
    <a className={claseBoton({ tamano: 'ch', ancho: true })} href="/agenda?create=1"><FoxmindIcon name="plus" />Crear evento</a>
  </section>;
}
