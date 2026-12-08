'use client';
import surface from '../../shell/styles/classrooms-surface.module.css';
import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense, type ReactNode } from 'react';
import { useScopedValue } from '../../../shared/use-scoped-value.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Draft, Invitation } from '../../../../../../src/core/contracts/classrooms.ts';
import type { NotificationTarget } from '../../../../../../src/core/contracts/notifications.ts';
import type { HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Dialog, Notice } from '../../../../../shared-ui/feedback.tsx';
import {
  ClassroomCollection, ClassroomLoading, ClassroomCollectionHero, PendingInvitations, InvitationPreview,
  classroomExperienceStyles as experience, createClassroomCollectionOperations, useClassroomCollection,
  collectionLabels, createEnrollmentOperations, useClassroomEnrollment,
} from '../../../features/classrooms/index.ts';
import { Notifications } from '../../../features/notifications/index.ts';
import { createTeacherSupportClient } from '../../transport/teacher-support-client.ts';
import { AppNavbar } from '../../../../../shared-ui/AppNavbar.tsx';
import { AiQuotaIndicator } from '../../navigation/ai-quota-indicator.tsx';
import { createBrujulaSearchClient } from '../../../../../shared-ui/brujula-search-client.ts';
import { brujulaSearchDestination } from '../../../../../../src/core/domain/classrooms/brujula-search.ts';
import { grantActivityResponse } from '../../../features/participation/index.ts';
import { soltarPedido, type PedidoColeccion } from '../../navigation/pedido-coleccion.ts';
import { aulaHref, rutaAula } from '../../navigation/aula-rutas.ts';
import { ColeccionRediseno, type SesionRediseno } from './ColeccionRediseno.tsx';
const Wizard = lazy(() =>
  import('../classroom-creation/ClassroomWizard.tsx').then((module) => ({ default: module.Wizard })),
);
const ClassroomView = lazy(() =>
  import('../classroom-workspace/ClassroomWorkspace.tsx').then((module) => ({
    default: module.ClassroomView,
  })),
);

export interface CollectionDeparture { kind?: 'success' | 'info'; collectionState?: 'active' | 'pending' }

export function ClassroomsApp({
  api,
  displayName,
  accountEmail,
  avatarKey,
  accountRole,
  subjectId,
  accountActions,
  requestedInvitation,
  requestedNotification,
  requestedTarget,
  navigationNotice,
  navigationFeedback,
  onNavigate,
  onEnterClassroom,
  onResolveInvitation,
  onOpenHomeTarget,
  onSelectNotification,
  requestedHomeTarget,
  requestedIntent,
  requestedSection,
  onSectionChange,
  rediseno,
}: {
  api: ClassroomClient;
  displayName: string;
  accountEmail?: string;
  avatarKey?: string;
  accountRole?: 'teacher' | 'student';
  subjectId?: string;
  accountActions?: ReactNode;
  requestedInvitation?: string;
  requestedNotification?: string;
  onNavigate?: (presentation: 'home' | 'classrooms' | 'agenda', notice?: string, feedback?: CollectionDeparture) => void;
  onEnterClassroom?: (id: string) => Promise<unknown>;
  onResolveInvitation?: (message: string) => Promise<boolean>;
  onOpenHomeTarget?: (target: Exclude<HomeTarget, { kind: 'private-event' | 'study-folder' }>) => Promise<unknown>;
  onSelectNotification?: (id: string) => Promise<unknown>;
  requestedHomeTarget?: Exclude<HomeTarget, { kind: 'private-event' | 'study-folder' }>;
  /** Lo que pidió Inicio al navegar hasta acá; vale sólo para el primer dibujo. */
  requestedIntent?: PedidoColeccion;
  requestedTarget?: { classroomId: string; activityId: string | null };
  /** La pestaña de la dirección del aula y el aviso de cada cambio, para escribirla de vuelta. */
  requestedSection?: string;
  onSectionChange?: (tab: string, reemplazar: boolean) => void;
  /** En una página migrada, la colección usa el rediseño y el asistente y el aula conservan el tema anterior adentro. */
  rediseno?: SesionRediseno;
  navigationNotice?: string;
  navigationFeedback?: CollectionDeparture;
}) {
  useEffect(() => { if (requestedIntent) soltarPedido(requestedIntent); }, [requestedIntent]);
  const [resolvedInvitation, setResolvedInvitation] = useState<string>();
  const [collectionRevision, setCollectionRevision] = useState(0);
  const [collectionState, setCollectionState] = useState<'active' | 'pending'>();
  const [noticeKind, setNoticeKind] = useState<'info' | 'success'>('info');
  const requestedInvitationId = requestedInvitation?.toLowerCase();
  const pendingInvitationId = requestedInvitationId === resolvedInvitation ? undefined : requestedInvitationId;
  const supportClient = useMemo(() => createTeacherSupportClient(api), [api]);
  const searchContent = useScopedValue(() => createBrujulaSearchClient(api), [api, subjectId]);
  const operations = useMemo(() => createClassroomCollectionOperations(api), [api]);
  const enrollment = useMemo(() => createEnrollmentOperations(api), [api]);
  const { data, setData, errors: collectionErrors, load, invalidate } = useClassroomCollection(operations);
  const [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false),
    [search, setSearch] = useState(''),
    [draft, setDraft] = useState<Draft | null>(requestedIntent?.kind === 'draft' ? requestedIntent.draft : null),
    [classroomId, setClassroomId] = useState<string | null>(requestedHomeTarget?.classroomId ?? null);
  const [deletingDraft, setDeletingDraft] = useState<Draft | null>(null), [deleteError, setDeleteError] = useState('');
  const deleting = useRef(false);
  const [wallTarget, setWallTarget] = useState<NotificationTarget | null>(null), [notificationRefresh, setNotificationRefresh] = useState(0);
  const [homeTarget, setHomeTarget] = useState<HomeTarget | null>(requestedHomeTarget ?? null);
  const refreshNotifications = useCallback(() => setNotificationRefresh(value => value + 1), []);
  const [sharedCode, setSharedCode] = useState<string | null>(null);
  const { join, setJoin, code, setCode, preview, setPreview, joinError, setJoinError, enterCode } = useClassroomEnrollment(enrollment, setBusy, async confirmed => {
    setSharedCode(null);
    setNoticeKind('success'); setCollectionState('active');
    setNotice(`Ya sos parte de ${confirmed.classroom.name}. La encontrás en tus aulas.`);
    setSearch('');
    setCollectionRevision(value => value + 1);
    refreshNotifications();
    await load();
  }, requestedIntent?.kind === 'join');
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  async function action(task: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const showPresentation = (next: 'home' | 'classrooms', departureNotice?: string) => {
    if (next === 'home') { if (onNavigate) onNavigate('home'); else window.location.assign('/inicio'); return; }
    setDraft(null);
    setClassroomId(null);
    setSharedCode(null);
    setWallTarget(null);
    setHomeTarget(null);
    setError('');
    if ((requestedTarget || requestedHomeTarget || requestedNotification || requestedSection) && onNavigate) { onNavigate(next, departureNotice); return; }
    void action(() => load());
  };
  const leaveView = () => showPresentation('classrooms');
  const leaveSavedDraft = () => {
    const message = 'Borrador guardado. Podés retomarlo cuando quieras.';
    setNotice(message); setNoticeKind('success'); setSearch('');
    setCollectionState('pending'); setCollectionRevision(value => value + 1);
    setDraft(null);
    void action(() => load());
  };
  const openTarget = (target: NotificationTarget) => {
    setHomeTarget(null); setWallTarget(target); setSharedCode(null); setClassroomId(target.classroomId);
  };
  const openHomeTarget = (target: HomeTarget) => {
    if (target.kind === 'private-event') { window.location.assign(`/agenda?event=${encodeURIComponent(target.eventId)}&date=${encodeURIComponent(target.date)}`); return; }
    if (target.kind === 'study-folder') { window.location.assign(`/carpetas-de-estudio/${encodeURIComponent(target.folderId)}`); return; }
    if(target.kind==='activity'&&target.mode==='respond')grantActivityResponse(target.classroomId,target.activityId);
    if (onOpenHomeTarget) { void action(async () => { await onOpenHomeTarget(target); }); return; }
    setDraft(null); setSharedCode(null); setWallTarget(null); setHomeTarget(target); setClassroomId(target.classroomId);
  };
  useEffect(() => {
    if (!requestedTarget) return;
    setDraft(null); setSharedCode(null); setHomeTarget(null); setClassroomId(requestedTarget.classroomId);
    setWallTarget(requestedTarget.activityId ? { kind: 'activity', ...requestedTarget, activityId: requestedTarget.activityId, attemptId: null } : null);
  }, [requestedTarget]);
  // Sin volver a montar el aula: otro destino dentro de la misma aula llega por la dirección y se abre al dibujar.
  const [homeVisto, setHomeVisto] = useState(requestedHomeTarget);
  if (requestedHomeTarget !== homeVisto) {
    setHomeVisto(requestedHomeTarget);
    if (requestedHomeTarget) {
      setDraft(null); setSharedCode(null); setWallTarget(null); setHomeTarget(requestedHomeTarget); setClassroomId(requestedHomeTarget.classroomId);
    }
  }
  useEffect(() => {
    if (!requestedNotification) return;
    const controller = new AbortController();
    void api.call<NotificationTarget>(`/notifications/${requestedNotification}/open`, 'POST', {}, controller.signal)
      .then(target => { if (!controller.signal.aborted) { openTarget(target); refreshNotifications(); } })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [api, requestedNotification, refreshNotifications]);
  async function respondToInvitation(invitation: Invitation, decision: 'accept' | 'decline') {
    await enrollment.respondInvitation(invitation.id, decision);
    const joined = decision === 'accept';
    const message = joined ? `Ya sos parte de ${invitation.name}. La encontrás en tus aulas.` : 'Invitación rechazada.';
    const invitationId = invitation.id.toLowerCase();
    const linked = pendingInvitationId === invitationId;
    invalidate('invitations');
    setData(previous => ({ ...previous, invitations: previous.invitations?.filter(item => item.id.toLowerCase() !== invitationId) }));
    setNotice(message); setNoticeKind('success');
    if (linked) setResolvedInvitation(invitationId);
    if (joined) {
      setCollectionState('active'); setSearch('');
      setCollectionRevision(value => value + 1);
    }
    refreshNotifications();
    if (linked && onResolveInvitation) {
      try { if (await onResolveInvitation(message)) return; }
      catch { /* Keep the confirmed response visible if navigation fails. */ }
    }
    await load(undefined, joined ? undefined : 'invitations');
  }

  function confirmarBorrado() {
    if (deleting.current || !deletingDraft) return;
    deleting.current = true; setBusy(true); setDeleteError('');
    const item = deletingDraft;
    void operations.deleteDraft(item.id, item.revision).then(async () => {
      invalidate('drafts');
      setData(current => ({ ...current, drafts: current.drafts?.filter(d => d.id !== item.id) }));
      setDeletingDraft(null); setNoticeKind('success'); setNotice('Pendiente eliminado.');
      await load(undefined, 'drafts');
    }).catch(() => setDeleteError('No pudimos eliminar el borrador. Puede haber cambiado o ya estar creado. Cerrá este diálogo y actualizá la lista antes de volver a intentar.'))
      .finally(() => { deleting.current = false; setBusy(false); });
  }
  const abrirIngreso = () => { setJoin(true); setJoinError(''); setPreview(null); };
  const crearAula = () => void action(async () => { setDraft(await operations.createDraft()); });
  const entrar = (id: string) => {
    if (onEnterClassroom) { void action(async () => { await onEnterClassroom(id); }); return; }
    setSharedCode(null); setClassroomId(id);
  };
  const estadoInicial = collectionState ?? navigationFeedback?.collectionState ?? 'active';

  if (accountRole !== 'teacher' && accountRole !== 'student') return <Notice error>No pudimos comprobar el rol de tu cuenta.</Notice>;
  if (rediseno && !draft && !classroomId) return <ColeccionRediseno sesion={rediseno} accountRole={accountRole} data={data} errors={collectionErrors}
    onReload={part => void load(undefined, part)} error={error} onRetry={() => void action(() => load())}
    aviso={notice || navigationNotice ? { texto: notice || navigationNotice!, tipo: notice ? noticeKind : navigationFeedback?.kind ?? 'info' } : undefined}
    coleccion={{ key: `${collectionRevision}:${estadoInicial}`, initialState: estadoInicial, search, onSearch: setSearch, busy, onCreate: crearAula, onJoin: abrirIngreso,
      onContinue: id => void action(async () => setDraft(await operations.getDraft(id))), onDelete: item => { setDeleteError(''); setDeletingDraft(item); }, onEnter: entrar }}
    invitacion={{ requested: pendingInvitationId, onAccept: invitation => respondToInvitation(invitation, 'accept') }}
    ingreso={{ abierto: join, code, onCode: setCode, preview, error: joinError, onSubmit: () => void enterCode(), onClose: () => setJoin(false) }}
    borrado={{ borrador: deletingDraft, error: deleteError, onConfirm: confirmarBorrado, onCancel: () => setDeletingDraft(null) }} />;
  const anterior = (
    <div className={`p5-app fm3-classrooms ${surface.scope} ${experience.application}${draft ? ' entry-wizard-reference entry-classrooms-reference collection-workspace-page' : !classroomId ? ' entry-classrooms-reference collection-workspace-page' : ' classroom-interior-reference'}`}>
      <a className="skip-link" href="#classroom-main">Saltar al contenido</a>
      <AppNavbar avatarKey={avatarKey} logoHref="/inicio" displayName={displayName} accountEmail={accountEmail} accountRole={accountRole} search={searchContent}
        quotaIndicator={subjectId ? <AiQuotaIndicator key={subjectId} subjectId={subjectId} /> : undefined}
        classroomLinks={[...(data.teach ?? []), ...(data.study ?? [])].filter(room => !room.archived).map(room => ({ href: aulaHref(room.id), label: room.name,coverKey:room.coverKey, current: classroomId === room.id }))}
        links={[{ href: '/inicio', label: 'Inicio', current: false },
            { href: '/mis-aulas', label: 'Mis aulas', current: true },
            ...(accountRole==='student'?[{href:'/carpetas-de-estudio',label:'Mi estudio'}]:[]),
            { href: '/agenda', label: 'Agenda' },
            ...(accountRole === 'teacher' ? [{ href: '/foxy-ai', label: 'Foxy AI' }] : [])]}
        onNavigate={href => {
          if (draft) return;
          const searchTarget = brujulaSearchDestination(href);
          if (searchTarget) { openHomeTarget(searchTarget); return; }
          if (href.startsWith('/aulas/')) {
            const targetId = rutaAula(href)?.id;
            if (targetId) { if (onEnterClassroom) void action(async () => { await onEnterClassroom(targetId); }); else { setSharedCode(null); setClassroomId(targetId); } }
            return;
          }
          if (href === '/profile' || href === '/settings' || (href === '/foxy-ai' && accountRole === 'teacher') || (href==='/carpetas-de-estudio'&&accountRole==='student')) { window.location.assign(href); return; }
          if (href === '/agenda') { if (onNavigate) onNavigate('agenda'); else window.location.assign('/agenda'); return; }
          showPresentation(href === '/inicio' ? 'home' : 'classrooms');
        }}
        notifications={(onSelectNotification
          ? <Notifications api={api} refresh={notificationRefresh} onSelect={id => void action(async () => { await onSelectNotification(id); })} />
          : <Notifications api={api} refresh={notificationRefresh} onOpen={openTarget} />)}
        accountActions={accountActions} />
      <main id="classroom-main" className="p5-main">
        {draft ? (
          <Suspense fallback={<Notice>Cargando asistente…</Notice>}>
            <Wizard
              api={api}
              draft={draft}
              onExit={leaveSavedDraft}
              onPublished={() => {
                setDraft(null);
                setClassroomId(null);
                setSharedCode(null);
                setSearch('');
                setCollectionRevision(value => value + 1);
                setNoticeKind('success'); setCollectionState('active');
                setNotice('Aula creada. Ya podés invitar a tus estudiantes.');
                void load();
              }}
            />
          </Suspense>
        ) : null}
        {classroomId ? (
          <Suspense fallback={<ClassroomLoading />}>
            <ClassroomView
              key={classroomId}
              api={api}
              id={classroomId}
              supportClient={accountRole==='teacher' ? supportClient : undefined}
              onExit={leaveView}
              onMembershipEnded={confirmed => {
                setData(current => ({ ...current, study: current.study?.filter(room => room.id !== classroomId) }));
                const message = confirmed ? 'Saliste del aula' : 'Ya no tenés acceso al aula';
                setNotice(message); setNoticeKind('info');
                showPresentation('classrooms', message);
              }}
              initialSection={requestedSection}
              onSectionChange={onSectionChange}
              initialCode={sharedCode}
              wallTarget={wallTarget?.classroomId === classroomId ? wallTarget : null}
              homeTarget={homeTarget && 'classroomId' in homeTarget && homeTarget.classroomId === classroomId ? homeTarget : null}
              onWallChanged={refreshNotifications}
            />
          </Suspense>
        ) : (
          <div className="parity-catalog">
            <ClassroomCollectionHero accountRole={accountRole} busy={busy} activeCount={data.teach&&data.study?(accountRole==='teacher'?data.teach:data.study).filter(room=>!room.archived).length:undefined}
              onJoin={() => { setJoin(true); setJoinError(''); setPreview(null); }}
              onCreate={() => void action(async () => { setDraft(await operations.createDraft()); })} />
            {notice || navigationNotice ? <div className="collection-notice" data-notice-kind={notice ? noticeKind : navigationFeedback?.kind ?? 'info'}><Notice>{notice || navigationNotice}</Notice></div> : null}
            {error ? (
              <Notice error>
                {error}{' '}
                <button onClick={() => void action(() => load())}>
                  Volver a intentar
                </button>
              </Notice>
            ) : null}
            {!data.teach && !collectionErrors.rooms ? <Notice>Cargando tus aulas…</Notice> : null}
            {(['rooms', 'drafts', 'invitations'] as const).map(part => collectionErrors[part] ? (
              <Notice key={part} error>No pudimos cargar {collectionLabels[part]}.
                {' '}<button onClick={() => void load(undefined, part)}>Volver a intentar</button>
              </Notice>
            ) : null)}
            {data.invitations && pendingInvitationId && !data.invitations.some(item => item.id.toLowerCase() === pendingInvitationId) ? (
              <Notice>Esta invitación no está pendiente para la cuenta actual. Puede haber vencido, haberse utilizado o corresponder a otro correo. Revisa tus invitaciones o cambia de cuenta desde tu perfil.</Notice>
            ) : null}
            {accountRole==='student' && data.invitations?.length ? <PendingInvitations items={data.invitations} requested={pendingInvitationId}
              onAccept={invitation => respondToInvitation(invitation, 'accept')}
              onDecline={invitation => respondToInvitation(invitation, 'decline')}/> : null}
            {data.teach && data.study ? <ClassroomCollection key={`${collectionRevision}:${collectionState ?? navigationFeedback?.collectionState ?? 'active'}`} initialState={collectionState ?? navigationFeedback?.collectionState ?? 'active'} accountRole={accountRole} teach={data.teach} study={data.study} search={search} onSearch={setSearch}
              onJoin={() => { setJoin(true); setJoinError(''); setPreview(null); }}
              onCreate={() => void action(async () => { setDraft(await operations.createDraft()); })}
              drafts={data.drafts} busy={busy} onContinue={id => void action(async () => setDraft(await operations.getDraft(id)))}
              onDelete={item => { setDeleteError(''); setDeletingDraft(item); }}
              onEnter={id => {
                if (onEnterClassroom) { void action(async () => { await onEnterClassroom(id); }); return; }
                setSharedCode(null); setClassroomId(id);
              }} /> : null}
          </div>
        )}
      </main>
      {deletingDraft ? <Dialog title="Eliminar borrador" onClose={() => { if (!deleting.current) setDeletingDraft(null); }}>
        <p>Vas a eliminar «{deletingDraft.payload.name || 'Aula sin nombre'}». Se perderán los datos guardados de esta creación. Esta acción no se puede deshacer.</p>
        {deleteError ? <Notice error>{deleteError}</Notice> : null}
        <footer className="p5-form-footer">
          <button type="button" disabled={busy} onClick={() => setDeletingDraft(null)}>Cancelar</button>
          <button type="button" className="danger" disabled={busy} onClick={confirmarBorrado}>{busy ? 'Eliminando…' : 'Eliminar borrador'}</button>
        </footer>
      </Dialog> : null}
      {join ? (
        <Dialog
          className={`parity-collection-dialog ${preview ? 'invitation-dialog' : 'collection-join-dialog'}`}
          title={preview ? 'Hay un lugar para vos' : 'Un nuevo lugar para aprender'}
          onClose={() => {
            if (!busy) setJoin(false);
          }}
        >
          <p className="collection-dialog-subtitle">{preview ? 'Revisá el grupo antes de sumarte.' : 'Ingresá el código que compartió tu docente.'}</p>
          {joinError ? <Notice error>{joinError}</Notice> : null}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void enterCode();
            }}
          >
            {preview ? <InvitationPreview classroom={preview.classroom}/> : (
              <div className="collection-code-field"><label>Código del aula
                <input required autoFocus placeholder="ABCD-EFGH" value={code} maxLength={16}
                  autoCapitalize="characters" autoCorrect="off" spellCheck={false} aria-describedby="join-code-hint"
                  onChange={event=>setCode(event.target.value.toUpperCase())} autoComplete="off"/>
              </label><small id="join-code-hint">Son 8 letras y números. Los códigos anteriores de 6 dígitos también funcionan.</small></div>
            )}
            <footer className="p5-form-footer">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setJoin(false);
                }}
              >
                {preview ? 'Ahora no' : 'Cancelar'}
              </button>
              <button className="primary" disabled={busy}>
                {preview ? <FoxmindIcon name="arrow-right"/> : null}
                {busy
                  ? 'Consultando…'
                  : preview
                    ? 'Aceptar y unirme'
                    : 'Ver aula'}
                {!preview ? <FoxmindIcon name="arrow-right"/> : null}
              </button>
            </footer>
          </form>
        </Dialog>
      ) : null}
    </div>
  );
  // Dentro de una página migrada, el asistente y el aula conservan el tema anterior hasta su propia parte.
  return rediseno ? <div id="foxmind-product" className="fm3d-theme">{anterior}</div> : anterior;
}
