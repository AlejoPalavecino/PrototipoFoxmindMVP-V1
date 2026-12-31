import { FoxyBienvenida } from '../../../../../../shared-ui/rediseno/herramientas/index.ts';
import { AnuncioRespuesta, Boton, plural } from '../../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../../ui/estudio-nota.tsx';
import type { ChatIdentity } from '../../../../../../shared-ui/chat-identity.ts';
import type { useChatFollow } from '../../../../../../shared-ui/use-chat-follow';
import type { ReactNode } from 'react';
import type { StudyDetail, StudyTurn, StudyCreation, StudyPractice, StudyConversation as Conversation } from '../../model/study-contracts.ts';
import type { StudyGenerationPresentation, StudyChatPresentation } from '../../workspace/study-chat-presentation';
import { studySuggestedTopic, studyTopicMap } from '../../../../../../../src/core/domain/study/topic-map.ts';
import type { StudyRecoveryStep } from '../../workspace/study-struggles.tsx';
import { SugerenciaEstudio, type StudyWelcomeSuggestion } from '../../workspace/study-carpeta';
import { creacionesCarpeta } from '../../workspace/study-historial.tsx';
import { StudyRetoma } from '../../workspace/study-retoma.tsx';
import { studyToolGroups } from '../../tools/study-tool-catalog.ts';
import type { StudyGenerationInput } from '../../model/study-generation.ts';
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
 * El hilo de la carpeta dentro de la cáscara del chat común (11g): la bienvenida con las herramientas, tomada de
 * `bienvenida` en design/estudio-herramientas/js/app.js, o los mensajes.
 */
export function StudyHilo({ nombre, identity, current, detail, messages, generation, chat, busy, active, follow, practicados, materiales, onTool, onRetomar, onRevisar, onCreation, onPractice, onExam,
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
  nombre?: string;
  /** Cuántos temas tienen una práctica corregida. */
  practicados: number;
  materiales: number;
  onTool: (tool: { kind: string; title: string }) => void;
  /** Abre una creación, una práctica o un plan de «Retomá». */
  onRetomar: (id: string) => void;
  /** «Cambiar el pedido» y «Revisar el pedido»: la herramienta como quedó aquella vez. */
  onRevisar?: (pedido: StudyGenerationInput) => void;
  onCreation: (value: StudyCreation | undefined) => void;
  onPractice: (id: string) => void;
  onExam: (id: string) => void;
  onSources: (refs: NonNullable<StudyTurn['sourceRefs']>) => void;
  onReload: () => void;
  onLibrary: (launcher: HTMLButtonElement) => void;
  onRecover?: (step: StudyRecoveryStep, topicId: string) => void;
  practiceCard?: (practice: StudyPractice, onCambiar?: () => void) => ReactNode;
  nombres?: NombresFuentes;
  onGuardarApunte?: (turnId: string) => void;
  onOtraVersion?: PedirOtraVersion;
}) {
  const bloqueado = busy || !active || generation.blocked;
  const grupos = active ? studyToolGroups(detail.imageGenerationAvailable) : [];
  const sugerencia = sugerenciaCarpeta(detail, onRecover);
  const enviando = !!generation.local && ['SENDING', 'SYNCING'].includes(generation.local.phase);
  const enBienvenida = !messages.length && !chat.pending && !generation.local;
  const nombresTemas = new Map((detail.folder?.units ?? []).flatMap(unit => unit.topics.map(topic => [topic.id, topic.title] as const)));
  const total = nombresTemas.size, creaciones = enBienvenida ? creacionesCarpeta({ ...detail, exams: detail.exams ?? [] }).slice(0, 3) : [];
  const practicarTema = onRecover ? (topicId: string) => onRecover('PRACTICE', topicId) : undefined;
  return <>
    <AnuncioRespuesta conversacion={current?.id} escribiendo={!!chat.partial} lista={!!messages.length && messages.at(-1)!.role !== 'user'}
      trabajando={!!chat.pending || enviando || generation.requests.some(request => request.status === 'PENDING')} />
    {current?.sourceUnavailable && <Notice>Una fuente de esta conversación ya no está disponible. El historial se conserva.</Notice>}
    {enBienvenida ? <FoxyBienvenida
      titulo={nombre ? `¿Qué hacemos hoy, ${nombre}?` : '¿Qué hacemos hoy?'}
      sub={`${practicados ? `Practicaste ${practicados} de ${plural(total, 'tema', 'temas')}. ` : total ? `Tenés ${plural(total, 'tema', 'temas')} para empezar. ` : ''}${
        active ? 'Elegí una herramienta o preguntame algo.' : ''}`}
      imagen="libros"
      primero={sugerencia && <SugerenciaEstudio sugerencia={sugerencia} deshabilitado={bloqueado} />}
      grupos={grupos}
      onHerramienta={kind => { if (!busy) onTool({ kind, title: grupos.flatMap(grupo => grupo.items).find(item => item.value === kind)?.label ?? '' }); }}
      sugerencias={bloqueado ? [] : ['¿Me explicás un tema con un ejemplo?', '¿Qué me conviene repasar primero?']} onSugerencia={texto => void chat.send(texto)}
      destacado={creaciones.length > 0 && <StudyRetoma items={creaciones} deshabilitado={busy} onAbrir={onRetomar} />}
    /> : <div className="fmr-estudio-anterior">
      <h2 className="fmr-solo-lector">Mensajes con Foxy</h2>
      <StudyMessageList identity={identity} detail={detail} messages={messages} generation={generation} busy={busy} active={active}
        onCreation={onCreation} onPractice={onPractice} onExam={onExam} onSources={onSources} onReload={onReload}
        sourceCount={materiales} onAddMaterial={onLibrary} practiceCard={practiceCard} onRevisar={active ? onRevisar : undefined}
        nombres={nombres} onGuardarApunte={active ? onGuardarApunte : undefined} onOtraVersion={active ? onOtraVersion : undefined}
        temas={nombresTemas} onPracticarTema={active ? practicarTema : undefined} />
    </div>}
    <div className="fmr-estudio-anterior">
      <StudyChatProgress identity={identity} generation={generation} current={current} busy={busy} active={active} chat={chat} temas={nombresTemas}
        onRevisar={active ? onRevisar : undefined} />
    </div>
    {follow.unread && <div className="fmr-estudio-nuevos"><Boton tamano="ch" onClick={follow.jump}>Ver mensajes nuevos</Boton></div>}
  </>;
}
