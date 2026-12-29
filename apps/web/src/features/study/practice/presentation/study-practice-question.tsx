import { readableLine } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { RefObject } from 'react';
import type { StudyPractice } from '../../model/study-contracts.ts';

import { studyAnswerValue } from '../../model/study-transitions.ts';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { Marca } from '../../../../../../shared-ui/rediseno/index.ts';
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
  const marcada = (id: string) => Array.isArray(given) ? given.includes(id) : given === id;
  const claseOpcion = (id: string) => !checked ? 'fmr-practica-op' : question.correctOptionIds?.includes(id) ? 'fmr-practica-op fmr-es-bien'
    : marcada(id) ? 'fmr-practica-op fmr-es-mal' : 'fmr-practica-op';
  return (<section className="fmr-practica-pregunta">
    <p>
      Pregunta {index + 1} de {total}
      {question.type === 'TRUE_FALSE' && ' · Verdadero o falso'}
      {question.type === 'MULTIPLE' && ' · Selección múltiple · puede haber más de una'}
      {question.type === 'SINGLE' && ' · Opción única'}
      {question.type === 'DEVELOPMENT' && (long ? ' · Desarrollo extenso' : ' · Desarrollo corto')}
    </p>
    <fieldset disabled={busy || checked}>
      <legend ref={heading as RefObject<HTMLLegendElement>} tabIndex={-1}>
        {readableLine(question.prompt)}
      </legend>
      {question.type === 'DEVELOPMENT' ? (<label className="fmr-estudio-campo">
        Tu respuesta
        <textarea
          className="fmr-entrada"
          placeholder={long ? 'Escribí tu desarrollo' : undefined}
          rows={long ? 12 : 5}
          maxLength={20000}
          value={String(answers[question.id] ?? '')}
          onChange={(event) => change(question.id, event.target.value)} />
      </label>) : (<div className={question.type === 'TRUE_FALSE' ? 'fmr-practica-vf' : 'fmr-practica-ops'}>
        {question.options?.map((option, optionIndex) => (<label key={option.id} className={claseOpcion(option.id)}>
        <input
          type={question.type === 'MULTIPLE' ? 'checkbox' : 'radio'}
          name={question.id}
          checked={marcada(option.id)}
          onChange={(event) => change(question.id, studyAnswerValue(question.type, answers[question.id], option.id, event.target.checked))} />
        <span className="fmr-practica-letra" aria-hidden="true">
          {question.type === 'TRUE_FALSE' ? <FoxmindIcon name={/^verdader/iu.test(option.text) ? 'check' : 'close'} /> : String.fromCharCode(65 + optionIndex)}
        </span>
        <span className="fmr-practica-texto">{readableLine(option.text)}</span>
        {checked && question.correctOptionIds?.includes(option.id) && <strong className="fmr-etq" data-tipo="dado">Correcta</strong>}
      </label>))}
      </div>)}
    </fieldset>
    {question.type === 'TRUE_FALSE' && onJustification && <label className="fmr-estudio-campo">
      Justificá tu elección
      <textarea className="fmr-entrada" rows={3} maxLength={5000} disabled={busy} value={justification}
        onChange={(event) => onJustification(event.target.value)} />
      <small className="fmr-ayuda">Foxy la revisa junto con las respuestas de desarrollo cuando finalizás.</small>
    </label>}
    {onUnsure && <Marca checked={unsure} disabled={busy} onChange={(event) => onUnsure(event.target.checked)}>No estoy seguro</Marca>}
    {checked && <div className={`fmr-practica-dev ${isCorrect ? 'fmr-es-bien' : 'fmr-es-mal'}`} role="status">
      <FoxmindIcon name={isCorrect ? 'check' : 'chat'} />
      <div>
        <strong>{isCorrect ? 'Bien.' : 'Todavía no.'}</strong>
        {(selectedFeedback || question.explanation) && <FoxyMarkdown markdown={selectedFeedback || question.explanation || ''} />}
      </div>
    </div>}
  </section>);

}
