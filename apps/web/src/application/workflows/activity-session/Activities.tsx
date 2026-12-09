'use client';
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { AcademicTarget } from '../../../../../../src/core/contracts/notifications.ts';
import type { ActivityData, ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { Dialog, Notice } from '../../../../../shared-ui/feedback.tsx';
import { ActivityAuthoring } from '../../../features/activity-authoring/index.ts';
import { ActivityGeneration, NuevaActividad } from '../../../features/activity-authoring/index.ts';
import { createActivityAuthoringApi } from '../../../features/activity-authoring/api.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import styles from './activity-session.module.css';
import { listaActividades, type TeacherView } from './ListaActividades.tsx';
import { useDestinoPorRuta } from './destino-por-ruta.ts';
import { AttemptHistory } from './AttemptHistory.tsx';
import { AttemptSession, FirstSubmissionAuthorization } from './AttemptSession.tsx';
import { openActivitySession } from '../../../features/participation/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { localActivityDraft } from '../../../features/activity-authoring/index.ts';
import { consumeActivityResponse } from '../../../features/participation/index.ts';
import { useActivityList, useDeliveryCounts } from './use-activity-list.ts';
import { useActivityEditorState } from './use-activity-editor-state.ts';

export function Activities({
  api,
  room,
  reload,
  target,
  onChanged,
  openAuthoring,
  submissionFilter,
  creationContext,
  onCreationContextConsumed,
  active = true,
  editorHost,
  activityRoute,
  onActivityRoute,
}: {
  api: ClassroomClient;
  room: Detail;
  reload: () => Promise<void>;
  target?: AcademicTarget | null;
  onChanged?: () => void;
  openAuthoring?: boolean;
  submissionFilter?: 'unpublished';
  creationContext?: ClassroomCreationContext | null;
  onCreationContextConsumed?: () => void;
  active?: boolean;
  editorHost?: HTMLElement | null; // fuera de la isla del tema anterior (7a.3b; la lista y la vista desde 7b)
  /** La actividad de la dirección (AT-1), cuando el aula es dueña de la dirección; `null` es la lista. */
  activityRoute?: string | null;
  onActivityRoute?: (activityId: string | null) => void;
}) {
  const authoringApi = useMemo(() => createActivityAuthoringApi(api, room.id), [api, room.id]);
  const inHost = (node: ReactNode) => (editorHost ? createPortal(node, editorHost) : node);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const {
    assignment,
    setAssignment,
    editorContext,
    setEditorContext,
    editorReview,
    setEditorReview,
    pendingCreationContext,
    setPendingCreationContext,
    generating,
    setGenerating,
    editorContent,
    setEditorContent,
    choosing,
    setChoosing,
    creating,
    setCreating,
    editing,
    setEditing,
    materials,
    setMaterials,
  } = useActivityEditorState(creationContext);
  const seenCreationContext = useRef<ClassroomCreationContext | null>(null);
  const { activities, loaded, load } = useActivityList(api, room.id, setError);
  const [preview, setPreview] = useState<ActivityData | null>(null);
  const [consultation, setConsultation] = useState<AttemptSessionData | null>(null);
  const [session, setSession] = useState<AttemptSessionData | null>(null),
    [authorization, setAuthorization] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ action: 'publish' | 'withdraw'; activity: ActivitySummary } | null>(null);
  const [history, setHistory] = useState<{
    activityId: string;
    attemptId?: string | null;
    filter?: 'unpublished';
    initialView?: 'overview' | 'history';
  } | null>(null);
  const [view, setView] = useState<TeacherView>('PUBLISHED');
  const handledTarget = useRef<AcademicTarget | null>(null);
  // Lo que pide la dirección al ir atrás o adelante (7b); un destino nuevo de afuera vuelve a mandar.
  const [destino, setRouteTarget] = useDestinoPorRuta(target);
  const responseRequest = useRef<AbortController | null>(null);
  const responseEpoch = useRef(0);
  function cancelResponse() {
    responseRequest.current?.abort();
    responseEpoch.current++;
  }
  function closeResponse() {
    cancelResponse();
    setSession(null);
    setHistory(null);
    setPreview(null);
    setConsultation(null);
  }
  useEffect(
    () => () => {
      responseRequest.current?.abort();
    },
    [active],
  );
  useEffect(() => {
    if (!active) {
      setChoosing(false);
      setConsultation(null);
      setPreview(null);
      setHistory(null);
      setAuthorization(null);
      setConfirm(null);
    }
  }, [active, setChoosing]);
  const teacher = room.role === 'teacher',
    writable = teacher && !room.archived;
  const deliveryCounts = useDeliveryCounts(api, room.id, teacher && loaded, activities);
  const visibility = useRef({ active });
  if (visibility.current.active !== active) visibility.current = { active };
  useEffect(() => {
    if (!creationContext || seenCreationContext.current === creationContext) return;
    seenCreationContext.current = creationContext;
    if (editing || generating) setPendingCreationContext(creationContext);
    else {
      setAssignment({ ...creationContext, topicIds: [...creationContext.topicIds] });
      setCreating(true); // 7a.3b: desde el Plan también se elige primero el camino, y los dos conservan el tema
    }
  }, [creationContext, editing, generating, setAssignment, setCreating, setPendingCreationContext]);
  const libraryDraftContext = useEffectEvent(() => ({ assignment, room, consumed: onCreationContextConsumed }));
  useEffect(() => {
    if (!choosing || !writable || !active) return;
    const controller = new AbortController();
    const { assignment: chosen, room: current, consumed } = libraryDraftContext();
    setError('');
    void api
      .call<Material[]>(`/${room.id}/library`, 'GET', undefined, controller.signal)
      .then(library => {
        if (controller.signal.aborted) return;
        setMaterials(library);
        setEditorContext({ ...chosen, topicIds: [...chosen.topicIds] });
        setEditorReview(false);
        setEditorContent(false);
        setEditing(localActivityDraft(current, 'ASSIGNMENT'));
        setChoosing(false);
        consumed?.();
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setError(error.message);
          setChoosing(false);
        }
      });
    return () => controller.abort();
  }, [
    choosing,
    writable,
    active,
    api,
    room.id,
    setChoosing,
    setEditing,
    setEditorContent,
    setEditorContext,
    setEditorReview,
    setMaterials,
  ]);
  useEffect(() => {
    if (active && openAuthoring && writable) setCreating(true);
  }, [active, openAuthoring, writable, setCreating]);
  useEffect(() => {
    if (!destino) {
      handledTarget.current = null;
      cancelResponse();
      return;
    }
    if (!active || handledTarget.current === destino) return;
    handledTarget.current = destino;
    const target = destino;
    cancelResponse();
    const controller = new AbortController();
    responseRequest.current = controller;
    setSession(null);
    setConsultation(null);
    setPreview(null);
    setHistory(null);
    setError('');
    if (target.kind !== 'activity')
      setHistory({ activityId: target.activityId, attemptId: target.attemptId, filter: submissionFilter });
    else if (teacher)
      void api
        .call<ActivityData>(`/${room.id}/activities/${target.activityId}/preview`, 'GET', undefined, controller.signal)
        .then(async data => {
          if (controller.signal.aborted) return;
          if (data.activity.status === 'DRAFT' && writable) {
            const library = await api.call<Material[]>(`/${room.id}/library`, 'GET', undefined, controller.signal);
            if (!controller.signal.aborted) {
              setEditorReview(false);
              setEditorContext(null);
              setMaterials(library);
              setEditing(data);
            }
          } else {
            setPreview(data);
            setHistory({ activityId: data.activity.id });
          }
        })
        .catch(e => {
          if (!controller.signal.aborted) setError(e.message);
        });
    else if (target.mode === 'respond' && consumeActivityResponse(room.id, target.activityId))
      void openActivitySession(api, room.id, target.activityId, controller.signal)
        .then(data => {
          if (!controller.signal.aborted) setSession(data);
        })
        .catch(e => {
          if (!controller.signal.aborted) setError(e.message);
        });
    else
      void api
        .call<AttemptSessionData>(
          `/${room.id}/activities/${target.activityId}/session`,
          'GET',
          undefined,
          controller.signal,
        )
        .then(data => {
          if (!controller.signal.aborted) {
            setConsultation(data);
            setHistory({ activityId: target.activityId });
          }
        })
        .catch(e => {
          if (!controller.signal.aborted) setError(e.message);
        });
    return () => controller.abort();
  }, [
    api,
    room.id,
    submissionFilter,
    destino,
    teacher,
    writable,
    active,
    setEditing,
    setEditorContext,
    setEditorReview,
    setMaterials,
  ]);
  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function refresh(signal?: AbortSignal) {
    await Promise.all([reload(), load(signal)]);
    if (!signal?.aborted) onChanged?.();
  }
  async function edit(id: string, signal?: AbortSignal, review = false) {
    const origin = visibility.current;
    const [data, library] = await Promise.all([
      api.call<ActivityData>(`/${room.id}/activities/${id}/preview`, 'GET', undefined, signal),
      api.call<Material[]>(`/${room.id}/library`, 'GET', undefined, signal),
    ]);
    if (signal?.aborted || visibility.current !== origin || !origin.active) return;
    setEditorReview(review);
    setEditorContent(false);
    setMaterials(library);
    setEditing(data);
  }
  async function showPreview(id: string) {
    cancelResponse();
    const controller = new AbortController();
    responseRequest.current = controller;
    const origin = visibility.current;
    const result = await api.call<ActivityData>(
      `/${room.id}/activities/${id}/preview`,
      'GET',
      undefined,
      controller.signal,
    );
    if (controller.signal.aborted || visibility.current !== origin || !origin.active) return;
    setPreview(result);
    setHistory({ activityId: id });
    setSession(null);
    setConsultation(null);
    setEditing(null);
    setEditorContext(null);
  }
  async function openEditor(id: string, review = false) {
    cancelResponse();
    const controller = new AbortController();
    responseRequest.current = controller;
    await edit(id, controller.signal, review);
    if (!controller.signal.aborted) {
      setEditorContext(null);
      setHistory(null);
      setPreview(null);
      setConsultation(null);
    }
  }
  async function prepare(id: string, consultOnly = false) {
    responseRequest.current?.abort();
    const controller = new AbortController();
    responseRequest.current = controller;
    const origin = visibility.current,
      next = await openActivitySession(api, room.id, id, controller.signal);
    if (controller.signal.aborted || visibility.current !== origin || !origin.active) return;
    if (consultOnly) {
      setConsultation(next);
      setHistory({ activityId: id });
      setSession(null);
    } else {
      setSession(next);
      setHistory(null);
    }
    await refresh(controller.signal);
  }
  /** Abrir desde la lista: el borrador va al editor; lo demás, a su vista con la consigna. */
  async function abrir(activity: ActivitySummary) {
    if (teacher && writable && activity.status === 'DRAFT') return openEditor(activity.id);
    cancelResponse();
    const controller = new AbortController();
    responseRequest.current = controller;
    const epoch = responseEpoch.current, origin = visibility.current;
    const vigente = () => epoch === responseEpoch.current && visibility.current === origin && origin.active;
    if (teacher) {
      const result = await api.call<ActivityData>(`/${room.id}/activities/${activity.id}/preview`, 'GET', undefined, controller.signal);
      if (vigente()) (setPreview(result), setHistory({ activityId: activity.id, initialView: 'overview' }));
      return;
    }
    const next = await api.call<AttemptSessionData>(`/${room.id}/activities/${activity.id}/session`, 'GET', undefined, controller.signal);
    if (vigente()) (setConsultation(next), setHistory({ activityId: activity.id, initialView: 'overview' }));
  }
  const detailOpen = Boolean(session || history || preview);
  // La dirección sigue a la actividad que se abre o se cierra adentro (7b); atrás y adelante la abren o la cierran.
  const openId = history?.activityId ?? session?.activity.id ?? null;
  const reported = useRef(activityRoute ?? null), previousOpen = useRef(openId), previousRoute = useRef(activityRoute);
  useEffect(() => {
    if (previousOpen.current === openId) return;
    previousOpen.current = openId;
    if (!onActivityRoute || !active || openId === reported.current) return;
    reported.current = openId;
    onActivityRoute(openId);
  }, [openId, active, onActivityRoute]);
  const followRoute = useEffectEvent((route: string | null) => {
    if (route === reported.current) return;
    reported.current = route;
    if (route === null) closeResponse();
    else setRouteTarget({ kind: 'activity', classroomId: room.id, activityId: route, attemptId: null });
  });
  useEffect(() => {
    if (activityRoute === undefined || previousRoute.current === activityRoute) return;
    previousRoute.current = activityRoute;
    followRoute(activityRoute);
  }, [activityRoute]);
  const editorEpoch = responseEpoch.current,
    editorOrigin = visibility.current;
  return (
    <div
      className={`p7-activities act-page ${styles.activityWorkspace}${editing || generating ? ' education-task-active' : ''}`}
      data-activity-focus={active && (editing || generating || detailOpen) ? '' : undefined}
    >
      {inHost(
        <section className="fmr-acts" aria-label="Actividades del aula" hidden={!active}>
          {error ? <p className="fmr-acts-aviso" data-tipo="error" role="alert">{error} Los cambios no confirmados no se consideran guardados.</p> : null}
          {notice && !editing ? <p className="fmr-acts-aviso" role="status">{notice}</p> : null}
          {!loaded && !error ? <p className="fmr-acts-aviso" role="status">Cargando actividades…</p> : null}
          {openAuthoring && !writable ? <p className="fmr-acts-aviso">No podés crear actividades en esta aula con tus permisos actuales.</p> : null}
          {active && choosing ? <p className="fmr-acts-aviso" role="status">Preparando tu espacio de trabajo…</p> : null}
          {!editing && !generating && !detailOpen ? (
            listaActividades({ room, activities, loaded, view, setView, deliveryCounts, busy, writable,
              onCreate: () => { cancelResponse(); setNotice(''); setCreating(true); },
              onOpen: activity => void run(() => abrir(activity)) })
          ) : null}
        </section>,
      )}
      {generating && writable ? (
        <ActivityGeneration
          api={authoringApi.generation}
          room={room}
          creationContext={assignment}
          onClose={() => {
            setGenerating(false);
          }}
          onApplied={async (id, signal) => {
            await refresh(signal);
            if (signal.aborted) return;
            setEditorContext(null);
            await edit(id, signal);
            if (!signal.aborted) (setEditorContent(true), setGenerating(false));
          }}
        />
      ) : null}
      {creating && writable ? inHost(<NuevaActividad aula={room.name} onClose={() => (setCreating(false), onCreationContextConsumed?.())}
        onFoxy={() => (setCreating(false), setGenerating(true), onCreationContextConsumed?.())} onMano={() => (setCreating(false), setChoosing(true))} />) : null}
      {editing ? inHost(
        <ActivityAuthoring
          key={editing.activity.id}
          api={authoringApi}
          room={room}
          data={editing}
          materials={materials}
          creationContext={editorContext}
          initialReview={editorReview}
          initialContent={editorContent}
          onSaved={async (assigned, id) => {
            if (editorEpoch !== responseEpoch.current || editorOrigin !== visibility.current || !editorOrigin.active)
              return;
            await refresh();
            if (editorEpoch !== responseEpoch.current || editorOrigin !== visibility.current || !editorOrigin.active)
              return;
            setNotice(
              assigned
                ? `Actividad asignada a ${room.name}.`
                : editing.activity.status === 'DRAFT'
                  ? 'Borrador privado guardado.'
                  : 'Cambios guardados.',
            );
            if (id) await showPreview(id);
          }}
          onClose={() => {
            cancelResponse();
            setEditing(current => (current === editing ? null : current));
            setEditorContext(null);
          }}
        />,
      ) : null}
      {active && history ? (
        <AttemptHistory
          key={history.activityId + (history.attemptId ?? '') + (history.filter ?? '')}
          api={api}
          room={room}
          activityId={history.activityId}
          attemptId={history.attemptId}
          filter={teacher ? history.filter : undefined}
          initialView={history.initialView}
          enLugar={inHost}
          activityPreview={preview?.activity ?? consultation?.activity}
          instructionsLocked={
            !teacher && consultation?.activity.type === 'ASSIGNMENT' && consultation.canStart && !consultation.attempt
          }
          effectiveDeadlineAt={teacher ? undefined : consultation?.reception?.deadlineAt}
          onReview={
            writable && preview?.activity.status === 'DRAFT'
              ? () => void run(() => openEditor(preview.activity.id, true))
              : undefined
          }
          actions={
            !teacher && consultation && (consultation.canStart || consultation.canTransfer) ? (
              <div className="brujula-activity-options fmr-act-opciones">
                {consultation.activity.type === 'ASSIGNMENT' && !consultation.attempt ? (
                  <button className="fmr-btn" disabled={busy} onClick={() => void run(() => prepare(consultation.activity.id, true))}>
                    Ver consigna
                  </button>
                ) : null}
                <button
                  className="fmr-btn fmr-btn-primario"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      if (consultation.editor && consultation.attempt) {
                        setSession(consultation);
                        setHistory(null);
                      } else await prepare(consultation.activity.id);
                    })
                  }
                >
                  {consultation.attempt
                    ? 'Continuar borrador'
                    : consultation.activity.type === 'ASSIGNMENT'
                      ? 'Preparar entrega'
                      : 'Empezar actividad'}
                </button>
              </div>
            ) : writable && preview ? (
              <div className="brujula-activity-options fmr-act-opciones">
                <button className="fmr-btn" disabled={busy} onClick={() => void run(() => openEditor(preview.activity.id))}>
                  {preview.activity.status === 'DRAFT' ? 'Editar borrador' : 'Editar actividad'}
                </button>
                {preview.activity.status !== 'DRAFT' ? (
                  <>
                    <button className="fmr-btn" disabled={busy} onClick={() => setAuthorization(preview.activity.id)}>
                      Habilitar primera entrega
                    </button>
                    {!preview.activity.locked ? (
                      <button
                        className="fmr-btn"
                        disabled={busy}
                        onClick={() =>
                          setConfirm({
                            activity: preview.activity,
                            action: preview.activity.status === 'PUBLISHED' ? 'withdraw' : 'publish',
                          })
                        }
                      >
                        {preview.activity.status === 'PUBLISHED' ? 'Retirar actividad' : 'Publicar'}
                      </button>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : null
          }
          onClose={closeResponse}
          onChanged={refresh}
          onResume={setSession}
        />
      ) : null}
      {session ? inHost(
        <div hidden={!active}>
          <AttemptSession
            active={active}
            key={session.activity.id}
            api={api}
            room={room}
            initial={session}
            onClose={closeResponse}
            onChanged={refresh}
            onViewResult={attemptId => {
              setHistory({ activityId: session.activity.id, attemptId });
              setSession(null);
            }}
          />
        </div>,
      ) : null}
      {active && authorization ? (
        <FirstSubmissionAuthorization
          api={api}
          room={room}
          activityId={authorization}
          onClose={() => setAuthorization(null)}
          onChanged={refresh}
        />
      ) : null}
      {active && pendingCreationContext ? (
        <Dialog
          title="Preparar otra actividad"
          onClose={() => {
            setPendingCreationContext(null);
            onCreationContextConsumed?.();
          }}
        >
          <p>
            Ya tenés una actividad abierta. Para conservar sus cambios locales, volvé y guardalos antes de preparar
            otra. Los borradores ya guardados y las generaciones iniciadas se conservan.
          </p>
          <button
            disabled={busy}
            onClick={() => {
              setPendingCreationContext(null);
              onCreationContextConsumed?.();
            }}
          >
            Volver a la actividad abierta
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setEditing(null);
              setGenerating(false);
              setCreating(true);
              setEditorContext(null);
              setAssignment(pendingCreationContext);
              setPendingCreationContext(null);
              setPreview(null);
              setHistory(null);
              onCreationContextConsumed?.();
            }}
          >
            Descartar cambios locales y continuar
          </button>
        </Dialog>
      ) : null}
      {active && confirm ? (
        <Dialog
          title={confirm.action === 'publish' ? 'Publicar actividad' : 'Retirar actividad'}
          onClose={() => !busy && setConfirm(null)}
        >
          <p>
            {confirm.action === 'publish'
              ? 'La actividad guardada será visible para los estudiantes. Los cambios que no hayas guardado en el editor no se publicarán.'
              : 'La actividad dejará de estar visible para estudiantes. Solo se permite antes de la primera participación.'}
          </p>
          {error ? <Notice error>{error}</Notice> : null}
          <footer className="p5-form-footer">
            <button disabled={busy} onClick={() => setConfirm(null)}>
              Cancelar
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await api.call(`/${room.id}/activities`, 'POST', {
                    revision: room.revision,
                    operation: { action: confirm.action, id: confirm.activity.id },
                  });
                  setEditing(null);
                  setConfirm(null);
                  await refresh();
                  setNotice('Estado de publicación confirmado.');
                })
              }
            >
              {confirm.action === 'publish' ? 'Confirmar publicación' : 'Confirmar retiro'}
            </button>
          </footer>
        </Dialog>
      ) : null}
    </div>
  );
}
