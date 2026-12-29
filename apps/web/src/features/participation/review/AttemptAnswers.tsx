'use client';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { useState } from 'react';
import { Boton, Dialogo, FilaArchivo, seVeEnPantalla } from '../../../../../shared-ui/rediseno/index.ts';
import type { AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { AttemptReadingOperations } from '../model/participation-operations.ts';

/** Safe history projection, retained while a submitted result is not yet published. */
export function AttemptAnswers({ operations, data, teacher = false }: { operations: AttemptReadingOperations; data: AttemptSessionData; teacher?: boolean }) {
  const [open, setOpen] = useState(false);
  const title = teacher ? 'Respuestas y archivos' : 'Tu entrega';
  return <div className="fmr-res-leer">
    <Boton aria-haspopup="dialog" onClick={() => setOpen(true)}>{teacher ? 'Ver respuestas y archivos' : 'Ver lo que entregué'}</Boton>
    {open ? <Dialogo titulo={title} onClose={() => setOpen(false)} pie={<Boton variante="primario" onClick={() => setOpen(false)}>Listo</Boton>}><div className="fmr-res-entregado">
    {data.activity.type==='ASSIGNMENT'&&data.attempt?.practicalResponse?<section><h4>Respuesta escrita</h4><p className="fmr-multilinea">{data.attempt.practicalResponse}</p></section>:null}
    {data.activity.questions.map((question, index) => {
      const answer = data.attempt?.answers.find(item => item.questionId === question.id);
      return <article key={question.id}><h4>Pregunta {index + 1}</h4><p className="fmr-multilinea">{readableLine(question.prompt)}</p>
        {question.type === 'DEVELOPMENT' ? <p className="fmr-multilinea">{answer?.text || 'Sin respuesta'}</p>
          : <ul>{question.options.filter(option => answer?.optionIds.includes(option.id!)).map(option => <li key={option.id}>{readableLine(option.text)}</li>)}</ul>}
      </article>;
    })}
    {data.attempt?.attachments?.length ? <ul className="fmr-archivos">{data.attempt.attachments.map(file => <FilaArchivo key={file.id} nombre={file.name} extension={file.extension}
      detalle={file.ready ? undefined : 'No disponible'} href={file.ready ? operations.fileUrl(file.id) : undefined}
      vista={file.ready && seVeEnPantalla(file.extension) ? operations.fileUrl(file.id, true) : undefined} />)}</ul> : null}
    </div></Dialogo> : null}
  </div>;
}
