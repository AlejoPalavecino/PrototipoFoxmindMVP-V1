import { Boton, BienvenidaChat } from '../../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../../ui/estudio-nota.tsx';
import type { ChatIdentity } from '../../../../../../shared-ui/chat-identity.ts';
import type { useChatFollow } from '../../../../../../shared-ui/use-chat-follow';
import type { ReactNode } from 'react';
import type { StudyDetail, StudyTurn, StudyCreation, StudyPractice, StudyConversation as Conversation } from '../../model/study-contracts.ts';
import type { StudyGenerationPresentation, StudyChatPresentation } from '../../workspace/study-chat-presentation';
import { studySuggestedTopic, studyTopicMap } from '../../../../../../../src/core/domain/study/topic-map.ts';
import type { StudyRecoveryStep } from '../../workspace/study-struggles.tsx';
import { gruposEstudio, SugerenciaEstudio, type StudyWelcomeSuggestion } from '../../workspace/study-carpeta';
import { StudyMessageList } from './study-message-list';
import type { NombresFuentes, PedirOtraVersion } from './study-turn-actions';
import { StudyChatProgress } from './study-chat-progress';

/** D2: el tema que Foxy sugiere al abrir la carpeta, con el paso del circuito de recuperación que abre. */
export function sugerenciaCarpeta(detail: Pick<StudyDetail, 'practices'> & { folder?: Pick<StudyDetail['folder'], 'units'> },
  onRecover?: (step: StudyRecoveryStep, topicId: string) => void): StudyWelcomeSuggestion | undefined {
  if (!onRecover || !detail.folder) return undefined;
  const topics = detail.folder.units.flatMap(unit => unit.topics);
  const suggested = studySuggestedTopic(studyTopicMap(topics, detail.practices));
  const title = suggested && topics.find(topic => topic.id === suggested.topicId)?.title;
  if (!suggested || !title) return undefined;
  // Un tema que cuesta empieza por otra explicación; uno para repasar, por preguntas nuevas.
  const step = suggested.state === 'STRUGGLING' ? 'EXPLAIN' : 'CHECK';
  return { topicTitle: title, state: suggested.state, onAccept: () => onRecover(step, suggested.topicId) };
}

/**
 * El hilo de la carpeta dentro de la cáscara del chat común (11g): la bienvenida con las herramientas o los mensajes.
 * Las respuestas y la espera siguen dibujándose con sus piezas hasta las partes 11i a 11m.
 */
export function StudyHilo({ identity, current, detail, messages, generation, chat, busy, active, follow, temas, materiales, onTool, onCreation, onPractice, onExam,
  onSources, onReload, onLibrary, onRecover, practiceCard, nombres, onGuardarApunte, onOtraVersion }: {
  identity?: ChatIdentity;
  current?: Pick<Conversation, 'id' | 'sourceUnavailable'>;
  detail: Pick<StudyDetail, 'creations' | 'practices' | 'exams'> & { imageGenerationAvailable?: boolean; folder?: Pick<StudyDetail['folder'], 'id' | 'name' | 'subject' | 'units'> };
  messages: StudyTurn[];
  generation: StudyGenerationPresentation;
  chat: StudyChatPresentation;
  busy: boolean;
  active: boolean;
  follow: ReturnType<typeof useChatFollow>;
  /** «Toda la carpeta» o los temas elegidos, para decir con qué trabaja Foxy. */
  temas: string;
  materiales: number;
  onTool: (tool: { kind: string; title: string }) => void;
  onCreation: (value: StudyCreation | undefined) => void;
  onPractice: (id: string) => void;
  onExam: (id: string) => void;
  onSources: (refs: NonNullable<StudyTurn['sourceRefs']>) => void;
  onReload: () => void;
  onLibrary: (launcher: HTMLButtonElement) => void;
  onRecover?: (step: StudyRecoveryStep, topicId: string) => void;
  practiceCard?: (practice: StudyPractice) => ReactNode;
  nombres?: NombresFuentes;
  onGuardarApunte?: (turnId: string) => void;
  onOtraVersion?: PedirOtraVersion;
}) {
  const bloqueado = busy || !active || generation.blocked;
  const grupos = gruposEstudio(detail.imageGenerationAvailable);
  const sugerencia = sugerenciaCarpeta(detail, onRecover);
  const enBienvenida = !messages.length && !chat.pending && !generation.local;
  const temasSub = temas === 'Toda la carpeta' ? 'toda la carpeta' : temas;
  const nombresTemas = new Map((detail.folder?.units ?? []).flatMap(unit => unit.topics.map(topic => [topic.id, topic.title] as const)));
  const practicarTema = onRecover ? (topicId: string) => onRecover('PRACTICE', topicId) : undefined;
  return <>
    {current?.sourceUnavailable && <Notice>Una fuente de esta conversación ya no está disponible. El historial se conserva.</Notice>}
    {enBienvenida ? <BienvenidaChat
      titulo="¿Qué hacemos hoy?"
      sub={`Trabajo con ${temasSub}${materiales ? ` y tus ${materiales} ${materiales === 1 ? 'material' : 'materiales'}` : ''}. Elegí una herramienta o escribime.`}
      imagen="libros"
      grupos={grupos}
      onHerramienta={kind => { if (!bloqueado) onTool({ kind, title: grupos.flatMap(grupo => grupo.items).find(item => item.id === kind)?.nombre ?? '' }); }}
      sugerencias={bloqueado ? [] : ['¿Me explicás un tema con un ejemplo?', '¿Qué me conviene repasar primero?']} onSugerencia={texto => void chat.send(texto)}
      destacado={sugerencia && <SugerenciaEstudio sugerencia={sugerencia} deshabilitado={bloqueado} />}
    /> : <div className="fmr-estudio-anterior" aria-label="Mensajes con Foxy">
      <StudyMessageList identity={identity} detail={detail} messages={messages} generation={generation} busy={busy} active={active}
        onCreation={onCreation} onPractice={onPractice} onExam={onExam} onSources={onSources} onReload={onReload}
        sourceCount={materiales} onAddMaterial={onLibrary} practiceCard={practiceCard}
        nombres={nombres} onGuardarApunte={active ? onGuardarApunte : undefined} onOtraVersion={active ? onOtraVersion : undefined}
        temas={nombresTemas} onPracticarTema={active ? practicarTema : undefined} />
    </div>}
    <div className="fmr-estudio-anterior">
      <StudyChatProgress identity={identity} generation={generation} current={current} busy={busy} active={active} chat={chat} temas={nombresTemas} />
    </div>
    {follow.unread && <div className="fmr-estudio-nuevos"><Boton tamano="ch" onClick={follow.jump}>Ver mensajes nuevos ↓</Boton></div>}
  </>;
}
