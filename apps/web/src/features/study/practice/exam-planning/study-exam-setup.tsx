
import type { StudyDetail } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { TarjetasOpcion, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';

const steps = ['Fecha', 'Temas', 'Horarios'];
const duraciones = [
  { value: '15', titulo: '15 minutos', desc: 'Un repaso corto' },
  { value: '25', titulo: '25 minutos', desc: 'El ritmo de siempre' },
  { value: '40', titulo: '40 minutos', desc: 'Para ir a fondo' },
];

/**
 * The review setup in three short steps: what and when, which topics, and how much time.
 * Every stage stays in the form (hidden when not current) so going back keeps what was chosen.
 */
export function renderStudyExamSetup({ step, setStep, onNext, title, start, date, time, count, minutes, topics, allTopics, folderName, busy, saving, setTitle, setStart, setDate, setTime, setCount, setMinutes, setTopics, onClose, onDirty, onGenerate }: {
  step: number;
  setStep: (step: number) => void;
  onNext: () => void;
  title: string;
  start: string;
  date: string;
  time: string;
  count: number;
  minutes: number;
  topics: string[];
  allTopics: StudyDetail['folder']['units'][number]['topics'];
  folderName: string;
  busy: boolean;
  saving: boolean;
  setTitle: (value: string) => void;
  setStart: (value: string) => void;
  setDate: (value: string) => void;
  setTime: (value: string) => void;
  setCount: (value: number) => void;
  setMinutes: (value: number) => void;
  setTopics: (value: string[]) => void;
  onClose?: () => void;
  onDirty: () => void;
  onGenerate: () => void;
}) {
  const allChosen = allTopics.length > 0 && allTopics.every((topic) => topics.includes(topic.id));
  return (<form className="fmr-estudio-form" onSubmit={(event) => {
    event.preventDefault();
    // Enter on an early step moves forward; only the last step prepares the plan.
    if (step < 3) onNext();
    else onGenerate();
  }} onChange={onDirty}>
    <ol className="fmr-hz-etapas" aria-label="Pasos para organizar tu repaso">
      {steps.map((label, index) => {
        const number = index + 1;
        return <li key={label} aria-current={number === step ? 'step' : undefined} data-estado={number < step ? 'hecha' : number === step ? 'ahora' : 'falta'}>
          {number < step
            ? <button type="button" className="fmr-estudio-paso" disabled={busy || saving} onClick={() => setStep(number)}
              aria-label={`Volver al paso ${number}: ${label}`}><b aria-hidden="true"><FoxmindIcon name="check" /></b><span>{label}</span></button>
            : <span className="fmr-estudio-paso"><b aria-hidden="true">{number}</b><span>{label}</span></span>}
        </li>;
      })}
    </ol>
    <fieldset disabled={busy || saving}>
      <div className="fmr-estudio-s-plan-stage" hidden={step !== 1}>
        <p className="fmr-estudio-sub">Contanos para qué te preparás y cuándo. Foxy reparte el repaso hasta ese día.</p>
        <label className="fmr-estudio-campo">
          ¿Para qué te estás preparando?
          <input
            className="fmr-entrada"
            autoFocus
            required
            maxLength={120}
            value={title}
            placeholder="Por ejemplo: evaluación sobre los temas de tu carpeta"
            onChange={(event) => setTitle(event.target.value)} />
        </label>
        <div className="fmr-estudio-par">
          <label className="fmr-estudio-campo">
            Empezar el
            <input
              className="fmr-entrada"
              type="date"
              required
              value={start}
              onChange={(event) => setStart(event.target.value)} />
          </label>
          <label className="fmr-estudio-campo">
            Fecha de la evaluación
            <input
              className="fmr-entrada"
              type="date"
              required
              value={date}
              onChange={(event) => setDate(event.target.value)} />
          </label>
        </div>
      </div>
      <div className="fmr-estudio-s-plan-stage" hidden={step !== 2}>
        <fieldset className="fmr-estudio-opciones fmr-estudio-s-plan-topics">
          <legend>¿Qué temas querés incluir?</legend>
          <button type="button" className={`${claseBoton({ tamano: 'ch' })} fmr-estudio-s-plan-all`} onClick={() => setTopics(allChosen ? [] : allTopics.map((topic) => topic.id))}>
            {allChosen ? 'Quitar todos' : 'Elegir todos'}
          </button>
          <div>
            {allTopics.map((topic) => (<label key={topic.id} className="fmr-estudio-marca">
              <input type="checkbox" aria-label={topic.title} checked={topics.includes(topic.id)} onChange={(event) => setTopics(event.target.checked
                ? [...topics, topic.id]
                : topics.filter((id) => id !== topic.id))} />
              {topic.title}
            </label>))}
          </div>
        </fieldset>
      </div>
      <div className="fmr-estudio-s-plan-stage" hidden={step !== 3}>
        <TarjetasOpcion name="review-minutes" label="Tiempo por sesión" value={String(minutes)} onChange={(value) => setMinutes(Number(value))}
          options={duraciones} />
        <div className="fmr-estudio-par">
          <div className="fmr-estudio-campo">
            <span id="review-count-label">Cantidad de sesiones</span>
            <div className="fmr-estudio-contador" role="group" aria-labelledby="review-count-label">
              <button type="button" className={claseBoton({ tamano: 'ch' })} aria-label="Una sesión menos" disabled={count <= 2}
                onClick={() => { setCount(count - 1); onDirty(); }}><FoxmindIcon name="minus" /></button>
              <input className="fmr-entrada" aria-labelledby="review-count-label" required type="number" min={2} max={5} value={count}
                onChange={(event) => setCount(Number(event.target.value))} />
              <button type="button" className={claseBoton({ tamano: 'ch' })} aria-label="Una sesión más" disabled={count >= 5}
                onClick={() => { setCount(count + 1); onDirty(); }}><FoxmindIcon name="plus" /></button>
            </div>
          </div>
          <label className="fmr-estudio-campo">
            Horario preferido
            <input
              className="fmr-entrada"
              type="time"
              required
              value={time}
              onChange={(event) => setTime(event.target.value)} />
          </label>
        </div>
        <p className="fmr-estudio-nota-pie">
          {folderName} · Vas a ver la propuesta y elegir qué sesiones van a tu Agenda.
        </p>
      </div>
    </fieldset>
    <footer className="fmr-estudio-pie">
      <button type="button" className={claseBoton()} disabled={busy || saving} onClick={() => (step > 1 ? setStep(step - 1) : onClose?.())}>
        {step > 1 ? 'Atrás' : 'Cancelar'}
      </button>
      {/* Distinct keys: reusing one element would turn it into the submit button mid-click and send the form. */}
      {step < 3
        ? <button key="next" type="button" className={claseBoton({ variante: 'primario' })} disabled={busy || saving} onClick={onNext}>
          Siguiente <FoxmindIcon name="arrow-right" />
        </button>
        : <button key="submit" type="submit" className={claseBoton({ variante: 'primario' })} disabled={busy || saving}>
          <FoxmindIcon name="spark" />
          Preparar mi plan
        </button>}
    </footer>
  </form>);

}
