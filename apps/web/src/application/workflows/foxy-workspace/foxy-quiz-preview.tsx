import { useState } from 'react';
import { foxyQuizQuestionKind, type FoxyQuizQuestion } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import styles from './foxy-quiz-review.module.css';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

/** What the student sees. Nothing is saved: the teacher only checks how the question reads and what feedback it gives. */
export function FoxyQuizPreview({ question }: { question: FoxyQuizQuestion }) {
  const kind = foxyQuizQuestionKind(question);
  const [selected, setSelected] = useState<number[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  if (kind === 'DEVELOPMENT') return <fieldset className={styles.options}>
    <legend>{question.prompt}</legend>
    <label className={styles.answer}>Respuesta<textarea rows={4} maxLength={5000} placeholder="Acá escribe el estudiante." /></label>
    <p className={styles.feedback}>Esta pregunta la corregís vos con los criterios; el estudiante no los ve.</p>
  </fieldset>;
  const multiple = kind === 'MULTIPLE';
  const choose = (position: number) => {
    setConfirmed(false);
    setSelected(current => !multiple ? [position] : current.includes(position) ? current.filter(item => item !== position) : [...current, position]);
  };
  return <fieldset className={styles.options}>
    <legend>{question.prompt}</legend>
    {multiple && <p className={styles.hint}>Marcá todas las opciones correctas.</p>}
    {question.options.map((option, position) => <label key={position} className={styles.option}>
      <input type={multiple ? 'checkbox' : 'radio'} name="foxy-quiz-preview" checked={selected.includes(position)} onChange={() => choose(position)} />
      <span>{option.text}</span>
    </label>)}
    <button type="button" className={claseBoton({ variante: 'primario' })} disabled={!selected.length || confirmed} onClick={() => setConfirmed(true)}>Confirmar respuesta</button>
    {confirmed && <div role="status">
      {selected.slice().sort((left, right) => left - right).map(position =>
        <p key={position} className={styles.feedback}>{multiple && <strong>{question.options[position]?.text}: </strong>}{question.options[position]?.feedback}</p>)}
    </div>}
  </fieldset>;
}
