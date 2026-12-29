import type { ChatIdentity } from '../../../../../shared-ui/chat-identity.ts';
import type { CreateFoxyConversation, FoxyContext } from '../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { StartFoxyVisual } from '../../../../../../src/core/domain/foxy/visual.ts';
import { classroomHomeHref } from '../../navigation/destinations';
import { FoxyTrabajando, Boton, Dialogo, EstadoCarga, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { coverSubjectColor } from '../../../../../shared-ui/subject-color.ts';
import { SubjectColorProvider } from '../../../../../shared-ui/subject-color-context';
import { type ComponentProps, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useScopedValue } from '../../../shared/use-scoped-value.ts';
import { createWebClassroomClient } from '../../clients/classroom-client';
import { createWebAgendaClient } from '../../clients/agenda-client.ts';
import { sumarPlanAgenda } from './foxy-plan-agenda.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms';
import type { Material } from '../../../../../../src/core/contracts/materials';
import type { ActivitySummary } from '../../../../../../src/core/contracts/activities';
import { useFoxyWorkspace } from './foxy-workspace';
import { foxyHref, rutaFoxy } from '../../navigation/foxy-rutas.ts';
import { useSaldoCompartido } from '../../navigation/saldo-compartido.ts';
import { useFoxyWorkspaceActions } from '../../../features/foxy/index.ts';
import { useFoxyCatalog } from '../../../features/foxy/index.ts';
import type { FoxyCreation } from '../../../features/foxy/api.ts';
import { FoxyWorkspace, renderFoxySourceReport } from '../../../features/foxy/index.ts';
import { FoxyResourceWorkspace } from './FoxyResourceWorkspace';
import { LlevarAula } from './llevar/LlevarAula';
import { readFoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { foxyMaterialFormat, teacherMaterialKindLabel } from '../../../../../../src/core/domain/foxy/foxy-material.ts';
import { FoxyVisualWorkspace, foxyToolTitle, herramientaDePedido, nombreVisual, temasDelPlan, type PedidoVisual, type TemaPlan } from '../../../features/foxy/index.ts';
import { FoxyVisualPublicationPanel, FoxyVisualReaderDialog } from '../../../features/foxy/index.ts';

/** La dirección sigue a la conversación abierta (FX-11): `/foxy-ai/<id>`, o `/foxy-ai` en un borrador nuevo. */
function setThreadAddress(id: string | null) {
  if (typeof window === 'undefined' || typeof window.location.pathname !== 'string' || !window.history) return;
  const destino = foxyHref(id);
  if (window.location.pathname === destino && !window.location.search) return;
  window.history.replaceState(window.history.state,'',destino);
}

type VisualDraft = Pick<StartFoxyVisual, 'kind' | 'aspectRatio' | 'prompt'> & {
  context: FoxyContext; onCreated: () => void; error: string | null;
};

/** La herramienta de una creación, para saber qué parte es para los alumnos. */
const herramientaDe: Readonly<Record<string, string>> = { LESSON_PLAN: 'PLAN', PLAN: 'PLAN', RUBRIC: 'RUBRIC', ACTIVITY_IDEAS: 'ACTIVITY', ACTIVITY: 'ACTIVITY',
  STUDY_MATERIAL: 'NOTE', SUMMARY: 'NOTE', REVIEW: 'NOTE', NOTE: 'NOTE', QUIZ: 'QUIZ' };

function PendingLeaveDialog({ cancel, proceed, reason }: { cancel: () => void; proceed: () => void; reason?:'unsaved'|'pending'|'busy' }) {
  return <Dialogo titulo="Antes de salir" onClose={cancel} pie={<>
      <button type="button" className={claseBoton()} onClick={proceed}>{reason==='unsaved'?'Descartar cambios y continuar':'Cerrar vista y continuar'}</button>
      <button type="button" className={claseBoton({ variante: 'primario' })} onClick={cancel}>Seguir acá</button>
    </>}>
    <p>{reason==='unsaved'?'Tenés cambios sin guardar. La versión guardada se conserva.':'La solicitud está pendiente y puede haberse completado. Podés consultar el resultado al volver.'}</p>
  </Dialogo>;
}

function DiagramSourceLinks({ classroomId, sourceIds, load }: {
  classroomId: string;
  sourceIds: readonly string[];
  load(id: string, signal: AbortSignal): Promise<{ materials: { id: string; title: string }[] }>;
}) {
  const [open, setOpen] = useState(false);
  const [materials, setMaterials] = useState<{ id: string; title: string }[] | null>();
  useEffect(() => {
    if (!open) return;
    const abort = new AbortController();
    setMaterials(undefined);
    void load(classroomId, abort.signal).then(({ materials: next }) => {
      if (!abort.signal.aborted) setMaterials(next);
    }, () => {
      if (!abort.signal.aborted) setMaterials(null);
    });
    return () => abort.abort();
  }, [classroomId, load, open]);
  const selected = materials?.filter(material => sourceIds.includes('material:' + material.id));
  return <>
    <button className={claseBoton({ tamano: 'ch' })} type="button" onClick={() => setOpen(true)}>
      <FoxmindIcon name="book" />Ver fuentes
    </button>
    {open && <Dialogo titulo="Materiales del pedido" onClose={() => setOpen(false)}>
      {materials === undefined ? <p role="status">Consultando Biblioteca…</p> :
        materials === null ? <p role="alert">No pudimos consultar Biblioteca. Volvé a intentar.</p> :
          selected?.length ? <ul>{selected.map(material => <li key={material.id}>
            <a href={classroomHomeHref({ kind: 'material', classroomId, materialId: material.id })}
              target="_blank" rel="noopener noreferrer">{material.title}</a>
          </li>)}</ul> : <p>Los materiales del pedido ya no están disponibles.</p>}
    </Dialogo>}
  </>;
}

export function FoxyWorkspaceSession({ identity, subjectId, onIdentityRequired, onNavigate, onRegister }: { identity?: ChatIdentity; subjectId: string;
  onIdentityRequired: (code: string) => void; onNavigate?: (href: string) => void | Promise<void>;
  onRegister?: (binding: { navigate: (href: string) => void; shouldBlock: () => boolean } | null) => void }) {
  const [visualConversation, setVisualConversation] = useState<string | null>(null);
  const [visualCreating,setVisualCreating]=useState(true);
  const [visualDraft, setVisualDraft] = useState<VisualDraft | null>(null);
  const visualDraftRequest = useRef<CreateFoxyConversation | null>(null);
  const submittingVisualDraft = useRef(false);
  const resolvingVisual = useRef(false);
  const [resolvingVisualSources,setResolvingVisualSources]=useState(false),[visualSetupError,setVisualSetupError]=useState('');
  const [visualRepeat, setVisualRepeat] = useState<FoxyCreation>();
  const [visualMaterialCount,setVisualMaterialCount]=useState<number|undefined>(undefined);
  const [draftPreview,setDraftPreview]=useState<{classroomId:string;topics:TemaPlan[];materialCount:number;error?:string}>();
  const [previewRetry,setPreviewRetry]=useState(0);
  // «Llevar al aula»: desde el hilo se abre sola; desde la creación abierta, encima de ella.
  const [llevar, setLlevar] = useState<{ destino: 'act' | 'mat'; suelta: boolean } | null>(null);
  const [quizSource, setQuizSource] = useState<{ conversationId: string; turnId: string; status: 'loading' | 'ready' | 'unavailable' }>();
  const { state, runtime, initializing } = useFoxyWorkspace({ subjectId, onIdentityRequired });
  const saldo = useSaldoCompartido();
  const { actions, ui } = useFoxyWorkspaceActions({ runtime, state, onNavigate: onNavigate ?? (() => {}) });
  const previewClient = useScopedValue(() => createWebClassroomClient(fetch, onIdentityRequired), [subjectId, onIdentityRequired]);
  const planAgenda = useScopedValue(() => sumarPlanAgenda(createWebAgendaClient(fetch, onIdentityRequired)), [subjectId, onIdentityRequired]);
  const previewContext = useCallback(async (id: string, signal: AbortSignal) => {
    const [room, materials, activityPage] = await Promise.all([
      previewClient.call<Detail>(`/${id}`, 'GET', undefined, signal),
      previewClient.call<Material[]>(`/${id}/library`, 'GET', undefined, signal),
      previewClient.call<{activities:ActivitySummary[]}>(`/${id}/activities`, 'GET', undefined, signal),
    ]);
    if(room.archived || room.role!=='teacher') throw new Error('Aula no disponible.');
    return {units:room.units,materials:materials.filter(item=>item.ready&&!item.deleted).map(item=>({id:item.id,title:item.title,kind:item.extension?.toUpperCase()??'Recurso'})),
      activities:activityPage.activities.filter(item=>item.status==='PUBLISHED').map(item=>({id:item.id,title:item.title??'Actividad',kind:item.type==='ASSIGNMENT'?'Trabajo práctico':item.type==='QUESTIONNAIRE'?'Cuestionario':'Evaluación'}))};
  }, [previewClient]);
  const draftClassroomId=visualDraft?.context.kind==='CLASSROOM'?visualDraft.context.classroomId:undefined;
  useEffect(()=>{
    setDraftPreview(undefined);
    if(!draftClassroomId)return;
    const controller=new AbortController();
    void previewContext(draftClassroomId,controller.signal).then(preview=>{
      if(!controller.signal.aborted)setDraftPreview({classroomId:draftClassroomId,materialCount:preview.materials.length,
        topics:temasDelPlan(preview.units)});
    }).catch(()=>{if(!controller.signal.aborted)setDraftPreview({classroomId:draftClassroomId,topics:[],materialCount:0,error:'No pudimos consultar los temas del aula.'});});
    return ()=>controller.abort();
  },[draftClassroomId,previewContext,previewRetry]);
  const catalogStamp = JSON.stringify([state?.chat?.current?.id, state?.chat?.current?.title, state?.chat?.current?.revision,
    state?.chat?.turns?.map(turn => [turn.id, turn.state]), state?.resource?.resource?.id, state?.resource?.resource?.revision,
    state?.confirmation?.receipt, state?.visualPublication?.receipt,
    state?.preparation?.result, state?.history?.items?.map(item => [item.id, item.state, item.revision]), state?.management?.receipt,
    state?.visualPublication?.publication?.state, state?.visualPublication?.publication?.revision,
    state?.visualEditor?.inspection?.editorial?.revision,
    state?.visual?.jobs?.map(job => [job.id, job.state])]);
  const catalog = useFoxyCatalog({ subjectId, onIdentityRequired, stamp: catalogStamp });
  const openedAddress = useRef(false);
  const currentThreadId = state?.chat?.current?.id;
  useEffect(()=>{
    if (openedAddress.current || !runtime || !actions || initializing || typeof window === 'undefined' || typeof window.location.href !== 'string') return;
    openedAddress.current = true;
    const target = typeof window.location.pathname === 'string' ? rutaFoxy(window.location.pathname)?.chat : null;
    if (target) void actions.chat.select(target);
  },[runtime,actions,initializing]);
  useEffect(()=>{ if (currentThreadId && openedAddress.current && !state?.chat?.busy) setThreadAddress(currentThreadId); },[currentThreadId,state?.chat?.busy]);
  useEffect(() => {
    if (!runtime || !actions || !onRegister) return;
    onRegister({ navigate: href => { void actions.requestNavigate(href); }, shouldBlock: () => {
      const current = runtime.getState();
      return !!(current.resource?.dirty || current.resource?.busy || current.resource?.pending || current.preparation?.busy
        || current.preparation?.pending || current.confirmation?.busy || current.confirmation?.pending
        || current.management?.busy || current.management?.pending || current.visual?.busy || current.visual?.pending || current.visualPublication?.busy || current.visualPublication?.pending || current.visualEditor?.dirty || current.visualEditor?.busy || current.visualEditor?.pending);
    } });
    return () => onRegister(null);
  }, [runtime, actions, onRegister]);
  if (!state || !runtime || !actions || !ui || !state.chat) return <FoxyTrabajando titulo="Cargando Foxy AI…"/>;
  const visualChat = state.chat.current;
  const resourceConversation = state.resource?.resource?.conversationId;
  const resourceImages = new Map<string, string>();
  if (resourceConversation) {
    for (const job of state.visual?.jobs ?? []) {
      if (job.kind === 'IMAGE' && job.state === 'READY' && job.assetId && job.conversationId === resourceConversation)
        resourceImages.set(job.assetId, job.prompt ?? 'Ilustración de Foxy AI');
    }
    for (const item of catalog?.state?.creations?.items ?? []) {
      if (item.kind === 'IMAGE' && item.assetId && item.conversationId === resourceConversation)
        resourceImages.set(item.assetId, item.title);
    }
  }
  const selectedVisual = state.visual?.jobs.find(job => job.id === state.visual?.selectedId);
  const visualCreation = catalog?.state.creations.items.find(item => item.visualJobId === selectedVisual?.id);
  const visualSharing = selectedVisual?.state === 'READY' && state.visualPublication?.assetId === selectedVisual.assetId
    ? state.visualPublication : null;
  const capabilities = { IMAGE: !!state.chat.capabilities?.imageGeneration?.enabled, DIAGRAM: !!state.chat.capabilities?.diagramGeneration?.enabled };
  const chatBusy = state.chat.busy || !!state.chat.activeTurn || !!state.chat.pending;
  const activeVisual = visualChat?.id === visualConversation ? state.visual : null;
  function updateVisualDraft(patch: Partial<VisualDraft>) {
    setVisualDraft(current => current ? { ...current, ...patch } : current);
  }
  const visualDraftLoading=!!draftClassroomId&&draftPreview?.classroomId!==draftClassroomId;
  function generateFirstVisual(draft: VisualDraft, topicIds?:string[]) {
    if (!actions || !runtime || submittingVisualDraft.current || runtime.getState().chat?.busy) return;
    const title = foxyToolTitle(draft.prompt);
    const request = visualDraftRequest.current ??= { requestId: crypto.randomUUID(), title, context: draft.context };
    submittingVisualDraft.current = true;
    updateVisualDraft({ error: null });
    const showError = () => updateVisualDraft({ error: 'No pudimos crear la conversación. Tu descripción se conservó. Volvé a intentar.' });
    void Promise.resolve(actions.prepareVisualConversation(request, async id => {
      if (visualDraftRequest.current !== request) return;
      if (!id) { showError(); return; }
      const selection=topicIds===undefined?undefined:await runtime.chat.resolveToolSelection(topicIds,{mode:'ALL_CLASSROOM',topicIds:[],sourceIds:[]});
      if(topicIds!==undefined&&!selection){updateVisualDraft({error:'No pudimos preparar tus temas y fuentes. Tu idea sigue acá; volvé a intentar.'});return;}
      visualDraftRequest.current = null;
      draft.onCreated();
      setVisualConversation(null);
      setVisualDraft(null);
      runtime.visual.setKind(draft.kind);
      runtime.visual.setAspectRatio(draft.aspectRatio);
      runtime.visual.setPrompt(draft.prompt);
      void runtime.visual.start(selection);
    })).then(result => { if (result === undefined) showError(); }, showError).finally(() => { submittingVisualDraft.current = false; });
  }
  function cerrarVisual() {
    if (resolvingVisual.current||visualDraft && (submittingVisualDraft.current || runtime?.getState().chat?.busy)) return;
    visualDraftRequest.current = null;
    setVisualDraft(null);
    setVisualConversation(null);
  }
  async function generateVisual(topicIds:string[]|undefined,pedido:PedidoVisual){
    if(!runtime||resolvingVisual.current)return;
    const id=runtime.getState().chat?.current?.id;if(!id)return;
    runtime.visual.setKind(pedido.kind);runtime.visual.setPrompt(pedido.prompt);
    resolvingVisual.current=true;setResolvingVisualSources(true);setVisualSetupError('');
    try{
      const selection=topicIds===undefined?undefined:await runtime.chat.resolveToolSelection(topicIds,visualRepeat?.selection);
      if(runtime.getState().chat?.current?.id!==id)return;
      if(topicIds!==undefined&&!selection){setVisualSetupError('No pudimos preparar tus temas y fuentes. Tu idea sigue acá; volvé a intentar.');return;}
      const before=runtime.visual.getState().jobs.map(job=>job.id),pending=runtime.visual.start(selection);
      if(!pending)return;
      await pending;
      const result=runtime.visual.getState();
      if(result.pending||result.jobs.some(job=>!before.includes(job.id)))setVisualConversation(null);
    }finally{resolvingVisual.current=false;setResolvingVisualSources(false);}
  }
  const sourceTurnId=state.resource?.resource?.sourceTurnId;
  const resourceKind=sourceTurnId?(state.chat?.turns?.find(turn=>turn.id===sourceTurnId)?.purpose??catalog?.state.creations.items.find(item=>item.turnId===sourceTurnId)?.kind):undefined;
  const resourceLabels:Record<string,string>={STUDY_MATERIAL:'Preparar un apunte',REVIEW:'Preparar un apunte',SUMMARY:'Preparar un apunte',NOTE:'Preparar un apunte',LESSON_PLAN:'Planificar una clase',PLAN:'Planificar una clase',RUBRIC:'Pensar una rúbrica',ACTIVITY_IDEAS:'Crear una actividad',ACTIVITY:'Crear una actividad'};
  const materialFormat=sourceTurnId?foxyMaterialFormat(state.chat?.turns?.find(turn=>turn.id===sourceTurnId)?.message??''):null;
  const inlineQuiz = !!readFoxyQuiz(state.resource?.resource?.markdown ?? '');
  const quizConversationId = state.resource?.resource?.conversationId;
  const openQuizSources = inlineQuiz && sourceTurnId && quizConversationId ? () => {
    const request = { conversationId: quizConversationId, turnId: sourceTurnId, status: 'loading' as const };
    setQuizSource(request);
    void actions.chat.loadCitations(request.turnId, request.conversationId)?.then((citations) =>
      setQuizSource(current => current === request ? { ...request, status: citations ? 'ready' : 'unavailable' } : current));
  } : undefined;
  const resourceWorkspace = !llevar?.suelta && state.resource && (state.resource.status !== 'closed' || ui.openingResource) &&
    state.preparation && state.history && state.confirmation && <FoxyResourceWorkspace
      resource={state.resource} creationLabel={resourceKind==='CHAT'?'Respuesta de Foxy':resourceKind?resourceLabels[resourceKind]:undefined} preparation={state.preparation}
      {...(materialFormat ? { documentKind: teacherMaterialKindLabel(materialFormat) } : {})}
      history={state.history} confirmation={state.confirmation} management={state.management} panel onOpenQuizSources={openQuizSources}
      availableIllustrations={[...resourceImages].map(([id, caption]) => ({url:runtime.assetFileUrl(id,'preview'),caption}))}
      classrooms={state.classrooms} ui={ui} actions={actions} multiShare={runtime.multiShare} onLlevar={() => setLlevar({ destino: 'act', suelta: false })}
      publicationFileUrl={runtime.publicationFileUrl} />;
  const llevarAula: ComponentProps<typeof FoxyWorkspace>['llevar'] = pedir => {
    const recurso = state.resource?.resource;
    if (!llevar || !recurso) return null;
    const turno = state.chat?.turns?.find(turn => turn.id === recurso.sourceTurnId), creada = catalog?.state.creations.items.find(item => item.turnId === recurso.sourceTurnId);
    const pedido = turno?.message ?? creada?.brief ?? '', quiz = readFoxyQuiz(recurso.markdown), temas = creada?.selection?.topicIds ?? [];
    // Una creación abierta desde el Historial trae su aula, aunque el chat abierto sea otro.
    const origen = creada?.context ?? visualChat?.context;
    const cerrar = () => { if (!llevar.suelta || actions.resource.close()) setLlevar(null); };
    return <LlevarAula creacion={{ id: recurso.id, revision: recurso.revision, titulo: recurso.title, markdown: recurso.markdown, quiz,
      herramienta: resourceKind === 'CHAT' ? null : herramientaDePedido(pedido, quiz ? 'QUIZ' : herramientaDe[resourceKind ?? '']) }} destinoInicial={llevar.destino} pedido={pedido}
      aulas={state.classrooms} aulaInicial={origen?.kind === 'CLASSROOM' ? origen.classroomId : null} temasIniciales={temas}
      transporte={previewClient} compartir={runtime.multiShare} pdf={id => runtime.publicationFileUrl(id, 'preview')}
      onPedir={() => { if (actions.resource.close() === false) return; setLlevar(null); pedir('ACTIVITY', pedido, creada?.selection); }}
      onNavigate={href => { if (actions.resource.close() === false) return; setLlevar(null); void actions.requestNavigate(href); }} onClose={cerrar} />;
  };
  const inlineDiagram = !visualDraft && !!activeVisual && !visualCreating && selectedVisual?.state === 'READY' && selectedVisual.kind === 'DIAGRAM';
  const visualSourceIds = visualCreation?.selection?.sourceIds.filter(id => id.startsWith('material:')) ?? [];
  const visualWorkspace = !visualDraft && activeVisual && !visualCreating && selectedVisual?.state === 'READY' &&
    state.visualEditor && <FoxyVisualReaderDialog key={selectedVisual.assetId} assetId={selectedVisual.assetId}
      state={state.visualEditor} actions={runtime.visualEditor} assetFileUrl={runtime.assetFileUrl} onClose={() => {
        setVisualConversation(null);
        if (inlineDiagram && typeof requestAnimationFrame === 'function')
          requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.fmr-foxy .fmr-chat-redactor textarea')?.focus());
      }}
      inline={inlineDiagram} panel={inlineDiagram} sourceAction={inlineDiagram && visualChat?.context.kind === 'CLASSROOM' && visualSourceIds.length > 0
        ? <DiagramSourceLinks classroomId={visualChat.context.classroomId} sourceIds={visualSourceIds} load={previewContext} /> : undefined}
      onRepeat={selectedVisual.prompt ? () => {
        runtime.visual.setKind(selectedVisual.kind);
        runtime.visual.setPrompt(selectedVisual.prompt!);
        runtime.visual.setAspectRatio(selectedVisual.aspectRatio);
        setVisualRepeat(visualCreation);
        setVisualSetupError('');
        setVisualCreating(true);
      } : undefined}
      sharingTitle={visualSharing?.publication?.title}
      shareLocked={!!visualSharing?.busy} sharePending={!!visualSharing?.pending} published={visualSharing?.hasSharedVersions||!!visualSharing?.receipt||visualSharing?.publication?.state==='PUBLISHED'}
      sharing={visualSharing?<FoxyVisualPublicationPanel state={visualSharing} actions={runtime.visualPublication} classrooms={state.classrooms}
        publicationFileUrl={runtime.publicationFileUrl} multiShare={runtime.multiShare}/>:<p role="status">Consultando la versión guardada…</p>}/>;
  // DO-2: el PDF de lo preparado en un aula lleva el color de su portada; en contexto general, pino.
  const chatContext = visualChat?.context;
  const roomId = chatContext?.kind === 'CLASSROOM' ? chatContext.classroomId : undefined;
  return <SubjectColorProvider color={roomId ? coverSubjectColor(state.classrooms.find(room => room.id === roomId)?.coverKey) : undefined}>
    {state.classroomsError && <Nota tono="error">{state.classroomsError}</Nota>}
    {initializing && <p className="fmr-solo-lector" role="status">Actualizando Foxy AI…</p>}
    {ui.leave && (!state.resource || (state.resource.status === 'closed' && !ui.openingResource)) &&
      <PendingLeaveDialog reason={ui.leave.reason} cancel={() => actions.cancelLeave()} proceed={() => { void actions.discardAndContinue(); }} />}
    <FoxyWorkspace panel={(inlineDiagram ? visualWorkspace : resourceWorkspace) || undefined}
      onClosePanel={() => {
        if (inlineDiagram) {
          if (state.visualEditor?.dirty || state.visualEditor?.busy || state.visualEditor?.pending || visualSharing?.busy || visualSharing?.pending) return false;
          setVisualConversation(null);
          return true;
        }
        const closed = actions.resource.close();
        if (closed) setLlevar(null);
        return closed;
      }}
      visualTimeline={state.visual ? {
      ...state.visual,
      titles: Object.fromEntries((catalog?.state.creations.items ?? []).filter(item => item.visualJobId).map(item => [item.visualJobId!, item.title])),
      leerCreacion: runtime.inspectAsset, assetFileUrl: runtime.assetFileUrl,
      onStop: id => void runtime.visual.cancel(id),
      onRetry: () => void runtime.visual.retry(),
      onRefresh: () => void runtime.visual.refresh(),
      onOpen: id => { runtime.visual.select(id); setVisualCreating(false); setVisualConversation(visualChat?.id ?? null); },
    } : undefined} previewContext={previewContext} onNewDraft={()=>setThreadAddress(null)} identity={identity} saldo={saldo} destinationHref={classroomHomeHref} catalog={catalog?.state} contextClassrooms={state.contextClassrooms}
      onConversationQuery={query => { void catalog?.controller.setConversationQuery(query); }}
      onCreationQuery={query => { void catalog?.controller.setCreationQuery(query); }}
      onMoreConversations={() => { void catalog?.controller.moreConversations(); }} onMoreCreations={() => { void catalog?.controller.moreCreations(); }}
      onRefreshCatalog={() => { void catalog?.controller.refresh(); }}
      onOpenVisual={state.visual ? (draft,details) => {
        setVisualCreating(true);
        setVisualSetupError('');setVisualMaterialCount(details?.materialCount);
        const repeat = details?.repeat;
        setVisualRepeat(repeat);
        if (repeat && (repeat.kind === 'IMAGE' || repeat.kind === 'DIAGRAM')) {
          runtime.visual.setKind(repeat.kind);
          if (repeat.aspectRatio) runtime.visual.setAspectRatio(repeat.aspectRatio);
          runtime.visual.setPrompt(repeat.brief ?? repeat.title);
          setVisualConversation(repeat.conversationId);
        } else if (draft) {
          visualDraftRequest.current = null;
          setVisualConversation(null);
          setVisualDraft({ ...draft, kind: capabilities.DIAGRAM ? 'DIAGRAM' : 'IMAGE', aspectRatio: '1:1', prompt: '', error: null });
        } else if (visualChat) {
          if (!state.visual?.pending && !state.visual?.prompt && capabilities.DIAGRAM) runtime.visual.setKind('DIAGRAM');
          setVisualConversation(visualChat.id);
        }
      } : undefined}
      onOpenCreation={(item: FoxyCreation) => {
        if (item.turnId) {
          if (inlineDiagram) setVisualConversation(null);
          setLlevar(null);
          void actions.resource.openCreation(item.conversationId, item.turnId);
        }
        else if (item.visualJobId) {
          if (resourceWorkspace && !actions.resource.close()) return;
          void actions.openVisualCreation(item.conversationId, item.visualJobId,
            () => {setVisualCreating(false);setVisualConversation(item.conversationId);});
        }
      }}
      onNavigate={href => { void actions.requestNavigate(href); }} creationBlocked={!!ui.leave} onCreateDiagram={async prompt => {
      const snapshot = runtime.getState(), chat = snapshot.chat;
      if (snapshot.closed || !chat?.current || !snapshot.visual || snapshot.visual.busy || snapshot.visual.pending
        || snapshot.visualPublication?.busy || snapshot.visualPublication?.pending || chat.busy || chat.activeTurn || chat.pending
        || !chat.capabilities?.diagramGeneration.enabled || (chat.current.context.kind === 'CLASSROOM' && !chat.curriculum?.canGenerate)) return false;
      runtime.visual.setKind('DIAGRAM'); runtime.visual.setPrompt(prompt);
      const before = runtime.visual.getState().jobs.map(job => job.id);
      const request = runtime.visual.start(); if (!request) return false;
      setVisualConversation(chat.current.id);
      await request;
      const result = runtime.visual.getState();
      return !!result.pending || result.jobs.some(job => !before.includes(job.id));
    }} llevar={pedir => llevarAula(pedir)} onLlevar={(conversationId, turnId, destino) => {
      setLlevar({ destino, suelta: true });
      void Promise.resolve(actions.resource.open(conversationId, turnId)).then(result => { if (result !== 'opened') setLlevar(null); }, () => setLlevar(null));
    }} controller={actions.chat} state={state.chat} classrooms={state.classrooms}
      onOpenResource={(conversationId, turnId) => { setLlevar(null); void actions.resource.open(conversationId, turnId); }} onPlanAgenda={planAgenda} />
    {!inlineDiagram && visualWorkspace}
    {visualDraft && (visualDraftLoading || draftPreview?.error) && <Dialogo titulo={nombreVisual({ diagram: capabilities.DIAGRAM, image: capabilities.IMAGE })} onClose={cerrarVisual} pie={<>
      <Boton onClick={cerrarVisual}>Cerrar</Boton>
      {draftPreview?.error && !visualDraftLoading && <Boton variante="primario" onClick={()=>setPreviewRetry(value=>value+1)}>Reintentar</Boton>}
    </>}>
      {visualDraftLoading ? <EstadoCarga texto="Consultando los temas del aula" /> : <Nota tono="error" rol="alert">{draftPreview!.error}</Nota>}
    </Dialogo>}
    {visualDraft && !visualDraftLoading && !draftPreview?.error && <FoxyVisualWorkspace kind={visualDraft.kind} prompt={visualDraft.prompt} capabilities={capabilities}
      topics={draftClassroomId?draftPreview?.topics:[]} contextName={draftClassroomId?state.contextClassrooms?.find(room=>room.id===draftClassroomId)?.name??'el aula':undefined} materialCount={draftClassroomId?draftPreview?.materialCount:0}
      error={visualDraft.error} busy={chatBusy || !!ui.leave} onClose={cerrarVisual} saldo={saldo}
      actions={{ start: (topicIds,pedido) => { updateVisualDraft(pedido); generateFirstVisual({ ...visualDraft, ...pedido },topicIds); } }} />}
    {!visualDraft && activeVisual && (visualCreating||selectedVisual?.state!=='READY') && <FoxyVisualWorkspace kind={activeVisual.kind} prompt={activeVisual.prompt} capabilities={capabilities}
      topics={temasDelPlan(state.chat.curriculum?.units)} initialTopicIds={(visualRepeat?.selection ?? state.chat.selection)?.mode==='ALL_CLASSROOM'?undefined:(visualRepeat?.selection ?? state.chat.selection)?.topicIds.filter(id=>state.chat?.curriculum?.units.some(unit=>unit.topics.some(topic=>topic.id===id)))}
      contextName={state.chat.curriculum?.classroomTitle ?? undefined} materialCount={visualMaterialCount} error={visualSetupError||activeVisual.error} pending={activeVisual.pending}
      busy={activeVisual.busy || chatBusy || resolvingVisualSources || !!state.visualPublication?.busy || !!state.visualPublication?.pending || (visualChat?.context.kind === 'CLASSROOM' && !state.chat.curriculum?.canGenerate)}
      onClose={cerrarVisual} saldo={saldo} actions={{retry:()=>void runtime.visual.retry(),start:(topicIds,pedido)=>void generateVisual(topicIds,pedido)}} />}
    {inlineQuiz && quizSource && quizSource.turnId === sourceTurnId && renderFoxySourceReport({
      conversationId: quizSource.conversationId, turnId: quizSource.turnId, status: quizSource.status,
      scopeReport: state.chat.turns.find(turn => turn.id === sourceTurnId)?.classroomSources,
      citations: quizSource.status === 'ready' ? state.chat.citations?.[quizSource.turnId] ?? [] : [],
      onClose: () => setQuizSource(undefined),
    })}
  </SubjectColorProvider>;
}
