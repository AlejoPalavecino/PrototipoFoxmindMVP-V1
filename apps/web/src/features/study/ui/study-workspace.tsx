import { StudyVentana } from '../tools/study-ventana.tsx';
import { fuentesEstudio } from '../tools/study-fuentes.ts';
import { useStudyVentana } from '../tools/use-study-ventana.ts';
import { studyToolGroups } from '../tools/study-tool-catalog.ts';
import { FoxyMenu } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import { StudyMaterialAlert } from '../workspace/study-material-alert';
import { TarjetaPractica } from '../practice/presentation/study-practice-card.tsx';
import { ultimoIntento } from '../practice/presentation/study-practice-nombres.ts';
import { StudySourcesDialog } from '../conversations/presentation/study-sources-dialog';
import { guardarApunte, repetirConSaldo } from '../conversations/presentation/study-turn-actions';
import { StudyRenameDialog } from '../conversations/presentation/study-rename-dialog';
import { AvisoCarpeta } from '../workspace/study-aviso.tsx';
import { StudyHilo } from '../conversations/presentation/study-hilo';
import { StudyContextDialog } from '../workspace/study-context-dialog';
import { StudyLibraryDialog } from '../workspace/study-library-dialog';
import { StudyFolderOptions } from '../workspace/study-folder-options';
import { StudyRail } from '../workspace/study-rail';
import { StudyTemasPanel } from '../workspace/study-temas-panel';
import { EstadoCompartida, textoTemas } from '../workspace/study-carpeta';
import { StudyHistorial } from '../workspace/study-historial';
import { StudySharedStrategyDialog } from '../workspace/StudySharedStrategyDialog.tsx';
import { StudyProgressSharingDialog } from '../workspace/StudyProgressSharingDialog.tsx';
import { createStudyClient } from '../api.ts';
import { useStudyChat } from '../conversations/use-study-chat.ts';
import { useStudyConversations } from '../conversations/use-study-conversations.ts';
import { useStudyCreations } from '../creations/use-study-creations.ts';
import { StudyCreationEditor } from '../creations/study-creation-editor.tsx';
import { StudyImagePreview } from '../creations/study-image-preview.tsx';
import type { ChatIdentity } from '../../../../../shared-ui/chat-identity.ts';
import { BarraChat, ChatCascara, ContextoChat, Dialogo, Nota, RedactorChat, claseBoton, useConfirmar, type EstadoSaldo } from '../../../../../shared-ui/rediseno/index.ts';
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
import { Notice } from './estudio-nota.tsx';
import type { StudyCreation, StudyDetail, StudyCollection, StudyPractice } from '../model/study-contracts.ts';
import { studyGenerationData } from '../model/study-transitions.ts';
import { useStudyGeneration } from '../model/use-study-generation';
import { type StudyGenerationInput } from '../model/study-generation';
import { StudyPracticeView, StudyExamPlanner } from '../practice/study-practice';
import { studyPracticeNextSteps } from '../practice/study-practice-next-steps.ts';
import { startStudyConversation, studyInitialPreferences } from '../model/study-discovery';
import type { StudyRun } from '../model/study-commands.ts';
import { useStudyPractice } from '../practice/use-study-practice.ts';
import { fetchStudyChatPreview } from '../api/study-chat-preview.ts';
import { studyCsrf } from '../model/study-csrf.ts';
import type { BorradorVentana } from '../tools/study-ventana.tsx';
import { studyTopicMap } from '../../../../../../src/core/domain/study/topic-map.ts';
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
  const [archived, setArchived] = useState(f.status === 'ARCHIVED');
  const topics = f.units.flatMap((u) => u.topics);
  const herramienta = useStudyVentana({ memoria: detail.memory, elegidos: selected, todos: topics.map(topic => topic.id) });
  const active = !archived;
  const strategyRoom = active ? catalog.classrooms.find(room => room.id===f.linkedClassroomId && !room.archived) : undefined;
  const strategyClient = useMemo(() => createStudyClient(fetch, studyCsrf),[]);
  useResetOnChange([f.status], () => setArchived(f.status === 'ARCHIVED'));

  const panelLauncher = useRef<HTMLButtonElement | null>(null);
  function openPanelFrom(next: 'topics' | 'context' | 'library', launcher: HTMLButtonElement) {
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
  // Descartar lo que falta guardar se pregunta con un diálogo propio; si no se confirma, la vista sigue como estaba.
  const confirmacion = useConfirmar(), saleAlLink = useRef(false), enlaceVolver = useRef<HTMLAnchorElement>(null);
  const descartar = (titulo: string, mensaje: string, accion: () => void) => confirmacion.preguntar({ titulo, mensaje, confirmar: 'Cerrar', seguir: 'Seguir acá' }, accion);
  function closePanel() {
    const cerrar = () => { PanelDirty(false); dismissPanel(); };
    if (busy || contextWorking) return;
    if (panelDirty) descartar('¿Cerrás esta vista?', 'Tenés cambios sin guardar. ¿Querés cerrar esta vista?', cerrar); else cerrar();
  }
  const [contextReady, setContextReady] = useState(false),
    [contextWorking, setContextWorking] = useState(false);

  const [selectedExam, setSelectedExam] = useState(examId);
  const [repeatPlan, setRepeatPlan] = useState<StudyGenerationInput>();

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
    newAttempt,
    leyendo,
    devolucion,
  } = useStudyPractice(command, () => PanelDirty(false), run);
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
    ]), !!pending || !!generation.local,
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
    revisarPedido(original ?? { kind: resourceKind, message: title, topicIds: [] } as unknown as StudyGenerationInput, !original);
  }
  /** «Volver a preparar», «Cambiar el pedido» y «Revisar el pedido»: la herramienta como quedó aquella vez. */
  function revisarPedido(pedido: StudyGenerationInput, sinOriginal = false) {
    setRepeatPlan(sinOriginal ? undefined : pedido);
    if (pedido.kind !== 'REVIEW_PLAN') return herramienta.abrir(pedido.kind, pedido);
    setSelectedExam(undefined);
    Panel('exam');
  }
  function focusComposer() {
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => enfocarRedactor());
  }
  function chooseTool(tool: { kind: string; title: string }) {
    setRepeatPlan(undefined);
    if (tool.kind === 'PLAN') {
      setSelectedExam(undefined);
      // The plan starts from the topics already chosen in the rail; the student can change them in its second step.
      if (selected.length)
        setRepeatPlan({ kind: 'REVIEW_PLAN', message: '', topicIds: selected, questionCount: 5, difficulty: 'MEDIUM' } as StudyGenerationInput);
      Panel('exam');
      return;
    }
    herramienta.abrir(tool.kind);
  }
  /** La ventana entrega el GENERATE de siempre; sus temas pasan a ser los de la carpeta, salvo los de una imagen. */
  function enviarVentana(pedido: StudyGenerationInput, borrador: BorradorVentana) {
    const { id } = herramienta.abierta!, propios = id === 'IMAGE' ? [] : pedido.topicIds;
    if (propios.length) Selected(propios);
    herramienta.cerrar(borrador, propios);
    focusComposer();
    // Lo escrito queda en su herramienta hasta que el pedido sale bien.
    void generation.submit(pedido).then(ok => { if (ok) herramienta.olvidarNota(id); });
  }
  function toggleTopic(id: string) {
    Selected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }
  const selectedTopics = topics.filter((topic) => selected.includes(topic.id));
  const toolSourceCount = detail.sources.filter((source) => source.available && source.readable !== false).length + attachments.items.length;
  const openedPractice = detail.practices.find((item) => item.id === practice);
  const practiceSources = openedPractice ? detail.sources.filter(source => source.available &&
    openedPractice.questions.some(question => question.sourceRefs?.some(ref => ref.id === source.id && ref.version === source.version))) : [];
  const inlineDiagram = creation?.kind === 'OUTLINE' && !!creation.diagram;
  function openCreation(item?: StudyCreation) {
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
  /** `true`: la práctica se cerró ahora. `false`: no se cerró; si hay respuestas sin guardar se pregunta y, al confirmar, se cierra y se corre `despues`. */
  function closePractice(despues?: () => void) {
    const cerrar = () => { PanelDirty(false); Practice(''); };
    if (busy) return false;
    if (panelDirty) { descartar('¿Cerrás la práctica?', 'Hay respuestas sin guardar. ¿Querés cerrar?', () => { cerrar(); despues?.(); }); return false; }
    cerrar(); return true;
  }
  const pasos = (settings?: StudyPractice['settings']) => active ? studyPracticeNextSteps({ known: topics, settings, close: closePractice, select: Selected, chooseTool,
    choose: eleccion => herramienta.preferir('QUIZ', eleccion),
    plan: (chosen) => { setSelectedExam(undefined); Panel('exam');
      setRepeatPlan({ kind: 'REVIEW_PLAN', message: '', topicIds: chosen.length ? chosen : selected, questionCount: 5, difficulty: 'MEDIUM' } as StudyGenerationInput); } }) : undefined;
  const nextSteps = pasos(openedPractice?.settings);
  /** Pide que Foxy lea lo escrito en un intento; si no puede, la carpeta lo avisa. */
  const pedirLectura = (id: string) => void devolucion(id).then(error => { if (error) NoticeText(error); });
  /** Terminó de resolverla: si su tarjeta está en el chat, el informe se lee ahí; si no, en la ventana. */
  function practicaTerminada(id: string) {
    const tarjeta = document.querySelector<HTMLElement>(`[data-practica="${CSS.escape(id)}"]`);
    if (!tarjeta) return;
    PanelDirty(false);
    Practice('');
    requestAnimationFrame(() => { follow.mostrar(tarjeta); tarjeta.focus({ preventScroll: true }); });
  }
  const practiceReader = openedPractice && (
    <StudyPracticeView
      key={openedPractice.id}
      sources={practiceSources.length ? { folderId: f.id, items: practiceSources } : undefined}
      onClose={(leyendo) => { if (!leyendo) return closePractice(); Practice(''); practicaTerminada(openedPractice.id); }}
      onTerminada={practicaTerminada}
      onDevolucion={devolucion}
      onNewAttempt={newAttempt}
      practices={detail.practices}
      onDirtyChange={PanelDirty}
      practice={openedPractice}
      busy={busy || !active}
      run={run}
      topics={topics}
      {...nextSteps}
    />
  );
  const tarjetaPractica = (item: StudyPractice, onCambiar?: () => void) => <TarjetaPractica practice={item} practices={detail.practices} topics={topics}
    deshabilitado={busy || !active} onAbrir={abrirPractica} onCambiar={onCambiar} leyendo={leyendo} onDevolucion={pedirLectura}
    onNewAttempt={active ? newAttempt : undefined} {...pasos(ultimoIntento(item, detail.practices).settings)} />;
  function abrirPractica(id: string) {
    if (inlineDiagram) Creation(undefined);
    Practice(id);
  }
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
  const estados = new Map(studyTopicMap(topics, detail.practices).topics.map(entry => [entry.topicId, entry.state]));
  const practicados = topics.filter(topic => studyTopicMastery(detail.practices, topic.id).evidence > 0).length;
  const bloqueado = busy || !active || generation.blocked;
  // Con todos los temas elegidos, Foxy trabaja con toda la carpeta.
  const temas = textoTemas(selectedTopics.length === topics.length ? [] : selectedTopics);
  function abrirCreacionDelHistorial(id: string) {
    const item = detail.creations.find(creationItem => creationItem.id === id);
    if (item) return openCreation(item);
    if (detail.practices.some(practiceItem => practiceItem.id === id)) return abrirPractica(id);
    setSelectedExam(id);
    Panel('exam');
  }
  const aviso = active && toolSourceCount === 0 && (
    <div className="fmr-estudio-anterior fmr-estudio-aviso">
      <StudyMaterialAlert disabled={busy} onAdd={(launcher) => openPanelFrom('library', launcher)} />
    </div>
  );
  const redactor = (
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
  const lado = inlineDiagram ? creationReader : undefined;
  return (
    <section className="fmr-estudio fmr-foxy" data-lado={lado ? 'abierto' : undefined} aria-label="Tu carpeta de estudio">
      <ChatCascara
        titulo={f.name}
        volver={
          <Link className={`${claseBoton({ tamano: 'ch', variante: 'plano' })} fmr-estudio-volver`} href="/carpetas-de-estudio" aria-label="Volver a Mi estudio"
            ref={enlaceVolver} onClick={(event) => { if (saleAlLink.current) { saleAlLink.current = false; return; }
              if (openedPractice && !closePractice(() => { saleAlLink.current = true; enlaceVolver.current?.click(); })) event.preventDefault(); }}>
            <FoxmindIcon name="arrow-left" />
          </Link>
        }
        junto={<EstadoCompartida compartida={compartida} onAbrir={strategyRoom ? () => Panel('sharing') : undefined} />}
        contexto={
          <ContextoChat texto={temas} ayuda="Los temas sobre los que trabaja Foxy. Tocá para cambiarlos." deshabilitado={busy}
            onClick={() => Panel('topics')} />
        }
        barra={
          <BarraChat
            onHistorial={() => setHistorial(true)}
            onNueva={() => { if (!busy && !attachments.busy && active) openChat('new'); }}
            // Con un pedido en curso la herramienta se abre igual: su envío queda bloqueado hasta que termine.
            antes={active && <FoxyMenu grupos={studyToolGroups(detail.imageGenerationAvailable)} onHerramienta={(kind) => { if (!busy) chooseTool({ kind, title: '' }); }} />}
            despues={
              <StudyFolderOptions
                folderName={f.name} busy={busy} archived={archived} deleteConfirmation={deleteConfirmation}
                onSharedStrategy={strategyRoom ? () => Panel('strategy') : undefined} onProgressSharing={strategyRoom ? () => Panel('sharing') : undefined}
                onArchive={() => void command(archived ? 'REACTIVATE' : 'ARCHIVE')}
                onDelete={() => setDeleteConfirmation(true)} onCancelDelete={() => setDeleteConfirmation(false)}
                onConfirmDelete={async () => {
                  await run('DELETE', { confirmed: true });
                  window.location.assign('/carpetas-de-estudio');
                }}
              />
            }
          />
        }
        redactor={redactor}
        desplazamiento={{ ref: follow.ref, onScroll: follow.onScroll }}
      >
        {archived && <Notice>Esta carpeta está archivada. Podés consultar tu trabajo y reactivarla desde Opciones.</Notice>}
        <AvisoCarpeta texto={notice} onMostrado={() => NoticeText('')} />
        <StudyHilo
          identity={identity} current={current} detail={detail} messages={messages} generation={generation}
          chat={{ pending, partial, operation, cancelling, canStop, send, stop }}
          busy={busy} active={active} follow={follow} practicados={practicados} materiales={materiales} nombre={identity?.nombre}
          onRetomar={abrirCreacionDelHistorial} onRevisar={revisarPedido}
          onTool={chooseTool} onCreation={openCreation} onPractice={abrirPractica} practiceCard={tarjetaPractica}
          onExam={(id) => { setSelectedExam(id); Panel('exam'); }}
          onSources={setCitedSources}
          onReload={() => void onReload().catch(() => NoticeText('No pudimos actualizar la carpeta.'))}
          onLibrary={(launcher) => openPanelFrom('library', launcher)}
          onRecover={nextSteps?.onRecover} onOtraVersion={repetirConSaldo(saldo, send, generation.submit)}
          nombres={{ sources: detail.sources, attachments: attachments.items }} onGuardarApunte={current && guardarApunte(run, current.id, NoticeText)}
        />
      </ChatCascara>
      {lado && <section className="fmr-estudio-lado" aria-label="Esquema abierto">{lado}</section>}
      {herramienta.abierta && active && (
        <StudyVentana key={herramienta.abierta.turno} id={herramienta.abierta.id} carpeta={f.name} unidades={f.units} estados={estados}
          fuentes={fuentesEstudio(detail, attachments.items)} inicial={herramienta.inicial()} sourceIds={herramienta.abierta.pedido?.sourceIds}
          saldo={saldo} ocupado={attachments.busy}
          espera={generation.blocked || pending ? 'Foxy todavía está preparando lo anterior. Podés dejar listo este pedido y enviarlo cuando termine.' : undefined}
          onSubir={(id, archivo) => attach(id, archivo, true)} onEnviar={enviarVentana}
          onClose={borrador => { herramienta.cerrar(borrador); focusComposer(); }} />
      )}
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
      {citedSources.length > 0 && <StudySourcesDialog citedSources={citedSources} sources={detail.sources} attachments={attachments.items}
        onClose={() => setCitedSources([])} />}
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
      {panel === 'topics' && (
        <StudyTemasPanel practicados={practicados} total={topics.length} elegidos={selectedTopics.length === topics.length ? 0 : selectedTopics.length}
          deshabilitado={busy || !active} rail={rail()} onTodaLaCarpeta={() => Selected(topics.map(topic => topic.id))} onContexto={() => Panel('context')} onClose={closePanel} />
      )}
      {panel === 'context' && (
        <StudyContextDialog detail={detail} catalog={catalog} busy={busy} working={contextWorking} ready={contextReady}
          onReady={setContextReady} onWorking={setContextWorking} onReload={onReload} onClose={closePanel} onLibrary={() => Panel('library')} />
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
      {panel === 'strategy' && strategyRoom ? <StudySharedStrategyDialog key={f.id+':'+strategyRoom.id} client={strategyClient}
        folderId={f.id} room={strategyRoom} onClose={closePanel}/> : null}
      {panel === 'sharing' && strategyRoom ? <StudyProgressSharingDialog client={strategyClient} folderId={f.id} room={strategyRoom} onClose={closePanel}/> : null}
      {creation?.kind === 'IMAGE' && (
        <StudyImagePreview folderId={f.id} creation={creation} onClose={() => Creation(undefined)}
          onRepeat={active ? () => { Creation(undefined); prepareAgain(creation.id, creation.kind, creation.title); } : undefined} />
      )}
      {!inlineDiagram && creationReader}
      {practiceReader}{confirmacion.dialogo}
      {panel === 'exam' && (
        <Dialogo
          ancho
          titulo={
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
        </Dialogo>
      )}
    </section>
  );
}
