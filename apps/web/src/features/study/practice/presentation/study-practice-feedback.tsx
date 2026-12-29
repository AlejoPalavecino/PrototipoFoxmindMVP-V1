import { readableLine } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { RefObject } from 'react';
import type { StudyPractice } from '../../model/study-contracts.ts';

import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { Boton, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';
import { NotaInforme } from './study-practice-nota.tsx';
import { practiceQuestionOutcomes } from './study-practice-results.ts';
import { renderStudyPracticeReport } from './study-practice-report-view.tsx';
import { buildPracticeReport } from './study-practice-report.ts';
import { developmentErrorLabels, developmentLevelLabels, practiceEvaluations, type StudyDevelopmentEvaluation } from '../../model/study-practice-options.ts';

/** F1 (D4): la devolución de desarrollo por niveles, sin nota, con la cita de la fuente que lo resuelve. */
function Evaluation({ evaluation }: { evaluation: StudyDevelopmentEvaluation }) {
  return <div className="fmr-practica-evaluacion" data-nivel={evaluation.level}>
    <p><strong>{developmentLevelLabels[evaluation.level]}</strong>
      {evaluation.errorType && <span> · Tipo de error: {developmentErrorLabels[evaluation.errorType]}</span>}</p>
    {evaluation.strengths && <p>Lo que estuvo bien: {evaluation.strengths}</p>}
    {evaluation.missing && <p>Lo que faltó: {evaluation.missing}</p>}
    {evaluation.sourceQuote && <blockquote className="fmr-extracto">«{evaluation.sourceQuote}»</blockquote>}
    <p>La próxima vez: {evaluation.nextTime}</p>
  </div>;
}

function formatModelFeedback(markdown: string): string {
  // Older model output can contain a serialized break or a stray marker on a feedback label.
  // Match structural breaks and labels outside code so examples can keep their literal notation.
  return markdown.split(/(`+[^`]*`+)/u).map((part, index) => index % 2 ? part : part
    .replace(/(?<!\\)(?:(?:\\r)?\\n){2,}[ \t]*/gu, '\n\n')
    .replace(/(?<!\\)(?:\\r)?\\n[ \t]*(?=\**(?:aciertos?|mejoras?(?: prioritarias?)?|próximo paso):)/giu, '\n\n')
    .replace(/(?<!\\)(?:\\r)?\\n[ \t]*(?=#{1,6} |[-+*] |\d+[.)] )/gu, '\n')
    .replace(/^([ \t]*(?:aciertos?|mejoras?(?: prioritarias?)?|próximo paso):)\*(?=[ \t]|$)/gimu, '$1')
  ).join('');
}

function formatResult(value: unknown): string {
  if (value == null)
    return 'La devolución todavía no está disponible.';
  if (typeof value === 'string')
    return value;
  if (Array.isArray(value))
    return value.map(formatResult).join('\n');
  if (typeof value === 'object' && 'markdown' in value)
    return String((value as {
      markdown: unknown;
    }).markdown);
  if (typeof value === 'object' && 'status' in value)
    return (value as {
      status: string;
    }).status === 'PENDING'
      ? 'La devolución orientativa está pendiente.'
      : 'Podés reintentar la devolución.';
  if (typeof value === 'object')
    return Object.entries(value)
      .map(([key, val]) => `${({
        correct: 'Correctas',
        total: 'Total',
        feedback: 'Devolución',
        explanation: 'Explicación',
        score: 'Resultado',
        questionId: 'Pregunta',
        orientative: 'Orientativa'

      } as Record<string, string>)[key] ?? key}: ${formatResult(val)}`)
      .join('\n');
  return String(value);

}
export function renderStudyPracticeFeedback({ practice, attempts, onSelectAttempt, heading, hasDevelopmentAnswers, answerText, feedbackComplete, busy, onRetryFeedback, missedTopics = [], onPracticeMissed, onPlanReview,
  topicTitles, onReviewTopic }: {
  practice: StudyPractice;
  attempts: StudyPractice[];
  onSelectAttempt?: (id: string) => void;
  heading: RefObject<HTMLElement | null>;
  hasDevelopmentAnswers: boolean;
  answerText: (id: string) => string;
  feedbackComplete: boolean;
  busy: boolean;
  onRetryFeedback: () => void;
  missedTopics?: string[];
  onPracticeMissed?: (topicIds: string[]) => void;
  onPlanReview?: (topicIds: string[]) => void;
  topicTitles?: Readonly<Record<string, string>>;
  onReviewTopic?: (topicId: string) => void;
}) {
  const outcomes = practiceQuestionOutcomes(practice.result);
  const evaluations = practiceEvaluations(practice.feedback);
  const report = buildPracticeReport(practice, topicTitles);
  const unsure = new Set(practice.unsureQuestionIds ?? []);
  const correct = [...outcomes.values()].filter((score) => score === 1).length;
  return (<section className="fmr-practica-revision">
    <h2 ref={heading as RefObject<HTMLHeadingElement>} tabIndex={-1}>
      Tu orientación
    </h2>
    {report.items.length > 0 && <NotaInforme bien={report.counts.ACHIEVED} total={report.items.length} pendientes={report.counts.PENDING} repasar={report.missed.length} />}
    <p>{outcomes.size > 0 && outcomes.size < report.items.length && <strong>De las que se corrigen solas, {correct} de {outcomes.size} correctas. </strong>}Revisá el porqué de cada respuesta.</p>
    {onSelectAttempt && attempts.length > 1 && <div className="fmr-practica-intentos" role="group" aria-label="Intentos completados">
      {attempts.map((attempt) => <button key={attempt.id} type="button" className={claseBoton({ tamano: 'ch' })} aria-pressed={attempt.id === practice.id}
        disabled={busy} onClick={() => onSelectAttempt(attempt.id)}>Intento {attempt.attemptNumber ?? 1}</button>)}
    </div>}
    {hasDevelopmentAnswers && !evaluations.size && <div className="fmr-practica-orientacion">
      <FoxyMarkdown markdown={formatModelFeedback(formatResult(practice.feedback))} />
    </div>}
    <ol className="fmr-practica-resultados">
      {practice.questions.map((question, index) => {
        const score = outcomes.get(question.id), evaluation = evaluations.get(question.id);
        const level = question.type === 'DEVELOPMENT' && evaluation ? developmentLevelLabels[evaluation.level] : undefined;
        const label = (level ?? (score === 1 ? 'Correcta' : score === undefined ? 'Desarrollo' : score === 0 ? 'Para repasar' : 'Parcialmente correcta'))
          + (unsure.has(question.id) ? ' · Marcaste «no estoy seguro»' : '');
        const justification = question.type === 'TRUE_FALSE' ? practice.justifications?.[question.id] : undefined;
        const expected = question.options?.filter((option) => question.correctOptionIds?.includes(option.id)).map(option => readableLine(option.text));
        return <li key={question.id} className={score === 1 ? 'fmr-es-bien' : score === undefined ? undefined : 'fmr-es-mal'}>
          <span className="fmr-practica-marca" aria-hidden="true"><FoxmindIcon name={score === 1 ? 'check' : score === undefined ? 'edit' : 'help'} /></span>
          <div>
            <h3>{readableLine(question.prompt)}</h3>
            <FoxyMarkdown markdown={`**Pregunta ${index + 1}: ${label}**`} />
            <p>Tu respuesta: {answerText(question.id)}</p>
            {justification && <p>Tu justificación: {justification}</p>}
            {score !== 1 && !!expected?.length && <p>Respuesta esperada: {expected.join(' · ')}</p>}
            {question.explanation && <FoxyMarkdown markdown={question.explanation} />}
            {!!question.criteria?.length && <div className="fmr-practica-criterios"><p>Criterios de corrección:</p>
              <ul>{question.criteria.map((criterion, at) => <li key={at}>{criterion}</li>)}</ul></div>}
            {evaluation && <Evaluation evaluation={evaluation} />}
          </div>
        </li>;
      })}
    </ol>
    {hasDevelopmentAnswers && !feedbackComplete && <Boton disabled={busy} onClick={onRetryFeedback}>Reintentar devolución</Boton>}
    {renderStudyPracticeReport({ practice, report, answerText, busy, missedTopics,
      onReviewTopic, onPracticeMissed, onPlanReview })}
  </section>);

}
