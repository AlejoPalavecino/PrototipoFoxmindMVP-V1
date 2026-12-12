'use client';
import { useState } from 'react';
import { EvaluationRubric, EvaluationRubricEditor } from '../drafting/EvaluationRubric.tsx';
import type { ActivityProposal } from '../../../../../../src/core/domain/activities/activity-generation.ts';
import { QuestionEditor } from '../drafting/QuestionEditor.tsx';
import { claseBoton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import styles from '../drafting/ActivityAuthoring.module.css';
import { generationWarnings, generationSourceTitle, type GenerationSource } from './generation-feedback.ts';

export function ActivityGenerationProposal({ proposal, update, disabled, sources = [] }: {
  proposal: ActivityProposal; update: (value: ActivityProposal) => void; disabled: boolean;
  sources?: Pick<GenerationSource, 'sourceId' | 'title'>[];
}) {
  const [panel, setPanel] = useState<'preview' | 'sources' | null>(null);
  const [tab, setTab] = useState<'instructions' | 'questions' | 'rubric'>('instructions');
  const [index, setIndex] = useState(0);
  const question = proposal.questions[index];
  const patch = (value: Partial<ActivityProposal>) => update({ ...proposal, ...value });
  return <section className="fmr-crear-tarjeta fmr-foxy-revision" aria-label="Revisar propuesta privada">
    <h3 className="fmr-solo-lector">Propuesta de Foxy</h3><p className="fmr-crear-sub">Editá el contenido y los criterios antes de guardar el borrador.</p>
    {proposal.warnings.map(warning => <p className="fmr-crear-aviso" role="status" key={warning}>{generationWarnings[warning]}</p>)}
    <div className={styles.sectionSwitch} role="group" aria-label="Contenido de la propuesta">
      <button type="button" aria-pressed={tab === 'instructions'} onClick={() => setTab('instructions')}>Consigna</button>
      {proposal.questions.length ? <button type="button" aria-pressed={tab === 'questions'} onClick={() => setTab('questions')}>Preguntas <span>{proposal.questions.length}</span></button> : null}
      <button type="button" aria-pressed={tab === 'rubric'} onClick={() => setTab('rubric')}>Rúbrica</button>
    </div>
    <fieldset className="fmr-crear-campos" hidden={tab !== 'instructions'} disabled={disabled} aria-label="Consigna propuesta">
      <label className="fmr-campo">Título propuesto<input className="fmr-entrada fmr-crear-titulo" maxLength={200} value={proposal.title} onChange={e => patch({ title: e.target.value })} /></label>
      <label className="fmr-campo">Objetivo propuesto<textarea className="fmr-entrada" maxLength={1000} value={proposal.objective} onChange={e => patch({ objective: e.target.value })} /></label>
      <label className="fmr-campo">Consignas propuestas<textarea className="fmr-entrada" rows={6} maxLength={5000} value={proposal.instructions} onChange={e => patch({ instructions: e.target.value })} /></label>
      {proposal.assignmentPrompts.map((prompt, index) => <label className="fmr-campo" key={index}>Consigna {index + 1}<textarea className="fmr-entrada" maxLength={2000} value={prompt}
        onChange={e => patch({ assignmentPrompts: proposal.assignmentPrompts.map((old, n) => n === index ? e.target.value : old) })} /></label>)}
    </fieldset>
    {tab === 'questions' && question ? <div className={styles.itemWorkspace}>
      <nav className={styles.itemIndex} aria-label="Preguntas de la propuesta">
        {proposal.questions.map((item, position) => <button key={position} type="button" aria-current={index === position ? 'true' : undefined}
          onClick={() => setIndex(position)}><span>{position + 1}</span>{item.prompt || 'Pregunta sin consigna'}</button>)}
      </nav>
      <fieldset disabled={disabled} aria-label="Editar pregunta propuesta">
        <QuestionEditor key={index} question={question} index={index} fixedType
          update={value => patch({ questions: proposal.questions.map((old, n) => n === index ? { ...value, scoringRule: value.scoringRule ?? null,
            options: value.options.map(option => ({ text: option.text, correct: option.correct ?? false })) } : old) })} />
      </fieldset>
    </div> : null}
    {tab === 'rubric' ? <EvaluationRubricEditor criteria={proposal.evaluationRubric ?? []} disabled={disabled} onChange={evaluationRubric => patch({ evaluationRubric })}/> : null}
    <div className="fmr-foxy-acciones">
      {proposal.evidence.length ? <button type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('sources')}>Fuentes de cada consigna o pregunta</button> : null}
      <button type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('preview')}>Previsualizar como estudiante</button>
    </div>
    {panel === 'sources' ? <Dialogo titulo="Fuentes de cada consigna o pregunta" onClose={() => setPanel(null)}>
      <ul className="fmr-foxy-lista">{proposal.evidence.map(item => <li key={item.item + item.index}>
        {item.item === 'assignment' ? 'Consigna' : 'Pregunta'} {item.index + 1}: {item.references.map(ref =>
          `${generationSourceTitle(ref.sourceId, sources)}${ref.page === null ? '' : `, página ${ref.page}`}`).join(', ')}
      </li>)}</ul>
    </Dialogo> : null}
    {panel === 'preview' ? <Dialogo titulo="Vista estudiante de propuesta" onClose={() => setPanel(null)}>
      <section className="fmr-h-preview" aria-label="Vista estudiante de propuesta"><h4>{proposal.title}</h4>
      <section><h5>Objetivo de aprendizaje</h5><p className="fmr-h-multiline">{proposal.objective}</p></section><p className="fmr-h-multiline">{proposal.instructions}</p>
      <EvaluationRubric criteria={proposal.evaluationRubric}/>
      <ol>{proposal.assignmentPrompts.map((prompt, index) => <li className="fmr-h-multiline" key={index}>{prompt}</li>)}</ol>
      {proposal.questions.map((question, index) => <article key={index}><h5>Pregunta {index + 1} · {question.points} puntos</h5>
        <p className="fmr-h-multiline">{question.prompt}</p><ul>{question.options.map((option, n) => <li key={n}>{option.text}</li>)}</ul></article>)}
    </section></Dialogo> : null}
  </section>;
}
