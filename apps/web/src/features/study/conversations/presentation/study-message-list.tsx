import { creationExcerpt, creationPresentation } from '../../../../../../shared-ui/creation-presentation';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import s from '../../ui/study.module.css';
import { Fragment, type ReactNode } from 'react';
import { ChatByline, type ChatIdentity } from '../../../../../../shared-ui/FoxyChatLayout';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { StudyGenerationStatus } from '../../ui/study-generation-status';
import { studyGenerationResult } from '../../model/study-generation';
import type { StudyDetail, StudyTurn, StudyCreation, StudyPractice } from '../../model/study-contracts.ts';
import { AccionesTurno, type NombresFuentes } from './study-turn-actions';
import type { StudyGenerationPresentation } from '../../workspace/study-chat-presentation';
export function StudyMessageList({
  identity,
  detail,
  messages,
  generation,
  busy,
  active,
  onCreation,
  onPractice,
  onExam,
  onSources,
  onReload,
  sourceCount = 1,
  onAddMaterial,
  practiceCard,
  nombres,
  onGuardarApunte,
}: {
  identity?: ChatIdentity;
  detail: Pick<StudyDetail, 'creations' | 'practices' | 'exams'>;
  messages: StudyTurn[];
  generation: StudyGenerationPresentation;
  busy: boolean;
  active: boolean;
  onCreation: (value: StudyCreation | undefined) => void;
  onPractice: (id: string) => void;
  onExam: (id: string) => void;
  onSources: (refs: NonNullable<StudyTurn['sourceRefs']>) => void;
  onReload: () => void;
  sourceCount?: number;
  onAddMaterial?: (launcher: HTMLButtonElement) => void;
  /** 11j: la práctica se presenta con su tarjeta, que al terminar pasa a ser el informe. */
  practiceCard?: (practice: StudyPractice) => ReactNode;
  /** 11m: con los nombres, las respuestas con pasajes muestran «Se apoyó en». */
  nombres?: NombresFuentes;
  /** 11m: «Guardar como apunte» en las respuestas de texto. */
  onGuardarApunte?: (turnId: string) => void;
}) {
  const requestIndexes = messages.flatMap((message, index) => (message.generation ? [index] : []));
  const lastRequestIndex = requestIndexes.at(-1) ?? -1;
  return (
    <>
      {messages.map((message, index) => {
        const result = studyGenerationResult(detail, message),
          request =
            message.generation &&
            generation.requests.find((item) => item.requestId === message.generation!.requestId);
        const creation = result?.kind === 'creation' ? detail.creations.find(item => item.id === result.id) : undefined;
        const practice = result?.kind === 'practice' ? detail.practices.find(item => item.id === result.id) : undefined;
        const card = creationPresentation(creation?.kind ?? practice?.kind ?? (result?.kind === 'exam' ? 'REVIEW_PLAN' : 'QUIZ'));
        const exam = result?.kind === 'exam' ? detail.exams?.find(item => item.id === result.id) : undefined;
        const description = practice?.questions ? `${practice.questions.length} preguntas`
          : exam ? `${exam.sessions.length} sesiones de repaso` : creation && !creation.sourceUnavailable ? creationExcerpt(creation.markdown) : '';
        return (
          <Fragment key={message.id ?? index}>
            <article
              className={
                message.role === 'user'
                  ? `${s.userMessage} parity-ai-userMessage`
                  : `${s.foxyMessage} parity-ai-foxyMessage`
              }
            >
              <ChatByline user={message.role === 'user'} identity={identity} />
              {practice && practiceCard ? practiceCard(practice) : result ? (
                <button
                  type="button"
                  className="study-exact-generation-result"
                  onClick={() => {
                    if (result.kind === 'creation')
                      onCreation(creation);
                    else if (result.kind === 'exam') onExam(result.id);
                    else onPractice(result.id);
                  }}
                >
                  <span className="study-exact-tool-icon sky">
                    <FoxmindIcon name={card.icon} />
                  </span>
                  <span>
                    <small>{card.label}</small>
                    <strong>{result.title}</strong>
                    {description && <span className="creation-shelf-description">{description}</span>}
                    <b>{card.action}</b>
                  </span>
                  <FoxmindIcon name="chevron-right" />
                </button>
              ) : message.creationId || message.practiceId || message.examId ? (
                <div className="study-exact-generation-notice">
                  <p>No pudimos abrir la propuesta guardada. Volvé a consultar la carpeta.</p>
                  <button onClick={() => onReload()}>Actualizar</button>
                </div>
              ) : (
                <div className={`${s.prose} parity-ai-prose`}>
                  {message.role === 'user' ? (
                    (message.content ?? message.text)
                  ) : (
                    <FoxyMarkdown markdown={message.content ?? message.text ?? ''} />
                  )}
                </div>
              )}
              <AccionesTurno turn={message} explicacion={creation?.kind === 'EXPLANATION'} nombres={nombres} onSources={onSources} onGuardar={onGuardarApunte} deshabilitado={busy || !active} />
            </article>
            {request && (
              <StudyGenerationStatus
                request={request}
                disabled={busy || !active || generation.blocked}
                cancelling={generation.cancelling === request.requestId}
                onStop={() => void generation.stop(request.requestId)}
                onRetry={() => void generation.retry(request)}
                superseded={index < lastRequestIndex}
                needsMaterial={sourceCount === 0}
                onAddMaterial={onAddMaterial}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}
