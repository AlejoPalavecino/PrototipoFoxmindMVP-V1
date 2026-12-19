'use client';
import { useId } from 'react';
import type { ActivityQuestion } from '../../../../../../src/core/contracts/activities.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

// Corte 7 de fidelidad: cada pregunta es una tarjeta con su tipo y sus puntos arriba, la consigna y las opciones en
// renglones con su marca de correcta. Los campos y sus rótulos son los mismos: no cambia qué se guarda.

const tipos: Record<ActivityQuestion['type'], string> = {
  DEVELOPMENT: 'Desarrollo', SINGLE_CHOICE: 'Una respuesta correcta', MULTIPLE_CHOICE: 'Varias respuestas correctas',
};

export function QuestionEditor({ question, index, update, remove, fixedType = false }: {
  question: ActivityQuestion; index: number; update: (question: ActivityQuestion) => void; remove?: () => void; fixedType?: boolean;
}) {
  const correctGroup = useId();
  const setOption = (position: number, patch: Partial<ActivityQuestion['options'][number]>) =>
    update({ ...question, options: question.options.map((option, n) => n === position ? { ...option, ...patch } : option) });
  return <fieldset className="fmr-h-question fmr-pregunta"><legend>Pregunta {index + 1}</legend>
    <div className="fmr-pregunta-cab">
      <label className="fmr-pregunta-tipo">Tipo de pregunta<select aria-label="Tipo de pregunta" disabled={fixedType} value={question.type} onChange={e => {
        const type = e.target.value as ActivityQuestion['type'];
        update({ ...question, type, scoringRule: type === 'DEVELOPMENT' ? null : 'EXACT', options: type === 'DEVELOPMENT' ? []
          : [{ text: '', correct: true }, { text: '', correct: type === 'MULTIPLE_CHOICE' }] });
      }}>{Object.entries(tipos).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="fmr-pregunta-puntos">Puntos disponibles<input inputMode="decimal" value={question.points}
        onChange={e => update({ ...question, points: e.target.value.replace(',', '.') })} /></label>
      {remove ? <button type="button" className={`${claseBoton({ variante: 'plano', tamano: 'ch' })} fmr-pregunta-quitar`} onClick={remove} aria-label={`Quitar pregunta ${index + 1}`}>
        <FoxmindIcon name="trash" /><span>Quitar pregunta</span></button> : null}
    </div>
    <small className="fmr-pregunta-ayuda">Valor positivo con hasta dos decimales. No se ejecuta una calificación al guardar.</small>
    <label className="fmr-pregunta-consigna">Consigna de la pregunta<textarea value={question.prompt} onChange={e => update({ ...question, prompt: e.target.value })} /></label>
    {question.type === 'MULTIPLE_CHOICE' ? <label className="fmr-pregunta-regla">Regla de puntuación<select aria-label="Regla de puntuación" value={question.scoringRule ?? 'EXACT'}
      onChange={e => update({ ...question, scoringRule: e.target.value as 'EXACT' | 'PARTIAL' })}>
      <option value="EXACT">Coincidencia exacta</option><option value="PARTIAL">Puntaje parcial sin opciones incorrectas</option>
    </select></label> : null}
    {question.options.length ? <ol className="fmr-pregunta-opciones">{question.options.map((option, position) => <li className="fmr-h-option" key={position}
      data-correcta={option.correct || undefined}>
      <label className="fmr-h-check fmr-pregunta-marca" title="Marcar como correcta">
        <input type={question.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'} name={correctGroup} checked={option.correct ?? false}
          aria-label={`Opción ${position + 1} correcta`} onChange={e => update({ ...question, options: question.options.map((o, n) =>
            ({ ...o, correct: n === position ? e.target.checked : question.type === 'SINGLE_CHOICE' && e.target.checked ? false : o.correct })) })} />
        <span aria-hidden="true">Correcta</span></label>
      <label className="fmr-pregunta-texto"><span className="fmr-solo-lector">Opción {position + 1}</span>
        <input aria-label={`Opción ${position + 1}`} placeholder={`Opción ${position + 1}`} value={option.text} onChange={e => setOption(position, { text: e.target.value })} /></label>
      <button type="button" className={`${claseBoton({ variante: 'plano', tamano: 'ch' })} fmr-pregunta-x`} aria-label={`Quitar opción ${position + 1}`}
        onClick={() => update({ ...question, options: question.options.filter((_, n) => n !== position) })}><FoxmindIcon name="close" /></button>
    </li>)}</ol> : null}
    {question.type !== 'DEVELOPMENT' ? <Boton tamano="ch" variante="plano" onClick={() => update({ ...question, options: [...question.options, { text: '', correct: false }] })}>
      <FoxmindIcon name="plus" />Agregar opción</Boton> : null}
  </fieldset>;
}
