import { StudyToolDock } from '../tools/study-tool-dock';
import { studyTool, studyToolExample } from '../tools/study-tool-catalog.ts';
import { StudyMaterialAlert } from '../workspace/study-material-alert';
import { StudyPracticePreview } from '../creations/presentation/study-practice-preview';
import { StudySourcesDialog } from '../conversations/presentation/study-sources-dialog';
import { StudyRenameDialog } from '../conversations/presentation/study-rename-dialog';
import { StudyHilo } from '../conversations/presentation/study-hilo';
import { StudyChatComposer } from '../conversations/presentation/study-chat-composer';
import { StudyContextDialog } from '../workspace/study-context-dialog';
import { StudyLibraryDialog } from '../workspace/study-library-dialog';
import { StudyFolderOptions } from '../workspace/study-folder-options';
import { StudyRail } from '../workspace/study-rail';
import { BotonTemas, EstadoCompartida, gruposEstudio, textoTemas } from '../workspace/study-carpeta';
import { StudyHistorial } from '../workspace/study-historial';
import { StudySharedStrategyDialog } from '../workspace/StudySharedStrategyDialog.tsx';
import { StudyProgressSharingDialog } from '../workspace/StudyProgressSharingDialog.tsx';
import { createStudyClient } from '../api.ts';
import { useStudyChat } from '../conversations/use-study-chat.ts';
import { useStudyConversations } from '../conversations/use-study-conversations.ts';
import { useStudyCreations } from '../creations/use-study-creations.ts';
import { StudyCreationEditor } from '../creations/study-creation-editor.tsx';
import { StudyImagePreview } from '../creations/study-image-preview.tsx';
import type { ChatIdentity } from '../../../../../shared-ui/FoxyChatLayout';
import { BarraChat, ChatCascara, ContextoChat, RedactorChat, claseBoton, type EstadoSaldo } from '../../../../../shared-ui/rediseno/index.ts';
import { ChatAttachmentButton } from '../../../../../shared-ui/ChatAttachmentControls';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { useChatAttachments } from '../../../shared/use-chat-attachments';
import { studentAttachmentPath } from '../../../shared/chat-attachments';
import { commitChatTiming } from '../../../shared/chat-timing';
import { useChatFollow } from '../../../../../shared-ui/use-chat-follow';
import { useEffect, useRef, useState, useMemo } from 'react';
import { studyTopicMastery } from '../model/study-mastery.ts';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import Link from 'next/link';
import { Dialog, Notice } from '../../../../../shared-ui/feedback';
import type { StudyCreation, StudyDetail, StudyCollection } from '../model/study-contracts.ts';
import { studyGenerationData, studyGenerationIssue } from '../model/study-transitions.ts';
import { useStudyGeneration } from '../model/use-study-generation';
import { type StudyGenerationInput } from '../model/study-generation';
import { StudyPracticeView, StudyExamPlanner } from '../practice/study-practice';
import { studyPracticeNextSteps } from '../practice/study-practice-next-steps.ts';
import s from './study.module.css';
import { startStudyConversation, studyInitialPreferences } from '../model/study-discovery';
import type { StudyRun } from '../model/study-commands.ts';
import { useStudyPractice } from '../practice/use-study-practice.ts';
import { studyCsrf } from '../model/study-csrf.ts';
import { studyDockPracticeProps, type StudyPracticeChoice } from '../model/study-practice-options.ts';
async function fetchStudyChatPreview(folderId: string, requestId: string, signal: AbortSignal): Promise<string | null> {
  const response = await fetch(`/api/v1/study-folders/${encodeURIComponent(folderId)}/chat-previews/${encodeURIComponent(requestId)}`,
    { credentials: 'same-origin', cache: 'no-store', signal });
  if (!response.ok) return null;
  const body = await response.json() as { markdown?: unknown };
  return typeof body.markdown === 'string' && body.markdown.trim() ? body.markdown : null;
}
/** El redactor del chat o, con una herramienta abierta, el pedido de la herramienta (`#study-message`). */
function enfocarRedactor() {
  document.querySelector<HTMLTextAreaElement>('#study-message, .fmr-estudio .fmr-chat-caja textarea')?.focus();
}
export function StudyWorkspace({
  identity,
  detail,
  catalog,
  busy,
  run,
  onReload,
  examId,
  cancelGeneration,
  readChatPreview,
  selectedConversationId,
  onConversationSelect,
  saldo,
  compartida = false,
}: {
  identity?: ChatIdentity;
  examId?: string;
  selectedConversationId?: string;
  onConversationSelect?: (id: string) => void;
  cancelGeneration?: (requestId: string) => Promise<'CANCELLED' | 'ALREADY_FINISHED'>;
  readChatPreview?: (folderId: string, requestId: string, signal: AbortSignal) => Promise<string | null>;
  detail: StudyDetail;
  catalog: StudyCollection;
  busy: boolean;
  run: StudyRun;
  onReload: () => Promise<void>;
  /** El saldo de IA que ya escucha el menú, y cómo abrir su detalle. */
  saldo?: { estado: EstadoSaldo; ver: () => void } | null;
  /** ES-1: si la carpeta comparte el avance con el docente (`progressShared` del listado). */
  compartida?: boolean;
}) {
  const f = detail.folder;
  const initialPreferences = studyInitialPreferences(
    detail.memory,
    f.units.flatMap((u) => u.topics.map((t) => t.id)),
  );
  const [panel, Panel] = useState(examId ? 'exam' : '');
  useEffect(() => {
    if (examId) Panel('exam');
  }, [examId]);
  const [panelDirty, PanelDirty] = useState(false);
  const [historial, setHistorial] = useState(false);
  const {
    current,
    messages,
    text,
    setText: Text,
    search: conversationSearch,
    setSearch: ConversationSearch,
    matchingChats,
    selectConversation,
    openChat: chooseChat,
    historyOpenKey,
    setHistoryOpenKey,
    renaming,
    setRenaming,
    renameTitle,
    setRenameTitle,
    renameError,
    setRenameError,
  } = useStudyConversations(detail, selectedConversationId, onConversationSelect);
  const {
    search,
    setSearch: Search,
    kind: creationType,
    setKind: CreationType,
    creation,
    setCreation: Creation,
    matchingCreations,
    matchingPractices,
    matchingPlans,
  } = useStudyCreations(detail);
  const [selected, Selected] = useState<string[]>(initialPreferences.topicIds);
  const [kind, Kind] = useState(initialPreferences.lastTool);
  const [count, Count] = useState(initialPreferences.questionCount);
  const [practiceChoice, PracticeChoice] = useState<StudyPracticeChoice>(() => ({ difficulty: initialPreferences.difficulty,
    questionTypes: initialPreferences.questionTypes, correctionMode: initialPreferences.correctionMode })), difficulty = practiceChoice.difficulty;
  const [archived, setArchived] = useState(f.status === 'ARCHIVED');
  const topics = f.units.flatMap((u) => u.topics);
  const active = !archived;
  const strategyRoom = active ? catalog.classrooms.find(room => room.id===f.linkedClassroomId && !room.archived) : undefined;
  const strategyClient = useMemo(() => createStudyClient(fetch, studyCsrf),[]);
  useResetOnChange([f.status], () => setArchived(f.status === 'ARCHIVED'));

  const panelLauncher = useRef<HTMLButtonElement | null>(null);
  function openPanelFrom(next: 'context' | 'library' | 'options', launcher: HTMLButtonElement) {
    panelLauncher.current = launcher;
    Panel(next);
  }
  function dismissPanel(restoreFocus = true) {
    const launcher = panelLauncher.current;
    panelLauncher.current = null;
    Panel('');
    if (!restoreFocus || !launcher) return;
    requestAnimationFrame(() => {
      const doc = launcher.ownerDocument;
      if (launcher.isConnected && doc.activeElement === doc.body)
        launcher.focus({ preventScroll: true });
    });
  }
  function closePanel() {
    if (
      busy ||
      contextWorking ||
      (panelDirty && !window.confirm('Tenés cambios sin guardar. ¿Querés cerrar esta vista?'))
    )
      return;
    PanelDirty(false);
    dismissPanel();
  }
  const [contextReady, setContextReady] = useState(false),
    [contextWorking, setContextWorking] = useState(false);

  const [selectedExam, setSelectedExam] = useState(examId);
  const [repeatPlan, setRepeatPlan] = useState<StudyGenerationInput>();
  const [repeatSources, setRepeatSources] = useState<string[]>();
  // The open tool is docked on the composer; it stays open while a dialog (library, context) is on top.
  const [toolOpen, setToolOpen] = useState(false);
  const [toolBriefs, setToolBriefs] = useState<Record<string, string>>({});
  const toolBrief = toolBriefs[kind] ?? '';
  // Each tool keeps its own draft: a failed request must not leak into another tool.
  const setToolBrief = (value: string | ((current: string) => string), target: string = kind) =>
    setToolBriefs((all) => ({ ...all, [target]: typeof value === 'function' ? value(all[target] ?? '') : value }));
  const [toolError, setToolError] = useState('');

  const [citedSources, setCitedSources] = useState<
    NonNullable<(typeof messages)[number]['sourceRefs']>
  >([]);

  const [deleteConfirmation, setDeleteConfirmation] = useState(false);
  const attachmentPath = current ? studentAttachmentPath(f.id, current.id) : undefined;
  const attachments = useChatAttachments(attachmentPath);
  const generation = useStudyGeneration({
    detail,
    current,
    busy: busy || attachments.busy,
    active,
    run,
    onConversation: selectConversation,
    onReload,
    cancelGeneration,
  });
  const {
    pending,
    partial,
    operation,
    notice,
    setNotice: NoticeText,
    command,
    stop,
    cancelling,
    canStop,
    send,
  } = useStudyChat({
    run,
    currentId: current?.id,
    text,
    setText: Text,
    selected,
    busy: busy || attachments.busy,
    active,
    blocked: generation.blocked,
    onConversation: selectConversation,
    cancelGeneration,
    readPreview: (requestId, signal) => (readChatPreview ?? fetchStudyChatPreview)(f.id, requestId, signal),
  });
  const {
    practice,
    setPractice: Practice,
    preview: practicePreview,
    setPreview: setPracticePreview,
    newAttempt,
  } = useStudyPractice(command, () => PanelDirty(false));
  useEffect(() => {
    const answer = messages.at(-1);
    if (!practice && !pending && answer?.id && answer.role === 'assistant'
      && (answer.content ?? answer.text)?.trim()) {
      commitChatTiming('study', answer.id, 'first_text');
      commitChatTiming('study', answer.id, 'final');
    }
  }, [messages, pending, practice]);
  const follow = useChatFollow(
    current?.id,
    JSON.stringify([
      messages.length,
      pending,
      generation.local?.requestId,
      generation.local?.phase,
      messages.map((message) => message.generation?.status),
    ]),
  );
  async function attach(id: string, file: File, copy: boolean) {
    await attachments.upload(
      async () => {
        if (attachmentPath) return attachmentPath;
        const chatId = await startStudyConversation(
          () => run('NEW_CONVERSATION', { title: 'Nueva conversación' }),
          selectConversation,
        );
        return studentAttachmentPath(f.id, chatId);
      },
      id,
      file,
      copy,
    );
    if (copy) {
      try {
        await onReload();
      } catch {
        NoticeText('El material se guardó. Actualizá la carpeta para verlo.');
      }
    }
  }
  function openChat(id: string) {
    chooseChat(id);
  }
  function prepareAgain(id: string, resourceKind: string, title: string) {
    let original: StudyGenerationInput | undefined;
    for (const chat of detail.conversations) {
      const turns = chat.messages ?? chat.turns ?? [];
      const reply = turns.find(turn => turn.creationId === id || turn.practiceId === id || turn.examId === id);
      if (!reply) continue;
      const request = turns.find(turn => turn.generation && turn.generation.requestId === reply.generationRequestId);
      if (request?.generation) original = { ...request.generation, message: request.content ?? request.text ?? title };
      chooseChat(chat.id);
      break;
    }
    setRepeatPlan(original);
    if (resourceKind === 'REVIEW_PLAN') {
      setSelectedExam(undefined);
      Panel('exam');
      return;
    }
    Kind(resourceKind);
    setToolBrief(original?.message ?? title, resourceKind);
    setToolError('');
    setRepeatSources(original?.sourceIds);
    if (original) {
      Selected(original.topicIds.filter(id => topics.some(topic => topic.id === id)));
      Count(original.questionCount);
      PracticeChoice({ difficulty: original.difficulty, questionTypes: original.questionTypes, correctionMode: original.correctionMode, diagramType: original.diagramType });
    }
    openTool();
  }
  function focusComposer() {
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => enfocarRedactor());
  }
  function openTool() {
    setToolOpen(true);
    focusComposer();
  }
  function closeTool() {
    setToolOpen(false);
    setToolError('');
    focusComposer();
  }
  function chooseTool(tool: { kind: string; title: string }) {
    setRepeatPlan(undefined);
    setRepeatSources(undefined);
    if (tool.kind === 'PLAN') {
      setSelectedExam(undefined);
      // The plan starts from the topics already chosen in the rail; the student can change them in its second step.
      if (selected.length)
        setRepeatPlan({ kind: 'REVIEW_PLAN', message: '', topicIds: selected, questionCount: 5, difficulty: 'MEDIUM' } as StudyGenerationInput);
      Panel('exam');
      return;
    }
    Kind(tool.kind);
    setToolError('');
    openTool();
  }
  function submitTool() {
    if (toolNeedsMaterial) return;
    if (kind !== 'IMAGE' && topics.length && !selected.length) {
      setToolError('Elegí al menos un tema de tu carpeta.');
      return;
    }
    // An empty box sends the tool's starting idea: the student can just press the button.
    const submitted = toolBrief.trim() ? toolBrief : studyToolExample(kind, selectedTopics[0]?.title), submittedKind = kind;
    const data = studyGenerationData(kind, submitted, selected, count, difficulty, practiceChoice) as StudyGenerationInput;
    setToolOpen(false);
    setToolError('');
    void generation.submit(repeatSources ? { ...data, sourceIds: repeatSources } : data).then((ok) => {
      if (ok) setToolBrief((value) => (value === toolBrief ? '' : value), submittedKind);
    });
  }
  function toggleTopic(id: string) {
    Selected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }
  const selectedTopics = topics.filter((topic) => selected.includes(topic.id));
  const generationIssue = studyGenerationIssue(kind, selected);
  const toolSourceCount = detail.sources.filter((source) => source.available && source.readable !== false).length + attachments.items.length;
  // Study answers are grounded in folder materials; only images and review plans work without them.
  const toolNeedsMaterial = !['IMAGE', 'REVIEW_PLAN', 'PLAN'].includes(kind) && toolSourceCount === 0;
  const openedPractice = detail.practices.find((item) => item.id === practice);
  const inlinePractice = openedPractice?.kind === 'QUIZ';
  const practiceSources = inlinePractice ? detail.sources.filter(source => source.available &&
    openedPractice.questions.some(question => question.sourceRefs?.some(ref => ref.id === source.id && ref.version === source.version))) : [];
  const inlineDiagram = creation?.kind === 'OUTLINE' && !!creation.diagram;
  function openCreation(item?: StudyCreation) {
    if (inlinePractice && !closePractice()) return;
    if (item?.kind === 'OUTLINE' && item.diagram && item.conversationId && item.conversationId !== current?.id)
      chooseChat(item.conversationId);
    Creation(item);
  }
  function closeCreation() {
    Creation(undefined);
    if (inlineDiagram && typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => enfocarRedactor());
  }
  const creationReader = creation && creation.kind !== 'IMAGE' && (
    <StudyCreationEditor
      key={creation.id}
      creation={creation}
      inlineDiagram={inlineDiagram} documentMeta={{ trail: [f.subject, f.name].filter((step): step is string => Boolean(step?.trim())) }}
      diagramSources={creation.diagram && creation.sourceRefs ? {
        folderId: f.id,
        items: detail.sources.filter(source => source.available &&
          creation.sourceRefs?.some(ref => ref.id === source.id && ref.version === source.version)),
      } : undefined}
      onRepeatDiagram={active && creation.diagram ? () => prepareAgain(creation.id, creation.kind, creation.title) : undefined}
      availableIllustrations={inlineDiagram ? undefined : detail.creations.filter(item => item.kind === 'IMAGE').map(item => ({
        url: `/api/v1/study-folders/${encodeURIComponent(f.id)}/images/${encodeURIComponent(item.id)}`,
        caption: item.title,
      }))}
      disabled={!active || busy}
      onClose={closeCreation}
      onSave={async (title, body) => {
        const response = await command('EDIT_CREATION', { creationId: creation.id, title, body });
        if (!response || !response.result?.creation) return false;
        Creation({ ...creation, ...response.result.creation });
        return true;
      }}
    />
  );
  function closePractice() {
    if (busy || (panelDirty && !window.confirm('Hay respuestas sin guardar. ¿Querés cerrar?'))) return false;
    PanelDirty(false);
    Practice('');
    return true;
  }
  const nextSteps = active ? studyPracticeNextSteps({ known: topics, settings: openedPractice?.settings, close: closePractice, select: Selected, chooseTool, choose: PracticeChoice,
        plan: (chosen) => { setSelectedExam(undefined); Panel('exam');
          setRepeatPlan({ kind: 'REVIEW_PLAN', message: '', topicIds: chosen.length ? chosen : selected, questionCount: 5, difficulty: 'MEDIUM' } as StudyGenerationInput); } }) : undefined;
  const practiceReader = openedPractice && (
    <StudyPracticeView
      key={openedPractice.id}
      inline={inlinePractice}
      sources={practiceSources.length ? { folderId: f.id, items: practiceSources } : undefined}
      folderName={f.name}
      closeLabel="Cerrar práctica"
      onClose={closePractice}
      onNewAttempt={newAttempt}
      onSelectAttempt={Practice}
      practices={detail.practices}
      onDirtyChange={PanelDirty}
      practice={openedPractice}
      busy={busy || !active}
      run={run}
      topics={topics}
      {...nextSteps}
    />
  );
  const rail = () => (
    <StudyRail
      detail={detail}
      classroomName={catalog.classrooms.find((room) => room.id === f.linkedClassroomId)?.name}
      selected={selected} disabled={busy || !active}
      sourceCount={detail.sources.length + attachments.items.length}
      onTopic={toggleTopic} onRecover={nextSteps?.onRecover}
      sharingReminder={strategyRoom && { client: strategyClient, folderId: f.id, onOpen: () => Panel('sharing') }}
      onAddMaterial={(launcher) => openPanelFrom('library', launcher)}
    />
  );
  const materiales = detail.sources.length + attachments.items.length;
  // Igual que la tarjeta de la colección: un tema cuenta como practicado con respuestas ya corregidas.
  const practicados = topics.filter(topic => studyTopicMastery(detail.practices, topic.id).evidence > 0).length;
  const bloqueado = busy || !active || generation.blocked;
  // Con todos los temas elegidos, Foxy trabaja con toda la carpeta.
  const temas = textoTemas(selectedTopics.length === topics.length ? [] : selectedTopics);
  function abrirCreacionDelHistorial(id: string) {
    const item = detail.creations.find(creationItem => creationItem.id === id);
    if (item) return openCreation(item);
    if (detail.practices.some(practiceItem => practiceItem.id === id)) return setPracticePreview(id);
    setSelectedExam(id);
    Panel('exam');
  }
  const aviso = active && toolSourceCount === 0 && (
    <div className="fmr-estudio-anterior fmr-estudio-aviso">
      <StudyMaterialAlert disabled={busy} onAdd={(launcher) => openPanelFrom('library', launcher)} />
    </div>
  );
  const redactor = toolOpen ? (
    <div className="fmr-estudio-anterior fmr-estudio-herramienta">
      {aviso}
      <StudyToolDock
        kind={kind}
        selected={selected}
        topics={topics}
        count={count}
        difficulty={difficulty}
        error={toolError || generationIssue || ''}
        onBrief={(value) => setToolBrief(value)}
        onCount={Count}
        onDifficulty={value => PracticeChoice(choice => ({ ...choice, difficulty: value }))} {...studyDockPracticeProps(practiceChoice, PracticeChoice)}
        onClose={closeTool}
      />
      <StudyChatComposer
        text={text} pending={pending} busy={busy} active={active} generationBlocked={generation.blocked}
        attachmentsBusy={attachments.busy} sourceCount={materiales} folderName={f.name} onText={Text} onSend={send}
        onLibrary={(launcher) => openPanelFrom('library', launcher)} onAttach={attach}
        topics={selectedTopics} onDropTopic={toggleTopic} onChooseTopics={(launcher) => openPanelFrom('context', launcher)}
        tool={{
          action: studyTool(kind).action,
          placeholder: kind === 'IMAGE' ? 'Describí la imagen que querés' : 'Opcional: contale a Foxy en qué querés hacer foco',
          value: toolBrief,
          disabled: bloqueado || !!generationIssue || toolNeedsMaterial,
          onValue: (value) => setToolBrief(value),
          onSubmit: submitTool,
        }}
      />
    </div>
  ) : (
    <>
      {aviso}
      <RedactorChat
        valor={text}
        onCambio={Text}
        onEnviar={() => void send()}
        saldo={saldo?.estado}
        onVerSaldo={() => saldo?.ver()}
        fuentes={{ cantidad: materiales, onAbrir: (launcher) => openPanelFrom('library', launcher) }}
        izquierda={
          <ChatAttachmentButton iconOnly label="Agregar un material a la biblioteca" folderName={f.name}
            disabled={attachments.busy || busy || !!pending || !active} onUpload={attach} />
        }
        ocupado={!!pending || busy || attachments.busy}
        deshabilitado={!active || generation.blocked}
        etiqueta="Tu mensaje para Foxy"
        placeholder="Escribile a Foxy o elegí una herramienta"
      />
    </>
  );
  const lado = inlineDiagram ? creationReader : inlinePractice ? practiceReader : undefined;
  return (
    <section className="fmr-estudio" data-lado={lado ? 'abierto' : undefined} aria-label="Tu carpeta de estudio">
      <ChatCascara
        titulo={f.name}
        volver={
          <Link className={`${claseBoton({ tamano: 'ch', variante: 'plano' })} fmr-estudio-volver`} href="/carpetas-de-estudio" aria-label="Volver a Mi estudio"
            onClick={(event) => { if (inlinePractice && !closePractice()) event.preventDefault(); }}>
            <FoxmindIcon name="arrow-left" />
          </Link>
        }
        junto={<EstadoCompartida compartida={compartida} onAbrir={strategyRoom ? () => Panel('sharing') : undefined} />}
        contexto={
          <ContextoChat texto={temas} ayuda="Los temas sobre los que trabaja Foxy. Tocá para cambiarlos." deshabilitado={busy}
            onClick={() => Panel('context')} />
        }
        barra={
          <BarraChat
            grupos={active ? gruposEstudio(detail.imageGenerationAvailable) : []}
            // Con un pedido en curso la herramienta se abre igual: su envío queda bloqueado hasta que termine.
            onHerramienta={(id) => { if (!busy) chooseTool({ kind: id, title: studyTool(id).title }); }}
            onHistorial={() => setHistorial(true)}
            onNueva={() => { if (!busy && !attachments.busy && active) openChat('new'); }}
            antes={<BotonTemas practicados={practicados} total={topics.length} deshabilitado={busy} onAbrir={(launcher) => openPanelFrom('context', launcher)} />}
            despues={
              <button type="button" className={`${claseBoton({ tamano: 'ch' })} study-exact-folder-options-launch`} aria-haspopup="dialog"
                aria-label="Opciones de la carpeta" title="Opciones de la carpeta" disabled={busy}
                onClick={(event) => openPanelFrom('options', event.currentTarget)}>
                <FoxmindIcon name="more" />
              </button>
            }
          />
        }
        redactor={redactor}
        desplazamiento={{ ref: follow.ref, onScroll: follow.onScroll }}
      >
        {archived && <Notice>Esta carpeta está archivada. Podés consultar tu trabajo y reactivarla desde Opciones.</Notice>}
        {notice && <p role="status" className={notice === 'Respuesta recibida.' ? 'fmr-solo-lector' : 'fmr-estudio-nota'}>{notice}</p>}
        <StudyHilo
          identity={identity} current={current} detail={detail} messages={messages} generation={generation}
          chat={{ pending, partial, operation, cancelling, canStop, send, stop }}
          busy={busy} active={active} follow={follow} temas={temas} materiales={materiales}
          onTool={chooseTool} onCreation={openCreation} onPractice={setPracticePreview}
          onExam={(id) => { setSelectedExam(id); Panel('exam'); }}
          onSources={setCitedSources}
          onReload={() => void onReload().catch(() => NoticeText('No pudimos actualizar la carpeta.'))}
          onLibrary={(launcher) => openPanelFrom('library', launcher)}
          onRecover={nextSteps?.onRecover}
        />
      </ChatCascara>
      {lado && <section className="fmr-estudio-lado" aria-label={inlineDiagram ? 'Esquema abierto' : 'Práctica abierta'}>{lado}</section>}
      {historial && (
        <StudyHistorial
          detail={detail}
          actual={current?.id}
          deshabilitado={busy || !!pending}
          onConversacion={openChat}
          onRenombrar={(chat) => {
            setRenaming({ id: chat.id, title: chat.title });
            setRenameTitle(chat.title);
            setRenameError('');
          }}
          onCreacion={abrirCreacionDelHistorial}
          onRepetir={active && !generation.blocked ? prepareAgain : undefined}
          onClose={() => setHistorial(false)}
        />
      )}
      {citedSources.length > 0 && (
        <StudySourcesDialog
          citedSources={citedSources}
          sources={detail.sources}
          attachments={attachments.items}
          onClose={() => setCitedSources([])}
        />
      )}
      {renaming && (
        <StudyRenameDialog
          busy={busy}
          title={renameTitle}
          error={renameError}
          onTitle={setRenameTitle}
          onClose={() => {
            setRenaming(undefined);
            setHistoryOpenKey((value) => value + 1);
          }}
          onSubmit={() => {
            if (!renameTitle.trim()) {
              setRenameError('Dale un nombre a esta conversación.');
              return;
            }
            void command('RENAME_CONVERSATION', {
              conversationId: renaming.id,
              title: renameTitle.trim(),
            }).then((ok) => {
              if (ok) {
                setRenaming(undefined);
                setHistoryOpenKey((value) => value + 1);
              } else setRenameError('No pudimos guardar el nombre. Podés reintentar.');
            });
          }}
        />
      )}
      {practicePreview && detail.practices.find((item) => item.id === practicePreview) && (
        <StudyPracticePreview
          practice={detail.practices.find((item) => item.id === practicePreview)!}
          onClose={() => setPracticePreview('')}
          onStart={() => {
            if (inlineDiagram) Creation(undefined);
            Practice(practicePreview);
            setPracticePreview('');
          }}
        />
      )}
      {panel === 'context' && (
        <StudyContextDialog
          detail={detail}
          catalog={catalog}
          busy={busy}
          working={contextWorking}
          ready={contextReady}
          onReady={setContextReady}
          onWorking={setContextWorking}
          onReload={onReload}
          onClose={closePanel}
          onLibrary={() => Panel('library')}
          overview={rail()}
        />
      )}
      {(panel === 'library' || panel === 'materials') && (
        <StudyLibraryDialog
          detail={detail}
          catalog={catalog}
          busy={busy}
          run={run}
          attachments={attachments}
          attachmentsDisabled={attachments.busy || busy || !!pending || !active}
          onRemove={(id) => void attachments.remove(id)}
          onClose={closePanel}
          onContext={() => Panel('context')}
          onStudyTopic={(topic) => {
            Selected([topic.id]);
            Text('Ayudame a estudiar ' + topic.title + '.');
            dismissPanel(false);
                    requestAnimationFrame(() => enfocarRedactor());
          }}
        />
      )}
      {panel === 'options' && (
        <StudyFolderOptions
          folderName={f.name} busy={busy}
          archived={archived} deleteConfirmation={deleteConfirmation}
          onSharedStrategy={strategyRoom ? () => Panel('strategy') : undefined} onProgressSharing={strategyRoom ? () => Panel('sharing') : undefined}
          onClose={closePanel}
          onArchive={() =>
            void command(archived ? 'REACTIVATE' : 'ARCHIVE').then((ok) => {
              if (ok) dismissPanel();
            })
          }
          onDelete={() => setDeleteConfirmation(true)} onCancelDelete={() => setDeleteConfirmation(false)}
          onConfirmDelete={async () => {
            await run('DELETE', { confirmed: true });
            window.location.assign('/carpetas-de-estudio');
          }}
        />
      )}
      {panel === 'strategy' && strategyRoom ? <StudySharedStrategyDialog key={f.id+':'+strategyRoom.id} client={strategyClient}
        folderId={f.id} room={strategyRoom} onClose={closePanel}/> : null}
      {panel === 'sharing' && strategyRoom ? <StudyProgressSharingDialog client={strategyClient} folderId={f.id} room={strategyRoom} onClose={closePanel}/> : null}
      {creation?.kind === 'IMAGE' && (
        <StudyImagePreview folderId={f.id} creation={creation} onClose={() => Creation(undefined)}
          onRepeat={active ? () => { Creation(undefined); prepareAgain(creation.id, creation.kind, creation.title); } : undefined} />
      )}
      {!inlineDiagram && creationReader}
      {!inlinePractice && practiceReader}
      {panel === 'exam' && (
        <Dialog
          className="parity-study-plan-dialog"
          title={
            selectedExam ? 'Tu recorrido de repaso' : 'Un plan para llegar con calma'
          }
          onClose={closePanel}
        >
          {selectedExam && !detail.exams.some((exam) => exam.id === selectedExam) && (
            <Notice>Este plan de repaso ya no está disponible.</Notice>
          )}
          <StudyExamPlanner
            initialRequest={repeatPlan}
            onClose={closePanel}
            onGenerate={(data) => {
              dismissPanel(false);
                        void generation.submit(data);
            }}
            examId={selectedExam}
            onDirtyChange={PanelDirty}
            detail={detail}
            busy={busy || !active || (!selectedExam && generation.blocked)}
            run={run}
          />
        </Dialog>
      )}
    </section>
  );
}
