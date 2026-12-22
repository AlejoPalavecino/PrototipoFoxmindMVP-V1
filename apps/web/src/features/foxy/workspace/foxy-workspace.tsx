import { FoxyRenameDialog } from '../conversations/foxy-rename-dialog.tsx';
import { FoxyEspera, renderFoxyTranscript } from '../conversations/foxy-transcript.tsx';
import { renderFoxySourceReport } from '../context/foxy-source-report.tsx';
import { tools, type ToolMode } from '../tools/foxy-tool-options.ts';
import { foxyQuizQuestionCount } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { useChatFollow } from '../../../../../shared-ui/use-chat-follow';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CreateFoxyConversation, FoxyContext } from '../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { createFoxyChatController } from '../conversations/foxy-chat-controller';
import type { createFoxyWorkspaceActions } from './foxy-workspace-actions';
import { useWorkspacePanels } from './use-workspace-panels.ts';
import { useToolDialog } from './use-tool-dialog.ts';
import { useConversationStart } from './use-conversation-start.ts';
import type { FoxyConversation, FoxyCreation } from '../api/foxy-client';
import { pedirOtraVersion } from '../conversations/foxy-otra-version.ts';
import type { SumarPlanAgenda } from '../conversations/foxy-resultado.tsx';
import { FoxyBorrarConversacion, FoxyHistorial } from '../collections/foxy-historial.tsx';
import {
  type FoxyCatalogState,
  type FoxyConversationQuery,
  type FoxyCreationQuery,
  type FoxyDestinationHref,
} from '../collections/foxy-collection-panel';

import type { ChatIdentity } from '../../../../../shared-ui/chat-identity.ts';
import { BarraChat, BienvenidaChat, Boton, ChatCascara, ContextoChat, Dialogo, EstadoCarga, MensajePropio, Nota, RedactorChat,
  type EstadoSaldo, type GrupoHerramientas } from '../../../../../shared-ui/rediseno/index.ts';
import { useTemasBorrador } from '../tools/use-temas-borrador.ts';
import { foxyVentanas } from '../tools/foxy-ventanas.ts';
import { FoxyRetoma } from './foxy-retoma.tsx';
import { useChatAttachments } from '../../../shared/use-chat-attachments';
import { commitChatTiming } from '../../../shared/chat-timing';
import { teacherAttachmentPath, teacherAttachmentFilePath } from '../../../shared/chat-attachments';
import { FoxyContextPicker, type FoxyContextPreview } from '../context/foxy-context-picker';
import { FoxyFuentes, conFuentes } from '../context/foxy-fuentes';
import { FoxyVentana } from '../tools/foxy-ventana';
import { foxyToolTitle } from '../tools/foxy-ventanas';
import { FoxyElegirAula } from '../tools/foxy-elegir-aula';
import { foxyToolGroups, type FoxyToolId } from '../tools/foxy-tool-groups';
import type { FoxyVisualTranscript } from '../visuals/foxy-visual-timeline';

/** Preguntas para empezar sin herramienta: conversar también es parte de Foxy. */
const sugerencias = ['Ayudame a pensar una clase', 'Busquemos otra forma de explicar un tema'];

type Controller = ReturnType<typeof createFoxyChatController>;
type State = ReturnType<Controller['getState']>;
type Classroom = { id: string; name: string; archived?: boolean; role?: string; division?: string; coverKey?: string };
type VisualChatDraft = { context: FoxyContext; onCreated: () => void };
export function FoxyWorkspace({
  panel,
  onClosePanel,
  visualTimeline,
  previewContext,
  identity,
  onNewDraft,
  controller,
  state,
  classrooms,
  contextClassrooms = classrooms,
  onOpenResource, onPlanAgenda,
  onCreateDiagram,
  onOpenVisual,
  creationBlocked = false,
  onNavigate,
  destinationHref,
  onActivityHandoff,
  catalog,
  onConversationQuery,
  onCreationQuery,
  onMoreConversations,
  onMoreCreations,
  onOpenCreation,
  onRefreshCatalog,
  saldo,
}: {
  /** The open creation, shown beside the chat. */ panel?: ReactNode;
  onClosePanel?: () => boolean;
  visualTimeline?: FoxyVisualTranscript;
  previewContext?: (id: string, signal: AbortSignal) => Promise<FoxyContextPreview>;
  identity?: ChatIdentity;
  onNewDraft?: () => void;
  destinationHref?: FoxyDestinationHref;
  catalog?: FoxyCatalogState;
  onConversationQuery?: (query: FoxyConversationQuery) => void;
  onCreationQuery?: (query: FoxyCreationQuery) => void;
  onMoreConversations?: () => void;
  onMoreCreations?: () => void;
  onOpenCreation?: (item: FoxyCreation) => void;
  onRefreshCatalog?: () => void;
  /** El saldo de IA que ya escucha el menú, y cómo abrir su detalle. */
  saldo?: { estado: EstadoSaldo; ver: () => void } | null;
  controller: ReturnType<typeof createFoxyWorkspaceActions>['chat'];
  state: State;
  classrooms: Classroom[];
  contextClassrooms?: Classroom[];
  onActivityHandoff?: (conversationId: string, turnId: string, mode: 'ACTIVITY' | 'RUBRIC' | 'LIBRARY') => void;
  onOpenResource?: (conversationId: string, turnId: string) => void;
  /** «Sumar a la agenda» del plan (FX-8): lo provee la capa de aplicación con el alta de Agenda. */
  onPlanAgenda?: SumarPlanAgenda;
  onCreateDiagram?: (prompt: string) => Promise<boolean> | boolean;
  onOpenVisual?: (draft?: VisualChatDraft, details?: { materialCount: number; repeat?: FoxyCreation }) => void;
  creationBlocked?: boolean;
  onNavigate?: (href: string) => void;
}) {
  const [submittedMessage, setSubmittedMessage] = useState<{
    text: string;
    after: number;
    conversationId: string | null;
  } | null>(null);
  const chatFollow = useChatFollow(
    state.current?.id,
    JSON.stringify([
      state.turns.map(t => [t.id, t.state, t.partialMarkdown?.length]),
      state.pending?.requestId,
      state.activeTurn?.state,
      state.pollError,
      submittedMessage?.text,
      visualTimeline?.jobs.map(job => [job.id, job.state]),
      visualTimeline?.pending?.prompt,
    ]), !!submittedMessage || !!state.pending || !!state.activeTurn || !!visualTimeline?.pending,
  );
  const inCurrentChat = submittedMessage?.conversationId === state.current?.id;
  const matchedSubmission =
    !!submittedMessage &&
    inCurrentChat &&
    state.turns.some(t => t.sequence > submittedMessage.after && t.message === submittedMessage.text);
  const pendingText = state.pending?.text ?? (inCurrentChat ? submittedMessage?.text : undefined);
  const pendingVisible = !!pendingText && !matchedSubmission;
  useEffect(() => {
    if (matchedSubmission) setSubmittedMessage(null);
  }, [matchedSubmission]);
  const [newChat, setNewChat] = useState(false);
  // Historial reúne conversaciones y creaciones (FX-7). La creación abierta lo cierra.
  const [historial, setHistorial] = useState(false);
  const [borrando, setBorrando] = useState<FoxyConversation | null>(null);
  const [eligiendoAula, setEligiendoAula] = useState(false); // FX-2: el aula de «Crear una actividad».
  const showingReader = !!panel;
  useEffect(() => {
    if (showingReader) setHistorial(false);
  }, [showingReader]);
  const leaveReader = () => !showingReader || !!onClosePanel?.();
  const focusComposer = () =>
    typeof requestAnimationFrame === 'function' &&
    requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.fmr-foxy .fmr-chat-redactor textarea')?.focus());
  const chooseExample = (message: string) => {
    setText(message);
    focusComposer();
  };
  const panels = useWorkspacePanels();
  const toolState = useToolDialog();
  const [context, setContext] = useState('GENERAL');
  const [preparingContext, setPreparingContext] = useState(false);
  const [contextError, setContextError] = useState('');
  const carryRequest = useRef<{ key: string; input: CreateFoxyConversation } | undefined>(undefined);
  const requestedContext = useRef<{ id: string; previousId?: string } | null>(null);
  const { starting, setStarting, startReady, setStartReady } = useConversationStart();
  const draftMode = !state.current || newChat;
  useEffect(() => {
    if (draftMode || historial) return;
    for (const turn of state.turns) {
      if (turn.state === 'READY' && turn.answer?.markdown) {
        commitChatTiming('foxy', turn.id, 'first_text');
        commitChatTiming('foxy', turn.id, 'final');
      } else if (turn.state === 'RUNNING' && turn.purpose === 'CHAT' && turn.partialMarkdown && !state.pollError) {
        commitChatTiming('foxy', turn.id, 'first_text');
      }
    }
  }, [draftMode, historial, state.turns, state.pollError]);
  const draftContext: FoxyContext =
    context === 'GENERAL' ? { kind: 'GENERAL' } : { kind: 'CLASSROOM', classroomId: context };
  const attachmentPath = !draftMode && state.current ? teacherAttachmentPath(state.current.id) : undefined;
  const attachments = useChatAttachments(attachmentPath);
  const preparedSources = useRef<string | undefined>(undefined);
  const activeConversation = state.current,
    activeId = activeConversation?.id,
    activeKind = activeConversation?.context.kind;
  useEffect(() => {
    if (
      draftMode ||
      !activeId ||
      activeKind !== 'CLASSROOM' ||
      !state.curriculum ||
      preparedSources.current === activeId
    )
      return;
    preparedSources.current = activeId;
    controller.setFullClassroom?.(true);
    void controller.loadSources?.('MATERIAL');
  }, [draftMode, activeId, activeKind, state.curriculum, controller]);
  const draftAttachmentRequest = useRef<string | undefined>(undefined);
  async function attach(id: string, file: File) {
    await attachments.upload(
      async () => {
        if (attachmentPath) return attachmentPath;
        draftAttachmentRequest.current ??= crypto.randomUUID();
        const conversation = await controller.create({
          requestId: draftAttachmentRequest.current,
          title: 'Nueva conversación',
          context: draftContext,
        });
        if (typeof conversation !== 'string')
          throw new Error('No pudimos abrir el chat para este archivo. Volvé a intentar.');
        draftAttachmentRequest.current = undefined;
        setNewChat(false);
        return teacherAttachmentPath(conversation);
      },
      id,
      file,
      false,
    );
  }
  const [mode, setMode] = useState<ToolMode | null>(null),
    [text, setText] = useState('');
  const tool = tools.find(item => item.mode === mode),
    purpose = tool?.purpose ?? 'CHAT';
  const outbound = text;
  const validMessage =
    Boolean(text.trim()) && [...outbound].length <= 5000 && !/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(text);
  const enabled =
      mode === 'DIAGRAM'
        ? Boolean(onCreateDiagram && state.capabilities?.diagramGeneration.enabled)
        : Boolean(state.capabilities?.textGeneration.enabled),
    disabled =
      attachments.busy ||
      preparingContext ||
      !!starting ||
      state.busy ||
      Boolean(state.activeTurn || state.pending) ||
      !enabled ||
      (!draftMode && state.current?.context.kind === 'CLASSROOM' && !state.curriculum?.canGenerate);
  useEffect(() => {
    const requested = requestedContext.current,
      current = activeConversation;
    // Guarded navigation can finish after the initial callback returned false.
    if (
      requested &&
      current?.id !== requested.previousId &&
      current?.context.kind === 'CLASSROOM' &&
      current.context.classroomId === requested.id
    ) {
      requestedContext.current = null;
      setNewChat(false);
    }
  }, [activeConversation]);
  useEffect(() => {
    if (!starting || !startReady || state.busy || creationBlocked) return;
    setStarting(null);
    setStartReady(false);
    const current = activeConversation;
    const matchingContext =
      current?.context.kind === 'GENERAL'
        ? starting.context === 'GENERAL'
        : current?.context.kind === 'CLASSROOM' && current.context.classroomId === starting.context;
    if (!current || current.id === starting.previousId || current.title !== starting.title || !matchingContext) {
      setSubmittedMessage(null);
      return;
    }
    setNewChat(false);
    if (starting.mode === 'DIAGRAM') {
      void Promise.resolve(onCreateDiagram?.(starting.text)).then(accepted => {
        if (accepted) {
          setText(value => (value === starting.text ? '' : value));
          setMode(null);
        }
      });
      return;
    }
    setSubmittedMessage({ text: starting.message, after: 0, conversationId: current.id });
    void Promise.resolve(
      controller.send(starting.purpose, starting.message, state.selection ?? { topicIds: [], sourceIds: [] }),
    ).then(result => {
      if (result === 'accepted' || result === 'uncertain') {
        setText(value => (value === starting.text ? '' : value));
        setMode(null);
      } else setSubmittedMessage(null);
    });
  }, [
    starting,
    startReady,
    state.busy,
    activeConversation,
    state.selection,
    controller,
    onCreateDiagram,
    creationBlocked,
    setStarting,
    setStartReady,
  ]);
  const drafts = useRef(new Map<string, string>());
  const draftKey = draftMode ? `new:${context}` : state.current!.id;
  const saveDraft = () => drafts.current.set(draftKey, text);
  const openConversation = (id: string) => {
    if (!leaveReader()) return;
    saveDraft();
    setText(drafts.current.get(id) ?? '');
    setSubmittedMessage(null);
    setNewChat(false);
    setMode(null);
    setHistorial(false);
    void controller.select(id);
  };
  const materialSources = draftMode ? [] : (state.sources?.MATERIAL?.items ?? []);
  const scopedSourceIds =
    !draftMode && state.selection?.mode !== 'ALL_CLASSROOM' ? state.selection?.sourceIds : undefined;
  const materialCount =
    attachments.items.length +
    materialSources.filter(
      source => source.available && (!scopedSourceIds || scopedSourceIds.includes(source.sourceId)),
    ).length;
  const contextName = draftMode
    ? (contextClassrooms.find(room => room.id === context)?.name ?? 'Contexto general')
    : (state.curriculum?.classroomTitle ?? 'Contexto general');
  // «Contexto general» was unclear: name the classroom and, when the teacher narrowed it, the chosen topics.
  const generalContext = draftMode ? context === 'GENERAL' : state.current?.context.kind === 'GENERAL';
  const scopedTopics =
    !draftMode && state.selection?.mode !== 'ALL_CLASSROOM'
      ? (state.curriculum?.units
          .flatMap(unit => unit.topics)
          .filter(topic => state.selection?.topicIds.includes(topic.id))
          .map(topic => topic.name) ?? [])
      : [];
  const contextLabel = generalContext
    ? 'Ideas generales · tu biblioteca'
    : [
        contextName,
        scopedTopics.length
          ? scopedTopics.slice(0, 2).join(', ') + (scopedTopics.length > 2 ? ` y ${scopedTopics.length - 2} más` : '')
          : 'aula completa',
      ].join(' · ');
  const openLibrary = () => {
    panels.setLibraryOpen(true);
    if (state.curriculum && !draftMode) void controller.loadSources?.('MATERIAL');
  };
  const newConversation = () => {
    if (!leaveReader()) return;
    const nextContext = draftMode
      ? context
      : state.current?.context.kind === 'CLASSROOM'
        ? state.current.context.classroomId
        : 'GENERAL';
    saveDraft();
    onNewDraft?.();
    requestedContext.current = null;
    draftAttachmentRequest.current = undefined;
    setNewChat(true);
    setSubmittedMessage(null);
    setText('');
    setContext(nextContext);
    setMode(null);
    setHistorial(false);
  };
  const submitMessage = () => {
    if (!validMessage || disabled) return;
    const submitted = text;
    if (mode !== 'DIAGRAM')
      setSubmittedMessage({
        text: outbound,
        after: draftMode ? 0 : Math.max(0, ...state.turns.map(t => t.sequence)),
        conversationId: draftMode ? null : (state.current?.id ?? null),
      });
    if (draftMode) {
      const title = [...submitted.trim().replace(/\s+/gu, ' ')].slice(0, 120).join('');
      setStarting({ title, text: submitted, message: outbound, purpose, mode, context, previousId: state.current?.id });
      void Promise.resolve(controller.create({ requestId: crypto.randomUUID(), title, context: draftContext }))
        .then(() => setStartReady(true))
        .catch(() => {
          setStarting(null);
          setSubmittedMessage(null);
          setStartReady(false);
        });
      return;
    }
    void (async () => {
      if (state.current?.title === 'Nueva conversación' && !state.turns.length) {
        const saved = await controller.rename([...submitted.trim().replace(/\s+/gu, ' ')].slice(0, 120).join(''));
        if (!saved) {
          setSubmittedMessage(null);
          return;
        }
      }
      if (mode === 'DIAGRAM') {
        const accepted = await onCreateDiagram?.(submitted);
        if (accepted) {
          setText(value => (value === submitted ? '' : value));
          setMode(null);
        }
        return;
      }
      const result = await controller.send(purpose, outbound, state.selection ?? { topicIds: [], sourceIds: [] });
      if (result !== 'accepted' && result !== 'uncertain') setSubmittedMessage(null);
      if (result === 'accepted' || result === 'uncertain') {
        setText(current => (current === submitted ? '' : current));
        setMode(null);
      }
    })();
  };
  const visualsEnabled = Boolean(
    state.capabilities?.diagramGeneration?.enabled || state.capabilities?.imageGeneration?.enabled,
  );
  const toolsLocked = preparingContext || !!starting || state.busy || !!state.activeTurn || !!state.pending;
  const openTool = (value: ToolMode, options: { quiz?: boolean } = {}) => {
    setHistorial(false);
    toolState.setRepeatSelection(undefined);
    toolState.setInitialToolBrief('');
    if (value === 'ACTIVITY' && !options.quiz) setEligiendoAula(true);
    else if (value === 'DIAGRAM' && onOpenVisual)
      onOpenVisual(draftMode ? { context: draftContext, onCreated: () => setNewChat(false) } : undefined, {
        materialCount,
      });
    else {
      toolState.setToolQuiz(!!options.quiz);
      toolState.setToolDialog(value);
    }
  };
  const closeTool = () => {
    toolState.setToolDialog(null);
    toolState.setToolQuiz(false);
  };
  // Imágenes y esquemas se arman en su propio espacio: sin él, la herramienta no se ofrece.
  const groups = foxyToolGroups(visualsEnabled && !!onOpenVisual);
  // Cada puerta (barra, bienvenida) abre la ventana de la herramienta; el quiz es su propia herramienta.
  const pickTool = (id: FoxyToolId) => (id === 'QUIZ' ? openTool('ACTIVITY', { quiz: true }) : openTool(id));
  // Las mismas herramientas, en el mismo orden, en el menú de la barra y en la bienvenida.
  const grupos: GrupoHerramientas[] = groups.map(group => ({
    titulo: group.label,
    items: group.items.map(item => ({ id: item.value, nombre: item.label, ayuda: item.hint, icono: item.icon })),
  }));
  const elegirHerramienta = (id: string) => {
    if (!toolsLocked) pickTool(id as FoxyToolId);
  };
  const repeatCreation = async (item: FoxyCreation) => {
    if (!leaveReader()) {
      setHistorial(false);
      return;
    }
    saveDraft();
    if (item.conversationId !== state.current?.id && !(await controller.select(item.conversationId))) return;
    setNewChat(false);
    setHistorial(false);
    if (item.kind === 'DIAGRAM' || item.kind === 'IMAGE') {
      onOpenVisual?.(undefined, { materialCount: 0, repeat: item });
      return;
    }
    if (item.kind === 'ACTIVITY' && !foxyQuizQuestionCount(item.brief ?? '')) return setEligiendoAula(true); // Un trabajo práctico va a Actividades.
    toolState.setRepeatSelection(item.selection);
    toolState.setInitialToolBrief(item.brief ?? item.title);
    toolState.setToolQuiz(item.kind === 'ACTIVITY'); // Lo que queda de ACTIVITY es un quiz: el trabajo práctico ya fue a Actividades.
    toolState.setToolDialog(item.kind);
  };
  const welcome = (
    <BienvenidaChat
      titulo="¿Qué preparamos hoy?"
      sub={`Trabajo con ${generalContext ? 'el contexto general' : contextName}${conFuentes(materialCount)}. Elegí una herramienta o escribime.`}
      imagen="pizarron"
      grupos={grupos}
      onHerramienta={elegirHerramienta}
      destacado={
        onOpenCreation && (catalog?.creations.items.length ?? 0) > 0 ? (
          <FoxyRetoma
            items={(catalog?.creations.items ?? []).slice(0, 3)}
            disabled={toolsLocked}
            onOpen={item => {
              setHistorial(false);
              onOpenCreation(item);
            }}
          />
        ) : undefined
      }
      sugerencias={sugerencias}
      onSugerencia={chooseExample}
    />
  );
  const renameConversation = (item: FoxyConversation) => {
    if (!leaveReader()) return;
    saveDraft();
    void Promise.resolve(controller.select(item.id)).then(selected => {
      if (selected) {
        setNewChat(false);
        setHistorial(false);
        panels.setRenameTitle(item.title);
        panels.setRenameOpen(true);
      }
    });
  };
  const temasBorrador = useTemasBorrador(draftMode && context !== 'GENERAL' ? context : null, previewContext);
  const ventanaId = toolState.toolQuiz ? 'QUIZ' : toolState.toolDialog === 'NOTE' || toolState.toolDialog === 'PLAN' || toolState.toolDialog === 'RUBRIC' ? toolState.toolDialog : null;
  const toolDialogElement = ventanaId && (draftMode && !temasBorrador ? (
    <Dialogo titulo={foxyVentanas[ventanaId].nombre} onClose={closeTool}><EstadoCarga texto="Consultando los temas del aula" /></Dialogo>
  ) : (
    <FoxyVentana
      key={ventanaId}
      saldo={saldo}
      id={ventanaId}
      pedidoInicial={toolState.initialToolBrief}
      contexto={`Foxy trabaja con ${contextLabel} · ${materialCount} ${materialCount === 1 ? 'fuente' : 'fuentes'}`}
      temas={draftMode ? temasBorrador! : (state.curriculum?.units.flatMap(unit => unit.topics) ?? [])}
      temaIdsIniciales={
        draftMode || (toolState.repeatSelection ?? state.selection)?.mode === 'ALL_CLASSROOM'
          ? undefined
          : (toolState.repeatSelection ?? state.selection)?.topicIds.filter(id =>
              state.curriculum?.units.some(unit => unit.topics.some(topic => topic.id === id)),
            )
      }
      ocupado={state.busy}
      error={state.error}
      onClose={closeTool}
      onPreparar={async (message, topicIds) => {
        const chosen = tools.find(item => item.mode === toolState.toolDialog)!;
        let id = state.current?.id;
        if (draftMode) {
          const created = await controller.create({ requestId: crypto.randomUUID(), title: foxyToolTitle(message), context: draftContext });
          if (typeof created !== 'string') return false;
          id = created;
          setNewChat(false);
        }
        const targetContext = draftMode ? draftContext : state.current?.context;
        const emptySelection = { topicIds: [], sourceIds: [] };
        const selection =
          targetContext?.kind !== 'CLASSROOM'
            ? emptySelection
            : draftMode
              ? temasBorrador?.length
                ? await controller.resolveToolSelection(topicIds, { ...emptySelection, mode: 'ALL_CLASSROOM' })
                : { ...emptySelection, mode: 'ALL_CLASSROOM' as const }
              : await controller.resolveToolSelection(topicIds, toolState.repeatSelection);
        if (!selection) return false;
        setSubmittedMessage({
          text: message,
          after: draftMode ? 0 : Math.max(0, ...state.turns.map(turn => turn.sequence)),
          conversationId: id ?? null,
        });
        const result = await controller.send(chosen.purpose, message, selection);
        if (result !== 'accepted' && result !== 'uncertain') setSubmittedMessage(null);
        return result === 'accepted' || result === 'uncertain';
      }}
    />
  ));
  const contextLocked =
    attachments.busy || preparingContext || !!starting || state.busy || !!state.pending || !!state.activeTurn;
  const newLocked = attachments.busy || preparingContext || !!starting || state.busy;
  const conversationTitle = !draftMode && state.current && state.current.title !== 'Nueva conversación' ? state.current.title : 'Foxy AI';
  // La bienvenida se lee desde arriba: el hilo sigue al final sólo cuando hay mensajes.
  const conVisuales = !!(visualTimeline?.jobs.length || visualTimeline?.pending || visualTimeline?.error);
  const enBienvenida = draftMode || !state.current ? !submittedMessage
    : !state.turns.length && !state.activeTurn && !pendingVisible && !conVisuales;
  const thread =
    !draftMode && state.current ? (
      renderFoxyTranscript({
        catalogItems: catalog?.creations?.items, state, pendingVisible, visualTimeline, welcome,
        onOpenResource, onPlanAgenda, onNavigate,
        controller,
        attachmentCount: attachments.items.length,
        pendingText,
        setText,
        enabled,
        mode,
        onActivityHandoff, puedeActividad: classrooms.some(room => room.role === 'teacher' && !room.archived),
        onOtraVersion: turn => void pedirOtraVersion(turn, { saldo, locked: toolsLocked, conversationId: state.current?.id, selection: state.selection,
          turns: state.turns, items: catalog?.creations.items, controller, repetir: item => void repeatCreation(item), enviado: setSubmittedMessage }),
        unread: chatFollow.unread,
        onJump: chatFollow.jump,
        onSources: turn => {
          panels.setScopeReport(turn.classroomSources);
          panels.setSourceTurnId(turn.id);
          void controller.loadCitations?.(turn.id);
        },
      })
    ) : submittedMessage ? (
      <>
        <MensajePropio texto={submittedMessage.text} />
        <FoxyEspera titulo="Preparando tu conversación" />
      </>
    ) : (
      welcome
    );
  const composer = (
    <RedactorChat
      valor={text}
      onCambio={setText}
      onEnviar={submitMessage}
      saldo={saldo?.estado}
      onVerSaldo={() => saldo?.ver()}
      fuentes={{ cantidad: materialCount, onAbrir: openLibrary }}
      ocupado={!!starting || !!state.pending}
      deshabilitado={disabled && !text}
      placeholder={tool?.placeholder ?? 'Escribile a Foxy o elegí una herramienta'}
    />
  );
  return (
    <section className="fmr-foxy" data-lado={panel ? 'abierto' : undefined} aria-label="Espacio Foxy AI">
      <ChatCascara
        titulo={conversationTitle}
        contexto={
          <ContextoChat
            texto={contextLabel}
            ayuda="Lo que Foxy lee para responderte. Tocá para cambiarlo."
            deshabilitado={contextLocked}
            onClick={() => {
              if (leaveReader()) panels.setContextOpen(true);
            }}
          />
        }
        barra={
          <BarraChat
            grupos={grupos}
            onHerramienta={elegirHerramienta}
            onHistorial={() => setHistorial(true)}
            onNueva={() => {
              if (newLocked) return;
              setHistorial(false);
              newConversation();
            }}
          />
        }
        redactor={
          <>
            {state.error ? (
              <div className="fmr-chat-redactor fmr-foxy-error" role="alert">
                <Nota tono="error">
                  {state.error}
                  {state.pending && <Boton tamano="ch" ocupado={state.busy} onClick={() => void controller.retry()}>Reintentar envío</Boton>}
                </Nota>
              </div>
            ) : null}
            {composer}
          </>
        }
        desplazamiento={enBienvenida ? undefined : { ref: chatFollow.ref, onScroll: chatFollow.onScroll }}
      >
        <p className="fmr-solo-lector">
          {draftMode || state.current?.context.kind === 'GENERAL'
            ? 'Contexto general'
            : state.curriculum?.classroomTitle
              ? `Contexto del aula: ${state.curriculum.classroomTitle}`
              : 'Contexto del aula no disponible'}
        </p>
        {preparingContext ? <p role="status">Preparando contexto del aula…</p> : null}
        {thread}
      </ChatCascara>
      {panel && (
        <section className="fmr-foxy-lado" aria-label="Creación abierta">
          {panel}
        </section>
      )}
      {panels.contextOpen && (
        <FoxyContextPicker
          classrooms={contextClassrooms}
          current={
            draftMode
              ? context
              : state.current?.context.kind === 'CLASSROOM'
                ? state.current.context.classroomId
                : 'GENERAL'
          }
          busy={preparingContext}
          applyError={contextError}
          onClose={() => {
            if (!preparingContext) panels.setContextOpen(false);
          }}
          conMensajes={!draftMode && state.turns.length > 0}
          onApply={async chosen => {
            if (attachments.busy || preparingContext || state.busy || state.pending || state.activeTurn) return;
            const actual = draftMode
              ? context
              : state.current?.context.kind === 'CLASSROOM'
                ? state.current.context.classroomId
                : 'GENERAL';
            if (chosen === actual) {
              panels.setContextOpen(false);
              return;
            }
            if (attachments.ready === false) {
              setContextError(
                attachments.error ?? 'Estamos consultando tus archivos. Volvé a intentar en un momento.',
              );
              return;
            }
            if (!draftMode && state.current && attachments.items.length) {
              const nextContext: FoxyContext =
                chosen === 'GENERAL' ? { kind: 'GENERAL' } : { kind: 'CLASSROOM', classroomId: chosen };
              const carryAttachments = {
                sourceConversationId: state.current.id,
                sourceRevision: state.current.revision,
                attachmentIds: attachments.items.map(item => item.id).sort(),
              };
              const key = JSON.stringify({ context: nextContext, carryAttachments });
              if (carryRequest.current?.key !== key)
                carryRequest.current = {
                  key,
                  input: {
                    requestId: crypto.randomUUID(),
                    title: 'Nueva conversación',
                    context: nextContext,
                    carryAttachments,
                  },
                };
              setPreparingContext(true);
              setContextError('');
              try {
                const created = await controller.create(carryRequest.current.input);
                if (typeof created !== 'string') {
                  setContextError(
                    'No pudimos cambiar el contexto. Tus archivos y este chat se conservan; volvé a intentar.',
                  );
                  return;
                }
                carryRequest.current = undefined;
                saveDraft();
                setContext(chosen);
                setNewChat(false);
                panels.setContextOpen(false);
                setSubmittedMessage(null);
                if (chosen !== 'GENERAL') controller.setFullClassroom?.(true);
              } catch {
                setContextError(
                  'No pudimos cambiar el contexto. Tus archivos y este chat se conservan; volvé a intentar.',
                );
              } finally {
                setPreparingContext(false);
              }
              return;
            }
            saveDraft();
            setText(drafts.current.get(`new:${chosen}`) ?? '');
            panels.setContextOpen(false);
            setSubmittedMessage(null);
            setContext(chosen);
            setNewChat(true);
            requestedContext.current = null;
            draftAttachmentRequest.current = undefined;
            if (chosen !== 'GENERAL') {
              requestedContext.current = { id: chosen, previousId: state.current?.id };
              setPreparingContext(true);
              void Promise.resolve(controller.prepareContext(chosen))
                .then(ready => {
                  if (ready) {
                    setNewChat(false);
                    controller.setFullClassroom?.(true);
                  }
                })
                .finally(() => setPreparingContext(false));
            }
          }}
        />
      )}
      {historial && (
        <FoxyHistorial
          catalog={catalog}
          loaded={{ items: state.conversations, next: state.nextConversationCursor }}
          classrooms={contextClassrooms}
          currentId={draftMode ? undefined : state.current?.id}
          disabled={!!starting || state.busy || creationBlocked}
          onConversationQuery={onConversationQuery}
          onCreationQuery={onCreationQuery}
          onMoreConversations={onMoreConversations ?? (() => void controller.loadMoreConversations())}
          onMoreCreations={onMoreCreations}
          onRefresh={onRefreshCatalog}
          onSelect={openConversation}
          onOpen={onOpenCreation}
          onRepeat={item => void repeatCreation(item)}
          onRename={renameConversation}
          onRemove={item => {
            setHistorial(false);
            setBorrando(item);
          }}
          onClose={() => setHistorial(false)}
        />
      )}
      {eligiendoAula && <FoxyElegirAula aulas={contextClassrooms} onClose={() => setEligiendoAula(false)}
        actual={!draftMode && state.current?.context.kind === 'CLASSROOM' ? state.current.context.classroomId : undefined}
        onIr={classroomId => { setEligiendoAula(false); const href = destinationHref?.({ kind: 'create-activity', classroomId, mode: 'foxy' }); if (href) onNavigate?.(href); }} />}
      {borrando && (
        <FoxyBorrarConversacion
          item={borrando}
          error={state.error}
          onConfirm={async () => {
            const abierta = !draftMode && state.current?.id === borrando.id;
            const borrada = !!(await controller.remove(borrando));
            if (borrada) {
              onRefreshCatalog?.();
              if (abierta) newConversation();
            }
            return borrada;
          }}
          onClose={() => {
            setBorrando(null);
            setHistorial(true);
          }}
        />
      )}
      {panels.sourceTurnId &&
        renderFoxySourceReport({
          conversationId: state.current!.id,
          turnId: panels.sourceTurnId,
          scopeReport: panels.scopeReport,
          citations: state.citations?.[panels.sourceTurnId] ?? [],
          onClose: () => {
            panels.setScopeReport(undefined);
            panels.setSourceTurnId(null);
          },
        })}
      {panels.libraryOpen && (
        <FoxyFuentes
          classroomName={!draftMode ? state.curriculum?.classroomTitle : undefined}
          curriculum={!draftMode ? state.curriculum : undefined}
          selection={state.selection}
          sources={state.sources}
          attachments={attachments.items}
          attachmentHref={
            !draftMode && state.current ? id => teacherAttachmentFilePath(state.current!.id, id) : undefined
          }
          scopeEnabled={
            !draftMode &&
            !!state.curriculum?.canGenerate &&
            !state.curriculum.archived &&
            !state.activeTurn &&
            !state.pending &&
            !state.busy
          }
          disabled={attachments.busy || state.busy || !!state.activeTurn || !!state.pending || state.curriculum?.archived}
          error={attachments.error ?? (state.error === 'No pudimos cargar las fuentes del aula.' ? state.error : null)}
          onContext={() => {
            panels.setLibraryOpen(false);
            panels.setContextOpen(true);
          }}
          onFull={controller.setFullClassroom}
          onTopic={controller.selectTopic}
          onSource={controller.selectSource}
          onLoad={kind => controller.loadSources(kind)}
          onUpload={attach}
          onRemove={id => void attachments.remove(id)}
          onOpenSource={
            destinationHref && onNavigate && !draftMode && state.current?.context.kind === 'CLASSROOM'
              ? source => {
                  const id = source.sourceId.replace(/^material:/, '');
                  if (
                    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(id) &&
                    state.current?.context.kind === 'CLASSROOM'
                  )
                    onNavigate(
                      destinationHref({ kind: 'material', classroomId: state.current.context.classroomId, materialId: id }),
                    );
                }
              : undefined
          }
          onClose={() => panels.setLibraryOpen(false)}
        />
      )}
      {toolDialogElement}
      {panels.renameOpen && (
        <FoxyRenameDialog
          initialTitle={panels.renameTitle}
          busy={state.busy}
          error={state.error}
          onSave={async title => Boolean(await controller.rename(title))}
          onClose={() => {
            panels.setRenameOpen(false);
            setHistorial(true);
          }}
        />
      )}
    </section>
  );
}
