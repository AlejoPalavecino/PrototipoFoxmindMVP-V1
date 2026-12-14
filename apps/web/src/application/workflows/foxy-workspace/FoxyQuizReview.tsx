import { useState } from 'react';
import { foxyQuizQuestionKind, type FoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { FoxyQuizPreview } from './foxy-quiz-preview';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import styles from './foxy-quiz-review.module.css';
import { Segmentado, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

export function FoxyQuizReview({ quiz, disabled, onEditPrompt }: {
  quiz: FoxyQuiz;
  disabled: boolean;
  onEditPrompt: (index: number, prompt: string) => Promise<boolean>;
}) {
  const [index, setIndex] = useState(0);
  const [preview, setPreview] = useState(false);
  const [feedback, setFeedback] = useState<number | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const question = quiz.questions[index] ?? quiz.questions[0]!;
  const kind = foxyQuizQuestionKind(question);
  function showQuestion(next: number) {
    setIndex(next);
    setFeedback(null);
    setDraft(null);
    setError('');
  }
  async function savePrompt() {
    if (!draft?.trim() || disabled) return;
    try {
      if (await onEditPrompt(index, draft.trim())) {
        setDraft(null);
        setError('');
        return;
      }
    } catch {
      // The editable consigna remains available to retry.
    }
    setError('No pudimos guardar la consigna. Podés volver a intentarlo.');
  }
  return <section className={styles.reader} aria-label="Revisión del quiz">
    <Segmentado etiqueta="Modo de lectura" clase={styles.modes} disabled={disabled || draft !== null} valor={preview ? 'estudiante' : 'docente'}
      onElegir={modo => { setPreview(modo === 'estudiante'); setFeedback(null); }}
      opciones={[{ valor: 'docente', contenido: 'Revisión docente' }, { valor: 'estudiante', contenido: 'Vista estudiante' }]} />
    <p>{preview ? quiz.instructions : quiz.objective}</p>
    <div className={styles.paper}>
      <Segmentado como="nav" etiqueta="Preguntas del borrador" clase={styles.modes} disabled={disabled || draft !== null} valor={index} onElegir={showQuestion}
        opciones={quiz.questions.map((_, position) => ({ valor: position, contenido: `Pregunta ${position + 1}` }))} />
      {draft !== null ? <form className={styles.editor} onSubmit={(event) => { event.preventDefault(); void savePrompt(); }}>
        <label>Consigna<textarea value={draft} maxLength={2000} required disabled={disabled}
          onChange={(event) => setDraft(event.currentTarget.value)} /></label>
        {error && <p role="alert">{error}</p>}
        <div className={styles.modes}>
          <button className={claseBoton()} type="button" disabled={disabled} onClick={() => {setDraft(null);setError('');}}>Cancelar</button>
          <button className={claseBoton({ variante: 'primario' })} type="submit" disabled={disabled || !draft.trim()}>Guardar consigna</button>
        </div>
      </form> : preview ? <FoxyQuizPreview key={index} question={question} /> : <>
        {kind !== 'SINGLE' && <p className={styles.kind}>{kind === 'MULTIPLE' ? 'Selección múltiple' : 'Desarrollo con criterios'}</p>}
        <h4>{question.prompt}</h4>
        <button type="button" className={claseBoton()} disabled={disabled} onClick={() => setDraft(question.prompt)}><FoxmindIcon name="edit" />Editar consigna</button>
        {'criteria' in question && <div className={styles.criteria}>
          <strong>Criterios de corrección</strong>
          <ul>{question.criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ul>
          <p>Se guardan con la actividad para la corrección asistida. Los estudiantes no los ven.</p>
        </div>}
        {question.options.length > 0 && <ul className={styles.reviewOptions}>
          {question.options.map((option, position) => <li key={position} className={styles.option}>
            <div><strong>{option.text}</strong>{option.correct && <span className={styles.correct}>Correcta</span>}
              {feedback === position && <p className={styles.feedback} role="status">{option.feedback}</p>}
            </div>
            <button type="button" className={claseBoton()} aria-expanded={feedback === position}
              onClick={() => setFeedback(feedback === position ? null : position)}>
              {feedback === position ? 'Ocultar devolución' : 'Ver devolución'}
            </button>
          </li>)}
        </ul>}
      </>}
    </div>
  </section>;
}
