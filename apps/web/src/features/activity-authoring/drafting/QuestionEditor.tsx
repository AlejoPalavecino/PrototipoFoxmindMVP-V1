'use client';
import { useId } from 'react';
import type { ActivityQuestion } from '../../../../../../src/core/contracts/activities.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Desplegable, Marca } from '../../../../../shared-ui/rediseno/index.ts';

// Cada pregunta va en su renglón numerado: la consigna, su tipo y sus puntos, y las opciones con su marca de correcta.
// Los campos son los mismos de siempre: no cambia qué se guarda.

const tipos: Record<ActivityQuestion['type'], string> = {
  DEVELOPMENT: 'Desarrollo', SINGLE_CHOICE: 'Una respuesta correcta', MULTIPLE_CHOICE: 'Varias respuestas correctas',
};
const reglas = [
  { value: 'EXACT', label: 'Todas o nada', sub: 'Vale si marca exactamente las correctas' },
  { value: 'PARTIAL', label: 'Puntaje parcial', sub: 'Suma por cada correcta, sin incorrectas' },
];

export function QuestionEditor({ question, index, update, remove, fixedType = false }: {
  question: ActivityQuestion; index: number; update: (question: ActivityQuestion) => void; remove?: () => void; fixedType?: boolean;
}) {
  const base = useId();
  const setOption = (position: number, patch: Partial<ActivityQuestion['options'][number]>) =>
    update({ ...question, options: question.options.map((option, n) => n === position ? { ...option, ...patch } : option) });
  const cambiarTipo = (type: ActivityQuestion['type']) => update({ ...question, type, scoringRule: type === 'DEVELOPMENT' ? null : 'EXACT',
    options: type === 'DEVELOPMENT' ? [] : [{ text: '', correct: true }, { text: '', correct: type === 'MULTIPLE_CHOICE' }] });
  const marcar = (position: number, correct: boolean) => update({ ...question, options: question.options.map((option, n) =>
    ({ ...option, correct: n === position ? correct : question.type === 'SINGLE_CHOICE' && correct ? false : option.correct })) });
  return <fieldset className="fmr-pregunta" aria-label={`Pregunta ${index + 1}`}>
    <legend className="fmr-solo-lector">Pregunta {index + 1}</legend>
    <div className="fmr-pregunta-fila">
      <textarea className="fmr-entrada" rows={1} aria-label={`Consigna de la pregunta ${index + 1}`} placeholder="Escribí la pregunta" value={question.prompt}
        onChange={event => update({ ...question, prompt: event.target.value })} />
      {remove ? <button type="button" className="fmr-icono" onClick={remove} aria-label={`Quitar pregunta ${index + 1}`}><FoxmindIcon name="trash" /></button> : null}
    </div>
    <div className="fmr-pregunta-datos">
      {fixedType ? <span className="fmr-etq">{tipos[question.type]}</span>
        : <Desplegable compacto id={`${base}-tipo`} label="Tipo de pregunta" value={question.type} options={Object.entries(tipos).map(([value, label]) => ({ value, label }))}
          onChange={value => cambiarTipo(value as ActivityQuestion['type'])} />}
      {question.type === 'MULTIPLE_CHOICE' ? <Desplegable compacto id={`${base}-regla`} label="Regla de puntuación" value={question.scoringRule ?? 'EXACT'} options={reglas}
        onChange={value => update({ ...question, scoringRule: value as 'EXACT' | 'PARTIAL' })} /> : null}
      <label className="fmr-con-sufijo fmr-pregunta-puntos"><span className="fmr-solo-lector">Puntos disponibles</span>
        <input className="fmr-entrada" aria-label="Puntos disponibles" inputMode="decimal" value={question.points}
          onChange={event => update({ ...question, points: event.target.value.replace(',', '.') })} /><span aria-hidden="true">pts</span></label>
    </div>
    {question.options.length ? <ul className="fmr-pregunta-opciones">{question.options.map((option, position) => <li key={position} data-correcta={option.correct || undefined}>
      <Marca radio={question.type === 'SINGLE_CHOICE'} name={`${base}-correcta`} checked={option.correct ?? false} aria-label={`Opción ${position + 1} correcta`}
        onChange={event => marcar(position, event.target.checked)}><span className="fmr-pregunta-correcta" aria-hidden="true">Correcta</span></Marca>
      <input className="fmr-entrada" aria-label={`Opción ${position + 1}`} placeholder={`Opción ${position + 1}`} value={option.text}
        onChange={event => setOption(position, { text: event.target.value })} />
      <button type="button" className="fmr-icono" aria-label={`Quitar opción ${position + 1}`}
        onClick={() => update({ ...question, options: question.options.filter((_, n) => n !== position) })}><FoxmindIcon name="close" /></button>
    </li>)}</ul> : null}
    {question.type !== 'DEVELOPMENT' ? <Boton tamano="ch" variante="plano" onClick={() => update({ ...question, options: [...question.options, { text: '', correct: false }] })}>
      <FoxmindIcon name="plus" />Agregar opción</Boton> : null}
  </fieldset>;
}
