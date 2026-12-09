import type { SharedStudyGroup } from '../../../../../../src/core/contracts/study-progress-sharing.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';

/** D5: «Temas que le cuestan al grupo». La API sólo lo manda con tres estudiantes o más que comparten, y sin nombres. */
export function SharedStudyGroupPanel({ group }: { group: SharedStudyGroup | null | undefined }) {
  if (!group) return null;
  const sharing = group.sharingStudents;
  return (
    <section className="parity-progress-panel shared-study-group fmr-prog-panel fmr-prog-grupo" aria-label="Temas que le cuestan al grupo">
      <header>
        <div>
          <h3>Temas que le cuestan al grupo</h3>
          <p>De {sharing} estudiantes que comparten su estudio. Es práctica privada, no evaluación.</p>
        </div>
        <FoxmindIcon name="book" />
      </header>
      {group.topics.length ? (
        <ul>
          {group.topics.map(topic => (
            <li key={topic.title}>
              <strong>{topic.title}</strong>
              <span>{topic.students} de {sharing}</span>
            </li>
          ))}
        </ul>
      ) : <p className="classroom-inline-empty fmr-prog-tenue">Ahora no hay temas que les estén costando.</p>}
    </section>
  );
}
