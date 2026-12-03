import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { learningCover } from '../../../../../shared-ui/parity-assets';
import type { StudyDetail } from '../model/study-contracts.ts';
import { studyMasteryLabel, studyNextReview, studyReviewWhen, studyTopicMastery } from '../model/study-mastery.ts';
import { studyTopicMap, studyTopicStateLabels } from '../../../../../../src/core/domain/study/topic-map.ts';
import { StudyStruggles, type StudyRecoveryStep } from './study-struggles.tsx';
import type { StudySharingReminderProps } from './study-sharing-reminder.tsx';

/** The folded rail: folder cover, how many topics go in the next request, and direct doors to materials and review. */
export function StudyRailMini({
  bannerKey,
  folderName,
  selectedCount,
  sourceCount,
  disabled,
  onTopics,
  onMaterials,
  onReview,
}: {
  bannerKey: string;
  folderName: string;
  selectedCount: number;
  sourceCount: number;
  disabled: boolean;
  onTopics: (launcher: HTMLButtonElement) => void;
  onMaterials: (launcher: HTMLButtonElement) => void;
  onReview: () => void;
}) {
  return (
    <div className="study-rail-mini">
      <img src={learningCover(bannerKey)} alt="" title={folderName} />
      <button type="button" aria-haspopup="dialog" aria-label={`Temas: ${selectedCount ? `${selectedCount} elegidos` : 'todos'}. Cambiar temas`}
        onClick={(event) => onTopics(event.currentTarget)}>
        <FoxmindIcon name="book" />
        {selectedCount > 0 && <b>{selectedCount}</b>}
        <small>Temas</small>
      </button>
      <button type="button" disabled={disabled} aria-label="Organizar mi repaso" onClick={onReview}>
        <FoxmindIcon name="calendar" />
        <small>Repaso</small>
      </button>
      <button type="button" aria-haspopup="dialog" aria-label={`Materiales: ${sourceCount}`} onClick={(event) => onMaterials(event.currentTarget)}>
        <FoxmindIcon name="foxy-folder" />
        <b>{sourceCount}</b>
        <small>Material</small>
      </button>
    </div>
  );
}

/** Folder identity, topics with mastery, materials and next review: the left rail of the study workbench. */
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
    <div className="study-rail">
      <header className="study-rail-identity">
        <img src={learningCover(folder.bannerKey)} alt="" />
        <div>
          <strong>{folder.name}</strong>
          <small>{folder.linkedClassroomId ? `Vinculada a ${classroomName ?? 'tu aula'}` : 'Materiales propios'}</small>
        </div>
      </header>
      <StudyStruggles map={map} titles={Object.fromEntries(topics.map((topic) => [topic.id, topic.title]))} disabled={disabled} onRecover={onRecover}
        sharingReminder={sharingReminder} />
      {folder.units.map((unit) => (
        <section key={unit.id} className="study-rail-unit" aria-label={unit.title}>
          <h3>{unit.title}</h3>
          <ul>
            {unit.topics.map((topic) => {
              const mastery = studyTopicMastery(detail.practices, topic.id);
              const chosen = selected.includes(topic.id);
              const state = states.get(topic.id) ?? 'UNPRACTICED';
              return (
                <li key={topic.id}>
                  <button
                    type="button"
                    className="study-rail-topic"
                    aria-pressed={chosen}
                    disabled={disabled}
                    title={chosen ? 'Incluido en tu próximo pedido' : 'Tocá para incluirlo en tu próximo pedido'}
                    onClick={() => onTopic(topic.id)}
                  >
                    <span className="study-rail-topic-title">{topic.title}</span>
                    {mastery.level ? (<>
                      <span className="study-rail-meter" role="img" aria-label={studyMasteryLabel(mastery)}>
                        {[1, 2, 3].map((step) => <i key={step} className={step <= mastery.level ? 'on' : ''} />)}
                      </span>
                      {state !== 'UNPRACTICED' && <small className={`study-rail-state is-${state.toLowerCase().replace('_', '-')}`}>{studyTopicStateLabels[state]}</small>}
                    </>) : (
                      <small className="study-rail-unpracticed">Sin practicar</small>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <section className="study-rail-materials" aria-label="Materiales">
        <h3>
          Materiales <b>{sourceCount}</b>
        </h3>
        <button type="button" className="study-rail-add" disabled={disabled} onClick={(event) => onAddMaterial(event.currentTarget)}>
          <FoxmindIcon name="plus" />
          Agregar material
        </button>
      </section>
      {next && (
        <section className="study-rail-review" aria-label="Próximo repaso">
          <h3>Próximo repaso</h3>
          <p>
            <b>{studyReviewWhen(next.startAt, next.timeZone)}</b>
            <span>{[nextTopic ?? next.title, `${next.minutes} min`].join(' · ')}</span>
          </p>
        </section>
      )}
    </div>
  );
}
