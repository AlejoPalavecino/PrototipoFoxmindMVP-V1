import type { EvaluationRubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import type { RubricMark } from '../../../../../../src/core/domain/grading/rubric-marks.ts';
import { rubricSuggestion } from '../../../../../../src/core/domain/grading/rubric-marks.ts';
export const validRubricScore = (value: string) => /^(?:[0-9](?:\.\d{1,2})?|10(?:\.0{1,2})?)$/.test(value);
export function rubricInputs(criteria: EvaluationRubric, marks: Record<number, string>): RubricMark[] {
  return criteria.map((_, criterionIndex) => ({ criterionIndex, score: marks[criterionIndex] || null }));
}
export function liveRubricSuggestion(criteria: EvaluationRubric, marks: Record<number, string>): string | null {
  try { return rubricSuggestion(criteria, rubricInputs(criteria, marks)); } catch { return null; }
}
/** Niveles de la rúbrica (AT-13): se guardan como 10, 6,5 y 3 en `rubricMarks`, sin cambiar el contrato. */
export const rubricLevels = [['Logrado', '10'], ['En proceso', '6.5'], ['Inicial', '3']] as const;
const sameScore = (a: string, b: string) => validRubricScore(a) && Number(a) === Number(b);
/** Nombre del nivel de un puntaje guardado; un puntaje anterior que no coincide con ningún nivel se muestra como número. */
export function rubricLevelName(score: string) {
  return rubricLevels.find(([, value]) => sameScore(score, value))?.[0] ?? null;
}
const coma = (value: string) => value.replace('.', ',');
/** Lo que suma un criterio sobre 10: su peso, dicho en puntos. */
const puntos = (weight: number) => coma(String(Math.round(Number(weight)) / 10));
export function BrujulaRubricScoring({ criteria, marks, disabled, onChange }: {
  criteria: EvaluationRubric; marks: Record<number, string>; disabled: boolean; onChange: (index: number, score: string) => void;
}) {
  const suggested = liveRubricSuggestion(criteria, marks);
  const hechos = criteria.filter((_, index) => !!marks[index]).length;
  return <fieldset className="fmr-act-tarjeta fmr-cor-rubrica" disabled={disabled}><legend className="fmr-solo-lector">Rúbrica</legend>
    <div className="fmr-cor-rubrica-cab"><h2>Rúbrica</h2><span>{hechos} de {criteria.length} criterios</span></div>
    <div className="fmr-cor-criterios">{criteria.map((criterion, index) => {
      const value = marks[index] ?? '', nivel = value ? rubricLevelName(value) : null;
      return <div className="fmr-cor-criterio" key={index}>
        <div className="fmr-cor-criterio-cab"><strong>{criterion.name}</strong><span>hasta {puntos(criterion.weight)} pts</span></div>
        {criterion.description ? <p>{criterion.description}</p> : null}
        <div className="fmr-cor-niveles" role="radiogroup" aria-label={`Nivel de ${criterion.name}`}>
          {rubricLevels.map(([nombre, puntaje]) => <button key={nombre} type="button" role="radio" aria-checked={nivel === nombre}
            onClick={() => onChange(index, puntaje)}>{nombre}</button>)}
        </div>
        {value && !nivel ? <small className="fmr-cor-anterior">{validRubricScore(value)
          ? `Puntaje anterior: ${coma(value)} / 10. Elegí un nivel para reemplazarlo.` : 'El puntaje guardado no es válido. Elegí un nivel.'}</small> : null}
      </div>;
    })}</div>
    <p className="fmr-cor-sugerida">{suggested === null ? 'Completá los criterios para obtener la nota sugerida, o ajustá la nota a mano. ' : 'Nota ponderada sugerida: '}
      <output aria-live="polite">{suggested ? `${coma(suggested)} / 10` : ''}</output></p>
  </fieldset>;
}
export function BrujulaPublishedRubric({ snapshot, marks }: { snapshot?: EvaluationRubric | null; marks?: RubricMark[] }) {
  if (!snapshot?.length) return null;
  return <section className="fmr-act-tarjeta fmr-cor-rubrica" aria-label="Evaluación por criterios publicada"><h2>Evaluación por criterios</h2>
    <dl className="fmr-cor-criterios">{snapshot.map((criterion, index) => {
      const score = marks?.find(mark => mark.criterionIndex === index)?.score, nivel = score == null ? null : rubricLevelName(score);
      return <div className="fmr-cor-criterio" key={index}><dt><strong>{criterion.name}</strong><span>hasta {puntos(criterion.weight)} pts</span>
        {criterion.description ? <small>{criterion.description}</small> : null}</dt>
        <dd>{score == null ? 'Sin puntaje registrado' : <span className="fmr-act-etq"
          data-tono={nivel === 'Logrado' ? 'ok' : nivel === 'En proceso' ? 'aviso' : undefined}>
          {nivel ? `${nivel} · ${coma(score)} / 10` : `${coma(score)} / 10`}</span>}</dd></div>;
    })}</dl>
  </section>;
}
