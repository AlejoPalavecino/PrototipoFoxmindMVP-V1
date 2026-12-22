import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../../shared-ui/covers';
import type { ReactNode } from 'react';
import type { StudyCollection, StudyUnit } from '../../model/study-contracts.ts';
export function renderStudyFolderReview({ banner, subject, name, year, linked, classrooms, units, goTo, sharing }: {
  banner: string;
  subject: string;
  name: string;
  year: string;
  linked: string;
  classrooms: StudyCollection['classrooms'];
  units: StudyUnit[];
  goTo: (step: number) => void;
  /** D5: la elección de compartir el estudio con el docente del aula vinculada. */
  sharing?: ReactNode;
}) {
  return (<section aria-label="Resumen de la carpeta" className="fmr-asist-resumen">
    <div className="fmr-estudio-review-card fmr-asist-resumen-aula">
      <img src={learningCover(banner)} alt="" />
      <div>
        <span>{subject}</span>
        <h4>{name}</h4>
        <p>Año {year}</p>
      </div>
      <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => goTo(0)}>
        <FoxmindIcon name="edit" />
        Editar
      </button>
    </div>
    {linked && (<div className="fmr-estudio-ready-note fmr-asist-nota">
      <FoxmindIcon name="book" />
      <div>
        <b>
          {classrooms.find((item) => item.id === linked)?.name ??
            'Aula vinculada'}
        </b>
        <p>
          Vas a poder consultar los materiales actualizados del aula. Los tuyos
          quedan en tu carpeta privada.
        </p>
      </div>
      <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => goTo(1)}>
        Editar vínculo
      </button>
    </div>)}
    {sharing}
    <div className="fmr-estudio-review-head fmr-asist-resumen-cab">
      <div>
        <h4>Tu recorrido de estudio</h4>
        <p>
          {units.length} {units.length === 1 ? 'unidad' : 'unidades'} ·{' '}
          {units.reduce((sum, unit) => sum + unit.topics.length, 0)} temas
        </p>
      </div>
      <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => goTo(2)}>
        <FoxmindIcon name="edit" />
        Editar plan
      </button>
    </div>
    <ol className="fmr-estudio-plan-summary fmr-asist-resumen-plan">
      {units.map((unit, index) => (<li key={unit.id}>
        <span>{index + 1}</span>
        <div>
          <b>{unit.title}</b>
          <p>{unit.topics.map((topic) => topic.title).join(' · ')}</p>
        </div>
      </li>))}
    </ol>
    <div className="fmr-estudio-ready-note fmr-asist-lista">
      <FoxmindIcon name="lock" />
      <p>
        Vas a encontrar tu carpeta en Mi estudio. Sólo vos podés ver sus
        materiales y conversaciones.
      </p>
    </div>
  </section>);

}
