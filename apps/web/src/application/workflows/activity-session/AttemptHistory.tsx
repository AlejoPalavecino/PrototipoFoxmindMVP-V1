'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ActivityDetail, DeadlineResolution } from '../../../../../../src/core/contracts/activities.ts';
import type {
  AttemptHistoryData,
  AttemptHistoryRow,
  AttemptSessionData,
} from '../../../../../../src/core/contracts/participation.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import Link from 'next/link';
import { useVolverFoxy } from '../../navigation/volver-foxy.tsx';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { activityDate } from '../../../../../shared-ui/academic-date.ts';
import { GradingEditor } from '../../../features/grading/index.ts';
import { PublishedResult } from '../../../features/grading/index.ts';
import {
  createGradingEditingApi,
  createGradingPublicationApi,
  createGradingAiReviewApi,
  createGradeCorrectionsApi,
  createGradingResultsApi,
} from '../../../features/grading/api.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AttemptAnswers, AttemptReceipt } from '../../../features/participation/index.ts';
import { createAttemptReadingApi } from '../../../features/participation/api.ts';
import { ActivityPreview } from './ActivityPreview.tsx';

const TIPO = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' } as const;

/** Semáforo de las entregas: con devolución publicada, por corregir y sin entregar. */
function Semaforo({ publicadas, entregadas, esperadas }: { publicadas: number; entregadas: number; esperadas: number }) {
  const porCorregir = entregadas - publicadas, faltan = Math.max(esperadas - entregadas, 0);
  return <div className="fmr-act-semaforo">
    <div className="fmr-act-barra" role="img" aria-label={`${publicadas} con devolución publicada, ${porCorregir} por corregir, ${faltan} sin entregar`}>
      <i data-tono="ok" style={{ flexGrow: publicadas }} /><i data-tono="aviso" style={{ flexGrow: porCorregir }} /><i style={{ flexGrow: faltan }} />
    </div>
    <ul>
      <li><i data-tono="ok" /><b>{publicadas}</b> con devolución publicada</li>
      <li><i data-tono="aviso" /><b>{porCorregir}</b> por corregir</li>
      <li><i /><b>{faltan}</b> todavía no entregaron</li>
    </ul>
  </div>;
}

function attemptContent(data: AttemptSessionData) {
  if (data.activity.type === 'ASSIGNMENT') {
    const count = data.attempt?.attachments?.length ?? 0;
    if (!count && data.attempt?.practicalResponse?.trim()) return 'Respuesta escrita';
    return `${count} ${count === 1 ? 'archivo' : 'archivos'}`;
  }
  const count = data.attempt?.answers.filter(answer => !!answer.text?.trim() || answer.optionIds.length).length ?? 0;
  return `${count} ${count === 1 ? 'respuesta' : 'respuestas'}`;
}

export function AttemptHistory({
  api,
  room,
  activityId,
  attemptId,
  filter,
  onClose,
  onChanged,
  onResume,
  activityPreview,
  actions,
  onReview,
  effectiveDeadlineAt,
  instructionsLocked,
  initialView,
}: {
  api: ClassroomClient;
  room: Detail;
  activityId: string;
  attemptId?: string | null;
  onClose: () => void;
  filter?: 'unpublished';
  onChanged: () => Promise<void>;
  onResume: (data: AttemptSessionData) => void;
  activityPreview?: ActivityDetail;
  actions?: import('react').ReactNode;
  onReview?: () => void;
  effectiveDeadlineAt?: string | null;
  instructionsLocked?: boolean;
  initialView?: 'overview' | 'history';
  /** Dibuja la vista con el rediseño fuera de la isla del tema anterior (7b). */
}) {
  const volverFoxy = useVolverFoxy();
  const teacher = room.role === 'teacher',
    path = `/${room.id}/activities/${activityId}`;
  const privateDraft = teacher && activityPreview?.status === 'DRAFT';
  const [data, setData] = useState<AttemptHistoryData | null>(null),
    [selected, setSelected] = useState<AttemptSessionData | null>(null);
  const [reopening, setReopening] = useState<AttemptHistoryRow | null>(null),
    [local, setLocal] = useState('');
  const [resolution, setResolution] = useState<DeadlineResolution | null>(null),
    [offset, setOffset] = useState<number | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [view, setView] = useState<'overview' | 'history'>(
    initialView ?? (filter || attemptId || !activityPreview ? 'history' : 'overview'),
  );
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | 'pending' | 'saved' | 'published'>('all');
  const [historyStudent, setHistoryStudent] = useState<string | null>(null);
  const allAttempts = historyStudent !== null;
  const operation = useRef(false);
  const [grading, setGrading] = useState<string | null>(null);
  const gradingOperations = useMemo(
    () => ({
      editing: createGradingEditingApi(api, room.id, grading ?? ''),
      publication: createGradingPublicationApi(api, room.id, grading ?? ''),
      aiReview: createGradingAiReviewApi(api, room.id, grading ?? ''),
      corrections: createGradeCorrectionsApi(api, room.id, grading ?? ''),
    }),
    [api, room.id, grading],
  );
  const resultOperations = useMemo(
    () => createGradingResultsApi(api, room.id, selected?.attempt?.id ?? ''),
    [api, room.id, selected?.attempt?.id],
  );
  const readingOperations = useMemo(() => createAttemptReadingApi(api), [api]);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    detailHeading.current?.focus();
  }, [selected]);
  const candidates =
    data?.attempts.filter(
      attempt => filter !== 'unpublished' || (attempt.status === 'SUBMITTED' && attempt.gradePublished === false),
    ) ?? [];
  const pendingResubmissions = new Set(
    teacher
      ? data?.attempts
          .filter(attempt => attempt.number > 1 && attempt.status === 'DRAFT')
          .map(attempt => attempt.studentId)
      : [],
  );
  const latestDeliveries = new Map<string, AttemptHistoryRow>();
  for (const attempt of candidates) {
    if (attempt.status !== 'SUBMITTED' || attempt.currentMember === false) continue;
    const previous = latestDeliveries.get(attempt.studentId);
    if (!previous || attempt.number > previous.number) latestDeliveries.set(attempt.studentId, attempt);
  }
  const reviewState = (attempt: AttemptHistoryRow) =>
    attempt.reviewState ??
    (attempt.gradePublished === true ? 'published' : attempt.gradePublished === false ? 'pending' : undefined);
  const deliveryRows =
    teacher && !allAttempts && !filter
      ? [...latestDeliveries.values()]
      : historyStudent
        ? candidates.filter(attempt => attempt.studentId === historyStudent)
        : candidates;
  const visibleAttempts =
    teacher && !allAttempts
      ? deliveryRows.filter(attempt => deliveryFilter === 'all' || reviewState(attempt) === deliveryFilter)
      : deliveryRows;
  const gradable = data?.attempts.filter(attempt => attempt.status === 'SUBMITTED') ?? [];
  const gradeIndex = gradable.findIndex(attempt => attempt.id === grading);
  const gradingAttempt = data?.attempts.find(attempt => attempt.id === grading);
  const canReopenAttempt = (attempt: AttemptHistoryRow) =>
    teacher &&
    !!data?.canReopen &&
    attempt.currentMember &&
    attempt.status === 'SUBMITTED' &&
    !data.attempts.some(
      other => other.studentId === attempt.studentId && (other.status === 'DRAFT' || other.number > attempt.number),
    );
  function openReopening(attempt: AttemptHistoryRow) {
    setReopening(attempt);
    setLocal('');
    setOffset(null);
    setResolution(null);
  }
  const previousGrade =
    gradeIndex > 0
      ? gradable
          .slice(0, gradeIndex)
          .reverse()
          .find(attempt => filter !== 'unpublished' || !attempt.gradePublished)
      : undefined;
  const nextGrade =
    gradeIndex >= 0
      ? gradable.slice(gradeIndex + 1).find(attempt => filter !== 'unpublished' || !attempt.gradePublished)
      : undefined;
  const load = useCallback(
    async (signal?: AbortSignal) => {
      setData(
        await api.call<AttemptHistoryData>(
          `${path}/${teacher ? 'history-submissions' : 'history'}`,
          'GET',
          undefined,
          signal,
        ),
      );
    },
    [api, path, teacher],
  );
  const inspect = useCallback(
    async (id: string) => setSelected(await api.call<AttemptSessionData>(`/${room.id}/attempts/${id}/history`)),
    [api, room.id],
  );
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal)
      .then(async () => {
        if (attemptId && !controller.signal.aborted) {
          if (teacher) setGrading(attemptId);
          else await inspect(attemptId);
        }
      })
      .catch(e => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [load, inspect, attemptId, teacher]);
  async function run(work: () => Promise<void>) {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }
  async function deadline() {
    if (!local) return null;
    const next = await api.call<DeadlineResolution>(`/${room.id}/activities/deadline`, 'POST', { local });
    setResolution(next);
    if (next.reason === 'NONEXISTENT') throw new Error('Esa hora no existe en la zona del aula. Selecciona otra.');
    if (next.reason === 'AMBIGUOUS' && offset === null)
      throw new Error('Selecciona explícitamente una ocurrencia de la hora repetida.');
    return offset === null ? { local } : { local, offsetMinutes: offset };
  }
  const label = teacher ? 'Entregas e historial de intentos' : 'Mi historial de intentos';
  const latestSubmitted = data?.attempts.find(attempt => attempt.status === 'SUBMITTED');
  const estado = teacher
    ? privateDraft ? 'Borrador privado' : activityPreview?.status === 'WITHDRAWN' ? 'Retirada' : 'Compartida'
    : data?.delivered ? (latestSubmitted?.gradePublished ? 'Devolución publicada' : 'Entrega recibida')
      : data?.attempts.some(attempt => attempt.status === 'DRAFT') ? 'Borrador guardado' : 'Para empezar';
  const titulo = data?.activity.title ?? activityPreview?.title ?? (teacher ? 'Entregas e historial de intentos' : 'Mis intentos');
  // Vista de la actividad con el rediseño (7b), fuera de la isla: consigna, entregas o intentos. Corregir y consultar un
  // intento siguen en la isla hasta su parte (7d).
  const vista = (
    <section className="fmr-act" aria-label={label} hidden={Boolean(grading || selected)}>
      <div className="fmr-act-vueltas">
        {volverFoxy ? <Link className="fmr-crear-volver" href={volverFoxy}><FoxmindIcon name="arrow-left" />Volver a Foxy</Link> : null}
        <button type="button" className="fmr-crear-volver" aria-label="Volver a actividades" onClick={onClose}>
          <FoxmindIcon name="arrow-left" />
          <span aria-hidden="true">Actividades</span>
        </button>
      </div>
      <header className="fmr-act-cab">
        <div>
          <div className="fmr-act-etqs">
            {activityPreview ? <span className="fmr-act-etq">{TIPO[activityPreview.type]}</span> : null}
            <span className="fmr-act-etq" data-tono={privateDraft || estado === 'Para empezar' || estado === 'Borrador guardado' ? 'aviso'
              : estado === 'Retirada' ? undefined : 'ok'}><i />{estado}</span>
          </div>
          <h1>{titulo}</h1>
          <p className="fmr-act-datos">
            <FoxmindIcon name="calendar" />
            {activityPreview
              ? activityDate(effectiveDeadlineAt === undefined ? activityPreview.deadlineAt : effectiveDeadlineAt, activityPreview.zone)
              : data ? activityDate(data.activity.deadlineAt, data.activity.zone) : null}
            {activityPreview ? <span>{activityPreview.type === 'ASSIGNMENT' ? 'Entrega con archivos' : `${activityPreview.questions.length} preguntas`}</span> : null}
          </p>
        </div>
        <div className="fmr-act-acciones">
          {teacher ? (view === 'overview' || privateDraft ? actions : null) : actions}
          {!teacher && data?.delivered && !actions ? (
            <button type="button" className="fmr-btn fmr-btn-primario"
              onClick={() => { if (latestSubmitted) void run(() => inspect(latestSubmitted.id)); }}>
              {latestSubmitted?.gradePublished ? 'Ver devolución' : 'Ver mi entrega'}
            </button>
          ) : null}
        </div>
      </header>
      {error ? <p className="fmr-acts-aviso" data-tipo="error" role="alert">{error} Actualiza el historial antes de volver a intentar.</p> : null}
      {activityPreview && !privateDraft ? (
        <div className={`fmr-act-pest${!teacher ? ' parity-secondary-history' : ''}`} role="group" aria-label="Vista de la actividad">
          <button type="button" aria-pressed={view === 'overview'} onClick={() => setView('overview')}>
            <FoxmindIcon name="book" />Consigna
          </button>
          <button type="button" aria-pressed={view === 'history'} onClick={() => setView('history')}>
            <FoxmindIcon name={teacher ? 'users' : 'history'} />{teacher ? 'Entregas' : 'Mis intentos'}
            {visibleAttempts.length ? <span>{visibleAttempts.length}</span> : null}
          </button>
        </div>
      ) : null}
      {activityPreview && (view === 'overview' || privateDraft) ? (
        <ActivityPreview api={api} activity={activityPreview} teacher={teacher} room={room}
          effectiveDeadlineAt={effectiveDeadlineAt} instructionsLocked={instructionsLocked} />
      ) : null}
      {privateDraft ? (
        <div className="fmr-act-vacio">
          <strong>Solo vos podés ver este borrador.</strong>
          <p>Revisá la consigna antes de compartirla con el aula.</p>
          {onReview ? <button type="button" className="fmr-btn fmr-btn-primario" onClick={onReview}>Revisar para asignar</button> : null}
        </div>
      ) : view !== 'history' && activityPreview ? null : !data ? (
        error ? null : <p className="fmr-acts-aviso" role="status">Cargando historial…</p>
      ) : (
        entregas()
      )}
      <footer className="fmr-act-pie">
        <FoxmindIcon name={teacher ? 'users' : data?.delivered ? 'check' : 'lock'} />
        {teacher
          ? `${latestDeliveries.size}${data?.expectedStudentCount !== undefined ? ` de ${data.expectedStudentCount}` : ''} entregas`
          : data?.delivered ? 'Tu entrega está confirmada.'
            : room.archived ? 'Aula archivada · Sólo consulta' : 'Tu borrador es privado hasta que confirmes la entrega.'}
      </footer>
    </section>
  );
  function entregas() {
    if (!data) return null;
    return <div className="fmr-act-entregas">
      <div className="fmr-act-entregas-cab">
        <div>
          <h2>{teacher ? (allAttempts ? 'Historial de intentos' : 'Una mirada a cada entrega') : 'Mis intentos'}</h2>
          {teacher && !allAttempts ? (
            <p>{latestDeliveries.size}{data.expectedStudentCount !== undefined ? ` de ${data.expectedStudentCount}` : ''} estudiantes compartieron su trabajo.</p>
          ) : null}
        </div>
        {teacher ? (allAttempts ? <button type="button" className="fmr-btn fmr-btn-ch" onClick={() => setHistoryStudent(null)}>Volver a entregas</button> : null)
          : visibleAttempts.length ? <span>{visibleAttempts.length} {visibleAttempts.length === 1 ? 'intento' : 'intentos'}</span> : null}
      </div>
      {teacher && !allAttempts && data.expectedStudentCount ? (
        <Semaforo publicadas={[...latestDeliveries.values()].filter(attempt => reviewState(attempt) === 'published').length}
          entregadas={latestDeliveries.size} esperadas={data.expectedStudentCount} />
      ) : null}
      {teacher && !allAttempts ? (
        <div className="fmr-acts-filtros" role="group" aria-label="Filtrar entregas">
          {([['all', 'Todas'], ['pending', 'Por revisar'], ['saved', 'Revisadas'], ['published', 'Publicadas']] as const).map(([key, text]) => (
            <button type="button" key={key} aria-pressed={deliveryFilter === key} onClick={() => setDeliveryFilter(key)}>{text}</button>
          ))}
        </div>
      ) : null}
      {!teacher && data.delivered ? <p className="fmr-acts-aviso">Actividad entregada. Abrí un intento para ver tus respuestas y la devolución del docente.</p> : null}
      {data.pendingResubmission ? <p className="fmr-acts-aviso">Reentrega pendiente: todavía no es una nueva entrega recibida.</p> : null}
      {filter === 'unpublished' ? <p className="fmr-acts-aviso">Entregas con corrección todavía no publicada.</p> : null}
      {!visibleAttempts.length ? (
        <div className="fmr-act-vacio">
          <strong>{teacher
            ? filter === 'unpublished' ? 'No hay entregas pendientes de publicación.'
              : allAttempts ? 'No hay intentos registrados.'
                : deliveryFilter === 'all' ? 'Todavía no hay entregas' : 'No hay entregas en este estado'
            : 'Todavía no hiciste una entrega'}</strong>
          {!teacher ? <p>Cuando confirmes una entrega, vas a encontrar su comprobante y devolución acá.</p> : null}
        </div>
      ) : (
        <ul className="p7-history-list fmr-act-lista">
          {visibleAttempts.map(fila)}
        </ul>
      )}
      {teacher && !allAttempts && deliveryFilter === 'all' && !filter && data.waitingStudents?.length ? (
        <section className="fmr-act-camino">
          <h3>En camino</h3>
          <p>Todavía no confirmaron una entrega.</p>
          <div>{data.waitingStudents.map(student => <span key={student.studentId}><FoxmindIcon name="profile" />{student.firstName} {student.lastName}</span>)}</div>
        </section>
      ) : null}
    </div>;
  }
  function fila(attempt: AttemptHistoryRow) {
    const estadoFila = attempt.status === 'SUBMITTED'
      ? teacher
        ? reviewState(attempt) === 'published' ? 'Devolución publicada' : reviewState(attempt) === 'saved' ? 'Revisión privada guardada' : 'Por revisar'
        : attempt.gradePublished ? 'Con devolución' : 'Entregado'
      : attempt.number > 1 ? 'Reentrega pendiente' : 'Borrador';
    const tono = attempt.status !== 'SUBMITTED' ? undefined
      : !teacher || reviewState(attempt) === 'published' ? 'ok' : reviewState(attempt) === 'saved' ? 'info' : 'aviso';
    return <li key={attempt.id}>
      <div className="fmr-act-quien">
        <span aria-hidden="true"><FoxmindIcon name={teacher ? 'profile' : 'file'} /></span>
        <div>
          <strong>{teacher ? `${attempt.lastName}, ${attempt.firstName}` : `Intento ${attempt.number}`}</strong>
          <small>
            {teacher ? `Intento ${attempt.number} · ` : ''}
            {attempt.status === 'DRAFT' ? 'Todavía sin entregar' : 'Recepción confirmada'}
            {attempt.submittedAt ? ` · ${new Date(attempt.submittedAt).toLocaleString('es', { timeZone: room.timezone })} · ${room.timezone}` : ''}
            {attempt.submittedLate ? ' · Entrega tardía' : ''}
            {teacher && !attempt.currentMember ? ' · Estudiante anterior' : ''}
          </small>
          {teacher && !allAttempts && pendingResubmissions.has(attempt.studentId) ? <small className="fmr-act-reentrega">Reentrega pendiente</small> : null}
        </div>
      </div>
      <span className="fmr-act-etq" data-tono={tono}><i />{estadoFila}</span>
      <div className="fmr-act-fila-acciones">
        {!teacher || (allAttempts && attempt.status === 'SUBMITTED') ? (
          <button type="button" className="fmr-btn fmr-btn-ch" disabled={busy} onClick={() => void run(() => inspect(attempt.id))}>Consultar intento {attempt.number}</button>
        ) : null}
        {!teacher && attempt.status === 'DRAFT' ? (
          <button type="button" className="fmr-btn fmr-btn-ch" disabled={busy} onClick={() => void run(async () => {
            const session = await api.call<AttemptSessionData>(`${path}/session`);
            onClose();
            onResume(session);
          })}>Continuar borrador</button>
        ) : null}
        {allAttempts && canReopenAttempt(attempt) ? (
          <button type="button" className="fmr-btn fmr-btn-ch" disabled={busy} onClick={() => openReopening(attempt)}>Habilitar otro intento</button>
        ) : null}
        {teacher && attempt.status === 'SUBMITTED' ? (
          <button type="button" className={`fmr-btn fmr-btn-ch${attempt.gradePublished ? ' fmr-btn-plano' : ''}`} disabled={busy}
            onClick={() => { setGrading(attempt.id); setSelected(null); setReopening(null); }}
            aria-label={allAttempts ? `Corregir intento ${attempt.number}` : `${attempt.gradePublished ? 'Ver devolución' : 'Revisar entrega'} · Intento ${attempt.number}`}>
            {allAttempts ? `Corregir intento ${attempt.number}` : attempt.gradePublished ? 'Ver devolución' : 'Revisar entrega'}
            <FoxmindIcon name="arrow-right" />
          </button>
        ) : null}
      </div>
    </li>;
  }
  // La corrección y el intento consultado se abren en el lugar de la actividad (7d), con el marco del rediseño.
  const foco = grading || selected ? <section className="brujula-activity-screen fmr-resolver fmr-foco-intento" aria-label={label} data-focused>
      {grading ? null : <header className="fmr-res-barra">
        <button type="button" className="fmr-res-volver" aria-label="Volver a actividades" onClick={onClose}><FoxmindIcon name="arrow-left" /></button>
        <div><strong>{titulo}</strong><small>{room.name}</small></div>
      </header>}
      {grading ? (
        <GradingEditor
          key={grading}
          operations={gradingOperations.editing}
          publication={gradingOperations.publication}
          aiReview={gradingOperations.aiReview} aiAvailable={teacher && room.aiGradingAvailable === true}
          corrections={gradingOperations.corrections}
          roomId={room.id}
          attemptId={grading}
          onClose={() => { setGrading(null); setView('history'); }}
          onReopen={
            gradingAttempt && canReopenAttempt(gradingAttempt)
              ? () => {
                  openReopening(gradingAttempt);
                  setGrading(null);
                  setView('history');
                }
              : undefined
          }
          onHistory={
            data &&
            data.attempts.filter(
              attempt => attempt.studentId === data.attempts.find(item => item.id === grading)?.studentId,
            ).length > 1
              ? () => {
                  setHistoryStudent(data.attempts.find(item => item.id === grading)!.studentId);
                  setGrading(null);
                  setView('history');
                }
              : undefined
          }
          onPrevious={previousGrade ? () => setGrading(previousGrade.id) : undefined}
          onNext={nextGrade ? () => setGrading(nextGrade.id) : undefined}
          onChanged={async () => { await Promise.all([load(), onChanged()]); }}
        />
      ) : null}
      {selected?.attempt ? (
        <section className="p7-history-detail fmr-res-cuerpo" aria-label="Intento histórico confirmado">
          <button
            type="button"
            className={claseBoton({ variante: 'plano', tamano: 'ch' })}
            onClick={() => {
              setSelected(null);
              setView('history');
            }}
          >
            {teacher ? 'Volver al historial' : 'Volver a mis intentos'}
          </button>
          <h3 ref={detailHeading} tabIndex={-1} className="fmr-solo-lector">
            Intento {selected.attempt.number}
          </h3>
          {selected.attempt.status === 'DRAFT' ? (
            <p>Intento {selected.attempt.number} · Borrador sin entregar</p>
          ) : null}
          {selected.attempt.status === 'SUBMITTED' ? (
            <PublishedResult
              key={selected.attempt.id}
              operations={resultOperations}
              roomId={room.id}
              attemptId={selected.attempt.id}
              zone={room.timezone}
              audience={teacher ? 'teacher' : 'student'}
              receipt={
                !teacher ? (
                  <AttemptReceipt
                    delivery={selected.attempt}
                    title={selected.activity.title}
                    zone={room.timezone}
                    number={selected.attempt.number}
                    content={attemptContent(selected)}
                  />
                ) : undefined
              }
              pendingContent={<AttemptAnswers operations={readingOperations} data={selected} teacher={teacher} />}
            />
          ) : (
            <AttemptAnswers operations={readingOperations} data={selected} />
          )}
        </section>
      ) : null}
    </section> : null;
  return (
    <>
    {vista}
    {foco}
      {reopening ? (
        <Dialogo
          titulo="Confirmar nuevo intento"
          onClose={() => {
            if (!busy) setReopening(null);
          }}
        >
          <h4>
            Habilitar otro intento para {reopening.firstName} {reopening.lastName}
          </h4>
          <p>
            Se creará un nuevo borrador con las respuestas o archivos de la última entrega para revisar. El original y
            su calificación se conservan. El estudiante debe transferir explícitamente la edición y confirmar una nueva
            entrega.
          </p>
          <label className="fmr-cor-campo">
            Plazo individual opcional · {room.timezone}
            <input
              aria-label="Plazo individual de reentrega"
              type="datetime-local"
              step={60}
              value={local}
              onChange={e => {
                setLocal(e.target.value);
                setResolution(null);
                setOffset(null);
              }}
            />
          </label>
          <p>
            Sin plazo individual se aplica el plazo general vigente. Si la recepción ya cerró, debes indicar un plazo
            individual futuro.
          </p>
          <button
            type="button"
            className={claseBoton({ variante: 'plano', tamano: 'ch' })}
            disabled={busy || !local}
            onClick={() =>
              void run(async () => {
                await deadline();
              })
            }
          >
            Verificar plazo de reentrega
          </button>
          {resolution?.reason === 'AMBIGUOUS' ? (
            <label className="fmr-cor-campo">
              Ocurrencia del plazo de reentrega
              <select
                aria-label="Ocurrencia del plazo de reentrega"
                value={offset ?? ''}
                onChange={e => setOffset(e.target.value === '' ? null : Number(e.target.value))}
              >
                <option value="">Selecciona una ocurrencia</option>
                {resolution.choices.map(choice => (
                  <option key={choice.instant} value={choice.offsetMinutes}>
                    {choice.offset} · {choice.instant}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <footer className="fmr-res-acciones">
            <button type="button" className={claseBoton({ variante: 'plano' })} disabled={busy} onClick={() => setReopening(null)}>
              Cancelar nuevo intento
            </button>
            <button
              type="button"
              className={claseBoton({ variante: 'primario' })}
              disabled={busy || !data}
              onClick={() =>
                void run(async () => {
                  await api.call(`${path}/reopen`, 'POST', {
                    revision: data!.revision,
                    studentId: reopening.studentId,
                    deadline: await deadline(),
                    confirm: true,
                  });
                  setReopening(null);
                  await Promise.all([load(), onChanged()]);
                })
              }
            >
              Confirmar nuevo intento
            </button>
          </footer>
        </Dialogo>
      ) : null}
    </>
  );
}
