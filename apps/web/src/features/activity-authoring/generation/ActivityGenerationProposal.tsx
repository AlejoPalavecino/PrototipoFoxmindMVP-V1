'use client';
import { useState } from 'react';
import type { ActivityProposal } from '../../../../../../src/core/domain/activities/activity-generation.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { VistaPrevia } from '../drafting/AuthoringDialogs.tsx';
import { EvaluationRubricEditor } from '../drafting/EvaluationRubric.tsx';
import { QuestionEditor } from '../drafting/QuestionEditor.tsx';
import { generationWarnings, generationSourceTitle, type GenerationSource } from './generation-feedback.ts';

/**
 * La propuesta de Foxy en una hoja continua, como la maqueta: título y objetivo, la consigna o las preguntas numeradas y la
 * rúbrica. Debajo de cada consigna o pregunta se ve en qué se apoyó, para revisarla antes de usarla (AT-9).
 */
export function ActivityGenerationProposal({ proposal, update, disabled, sources = [] }: {
  proposal: ActivityProposal; update: (value: ActivityProposal) => void; disabled: boolean;
  sources?: Pick<GenerationSource, 'sourceId' | 'title'>[];
}) {
  const [previa, setPrevia] = useState(false);
  const patch = (value: Partial<ActivityProposal>) => update({ ...proposal, ...value });
  const apoyo = (item: ActivityProposal['evidence'][number]['item'], index: number) => {
    const referencias = proposal.evidence.filter(entry => entry.item === item && entry.index === index).flatMap(entry => entry.references);
    return referencias.length ? <p className="fmr-crear-apoyo"><FoxmindIcon name="book" /><span>Se apoyó en {referencias.map(ref =>
      `${generationSourceTitle(ref.sourceId, sources)}${ref.page === null ? '' : `, página ${ref.page}`}`).join(' · ')}</span></p> : null;
  };
  return <section className="fmr-crear-pila" aria-label="Revisar propuesta privada">
    {proposal.warnings.map(warning => <Nota key={warning}>{generationWarnings[warning]}</Nota>)}
    <fieldset className="fmr-crear-tarjeta" disabled={disabled} aria-label="Título y objetivo">
      <div className="fmr-campo"><label htmlFor="propuesta-titulo">Título</label>
        <input id="propuesta-titulo" className="fmr-entrada fmr-crear-titulo" maxLength={200} value={proposal.title} onChange={event => patch({ title: event.target.value })} /></div>
      <div className="fmr-campo"><label htmlFor="propuesta-objetivo">Objetivo de aprendizaje</label>
        <textarea id="propuesta-objetivo" className="fmr-entrada" rows={2} maxLength={1000} value={proposal.objective} onChange={event => patch({ objective: event.target.value })} /></div>
    </fieldset>
    <fieldset className="fmr-crear-tarjeta" disabled={disabled} aria-label="Consigna">
      <h2 className="fmr-crear-sec">Consigna</h2>
      <div className="fmr-campo"><label htmlFor="propuesta-indicaciones">Indicaciones generales</label>
        <textarea id="propuesta-indicaciones" className="fmr-entrada" rows={3} maxLength={5000} value={proposal.instructions} onChange={event => patch({ instructions: event.target.value })} /></div>
      {proposal.assignmentPrompts.length ? <ol className="fmr-pasos">{proposal.assignmentPrompts.map((prompt, index) => <li key={index}><div className="fmr-pregunta">
        <textarea className="fmr-entrada" rows={3} maxLength={2000} aria-label={`Consigna ${index + 1}`} value={prompt}
          onChange={event => patch({ assignmentPrompts: proposal.assignmentPrompts.map((old, n) => n === index ? event.target.value : old) })} />
        {apoyo('assignment', index)}</div></li>)}</ol> : null}
    </fieldset>
    {proposal.questions.length ? <fieldset className="fmr-crear-tarjeta" disabled={disabled} aria-label="Preguntas de la propuesta">
      <h2 className="fmr-crear-sec">Preguntas</h2>
      <ol className="fmr-pasos">{proposal.questions.map((question, index) => <li key={index}><div className="fmr-pregunta">
        <QuestionEditor question={question} index={index} fixedType update={value => patch({ questions: proposal.questions.map((old, n) => n === index
          ? { ...value, scoringRule: value.scoringRule ?? null, options: value.options.map(option => ({ text: option.text, correct: option.correct ?? false })) } : old) })} />
        {apoyo('question', index)}</div></li>)}</ol>
    </fieldset> : null}
    <div className="fmr-crear-tarjeta"><EvaluationRubricEditor criteria={proposal.evaluationRubric ?? []} disabled={disabled} onChange={evaluationRubric => patch({ evaluationRubric })} /></div>
    <div className="fmr-crear-acciones"><Boton aria-haspopup="dialog" onClick={() => setPrevia(true)}><FoxmindIcon name="eye" />Ver cómo la va a ver tu grupo</Boton></div>
    {previa ? <VistaPrevia title={proposal.title} objective={proposal.objective} teacherComment="" type={proposal.questions.length ? 'QUESTIONNAIRE' : 'ASSIGNMENT'}
      instructions={[proposal.instructions, ...proposal.assignmentPrompts.map((prompt, index) => `${index + 1}. ${prompt}`)].filter(Boolean).join('\n\n')}
      questions={proposal.questions} rubric={proposal.evaluationRubric ?? []} gradingMode={proposal.evaluationRubric?.length ? 'RUBRIC' : 'GRADE'} onClose={() => setPrevia(false)} /> : null}
  </section>;
}
