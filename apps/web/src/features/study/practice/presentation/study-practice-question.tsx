import type { RefObject } from 'react';
import { readableLine } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { StudyPractice } from '../../model/study-contracts.ts';
import { studyAnswerValue } from '../../model/study-transitions.ts';
import { listaTexto } from '../../tools/study-ventanas.ts';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { tipoDePregunta } from './study-practice-hoja.tsx';
import { practiceStep } from './study-practice-results.ts';

type Pregunta = StudyPractice['questions'][number];
const pide: Readonly<Record<string, readonly [tipo: string, ayuda: string]>> = {
  SINGLE: ['Opción única', 'Elegí una.'], MULTIPLE: ['Selección múltiple', 'Puede haber más de una correcta.'],
  TRUE_FALSE: ['Verdadero o falso', 'Elegí una y contá por qué.'], DEVELOPMENT_SHORT: ['Desarrollo corto', 'Con un par de líneas alcanza.'],
  DEVELOPMENT_LONG: ['Desarrollo extenso', 'Escribí todos tus pasos.'],
};

/** Después de confirmar: si está bien y por qué, con la devolución de lo que eligió y cuál era la correcta. */
function Devolucion({ question, given }: { question: Pregunta; given: unknown }) {
  const estado = practiceStep(question, { [question.id]: given }, true, true), bien = estado === 'correct';
  const dada = Array.isArray(given) ? given : [], correctas = question.correctOptionIds ?? [];
  const de = (id: string) => question.optionFeedback?.find(item => item.optionId === id)?.text;
  const nombre = (id: string) => readableLine(question.options?.find(option => option.id === id)?.text ?? '');
  // De lo que eligió, lo que hay que mirar; de las correctas, las que faltó marcar.
  const suyas = dada.filter(id => estado !== 'review' || !correctas.includes(id)).filter(de), otras = bien ? [] : correctas.filter(id => estado === 'review' || !dada.includes(id)).filter(de);
  return <div className="fmr-es-dev" data-estado={bien ? 'bien' : 'mal'} role="status">
    <i aria-hidden="true"><FoxmindIcon name={bien ? 'check' : 'lightbulb'} /></i>
    <div>
      <strong>{bien ? 'Bien.' : estado === 'partial' ? 'Vas bien, pero falta marcar otra.' : 'Todavía no.'}</strong>
      {suyas.map(id => <FoxyMarkdown key={id} markdown={question.type === 'MULTIPLE' ? `**${nombre(id)}:** ${de(id)}` : de(id)!} />)}
      {!bien && correctas.length > 0 && <p><b>{`${correctas.length > 1 ? 'Las correctas son' : 'La correcta es'}: ${listaTexto(correctas.map(nombre))}`}</b></p>}
      {question.type !== 'TRUE_FALSE' && otras.map(id => <FoxyMarkdown key={id} markdown={de(id)!} />)}
      {question.explanation && !suyas.length && !otras.length && <FoxyMarkdown markdown={question.explanation} />}
    </div>
  </div>;
}

/** Una pregunta de la práctica: qué pide, cómo se responde y, si ya se confirmó, cómo estuvo. */
export function renderStudyPracticeQuestion({ question, index, total, unidad = 'Pregunta', busy, checked, heading, answers, change,
  justification = '', unsure = false, falta, onJustification, onUnsure }: {
  question: Pregunta; index: number; total: number; /** «Pregunta» o «Ejercicio». */ unidad?: string;
  busy: boolean; checked: boolean; heading: RefObject<HTMLElement | null>;
  answers: Record<string, string | string[]>; change: (id: string, value: string | string[]) => void;
  /** F1: justificación de verdadero o falso y marca «no estoy seguro». */
  justification?: string; unsure?: boolean; /** Qué falta para seguir. */ falta?: string;
  onJustification?: (value: string) => void; onUnsure?: (value: boolean) => void;
}) {
  const tipo = tipoDePregunta(question), long = tipo === 'DEVELOPMENT_LONG', given = answers[question.id], [nombre, ayuda] = pide[tipo] ?? ['', ''];
  const marcada = (id: string) => Array.isArray(given) ? given.includes(id) : given === id;
  const estado = (id: string) => !checked ? undefined : question.correctOptionIds?.includes(id) ? 'bien' : marcada(id) ? 'mal' : 'fuera';
  const faltaId = `falta-${question.id}`;
  return (<section className="fmr-es-preg">
    <fieldset disabled={busy || checked} aria-describedby={falta ? faltaId : undefined}>
      <legend ref={heading as RefObject<HTMLLegendElement>} tabIndex={-1}>
        <small>{`${unidad} ${index + 1} de ${total}. ${nombre}`}</small>
        <b>{readableLine(question.prompt)}</b>
        <span>{ayuda}</span>
      </legend>
      {question.type === 'DEVELOPMENT' ? <label className="fmr-estudio-campo">
        <span className="fmr-solo-lector">Tu respuesta</span>
        <textarea className="fmr-entrada" placeholder="Escribí acá tu respuesta" rows={long ? 12 : 5} maxLength={20000} value={String(given ?? '')}
          onChange={(event) => change(question.id, event.target.value)} />
      </label> : <div className="fmr-es-resp" data-vf={question.type === 'TRUE_FALSE' ? '' : undefined}>
        {question.options?.map((option, optionIndex) => <label key={option.id} className="fmr-es-rta" data-estado={estado(option.id)}>
          <input type={question.type === 'MULTIPLE' ? 'checkbox' : 'radio'} name={question.id} checked={marcada(option.id)}
            onChange={(event) => change(question.id, studyAnswerValue(question.type, given, option.id, event.target.checked))} />
          <i aria-hidden="true">{estado(option.id) === 'bien' ? <FoxmindIcon name="check" />
            : question.type === 'TRUE_FALSE' ? readableLine(option.text).charAt(0).toUpperCase() : String.fromCharCode(65 + optionIndex)}</i>
          <span>{readableLine(option.text)}</span>
          {estado(option.id) === 'bien' ? <small>Correcta</small> : estado(option.id) === 'mal' && <small>Tu respuesta</small>}
        </label>)}
      </div>}
    </fieldset>
    {question.type === 'TRUE_FALSE' && onJustification && <label className="fmr-estudio-campo">
      ¿Por qué?
      <textarea className="fmr-entrada" rows={3} maxLength={5000} disabled={busy} placeholder="Contalo con tus palabras" value={justification}
        onChange={(event) => onJustification(event.target.value)} />
      <small className="fmr-ayuda">Foxy la lee cuando terminás, junto con lo que escribas en el resto.</small>
    </label>}
    {onUnsure && (!checked || unsure) && <label className="fmr-es-duda">
      <input type="checkbox" checked={unsure} disabled={busy || checked} onChange={(event) => onUnsure(event.target.checked)} />
      <i aria-hidden="true"><FoxmindIcon name="check" /></i><span>No estoy seguro</span>
    </label>}
    {falta && <p id={faltaId} className="fmr-es-falta" role="alert">{falta}</p>}
    {checked && <Devolucion question={question} given={given} />}
  </section>);
}
