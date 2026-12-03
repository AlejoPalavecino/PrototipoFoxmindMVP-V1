import type { TeacherSupportRecord } from '../../../../../src/core/contracts/teacher-support.ts';
import { sharedStudyLabels as labels } from '../../../../../src/core/contracts/study-progress-sharing.ts';
import { formatSupportDate } from './SupportPriority.tsx';
import styles from './teacher-support.module.css';

/** D5.1: la evidencia que explica el color cuando lo compartido lo subió: qué temas y desde cuándo. */
export function SharedStudySignalNote({ record }: { record: Pick<TeacherSupportRecord, 'sharedStudy' | 'timeZone'> }) {
  const signal = record.sharedStudy?.signal;
  if (!signal) return null;
  const topics = signal.topics.map(topic => `«${topic.title}»${topic.since ? ` desde el ${formatSupportDate(topic.since, record.timeZone)}` : ''}`);
  return <p className={styles.studySignal}>
    El color también considera su estudio compartido: le sigue costando {topics.join(', ')}, en prácticas separadas por una semana o más.
    Es práctica privada que eligió compartir, no evaluación.
  </p>;
}

/** D5: «Estudio compartido». Sólo los temas que le cuestan o tiene que repasar, con sus tipos de error. */
export function SharedStudyBlock({ record }: { record: Pick<TeacherSupportRecord, 'sharedStudy' | 'timeZone'> }) {
  const folders = record.sharedStudy?.folders ?? [];
  if (!folders.length) return null;
  const date = (instant: string) => formatSupportDate(instant, record.timeZone);
  return <section className={styles.sharedStudy} aria-label="Estudio compartido">
    <h3>Estudio compartido</h3>
    <p>Práctica privada que el estudiante eligió compartir con vos. No es evaluación y no incluye sus chats ni sus respuestas.</p>
    {folders.map((folder, index) => {
      const topics = folder.topics.filter(topic => topic.state === 'STRUGGLING' || topic.state === 'TO_REVIEW')
        .sort((left, right) => Number(right.state === 'STRUGGLING') - Number(left.state === 'STRUGGLING'));
      return <article key={`${folder.folderName}:${index}`}>
        <header><strong>{folder.folderName}</strong>
          <small>{folder.practices === 1 ? '1 práctica' : `${folder.practices} prácticas`}
            {folder.lastPracticeAt ? ` · la última el ${date(folder.lastPracticeAt)}` : ''} · comparte desde el {date(folder.sharedAt)}</small>
        </header>
        {topics.length ? <ul>{topics.map(topic => <li key={topic.title}>
          <span>{topic.title}</span> <b>{labels.states[topic.state]}</b>
          {topic.errorTypes.length ? <small>{topic.errorTypes.map(type => labels.errors[type]).join(' · ')}</small> : null}
        </li>)}</ul> : <p>Ningún tema le está costando ni tiene que repasar.</p>}
      </article>;
    })}
  </section>;
}
