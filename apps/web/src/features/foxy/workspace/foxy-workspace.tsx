import { FoxyRenameDialog } from '../conversations/foxy-rename-dialog.tsx';
import { FoxyEspera, renderFoxyTranscript } from '../conversations/foxy-transcript.tsx';
import { renderFoxySourceReport } from '../context/foxy-source-report.tsx';
import { tools, type ToolMode } from '../tools/foxy-tool-options.ts';
import { useChatFollow } from '../../../../../shared-ui/use-chat-follow';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CreateFoxyConversation, FoxyContext } from '../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { createFoxyChatController } from '../conversations/foxy-chat-controller';
import type { createFoxyWorkspaceActions } from './foxy-workspace-actions';
import { useWorkspacePanels } from './use-workspace-panels.ts';
import { useToolDialog } from './use-tool-dialog.ts';
import { useConversationStart } from './use-conversation-start.ts';
import type { FoxyCreation } from '../api/foxy-client';
import {
  FoxyCollectionPanel,
  FoxyConversationPanel,
  type FoxyCatalogState,
  type FoxyConversationQuery,
  type FoxyCreationQuery,
  type FoxyDestinationHref,
} from '../collections/foxy-collection-panel';

import type { ChatIdentity } from '../../../../../shared-ui/FoxyChatLayout';
import { BarraChat, BienvenidaChat, Boton, ChatCascara, ContextoChat, MensajePropio, Panel, RedactorChat, type EstadoSaldo, type GrupoHerramientas } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyRetoma } from './foxy-retoma.tsx';
import { useChatAttachments } from '../../../shared/use-chat-attachments';
import { commitChatTiming } from '../../../shared/chat-timing';
import { teacherAttachmentPath, teacherAttachmentFilePath } from '../../../shared/chat-attachments';
import { FoxyDialog } from '../../../../../shared-ui/FoxyChatLayout';
import { FoxyContextPicker, type FoxyContextPreview } from '../context/foxy-context-picker';
import { FoxyLibraryPanel } from '../context/foxy-library-panel';
import { FoxyToolDialog } from '../tools/foxy-tool-dialog';
import { foxyToolGroups, type FoxyToolId } from '../tools/foxy-tool-groups';
import { FoxyScopeDialog } from '../context/foxy-scope-dialog';
import type { FoxyVisualTranscript } from '../visuals/foxy-visual-workspace';

/** Preguntas para empezar sin herramienta: conversar también es parte de Foxy. */
const sugerencias = ['Ayudame a pensar una clase', 'Busquemos otra forma de explicar un tema'];

type Controller = ReturnType<typeof createFoxyChatController>;
type State = ReturnType<Controller['getState']>;
type Classroom = { id: string; name: string; archived?: boolean; division?: string; coverKey?: string };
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
  onOpenResource,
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
  onActivityHandoff?: (conversationId: string, turnId: string, mode: 'ACTIVITY' | 'RUBRIC') => void;
  onOpenResource?: (conversationId: string, turnId: string) => void;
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
    ]),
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
  // The inline card needs the chat column to be wide enough; the open creation only shares the row on wide screens.
  const roomForInlineTool = () =>
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    window.matchMedia(panel ? '(min-width: 1101px)' : '(min-width: 720px)').matches;
  const openTool = (value: ToolMode, options: { quiz?: boolean; inline?: boolean } = {}) => {
    setHistorial(false);
    toolState.setRepeatSelection(undefined);
    toolState.setInitialToolBrief('');
    if (value === 'DIAGRAM' && onOpenVisual)
      onOpenVisual(draftMode ? { context: draftContext, onCreated: () => setNewChat(false) } : undefined, {
        materialCount,
      });
    else {
      toolState.setToolQuiz(!!options.quiz);
      toolState.setToolInline(!!options.inline && roomForInlineTool());
      toolState.setToolDialog(value);
    }
  };
  const closeTool = () => {
    const wasInline = toolState.toolInline;
    toolState.setToolDialog(null);
    toolState.setToolInline(false);
    toolState.setToolQuiz(false);
    if (wasInline) focusComposer();
  };
  const groups = foxyToolGroups(visualsEnabled);
  // Every door (menu, welcome) opens the form docked over the composer when there is room; Quiz is its own tool.
  const pickTool = (id: FoxyToolId) =>
    id === 'QUIZ' ? openTool('ACTIVITY', { quiz: true, inline: true }) : openTool(id, { inline: true });
  // Las mismas herramientas, en el mismo orden, en el menú de la barra y en la bienvenida.
  const grupos: GrupoHerramientas[] = groups.map(group => ({
    titulo: group.label,
    items: group.items.map(item => ({ id: item.value, nombre: item.label, ayuda: item.hint, icono: item.icon })),
  }));
  const elegirHerramienta = (id: string) => {
    if (!toolsLocked) pickTool(id as FoxyToolId);
  };
  const creationContents = (
    <FoxyCollectionPanel
      page={catalog?.creations ?? { items: [], next: null, loading: false, error: null }}
      query={catalog?.creationQuery ?? { q: '', context: 'ALL', type: 'ALL', status: 'ALL' }}
      classrooms={contextClassrooms}
      onNavigate={onNavigate}
      destinationHref={destinationHref}
      onQuery={onCreationQuery}
      onMore={onMoreCreations}
      onRefresh={onRefreshCatalog}
      onTools={() => setHistorial(false)}
      disabled={state.busy || creationBlocked || !onOpenCreation}
      onRepeat={async item => {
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
        toolState.setRepeatSelection(item.selection);
        toolState.setInitialToolBrief(item.brief ?? item.title);
        toolState.setToolInline(false);
        toolState.setToolQuiz(false);
        toolState.setToolDialog(item.kind);
      }}
      onOpen={item => {
        setHistorial(false);
        onOpenCreation?.(item);
      }}
    />
  );
  const welcome = (
    <BienvenidaChat
      titulo="¿Qué preparamos hoy?"
      sub={`Trabajo con ${generalContext ? 'el contexto general' : contextName} y ${materialCount} ${materialCount === 1 ? 'fuente' : 'fuentes'}. Elegí una herramienta o escribime.`}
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
  const conversationContents = (
    <FoxyConversationPanel
      page={
        catalog?.conversations ?? {
          items: state.conversations,
          next: state.nextConversationCursor,
          loading: false,
          error: null,
        }
      }
      query={catalog?.conversationQuery ?? { q: '', context: 'ALL' }}
      classrooms={contextClassrooms}
      currentId={state.current?.id}
      disabled={!!starting || state.busy}
      onQuery={onConversationQuery}
      onSelect={openConversation}
      onMore={onMoreConversations ?? (() => void controller.loadMoreConversations())}
      onRefresh={onRefreshCatalog}
      onNew={newConversation}
      onRename={item => {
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
      }}
    />
  );
  const toolDialogElement = toolState.toolDialog && (
    <FoxyToolDialog
      key={toolState.toolDialog + String(toolState.toolQuiz) + String(toolState.toolInline)}
      inline={toolState.toolInline}
      initialQuiz={toolState.toolQuiz}
      initialBrief={toolState.initialToolBrief}
      title={
        toolState.toolDialog === 'NOTE'
          ? 'Preparar un apunte'
          : toolState.toolDialog === 'PLAN'
            ? 'Planificar una clase'
            : toolState.toolDialog === 'RUBRIC'
              ? 'Pensar una rúbrica'
              : toolState.toolDialog === 'ACTIVITY'
                ? 'Crear una actividad'
                : 'Imágenes y esquemas'
      }
      contextName={contextLabel}
      materialCount={materialCount}
      topics={draftMode ? [] : (state.curriculum?.units.flatMap(unit => unit.topics) ?? [])}
      initialTopicIds={
        draftMode || (toolState.repeatSelection ?? state.selection)?.mode === 'ALL_CLASSROOM'
          ? undefined
          : (toolState.repeatSelection ?? state.selection)?.topicIds.filter(id =>
              state.curriculum?.units.some(unit => unit.topics.some(topic => topic.id === id)),
            )
      }
      busy={state.busy}
      error={state.error}
      onClose={closeTool}
      onPrepare={async (brief, topicIds) => {
        const chosen = tools.find(item => item.mode === toolState.toolDialog)!;
        let id = state.current?.id;
        if (draftMode) {
          const created = await controller.create({
            requestId: crypto.randomUUID(),
            title: [...brief].slice(0, 120).join(''),
            context: draftContext,
          });
          if (typeof created !== 'string') return false;
          id = created;
          setNewChat(false);
        }
        if (toolState.toolDialog === 'DIAGRAM') return !!(await onCreateDiagram?.(brief));
        const message = brief;
        const targetContext = draftMode ? draftContext : state.current?.context;
        const emptySelection = { topicIds: [], sourceIds: [] };
        const selection =
          targetContext?.kind !== 'CLASSROOM'
            ? emptySelection
            : draftMode
              ? { ...emptySelection, mode: 'ALL_CLASSROOM' as const }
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
  );
  const contextLocked =
    attachments.busy || preparingContext || !!starting || state.busy || !!state.pending || !!state.activeTurn;
  const newLocked = attachments.busy || preparingContext || !!starting || state.busy;
  const inlineTool = !!(toolState.toolDialog && toolState.toolInline);
  const conversationTitle = !draftMode && state.current && state.current.title !== 'Nueva conversación' ? state.current.title : 'Foxy AI';
  // La bienvenida se lee desde arriba: el hilo sigue al final sólo cuando hay mensajes.
  const conVisuales = !!(visualTimeline?.jobs.length || visualTimeline?.pending || visualTimeline?.error);
  const enBienvenida = draftMode || !state.current ? !submittedMessage
    : !state.turns.length && !state.activeTurn && !pendingVisible && !conVisuales;
  const thread =
    !draftMode && state.current ? (
      renderFoxyTranscript({
        catalogItems: catalog?.creations?.items,
        state,
        pendingVisible,
        visualTimeline,
        welcome,
        onOpenResource,
        controller,
        attachmentCount: attachments.items.length,
        pendingText,
        setText,
        enabled,
        mode,
        onActivityHandoff,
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
  const composer = inlineTool ? (
    <div className="fmr-chat-redactor fmr-foxy-anterior parity-ai-chat">{toolDialogElement}</div>
  ) : (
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
                <p className="fmr-foxy-aviso">
                  {state.error}
                  {state.pending ? (
                    <Boton tamano="ch" ocupado={state.busy} onClick={() => void controller.retry()}>
                      Reintentar envío
                    </Boton>
                  ) : null}
                </p>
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
          attachmentCount={attachments.items.length}
          previewContext={previewContext}
          onLibrary={() => {
            panels.setContextOpen(false);
            openLibrary();
          }}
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
        <Panel titulo="Historial" sub="Tus conversaciones y lo que creaste con Foxy." onClose={() => setHistorial(false)}>
          <div className="fmr-foxy-anterior fmr-foxy-historial">
            {conversationContents}
            {creationContents}
          </div>
        </Panel>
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
        <FoxyDialog
          title="Biblioteca de contexto"
          description="Tus fuentes, siempre a mano para conversar."
          className="parity-ai-tray parity-foxy-libraryDialog"
          onClose={() => panels.setLibraryOpen(false)}
          footer={
            <button type="button" onClick={() => panels.setLibraryOpen(false)}>
              Volver al chat
            </button>
          }
        >
          <FoxyLibraryPanel
            attachments={attachments.items}
            selectedSourceIds={scopedSourceIds}
            onScope={
              !draftMode && state.curriculum?.canGenerate && !state.activeTurn && !state.pending && !state.busy
                ? () => panels.setScopeOpen(true)
                : undefined
            }
            attachmentHref={
              !draftMode && state.current ? id => teacherAttachmentFilePath(state.current!.id, id) : undefined
            }
            sources={materialSources}
            classroomName={!draftMode ? state.curriculum?.classroomTitle : undefined}
            units={!draftMode ? (state.curriculum?.units ?? []) : []}
            disabled={
              attachments.busy || state.busy || !!state.activeTurn || !!state.pending || state.curriculum?.archived
            }
            error={attachments.error}
            onUpload={attach}
            onRemove={id => void attachments.remove(id)}
            onContext={() => {
              panels.setLibraryOpen(false);
              panels.setContextOpen(true);
            }}
            onTopic={name => {
              setText(`Ayudame a entender ${name} con un ejemplo.`);
              panels.setLibraryOpen(false);
            }}
            onOpenSource={
              destinationHref && onNavigate && !draftMode && state.current?.context.kind === 'CLASSROOM'
                ? source => {
                    const id = source.sourceId.replace(/^material:/, '');
                    if (
                      /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(id) &&
                      state.current?.context.kind === 'CLASSROOM'
                    )
                      onNavigate(
                        destinationHref({
                          kind: 'material',
                          classroomId: state.current.context.classroomId,
                          materialId: id,
                        }),
                      );
                  }
                : undefined
            }
            onMoreSources={state.sources?.MATERIAL?.next ? () => void controller.loadSources('MATERIAL') : undefined}
          />
        </FoxyDialog>
      )}
      {panels.scopeOpen && state.curriculum && (
        <FoxyScopeDialog
          curriculum={state.curriculum}
          selection={state.selection}
          sources={state.sources}
          error={state.error}
          onFull={controller.setFullClassroom}
          onTopic={controller.selectTopic}
          onSource={controller.selectSource}
          onLoad={controller.loadSources}
          onClose={() => panels.setScopeOpen(false)}
        />
      )}
      {toolState.toolDialog && !toolState.toolInline && toolDialogElement}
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
