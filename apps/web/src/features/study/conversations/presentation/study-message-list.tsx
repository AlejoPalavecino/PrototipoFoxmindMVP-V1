import { creationExcerpt, creationPresentation } from '../../../../../../shared-ui/creation-presentation';
import { Fragment, type ReactNode } from 'react';
import type { ChatIdentity } from '../../../../../../shared-ui/FoxyChatLayout';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { Boton, MensajeFoxy, MensajePropio, TarjetaResultado } from '../../../../../../shared-ui/rediseno/index.ts';
import { StudyGenerationStatus } from '../../ui/study-generation-status';
import { studyGenerationResult, type StudyGenerationRequest } from '../../model/study-generation';
import type { StudyDetail, StudyTurn, StudyCreation, StudyPractice } from '../../model/study-contracts.ts';
import { AccionesTurno, otraVersion, type NombresFuentes, type PedirOtraVersion } from './study-turn-actions';
import type { StudyGenerationPresentation } from '../../workspace/study-chat-presentation';

/** Las creaciones que se leen enteras en el chat; el resto muestra un extracto y se abre aparte. */
const SE_LEEN = new Set(['EXPLANATION', 'NOTE', 'STUDY_MATERIAL', 'SUMMARY', 'REVIEW']);

/** Lo elegido en un pedido de herramienta, en una línea: los temas, o «Toda la carpeta». */
export function pedidoEnUnaLinea(generation: Pick<StudyGenerationRequest, 'topicIds'>, temas: ReadonlyMap<string, string>) {
  const nombres = generation.topicIds.map(id => temas.get(id)).filter((nombre): nombre is string => Boolean(nombre));
  return nombres.length ? nombres.join(' · ') : 'Toda la carpeta';
}

export function StudyMessageList({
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
  onOtraVersion,
  temas = new Map(),
  onPracticarTema,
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
  /** «Otra versión»: repite la pregunta o el pedido de herramienta. Sin él (carpeta archivada) sólo se copia. */
  onOtraVersion?: PedirOtraVersion;
  /** Los nombres de los temas de la carpeta, para el pedido en una línea. */
  temas?: ReadonlyMap<string, string>;
  /** «Practicar este tema» al pie de una explicación. */
  onPracticarTema?: (topicId: string) => void;
}) {
  const requestIndexes = messages.flatMap((message, index) => (message.generation ? [index] : []));
  const lastRequestIndex = requestIndexes.at(-1) ?? -1;
  const bloqueado = busy || !active;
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
        const seLee = !!creation && !creation.sourceUnavailable && SE_LEEN.has(creation.kind) && !!creation.markdown.trim();
        const tema = creation?.kind === 'EXPLANATION'
          ? generation.requests.find(item => item.requestId === message.generationRequestId)?.topicIds[0] : undefined;
        const abrir = () => {
          if (result?.kind === 'creation') onCreation(creation);
          else if (result?.kind === 'exam') onExam(result.id);
          else if (result) onPractice(result.id);
        };
        const texto = message.role === 'user' ? '' : seLee ? `${creation!.title}\n\n${creation!.markdown.trim()}`
          : message.creationId || message.practiceId || message.examId ? '' : (message.content ?? message.text ?? '').trim();
        const acciones = <AccionesTurno turn={message} explicacion={creation?.kind === 'EXPLANATION'} texto={texto} nombres={nombres} onSources={onSources}
          onGuardar={onGuardarApunte} onOtra={texto && onOtraVersion ? otraVersion(message, messages, generation.requests, onOtraVersion) : undefined}
          deshabilitado={bloqueado || generation.blocked} />;
        return (
          <Fragment key={message.id ?? index}>
            {message.role === 'user' ? <>
              {message.generation
                ? <MensajePropio herramienta={{ nombre: creationPresentation(message.generation.kind).label, icono: creationPresentation(message.generation.kind).icon }}
                  texto={pedidoEnUnaLinea(message.generation, temas)} />
                : <MensajePropio texto={message.content ?? message.text ?? ''} />}
            </> : <MensajeFoxy>
              {practice && practiceCard ? practiceCard(practice) : result ? (
                <TarjetaResultado icono={card.icon} tipo={card.label} titulo={result.title} meta={description && !seLee ? [description] : []}
                  grande={seLee ? <FoxyMarkdown markdown={creation!.markdown} /> : undefined}
                  pie={<>
                    <button type="button" className="fmr-estudio-generation-result" data-resultado={result.id} onClick={abrir}>{card.action}</button>
                    {tema && onPracticarTema ? <Boton tamano="ch" disabled={bloqueado} onClick={() => onPracticarTema(tema)}>Practicar este tema</Boton> : null}
                  </>}>
                  {seLee ? <FoxyMarkdown markdown={creation!.markdown} /> : description ? <p>{description}</p> : null}
                </TarjetaResultado>
              ) : message.creationId || message.practiceId || message.examId ? (
                <div className="fmr-estudio-generation-notice">
                  <p>No pudimos abrir la propuesta guardada. Volvé a consultar la carpeta.</p>
                  <button onClick={() => onReload()}>Actualizar</button>
                </div>
              ) : (
                <div className="fmr-estudio-m-prose"><FoxyMarkdown markdown={message.content ?? message.text ?? ''} /></div>
              )}
              {acciones}
            </MensajeFoxy>}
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
