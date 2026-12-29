import { FoxyLinea } from '../../../../../shared-ui/markdown';
import { useState } from 'react';
import { foxyQuizQuestionKind, type FoxyQuizQuestion } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { Marca, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

/** What the student sees. Nothing is saved: the teacher only checks how the question reads and what feedback it gives. */
export function FoxyQuizPreview({ question }: { question: FoxyQuizQuestion }) {
  const kind = foxyQuizQuestionKind(question);
  const [selected, setSelected] = useState<number[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  if (kind === 'DEVELOPMENT') return <fieldset className="fmr-foxy-qr-vista">
    <legend><FoxyLinea texto={question.prompt} /></legend>
    <label htmlFor="foxy-quiz-respuesta">Respuesta</label><textarea id="foxy-quiz-respuesta" className="fmr-entrada" rows={4} maxLength={5000} placeholder="Acá escribe el estudiante." />
    <p className="fmr-foxy-qr-dev">Esta pregunta la corregís vos con los criterios; el estudiante no los ve.</p>
  </fieldset>;
  const multiple = kind === 'MULTIPLE';
  const choose = (position: number) => {
    setConfirmed(false);
    setSelected(current => !multiple ? [position] : current.includes(position) ? current.filter(item => item !== position) : [...current, position]);
  };
  return <fieldset className="fmr-foxy-qr-vista">
    <legend><FoxyLinea texto={question.prompt} /></legend>
    {multiple && <p className="fmr-ayuda">Marcá todas las opciones correctas.</p>}
    {question.options.map((option, position) => <Marca key={position} radio={!multiple} name="foxy-quiz-preview" checked={selected.includes(position)} onChange={() => choose(position)}>
      <FoxyLinea texto={option.text} />
    </Marca>)}
    <button type="button" className={claseBoton({ variante: 'primario' })} disabled={!selected.length || confirmed} onClick={() => setConfirmed(true)}>Confirmar respuesta</button>
    {confirmed && <div role="status">
      {selected.slice().sort((left, right) => left - right).map(position =>
        <p key={position} className="fmr-foxy-qr-dev">{multiple && <strong><FoxyLinea texto={question.options[position]?.text ?? ''} />: </strong>}<FoxyLinea
          texto={question.options[position]?.feedback ?? ''} /></p>)}
    </div>}
  </fieldset>;
}
