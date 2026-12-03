import type { RefObject } from 'react';
import type { StudyPractice } from '../../model/study-contracts.ts';

import { studyAnswerValue } from '../../model/study-transitions.ts';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { practiceAnswerIsCorrect } from './study-practice-results.ts';
export function renderStudyPracticeQuestion({ question, index, total, busy, checked, heading, answers, change,
  justification = '', unsure = false, onJustification, onUnsure }: {
  question: StudyPractice['questions'][number];
  index: number;
  total: number;
  busy: boolean;
  checked: boolean;
  heading: RefObject<HTMLElement | null>;
  answers: Record<string, string | string[]>;
  change: (id: string, value: string | string[]) => void;
  /** F1: justificación de verdadero o falso y marca «no estoy seguro». */
  justification?: string;
  unsure?: boolean;
  onJustification?: (value: string) => void;
  onUnsure?: (value: boolean) => void;
}) {
  const long = question.length === 'LONG';
  const given = answers[question.id];
  const isCorrect = checked && practiceAnswerIsCorrect(question, given);
  const selectedFeedback = Array.isArray(given)
    ? question.optionFeedback?.filter(item => given.includes(item.optionId)).map(item => item.text).join('\n\n')
    : undefined;
  return (<section className="study-exact-practice-question">
    <p>
      Pregunta {index + 1} de {total}
      {question.type === 'TRUE_FALSE' && ' · Verdadero o falso'}
      {question.type === 'DEVELOPMENT' && (long ? ' · Desarrollo extenso' : ' · Desarrollo corto')}
    </p>
    <fieldset disabled={busy || checked}>
      <legend ref={heading as RefObject<HTMLLegendElement>} tabIndex={-1}>
        {question.prompt}
      </legend>
      {question.type === 'DEVELOPMENT' ? (<label>
        Tu respuesta
        <textarea
          rows={long ? 12 : 5}
          maxLength={20000}
          value={String(answers[question.id] ?? '')}
          onChange={(event) => change(question.id, event.target.value)} />
      </label>) : (question.options?.map((option, optionIndex) => (<label className="study-exact-question-option" key={option.id}>
        <input
          type={question.type === 'MULTIPLE' ? 'checkbox' : 'radio'}
          name={question.id}
          checked={Array.isArray(answers[question.id])
            ? (answers[question.id] as string[]).includes(option.id)
            : answers[question.id] === option.id}
          onChange={(event) => change(question.id, studyAnswerValue(question.type, answers[question.id], option.id, event.target.checked))} />
        <span className="study-option-letter" aria-hidden="true">{String.fromCharCode(65 + optionIndex)}</span>
        <span className="study-option-text">{option.text}</span>
        {checked && question.correctOptionIds?.includes(option.id) && <strong className="study-practice-option-key">Correcta</strong>}
      </label>)))}
    </fieldset>
    {question.type === 'TRUE_FALSE' && onJustification && <label className="study-practice-justification">
      Justificá tu elección
      <textarea rows={3} maxLength={5000} disabled={busy} value={justification}
        onChange={(event) => onJustification(event.target.value)} />
      <small>Foxy la revisa junto con las respuestas de desarrollo cuando finalizás.</small>
    </label>}
    {onUnsure && <label className="study-practice-unsure">
      <input type="checkbox" checked={unsure} disabled={busy} onChange={(event) => onUnsure(event.target.checked)} />
      No estoy seguro
    </label>}
    {checked && <div className={`study-practice-inline-feedback ${isCorrect ? 'is-correct' : 'needs-review'}`} role="status">
      <FoxmindIcon name={isCorrect ? 'check' : 'chat'} />
      <div>
        <strong>{isCorrect ? 'Correcto' : 'Revisemos la respuesta'}</strong>
        {(selectedFeedback || question.explanation) && <FoxyMarkdown markdown={selectedFeedback || question.explanation || ''} />}
      </div>
    </div>}
  </section>);

}
