import { useState, type MutableRefObject } from 'react';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { studyProgressSharingConsent as consent } from '../../../../../../../src/core/contracts/study-progress-sharing.ts';

export type StudyFolderSharingChoice = { share: boolean; age: boolean };

/**
 * D5: al crear una carpeta vinculada, el estudiante puede elegir compartir su estudio con el docente del aula.
 * Por defecto no se comparte. El asistente lee la elección de `choice` al crear la carpeta.
 */
export function StudyFolderSharing({ room, choice }: { room: string; choice: MutableRefObject<StudyFolderSharingChoice> }) {
  const [value, setValue] = useState(choice.current);
  const update = (next: StudyFolderSharingChoice) => { choice.current = next; setValue(next); };
  return (
    <div className="fmr-estudio-ready-note fmr-estudio-s-folder-sharing fmr-asist-compartir">
      <FoxmindIcon name="shield" />
      <div>
        <b>¿Querés compartir tu estudio con el docente de {room}?</b>
        <p>{consent.benefit} {consent.optional}</p>
        <details>
          <summary>Qué se comparte y qué queda privado</summary>
          <ul>{consent.shared.map(item => <li key={item}>{item}</li>)}</ul>
          <p>{consent.private}</p>
          <p>{consent.audience}</p>
          <p>{consent.priority}</p>
          <p>{consent.withdraw}</p>
        </details>
        <label>
          <input type="checkbox" checked={value.share} onChange={event => update({ share: event.target.checked, age: event.target.checked && value.age })} />
          <span>Sí, compartir mi estudio con el docente de {room}</span>
        </label>
        {value.share ? (
          <label>
            <input type="checkbox" checked={value.age} onChange={event => update({ ...value, age: event.target.checked })} />
            <span>{consent.age}</span>
          </label>
        ) : null}
        <p><small>Podés cambiarlo cuando quieras desde las opciones de la carpeta.</small></p>
      </div>
    </div>
  );
}
