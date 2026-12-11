'use client';
import { useState } from 'react';
import { claseBoton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import type { AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { AttemptReadingOperations } from '../model/participation-operations.ts';

/** Safe history projection, retained while a submitted result is not yet published. */
export function AttemptAnswers({ operations, data, teacher = false }: { operations: AttemptReadingOperations; data: AttemptSessionData; teacher?: boolean }) {
  const [open, setOpen] = useState(false);
  const title = teacher ? 'Respuestas y archivos' : 'Tu entrega';
  return <div className="student-saved-answers">
    <button type="button" className={claseBoton({})} aria-haspopup="dialog" onClick={() => setOpen(true)}>{teacher ? 'Ver respuestas y archivos' : 'Ver lo que entregué'}</button>
    {open ? <Dialogo titulo={title} onClose={() => setOpen(false)}><div className="fmr-res-entregado">
    {data.activity.type==='ASSIGNMENT'&&data.attempt?.practicalResponse?<section><h4>Respuesta escrita</h4><p className="fmr-h-multiline">{data.attempt.practicalResponse}</p></section>:null}
    {data.activity.questions.map((question, index) => {
      const answer = data.attempt?.answers.find(item => item.questionId === question.id);
      return <article key={question.id}><h4>Pregunta {index + 1}</h4><p className="fmr-h-multiline">{question.prompt}</p>
        {question.type === 'DEVELOPMENT' ? <p className="fmr-h-multiline">{answer?.text || 'Sin respuesta'}</p>
          : <ul>{question.options.filter(option => answer?.optionIds.includes(option.id!)).map(option => <li key={option.id}>{option.text}</li>)}</ul>}
      </article>;
    })}
    <ul>{data.attempt?.attachments?.map(file => <li key={file.id}>{file.ready
      ? <a href={operations.fileUrl(file.id)} target="_blank" rel="noreferrer">Descargar {file.name}</a> : `${file.name} · No disponible`}</li>)}</ul>
    </div></Dialogo> : null}
  </div>;
}
