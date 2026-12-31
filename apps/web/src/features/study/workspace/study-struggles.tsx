import { useState } from 'react';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { studyStrugglePattern, type StudyTopicMap } from '../../../../../../src/core/domain/study/topic-map.ts';
import { StudySharingReminder, type StudySharingReminderProps } from './study-sharing-reminder.tsx';

/** Los cuatro pasos del circuito de recuperación de un tema. */
export type StudyRecoveryStep = 'EXPLAIN' | 'PRACTICE' | 'CHECK' | 'SCHEDULE';
const steps: { step: StudyRecoveryStep; label: string; icon: 'book' | 'edit' | 'check' | 'calendar' }[] = [
  { step: 'EXPLAIN', label: 'Explicar de otra forma', icon: 'book' },
  { step: 'PRACTICE', label: 'Practicar sólo este punto', icon: 'edit' },
  { step: 'CHECK', label: 'Comprobar con preguntas nuevas', icon: 'check' },
  { step: 'SCHEDULE', label: 'Agendar un repaso', icon: 'calendar' },
];

/** Las preguntas que muestran la dificultad, a pedido. */
function PreguntasFalladas({ misses, titulo }: { misses: StudyTopicMap['struggles'][number]['misses']; titulo: string }) {
  const [abierto, setAbierto] = useState(false);
  return <>
    <button type="button" className={`${claseBoton({ tamano: 'ch', variante: 'plano' })} fmr-estudio-s-struggles-ver`} aria-expanded={abierto}
      aria-label={`Las preguntas que lo muestran: ${titulo}`} onClick={() => setAbierto(!abierto)}>
      <FoxmindIcon name={abierto ? 'chevron-up' : 'chevron-down'} />Las preguntas que lo muestran
    </button>
    {abierto && <ul className="fmr-estudio-s-struggles-misses">{misses.map((miss) => <li key={`${miss.practiceId}:${miss.questionId}`}>{miss.prompt} <small>{miss.practiceTitle}</small></li>)}</ul>}
  </>;
}

/** F2: «Qué me está costando», con hasta tres temas, su patrón, las preguntas que lo muestran y el circuito de recuperación. */
export function StudyStruggles({ map, titles, disabled, onRecover, sharingReminder }: {
  map: StudyTopicMap;
  /** D5: el recordatorio único para compartir con el docente, si la carpeta está vinculada a un aula. */
  sharingReminder?: StudySharingReminderProps;
  titles: Readonly<Record<string, string>>;
  disabled: boolean;
  onRecover?: (step: StudyRecoveryStep, topicId: string) => void;
}) {
  if (!map.struggles.length && !map.recovered.length) return null;
  return (
    <section className="fmr-estudio-s-struggles" aria-label="Qué me está costando">
      <h3>Qué me está costando</h3>
      {sharingReminder && map.struggles.length > 0 && <StudySharingReminder {...sharingReminder} />}
      {map.recovered.map((topicId) => (
        <p key={topicId} className="fmr-estudio-s-struggles-recovered" role="status">
          <FoxmindIcon name="check" />Recuperaste {titles[topicId] ?? 'un tema'}: ya está en «Lo tenés».
        </p>
      ))}
      {map.struggles.map((struggle) => {
        const title = titles[struggle.topicId] ?? 'Tema';
        return (
          <article key={struggle.topicId} aria-label={title}>
            <strong>{title}</strong>
            <p>{studyStrugglePattern(struggle)}</p>
            {struggle.misses.length > 0 && <PreguntasFalladas misses={struggle.misses} titulo={title} />}
            {onRecover && (
              <ol className="fmr-estudio-s-struggles-steps">
                {steps.map(({ step, label, icon }) => (
                  <li key={step}>
                    <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={disabled} aria-label={`${label}: ${title}`} onClick={() => onRecover(step, struggle.topicId)}>
                      <FoxmindIcon name={icon} />{label}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </article>
        );
      })}
    </section>
  );
}
