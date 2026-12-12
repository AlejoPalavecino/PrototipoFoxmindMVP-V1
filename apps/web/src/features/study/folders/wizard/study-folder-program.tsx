import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { learningCover } from '../../../../../../shared-ui/parity-assets';
import { type PlanSourceProps } from '../../../../../../shared-ui/academic-plan';
import { FuentePrograma as WizardPlanSource } from '../../../../../../shared-ui/rediseno/index.ts';
import type { StudyCollection } from '../../model/study-contracts.ts';

export type StudyFolderOrigin = 'classroom' | 'program' | 'manual';

const origins: { value: StudyFolderOrigin; title: string; hint: string; icon: 'book' | 'spark' | 'edit'; tone: string }[] = [
  { value: 'classroom', title: 'Del aula', hint: 'Copiá el recorrido de tu aula y consultá sus materiales.', icon: 'book', tone: 'fmr-es-sky' },
  { value: 'program', title: 'De mi programa', hint: 'Subí el programa y Foxy te propone unidades y temas.', icon: 'spark', tone: 'fmr-es-peach' },
  { value: 'manual', title: 'A mano', hint: 'Armá las unidades y los temas a tu manera, sin archivos.', icon: 'edit', tone: 'fmr-es-mint' },
];

/** Step 2 of the folder wizard: one question, where the path comes from; only the chosen option asks for more. */
export function renderStudyFolderProgram({ origin, linked, classrooms, planSource, onOrigin, onClassroom }: {
  origin: StudyFolderOrigin | null;
  linked: string;
  classrooms: StudyCollection['classrooms'];
  planSource: PlanSourceProps;
  onOrigin: (origin: StudyFolderOrigin) => void;
  onClassroom: (id: string) => void;
}) {
  return (<>
    <fieldset className="fmr-estudio-methods fmr-estudio-s-folder-origin fmr-asist-metodos fmr-asist-origen">
      <legend>¿De dónde sale tu recorrido?</legend>
      <p>Elegí el punto de partida. Vas a poder editar todo después.</p>
      {origins.map((item) => (<label key={item.value} className="fmr-asist-metodo">
        <input
          type="radio"
          name="study-origin"
          value={item.value}
          aria-label={item.title}
          checked={origin === item.value}
          onChange={() => onOrigin(item.value)} />
        <span className={`fmr-estudio-tool-icon fmr-asist-metodo-icono ${item.tone}`}>
          <FoxmindIcon name={item.icon} />
        </span>
        <span>
          <b>{item.title}</b>
          <small>{item.value === 'classroom' && !classrooms.length ? 'Todavía no tenés aulas para vincular.' : item.hint}</small>
        </span>
      </label>))}
    </fieldset>
    {origin === 'classroom' && (<fieldset className="fmr-estudio-methods fmr-estudio-class-picker fmr-asist-metodos fmr-estudio-aulas">
      <legend>{classrooms.length === 1 ? 'Tu aula' : 'Elegí un aula'}</legend>
      {classrooms.map((item) => (<label key={item.id} className="fmr-asist-metodo">
        <input
          type="radio"
          name="study-classroom"
          aria-label={item.name}
          checked={linked === item.id}
          onChange={() => onClassroom(item.id)} />
        <img src={learningCover(item.bannerKey)} alt="" />
        <span>
          <b>{item.name}</b>
          <small>
            {item.subject ? `${item.subject} · ` : ''}{item.academicYear}
            {item.archived ? ' · Archivada · consulta' : ''}
          </small>
        </span>
      </label>))}
      {!classrooms.length && (<p>
        Cuando te sumes a un aula, vas a poder copiar su recorrido. Mientras tanto, elegí otra opción.
      </p>)}
    </fieldset>)}
    {origin === 'program' && <WizardPlanSource {...planSource} />}
    {origin === 'manual' && (<p className="fmr-estudio-s-folder-origin-note fmr-asist-lista" role="note">
      <FoxmindIcon name="check" />
      Empezás con una unidad vacía. Podés subir tu programa más tarde desde Materiales.
    </p>)}
  </>);

}
