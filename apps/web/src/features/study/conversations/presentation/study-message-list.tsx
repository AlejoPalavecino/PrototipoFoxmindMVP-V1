import { readableText } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import { creationPresentation } from '../../../../../../shared-ui/creation-presentation';
import { Fragment, type ReactNode } from 'react';
import type { ChatIdentity } from '../../../../../../shared-ui/chat-identity.ts';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { Boton, MensajeFoxy, MensajePropio, Nota } from '../../../../../../shared-ui/rediseno/index.ts';
import { ResultadoEstudio, seLeeEntera } from './study-resultado.tsx';
import { textoTemas } from '../../workspace/study-carpeta';
import { StudyGenerationStatus } from '../../ui/study-generation-status';
import { studyGenerationResult, type StudyGenerationRequest } from '../../model/study-generation';
import type { StudyDetail, StudyTurn, StudyCreation, StudyPractice } from '../../model/study-contracts.ts';
import { AccionesTurno, otraVersion, type NombresFuentes, type PedirOtraVersion } from './study-turn-actions';
import type { StudyGenerationPresentation } from '../../workspace/study-chat-presentation';

/** Lo elegido en un pedido de herramienta, en una línea: «Tema y N más», o «Toda la carpeta». */
export function pedidoEnUnaLinea(generation: Pick<StudyGenerationRequest, 'topicIds'>, temas: ReadonlyMap<string, string>) {
  return textoTemas(generation.topicIds.flatMap(id => temas.get(id) ?? []).map(title => ({ title })));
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
  detail: Pick<StudyDetail, 'creations' | 'practices' | 'exams'> & { folder?: Pick<StudyDetail['folder'], 'id' | 'name' | 'subject'> };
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
        const exam = result?.kind === 'exam' ? detail.exams?.find(item => item.id === result.id) : undefined;
        const seLee = seLeeEntera(creation);
        const tema = creation?.kind === 'EXPLANATION'
          ? generation.requests.find(item => item.requestId === message.generationRequestId)?.topicIds[0] : undefined;
        const abrir = () => {
          if (result?.kind === 'creation') onCreation(creation);
          else if (result?.kind === 'exam') onExam(result.id);
          else if (result) onPractice(result.id);
        };
        const texto = message.role === 'user' ? '' : seLee ? `${creation!.title}\n\n${readableText(creation!.markdown)}`
          : message.creationId || message.practiceId || message.examId ? '' : readableText(message.content ?? message.text ?? '');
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
                <ResultadoEstudio id={result.id} titulo={result.title} creation={creation} exam={exam} carpeta={detail.folder} temas={temas} onAbrir={abrir}>
                  {tema && onPracticarTema ? <Boton tamano="ch" disabled={bloqueado} onClick={() => onPracticarTema(tema)}>Practicar este tema</Boton> : null}
                </ResultadoEstudio>
              ) : message.creationId || message.practiceId || message.examId ? (
                <Nota tono="aviso" como="div">
                  <p>No pudimos abrir la propuesta guardada. Volvé a consultar la carpeta.</p>
                  <Boton tamano="ch" onClick={() => onReload()}>Actualizar</Boton>
                </Nota>
              ) : (
                <FoxyMarkdown markdown={message.content ?? message.text ?? ''} />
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
