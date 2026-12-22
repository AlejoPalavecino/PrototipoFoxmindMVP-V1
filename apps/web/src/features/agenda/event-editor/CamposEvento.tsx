import type { EventColor } from '../../../../../../src/core/domain/agenda/index.ts';
import { EVENT_COLORS, EVENT_KINDS, agendaWeekday } from '../../../../../../src/core/domain/agenda/index.ts';
import { Desplegable, Marca } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { categoryLabels } from '../model/calendar.ts';
import { reminderLabels } from '../model/event-reminders.ts';
import { eventColorOptions } from '../model/event-colors.ts';
import { changeDraftEnd, changeDraftStart, changeDraftUntil, draftRepeat, toggleAllDay } from './event-draft.ts';
import { repeatPreview } from './event-summary.ts';
import type { DraftField, DraftIssue, EventDraft } from './event-draft-types.ts';
import { nombreZona } from '../model/evento.ts';
import { fechaDiaMes, fraseSerie, listaDias, nombreDia, ordinalSemana, tonoCategoria, tonoColor } from '../model/modelo.ts';
import type { ColoresTipo } from '../../../shared/colores-tipo-agenda.ts';

type Props = { draft: EventDraft; onChange: (draft: EventDraft) => void; issues: readonly DraftIssue[] };

/** El desplegable marca su error con las mismas referencias que `aria`. */
const errorDe = (issues: readonly DraftIssue[], field: DraftField) =>
  issues.some(issue => issue.field === field) ? { invalido: true, describedBy: `agenda-error-${field}` } : {};

/**
 * La serie en una frase, como en la maqueta: «Todos los martes, hasta el 29 de diciembre, de 10:00 a 11:00.».
 * Cada semana nombra el día del inicio («Todos los martes»); el resto, la frase del detalle.
 */
export function resumenSerie(draft: EventDraft): string {
  if (!draft.weekly || !/^\d{4}-\d{2}-\d{2}$/.test(draft.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(draft.until)) return '';
  const repeat = draftRepeat(draft);
  const frase = repeat.kind === 'WEEKLY' ? `Todos los ${listaDias([agendaWeekday(draft.startDate)])}` : fraseSerie(repeat, draft.startDate);
  const horario = draft.allDay || !draft.startTime || !draft.endTime ? '' : `, de ${draft.startTime} a ${draft.endTime}`;
  return `${frase}, hasta el ${fechaDiaMes(draft.until)}${horario}.`;
}

/** Marca un control con su error: el mismo `id` que usaba el editor anterior, para que el foco y el lector lo encuentren. */
export function aria(issues: readonly DraftIssue[], field: DraftField) {
  return issues.some(issue => issue.field === field) ? { 'aria-invalid': true as const, 'aria-describedby': `agenda-error-${field}` } : {};
}
export function Falla({ issues, field }: { issues: readonly DraftIssue[]; field: DraftField }) {
  const issue = issues.find(item => item.field === field);
  return issue ? <p className="fmr-falla" id={`agenda-error-${field}`}>{issue.message}</p> : null;
}

/** Opciones de repetición con la frase de la maqueta. «De lunes a viernes» sólo se ofrece si el inicio es un día hábil. */
export function opcionesRepeticion(startDate: string) {
  const valida = /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const dia = valida ? Number(startDate.slice(8)) : null;
  return [
    { value: 'NONE', label: 'No se repite' },
    { value: 'DAILY', label: 'Todos los días' },
    ...(!valida || agendaWeekday(startDate) <= 5 ? [{ value: 'WEEKDAYS', label: 'De lunes a viernes' }] : []),
    { value: 'WEEKLY', label: valida ? `Todas las semanas, los ${listaDias([agendaWeekday(startDate)])}` : 'Todas las semanas' },
    { value: 'MONTHLY', label: dia ? `Todos los meses, el día ${dia}` : 'Todos los meses' },
    { value: 'MONTHLY_WEEKDAY', label: valida ? `Todos los meses, el ${ordinalSemana(startDate)} ${nombreDia(startDate)}` : 'Todos los meses, el mismo día de la semana' },
    { value: 'CUSTOM', label: 'Personalizado: elegís los días' },
  ] as const;
}
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** «Qué días» de «Personalizado», como en la maqueta. El día del inicio queda marcado y fijo: es la primera fecha. */
function DiasSemana({ draft, onChange }: Pick<Props, 'draft' | 'onChange'>) {
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(draft.startDate) ? agendaWeekday(draft.startDate) : null;
  const elegidos = new Set([...(draft.weekdays ?? []), ...(inicio ? [inicio] : [])]);
  return <fieldset className="fmr-ag-colores fmr-ag-dias">
    <legend>Qué días</legend>
    <div className="fmr-ag-dias-sem">
      {DIAS_SEMANA.map((nombre, indice) => {
        const dia = indice + 1, fijo = dia === inicio;
        return <button key={dia} type="button" aria-pressed={elegidos.has(dia)} aria-label={nombre} title={fijo ? `${nombre}: el día del inicio` : nombre}
          disabled={fijo} onClick={() => onChange({ ...draft, weekdays: elegidos.has(dia)
            ? [...elegidos].filter(valor => valor !== dia) : [...elegidos, dia].sort((a, b) => a - b) })}>{nombre[0]}</button>;
      })}
    </div>
    <p className="fmr-ayuda">El día del inicio siempre se incluye.</p>
  </fieldset>;
}

/**
 * Campos del evento con el diseño nuevo. Las reglas son las del editor anterior: título de hasta 160, fin obligatorio,
 * día completo, eventos de varios días, aviso de la lista fija, repetición con final obligatorio y máximo 53, y la elección
 * de la hora repetida cuando cambia el horario. Con `unaFecha`, se edita una sola fecha de la serie y no hay repetición.
 */
/** El tilde del color elegido, como los círculos de la maqueta (corte 10 de la fidelidad); sólo se ve en el marcado. */
export const TildeColor = () => <i aria-hidden="true"><FoxmindIcon name="check" /></i>;

/** `coloresTipo` son los de «Cambiar colores» (12c): «Automático» muestra el color elegido para el tipo. */
export function CamposEvento({ draft, onChange, issues, unaFecha, coloresTipo }: Props & { unaFecha?: boolean; coloresTipo?: ColoresTipo }) {
  const elegido = draft.color === 'AUTO' ? null : draft.color;
  const colores: EventColor[] = EVENT_COLORS.filter(color => color !== 'YELLOW' || draft.color === 'YELLOW');
  const vista = repeatPreview(draft);
  return <>
    <div className="fmr-campo">
      <label htmlFor="ag-ev-titulo">Título</label>
      <input id="ag-ev-titulo" className="fmr-entrada" name="title" required autoFocus maxLength={160} value={draft.title}
        placeholder="Por ejemplo: preparar la clase del martes" onChange={e => onChange({ ...draft, title: e.target.value })} {...aria(issues, 'title')} />
      <Falla issues={issues} field="title" />
    </div>
    <div className="fmr-ag-fila fmr-ag-tipo-color">
      <div className="fmr-campo">
        <label htmlFor="ag-ev-tipo">Tipo de evento</label>
        <Desplegable ancho id="ag-ev-tipo-lista" botonId="ag-ev-tipo" label="Tipo de evento" name="category" value={draft.category}
          options={EVENT_KINDS.map(categoria => ({ value: categoria, label: categoryLabels[categoria] }))}
          onChange={value => onChange({ ...draft, category: value as EventDraft['category'] })} {...errorDe(issues, 'category')} />
        <Falla issues={issues} field="category" />
      </div>
      <fieldset className="fmr-ag-colores">
        <legend>Color</legend>
        <div>
          <label className={`fmr-ag-color fmr-ag-${tonoCategoria(draft.category, coloresTipo)}`} title={`Automático: el de «${categoryLabels[draft.category]}»`}>
            <input type="radio" name="color" value="AUTO" aria-label="Automático" checked={draft.color === 'AUTO'}
              onChange={() => onChange({ ...draft, color: 'AUTO' })} {...aria(issues, 'color')} /><TildeColor />
          </label>
          {colores.map(color => {
            const nombre = eventColorOptions.find(opcion => opcion.value === color)?.label ?? color;
            return <label key={color} className={`fmr-ag-color fmr-ag-${tonoColor(color)}`} title={nombre}>
              <input type="radio" name="color" value={color} aria-label={nombre} checked={draft.color === color}
                onChange={() => onChange({ ...draft, color })} {...aria(issues, 'color')} /><TildeColor />
            </label>;
          })}
        </div>
        <Falla issues={issues} field="color" />
      </fieldset>
    </div>
    <p className="fmr-ayuda fmr-ag-nota-color">{elegido
      ? <>Color propio de este evento. <button type="button" className="fmr-ag-enlace" onClick={() => onChange({ ...draft, color: 'AUTO' })}>Usar el de «{categoryLabels[draft.category]}»</button></>
      : `Es el color de «${categoryLabels[draft.category]}». Si elegís otro, vale sólo para este evento.`}</p>

    <div className="fmr-ag-fila fmr-ag-cuando">
      <div className="fmr-campo">
        <label htmlFor="ag-ev-fecha">Fecha</label>
        <input id="ag-ev-fecha" className="fmr-entrada" type="date" name="startDate" required value={draft.startDate}
          onChange={e => onChange(changeDraftStart(draft, { date: e.target.value }))} {...aria(issues, 'startDate')} />
        <Falla issues={issues} field="startDate" />
      </div>
      {!draft.allDay ? <>
        <div className="fmr-campo">
          <label htmlFor="ag-ev-desde">Desde</label>
          <input id="ag-ev-desde" className="fmr-entrada" type="time" name="startTime" required value={draft.startTime}
            onChange={e => onChange(changeDraftStart(draft, { time: e.target.value }))} {...aria(issues, 'startTime')} />
          <Falla issues={issues} field="startTime" />
        </div>
        <div className="fmr-campo">
          <label htmlFor="ag-ev-hasta">Hasta</label>
          <input id="ag-ev-hasta" className="fmr-entrada" type="time" name="endTime" required value={draft.endTime}
            onChange={e => onChange(changeDraftEnd(draft, { time: e.target.value }))} {...aria(issues, 'endTime')} />
          <Falla issues={issues} field="endTime" />
        </div>
      </> : null}
    </div>
    {draft.endDate !== draft.startDate || issues.some(issue => issue.field === 'endDate') ? <div className="fmr-campo">
      <label htmlFor="ag-ev-fin">Fecha de fin</label>
      <input id="ag-ev-fin" className="fmr-entrada" type="date" name="endDate" required value={draft.endDate}
        onChange={e => onChange(changeDraftEnd(draft, { date: e.target.value }))} {...aria(issues, 'endDate')} />
      <Falla issues={issues} field="endDate" />
    </div> : null}
    <div className="fmr-ag-fila fmr-ag-banderas">
      <Marca checked={draft.allDay} onChange={e => onChange(toggleAllDay(draft, e.target.checked))}>Todo el día</Marca>
      {!draft.allDay ? <p className="fmr-ayuda">{nombreZona(draft.zone)}</p> : null}
    </div>
    {!draft.allDay ? issues.filter(issue => issue.choices?.length).map(issue => <fieldset key={issue.field} className="fmr-ag-alcance">
      <legend>{issue.message}</legend>
      <p className="fmr-ayuda">El cambio de hora hace que este horario ocurra dos veces. Elegí cuál querés.</p>
      {issue.choices?.map(choice => <Marca radio key={choice.instant} name={`choice-${issue.field}`}
        checked={(issue.field === 'startTime' ? draft.startOffset : draft.endOffset) === choice.offsetMinutes}
        onChange={() => onChange({ ...draft, [issue.field === 'startTime' ? 'startOffset' : 'endOffset']: choice.offsetMinutes })}>{choice.label}</Marca>)}
    </fieldset>) : null}

    {!unaFecha ? <div className="fmr-campo">
      <label htmlFor="ag-ev-repite">Repetición</label>
      <Desplegable ancho id="ag-ev-repite-lista" botonId="ag-ev-repite" label="Repetición" name="repeat" value={draft.weekly ? (draft.frequency ?? 'WEEKLY') : 'NONE'}
        options={opcionesRepeticion(draft.startDate)}
        onChange={value => {
          const frecuencia = value as 'NONE' | NonNullable<EventDraft['frequency']>;
          onChange({ ...draft, weekly: frecuencia !== 'NONE', frequency: frecuencia === 'NONE' ? 'WEEKLY' : frecuencia });
        }} />
      {draft.weekly && draft.frequency === 'MONTHLY' ? <p className="fmr-ayuda">Los meses sin ese día se omiten.</p> : null}
      {draft.weekly && draft.frequency === 'MONTHLY_WEEKDAY' && /^\d{4}-\d{2}-(29|30|31)$/.test(draft.startDate)
        ? <p className="fmr-ayuda">Los meses sin un quinto {nombreDia(draft.startDate)} se omiten.</p> : null}
    </div> : null}
    {!unaFecha && draft.weekly && draft.frequency === 'CUSTOM' ? <DiasSemana draft={draft} onChange={onChange} /> : null}
    {!unaFecha && draft.weekly ? <>
      <div className="fmr-campo">
        <label htmlFor="ag-ev-hasta-dia">Repetir hasta (incluido)</label>
        <input id="ag-ev-hasta-dia" className="fmr-entrada" type="date" name="until" required min={draft.startDate} value={draft.until}
          onChange={e => onChange(changeDraftUntil(draft, e.target.value))} {...aria(issues, 'until')} />
        <Falla issues={issues} field="until" />
        <p className="fmr-ayuda">Hasta 53 fechas. La fecha final incluye ese día.</p>
      </div>
      {resumenSerie(draft) ? <p className="fmr-ag-resumen"><FoxmindIcon name="refresh" /><span>{resumenSerie(draft)}</span></p> : null}
      {vista ? <p className="fmr-ag-repaso" data-tipo={vista.overLimit ? 'error' : undefined} aria-live="polite">
        {vista.count} {vista.count === 1 ? 'fecha' : 'fechas'}{vista.overLimit ? ': supera el límite de 53' : ''}</p> : null}
    </> : null}

    <div className="fmr-campo">
      <label htmlFor="ag-ev-aviso">Avisarme</label>
      <Desplegable ancho id="ag-ev-aviso-lista" botonId="ag-ev-aviso" label="Avisarme" name="reminder" value={String(draft.reminderMinutes ?? '')}
        options={reminderLabels.map(opcion => ({ value: String(opcion.value ?? ''), label: opcion.label }))}
        onChange={value => onChange({ ...draft, reminderMinutes: reminderLabels.find(opcion => String(opcion.value ?? '') === value)?.value })} />
      {draft.allDay && draft.reminderMinutes !== undefined ? <p className="fmr-ayuda">El día empieza a medianoche · {nombreZona(draft.zone)}</p> : null}
    </div>
    <div className="fmr-campo">
      <label htmlFor="ag-ev-desc">Descripción <span className="fmr-ag-opcional">· opcional</span></label>
      <textarea id="ag-ev-desc" className="fmr-entrada" name="description" rows={3} maxLength={4000} value={draft.description}
        placeholder="Lo que quieras tener a mano ese día" onChange={e => onChange({ ...draft, description: e.target.value })} {...aria(issues, 'description')} />
      <Falla issues={issues} field="description" />
    </div>
  </>;
}
