'use client';
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Draft, Invitation } from '../../../../../../src/core/contracts/classrooms.ts';
import type { NotificationTarget } from '../../../../../../src/core/contracts/notifications.ts';
import type { HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { Notice } from '../../../../../shared-ui/feedback.tsx';
import {
  createClassroomCollectionOperations, useClassroomCollection,
  createEnrollmentOperations, useClassroomEnrollment, type DatosAulaCreada,
} from '../../../features/classrooms/index.ts';
import { createTeacherSupportClient } from '../../transport/teacher-support-client.ts';
import { soltarPedido, type PedidoColeccion } from '../../navigation/pedido-coleccion.ts';
import { ColeccionRediseno, type SesionRediseno } from './ColeccionRediseno.tsx';
import { ArmazonRediseno } from '../../navigation/armazon-rediseno.tsx';
import { EstadoCarga } from '../../../../../shared-ui/rediseno/index.ts';
const Wizard = lazy(() =>
  import('../classroom-creation/ClassroomWizard.tsx').then((module) => ({ default: module.Wizard })),
);
const Aula = lazy(() =>
  import('../classroom-workspace/Aula.tsx').then((module) => ({
    default: module.Aula,
  })),
);

export interface CollectionDeparture { kind?: 'success' | 'info'; collectionState?: 'active' | 'pending' }

export function ClassroomsApp({
  api,
  accountRole,
  requestedInvitation,
  requestedNotification,
  requestedTarget,
  navigationNotice,
  navigationFeedback,
  onNavigate,
  onEnterClassroom,
  onResolveInvitation,
  requestedHomeTarget,
  requestedIntent,
  requestedSection,
  historySection,
  onSectionChange,
  requestedStudent,
  onStudentChange,
  requestedActivity,
  onActivityChange,
  rediseno,
}: {
  api: ClassroomClient;
  accountRole?: 'teacher' | 'student';
  requestedInvitation?: string;
  requestedNotification?: string;
  onNavigate?: (presentation: 'home' | 'classrooms' | 'agenda', notice?: string, feedback?: CollectionDeparture) => void;
  onEnterClassroom?: (id: string, tab?: 'settings') => Promise<unknown>;
  onResolveInvitation?: (message: string) => Promise<boolean>;
  requestedHomeTarget?: Exclude<HomeTarget, { kind: 'private-event' | 'study-folder' }>;
  /** Lo que pidió Inicio al navegar hasta acá; vale sólo para el primer dibujo. */
  requestedIntent?: PedidoColeccion;
  requestedTarget?: { classroomId: string; activityId: string | null };
  /** La pestaña de la dirección del aula y el aviso de cada cambio, para escribirla de vuelta. */
  requestedSection?: string;
  /** La pestaña de la dirección después de cada Atrás o Adelante del navegador (ver usePestanaEnDireccion). */
  historySection?: { tab?: string; visit: number };
  onSectionChange?: (tab: string, reemplazar: boolean) => void;
  requestedStudent?: string;
  onStudentChange?: (studentId: string | null) => void;
  requestedActivity?: string;
  onActivityChange?: (activityId: string | null) => void;
  /** La colección, el asistente y el aula usan el rediseño; el aula conserva su isla del tema anterior. */
  rediseno: SesionRediseno;
  navigationNotice?: string;
  navigationFeedback?: CollectionDeparture;
}) {
  useEffect(() => { if (requestedIntent) soltarPedido(requestedIntent); }, [requestedIntent]);
  const [resolvedInvitation, setResolvedInvitation] = useState<string>();
  const [collectionRevision, setCollectionRevision] = useState(0);
  const [collectionState, setCollectionState] = useState<'active' | 'pending'>();
  const requestedInvitationId = requestedInvitation?.toLowerCase();
  const pendingInvitationId = requestedInvitationId === resolvedInvitation ? undefined : requestedInvitationId;
  const supportClient = useMemo(() => createTeacherSupportClient(api), [api]);
  const operations = useMemo(() => createClassroomCollectionOperations(api), [api]);
  const enrollment = useMemo(() => createEnrollmentOperations(api), [api]);
  const { data, setData, errors: collectionErrors, load, invalidate } = useClassroomCollection(operations);
  const [error, setError] = useState('');
  // Las confirmaciones salen como avisos: `noticeSeen` evita repetir la que llegó con la navegación.
  const [notice, setNoticeState] = useState<{ texto: string; tipo: 'info' | 'success' } | null>(null);
  const [noticeSeen, setNoticeSeen] = useState('');
  const setNotice = (texto: string, tipo: 'info' | 'success' = 'success') => setNoticeState(texto ? { texto, tipo } : null);
  const [busy, setBusy] = useState(false),
    [search, setSearch] = useState(''),
    [draft, setDraft] = useState<Draft | null>(requestedIntent?.kind === 'draft' ? requestedIntent.draft : null),
    [classroomId, setClassroomId] = useState<string | null>(requestedHomeTarget?.classroomId ?? null);
  const [deletingDraft, setDeletingDraft] = useState<Draft | null>(null), [deleteError, setDeleteError] = useState('');
  const deleting = useRef(false);
  const [wallTarget, setWallTarget] = useState<NotificationTarget | null>(null);
  const [homeTarget, setHomeTarget] = useState<HomeTarget | null>(requestedHomeTarget ?? null);
  // El aula recién creada: su código se muestra en un diálogo antes de entrar (`invitando` lo cambia por las invitaciones).
  const [creada, setCreada] = useState<(DatosAulaCreada & { invitando?: boolean }) | null>(null);
  const { join, setJoin, code, setCode, preview, setPreview, joinError, setJoinError, enterCode } = useClassroomEnrollment(enrollment, setBusy, async confirmed => {
    setCollectionState('active');
    setNotice(`Ya sos parte de ${confirmed.classroom.name}. La encontrás en tus aulas.`);
    setSearch('');
    setCollectionRevision(value => value + 1);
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
    setWallTarget(null);
    setHomeTarget(null);
    setError('');
    if ((requestedTarget || requestedHomeTarget || requestedNotification || requestedSection) && onNavigate) { onNavigate(next, departureNotice); return; }
    void action(() => load());
  };
  const leaveView = () => showPresentation('classrooms');
  const leaveSavedDraft = () => {
    const message = 'Borrador guardado. Podés retomarlo cuando quieras.';
    setNotice(message); setSearch('');
    setCollectionState('pending'); setCollectionRevision(value => value + 1);
    setDraft(null);
    void action(() => load());
  };
  const openTarget = (target: NotificationTarget) => {
    setHomeTarget(null); setWallTarget(target); setClassroomId(target.classroomId);
  };

  useEffect(() => {
    if (!requestedTarget) return;
    setDraft(null); setHomeTarget(null); setClassroomId(requestedTarget.classroomId);
    setWallTarget(requestedTarget.activityId ? { kind: 'activity', ...requestedTarget, activityId: requestedTarget.activityId, attemptId: null } : null);
  }, [requestedTarget]);
  // Sin volver a montar el aula: otro destino dentro de la misma aula llega por la dirección y se abre al dibujar.
  const [homeVisto, setHomeVisto] = useState(requestedHomeTarget);
  if (requestedHomeTarget !== homeVisto) {
    setHomeVisto(requestedHomeTarget);
    if (requestedHomeTarget) {
      setDraft(null); setWallTarget(null); setHomeTarget(requestedHomeTarget); setClassroomId(requestedHomeTarget.classroomId);
    }
  }
  useEffect(() => {
    if (!requestedNotification) return;
    const controller = new AbortController();
    void api.call<NotificationTarget>(`/notifications/${requestedNotification}/open`, 'POST', {}, controller.signal)
      .then(target => { if (!controller.signal.aborted) openTarget(target); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [api, requestedNotification]);
  async function respondToInvitation(invitation: Invitation, decision: 'accept' | 'decline') {
    await enrollment.respondInvitation(invitation.id, decision);
    const joined = decision === 'accept';
    const message = joined ? `Ya sos parte de ${invitation.name}. La encontrás en tus aulas.` : 'Invitación rechazada.';
    const invitationId = invitation.id.toLowerCase();
    const linked = pendingInvitationId === invitationId;
    invalidate('invitations');
    setData(previous => ({ ...previous, invitations: previous.invitations?.filter(item => item.id.toLowerCase() !== invitationId) }));
    setNotice(message);
    if (linked) setResolvedInvitation(invitationId);
    if (joined) {
      setCollectionState('active'); setSearch('');
      setCollectionRevision(value => value + 1);
    }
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
      setDeletingDraft(null); setNotice('Pendiente eliminado.');
      await load(undefined, 'drafts');
    }).catch(() => setDeleteError('No pudimos eliminar el borrador. Puede haber cambiado o ya estar creado. Cerrá este diálogo y actualizá la lista antes de volver a intentar.'))
      .finally(() => { deleting.current = false; setBusy(false); });
  }
  const abrirIngreso = () => { setJoin(true); setJoinError(''); setPreview(null); };
  const crearAula = () => void action(async () => { setDraft(await operations.createDraft()); });
  const entrar = (id: string) => {
    if (onEnterClassroom) { void action(async () => { await onEnterClassroom(id); }); return; }
    setClassroomId(id);
  };
  // El aula recién creada muestra su código sobre la colección; al cerrar el diálogo se abre en Ajustes, donde queda (5h).
  const publicada = (id: string, codigo: string | null, resumen: { nombre: string; unidades: number }) => {
    setDraft(null); setClassroomId(null); setSearch('');
    setCreada({ id, codigo, ...resumen });
    setCollectionRevision(value => value + 1); setCollectionState('active');
    void load();
  };
  const entrarACreada = () => {
    const id = creada?.id;
    setCreada(null);
    if (id && onEnterClassroom) void action(async () => { await onEnterClassroom(id, 'settings'); });
  };
  const estadoInicial = collectionState ?? navigationFeedback?.collectionState ?? 'active';

  if (accountRole !== 'teacher' && accountRole !== 'student') return <Notice error>No pudimos comprobar el rol de tu cuenta.</Notice>;
  if (!draft && !classroomId) return <ColeccionRediseno sesion={rediseno} accountRole={accountRole} data={data} errors={collectionErrors}
    onReload={part => void load(undefined, part)} error={error} onRetry={() => void action(() => load())}
    aviso={notice ?? (navigationNotice && navigationNotice !== noticeSeen ? { texto: navigationNotice, tipo: navigationFeedback?.kind ?? 'info' } : undefined)}
    coleccion={{ key: `${collectionRevision}:${estadoInicial}`, initialState: estadoInicial, search, onSearch: setSearch, busy, onCreate: crearAula, onJoin: abrirIngreso,
      onContinue: id => void action(async () => setDraft(await operations.getDraft(id))), onDelete: item => { setDeleteError(''); setDeletingDraft(item); }, onEnter: entrar }}
    invitacion={{ requested: pendingInvitationId, onAccept: invitation => respondToInvitation(invitation, 'accept') }}
    ingreso={{ abierto: join, code, onCode: setCode, preview, error: joinError, onSubmit: () => void enterCode(), onClose: () => setJoin(false) }}
    creada={creada ? { aula: creada, invitando: creada.invitando ? api : undefined, onDespues: entrarACreada,
      onInvitar: () => setCreada(previa => previa && { ...previa, invitando: true }) } : undefined}
    onAvisoMostrado={() => { if (!notice) setNoticeSeen(navigationNotice ?? ''); setNotice(''); }}
    borrado={{ borrador: deletingDraft, error: deleteError, onConfirm: confirmarBorrado, onCancel: () => setDeletingDraft(null) }} />;
  const vista = classroomId ? (
    <Suspense fallback={<EstadoCarga texto="Estamos abriendo tu aula" />}>
      <Aula
        key={classroomId}
        api={api}
        id={classroomId}
        supportClient={accountRole==='teacher' ? supportClient : undefined}
        onExit={leaveView}
        onMembershipEnded={confirmed => {
          setData(current => ({ ...current, study: current.study?.filter(room => room.id !== classroomId) }));
          const message = confirmed ? 'Saliste del aula' : 'Ya no tenés acceso al aula';
          setNotice(message, 'info');
          showPresentation('classrooms', message);
        }}
        initialSection={requestedSection}
        historySection={historySection}
        onSectionChange={onSectionChange}
        requestedStudent={requestedStudent}
        onStudentChange={onStudentChange}
        requestedActivity={requestedActivity}
        onActivityChange={onActivityChange}
        initialCode={null}
        wallTarget={wallTarget?.classroomId === classroomId ? wallTarget : null}
        homeTarget={homeTarget && 'classroomId' in homeTarget && homeTarget.classroomId === classroomId ? homeTarget : null}
      />
    </Suspense>
  ) : null;
  // Con el rediseño, el asistente (5h) y el aula (5c.1) van en el menú nuevo.
  if (draft) return <ArmazonRediseno user={rediseno.user} actual="/mis-aulas" principalId="aula-principal"
    onCerrarSesion={rediseno.onCerrarSesion} cerrando={rediseno.cerrando}>
    <main id="aula-principal" className="fmr-aula-principal" tabIndex={-1}>
      <Suspense fallback={<EstadoCarga texto="Estamos abriendo el asistente" />}>
        <Wizard api={api} draft={draft} onExit={leaveSavedDraft} onPublished={publicada} />
      </Suspense>
    </main>
  </ArmazonRediseno>;
  return <ArmazonRediseno user={rediseno.user} actual="/mis-aulas" aulaActual={classroomId ?? undefined} principalId="aula-principal"
    onCerrarSesion={rediseno.onCerrarSesion} cerrando={rediseno.cerrando}>
    <main id="aula-principal" className="fmr-aula-principal" tabIndex={-1}>{vista}</main>
  </ArmazonRediseno>;
}
