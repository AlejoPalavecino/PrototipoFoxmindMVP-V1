import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import type { StudyDetail } from '../model/study-contracts.ts';
import { studyMasteryLabel, studyNextReview, studyReviewWhen, studyTopicMastery } from '../model/study-mastery.ts';
import { studyTopicMap, studyTopicStateLabels, studyTopicStates } from '../../../../../../src/core/domain/study/topic-map.ts';
import { StudyStruggles, type StudyRecoveryStep } from './study-struggles.tsx';
import type { StudySharingReminderProps } from './study-sharing-reminder.tsx';

/** Los temas de la carpeta por unidad, con cómo venís en cada uno, lo que te está costando, el próximo repaso y los materiales. */
export function StudyRail({
  detail,
  classroomName,
  selected,
  disabled,
  sourceCount,
  onTopic,
  onAddMaterial,
  onRecover,
  sharingReminder,
  now,
}: {
  detail: Pick<StudyDetail, 'folder' | 'sources' | 'practices' | 'exams' | 'scheduledReviewSessions'>;
  classroomName?: string;
  selected: string[];
  disabled: boolean;
  sourceCount: number;
  onTopic: (id: string) => void;
  onAddMaterial: (launcher: HTMLButtonElement) => void;
  /** F2: el circuito de recuperación de un tema que está costando. */
  onRecover?: (step: StudyRecoveryStep, topicId: string) => void;
  sharingReminder?: StudySharingReminderProps;
  now?: number;
}) {
  const folder = detail.folder;
  const topics = folder.units.flatMap((unit) => unit.topics);
  const next = studyNextReview(detail);
  const nextTopic = next && topics.find((topic) => topic.id === next.topicId)?.title;
  // F2: Mapa de temas. El estado en palabras acompaña al medidor de dominio.
  const map = studyTopicMap(topics, detail.practices, now);
  const states = new Map(map.topics.map((entry) => [entry.topicId, entry.state]));
  return (
    <div className="fmr-estudio-s-rail">
      {folder.linkedClassroomId && <p className="fmr-ayuda">{`Unida a ${classroomName ?? 'tu aula'}: los temas siguen su plan.`}</p>}
      <StudyStruggles map={map} titles={Object.fromEntries(topics.map((topic) => [topic.id, topic.title]))} disabled={disabled} onRecover={onRecover}
        sharingReminder={sharingReminder} />
      {folder.units.map((unit, index) => (
        <section key={unit.id} aria-label={unit.title}>
          <div className="fmr-estudio-u-cab">
            <b aria-hidden="true">{index + 1}</b>
            <div>
              <h3>{unit.title}</h3>
              <small>{`${unit.topics.filter((topic) => states.get(topic.id) === 'MASTERED').length} de ${unit.topics.length} firmes`}</small>
            </div>
          </div>
          <ul>
            {unit.topics.map((topic) => {
              const mastery = studyTopicMastery(detail.practices, topic.id);
              const chosen = selected.includes(topic.id);
              const state = states.get(topic.id) ?? 'UNPRACTICED';
              return (
                <li key={topic.id}>
                  <button
                    type="button"
                    className="fmr-estudio-s-rail-topic"
                    aria-pressed={chosen}
                    disabled={disabled}
                    title={chosen ? 'Incluido en tu próximo pedido' : 'Tocá para incluirlo en tu próximo pedido'}
                    onClick={() => onTopic(topic.id)}
                  >
                    {mastery.level
                      ? <span className="fmr-estudio-punto" data-estado={state} role="img" aria-label={studyMasteryLabel(mastery)} />
                      : <span className="fmr-estudio-punto" data-estado="UNPRACTICED" aria-hidden="true" />}
                    <span className="fmr-estudio-s-rail-topic-title">{topic.title}</span>
                    {mastery.level
                      ? state !== 'UNPRACTICED' && <small className={`fmr-estudio-s-rail-state fmr-es-${state.toLowerCase().replace('_', '-')}`}>{studyTopicStateLabels[state]}</small>
                      : <small className="fmr-estudio-s-rail-unpracticed">Sin practicar</small>}
                    <span className="fmr-hz-tilde" aria-hidden="true"><FoxmindIcon name="check" /></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <ul className="fmr-estudio-leyenda" aria-label="Qué dice cada marca">
        {studyTopicStates.map((state) => <li key={state}><span className="fmr-estudio-punto" data-estado={state} aria-hidden="true" />{studyTopicStateLabels[state]}</li>)}
      </ul>
      {next && (
        <section className="fmr-estudio-proximo" aria-label="Próximo repaso">
          <FoxmindIcon name="calendar" />
          <p>
            <b>{`Próximo repaso: ${studyReviewWhen(next.startAt, next.timeZone)}`}</b>
            <span>{[nextTopic ?? next.title, `${next.minutes} min`].join(' · ')}</span>
          </p>
        </section>
      )}
      <section className="fmr-estudio-materiales" aria-label="Materiales">
        <h3>{`Materiales · ${sourceCount}`}</h3>
        <button type="button" className={`${claseBoton({ tamano: 'ch' })} fmr-estudio-s-rail-add`} disabled={disabled} onClick={(event) => onAddMaterial(event.currentTarget)}>
          <FoxmindIcon name="plus" />
          Agregar material
        </button>
      </section>
    </div>
  );
}
