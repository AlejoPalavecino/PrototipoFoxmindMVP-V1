import type { GradingData } from '../../../../../../src/core/contracts/grading.ts';
import { validRubricScore } from '../ui/brujula-grading-rubric.tsx';

const coma = (valor: string) => valor.replace('.', ',');

/** La nota grande y, al lado, el campo para ajustarla. Se llama como función: la nota vive en el borrador de la corrección. */
export function tarjetaNota({ data, supportsFinal, hasRubric, override, overall, calculated, suggested, writable, dirty, onOverride, onOverall }: {
  data: GradingData; supportsFinal: boolean; hasRubric: boolean; override: string | null; overall: string; calculated?: string | null; suggested: string | null;
  writable: boolean; dirty: boolean; onOverride: (valor: string | null) => void; onOverall: (valor: string) => void;
}) {
  const trabajo = data.activity.type === 'ASSIGNMENT';
  const nota = (supportsFinal ? override ?? calculated ?? '' : trabajo ? overall : calculated ?? '');
  const invalida = !!override && !validRubricScore(override);
  const origen = !nota ? 'Todavía sin nota' : supportsFinal && override !== null ? 'Definida por vos' : hasRubric ? 'Según la rúbrica' : trabajo ? 'Definida por vos' : 'Según los puntos';
  return <section className="fmr-act-tarjeta fmr-cor-nota" aria-label="Valoración final">
    <div className="fmr-cor-nota-caja"><span>Nota</span>
      <p className="fmr-cor-nota-grande" aria-hidden="true">{coma(nota) || '—'}<small> / 10</small></p><p>{origen}</p></div>
    <div className="fmr-cor-nota-ajuste">
      {supportsFinal ? <label className="fmr-cor-campo fmr-cor-final">Ajustar la nota
        <input aria-label="Nota final" inputMode="decimal" disabled={!writable} aria-invalid={invalida || undefined} aria-describedby="nota-ayuda"
          value={coma(nota)} placeholder="Pendiente" onChange={event => onOverride(event.target.value.replace(',', '.'))} /></label>
        : trabajo ? <label className="fmr-cor-campo fmr-cor-final">Calificación general
          <input aria-label="Calificación general" inputMode="decimal" placeholder="Pendiente" value={coma(overall)} aria-describedby="nota-ayuda"
            disabled={!writable} onChange={event => onOverall(event.target.value.replace(',', '.'))} /></label> : null}
      {invalida ? <p className="fmr-falla" id="nota-ayuda" role="alert">Ingresá una nota de 0 a 10, con hasta dos decimales.</p>
        : <p className="fmr-ayuda" id="nota-ayuda">{!hasRubric && !trabajo
          ? `${calculated ? `Por puntos da ${coma(calculated)}.` : 'La nota por puntos aparece cuando completás los puntajes.'}${dirty ? ' Guardá para actualizar el cálculo.' : ''}`
          : 'De 0 a 10.'}{data.grade.finalGrade === null ? null : <> <span>{`Nota guardada: ${coma(data.grade.finalGrade)}`}</span></>}</p>}
      {hasRubric ? <button type="button" className="fmr-enlace" disabled={!writable || suggested === null}
        onClick={() => { if (suggested !== null) onOverride(suggested); }}>Usar nota sugerida{suggested ? ` (${coma(suggested)})` : ''}</button> : null}
      {supportsFinal && override !== null ? <button type="button" className="fmr-enlace" disabled={!writable} onClick={() => onOverride(null)}>Usar nota calculada</button> : null}
    </div>
  </section>;
}
