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
import { Boton, EstadoVacio, EstadoVista, Nota, Segmentado } from '../../../../../shared-ui/rediseno/index.ts';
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
import { unidadesActividad } from './ActivityCurriculum.tsx';
import { cabeceraActividad } from './cabecera-actividad.tsx';
import { Semaforo, tablaEntregas } from './EntregasActividad.tsx';
import { dialogoReapertura } from './reabrir-intento.tsx';
import { inicioCuestionario, tuEntrega, type SituacionEntrega } from './tu-entrega.tsx';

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
  unansweredCount,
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
  /** Las acciones de quien abrió la actividad: las del docente van en la cabecera; las del estudiante, en «Tu entrega». */
  actions?: ReactNode;
  onReview?: () => void;
  effectiveDeadlineAt?: string | null;
  instructionsLocked?: boolean;
  initialView?: 'overview' | 'history';
  /** Preguntas del borrador sin responder, cuando la consulta las trae. */
  unansweredCount?: number;
}) {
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
  // Anterior, Siguiente y «Entrega i de N» recorren las entregas enviadas; con el filtro de no publicadas, sólo esas.
  const recorrido = gradable.filter(attempt => attempt.id === grading || filter !== 'unpublished' || !attempt.gradePublished);
  const posicionGrade = recorrido.findIndex(attempt => attempt.id === grading);
  const previousGrade = posicionGrade > 0 ? recorrido[posicionGrade - 1] : undefined;
  const nextGrade = posicionGrade >= 0 ? recorrido[posicionGrade + 1] : undefined;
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
    if (next.reason === 'NONEXISTENT') throw new Error('Esa hora no existe en la zona del aula. Elegí otra.');
    if (next.reason === 'AMBIGUOUS' && offset === null)
      throw new Error('Elegí una ocurrencia de la hora repetida.');
    return offset === null ? { local } : { local, offsetMinutes: offset };
  }
  const label = teacher ? 'Entregas e historial de intentos' : 'Mi historial de intentos';
  const latestSubmitted = data?.attempts.find(attempt => attempt.status === 'SUBMITTED');
  const hayBorrador = Boolean(data?.attempts.some(attempt => attempt.status === 'DRAFT'));
  const situacion: SituacionEntrega = hayBorrador && actions ? 'borrador'
    : latestSubmitted ? latestSubmitted.gradePublished ? 'publicada' : 'entregada' : actions ? 'nueva' : 'consulta';
  const estado = teacher
    ? privateDraft ? 'Borrador privado' : activityPreview?.status === 'WITHDRAWN' ? 'Retirada' : 'Publicada'
    : { publicada: 'Devolución publicada', entregada: 'Entrega recibida', borrador: 'Borrador guardado', nueva: 'Para empezar', consulta: 'Sólo consulta' }[situacion];
  const tono = ['Retirada', 'Sólo consulta'].includes(estado) ? undefined
    : ['Borrador privado', 'Borrador guardado', 'Para empezar'].includes(estado) ? 'aviso' : 'ok';
  const titulo = data?.activity.title ?? activityPreview?.title ?? (teacher ? 'Entregas e historial de intentos' : 'Mis intentos');
  const cuestionario = !teacher && activityPreview !== undefined && activityPreview.type !== 'ASSIGNMENT';
  const cierra = effectiveDeadlineAt === undefined ? activityPreview?.deadlineAt : effectiveDeadlineAt;
  const porCorregir = teacher && !filter ? [...latestDeliveries.values()].filter(attempt => ['pending', 'saved'].includes(reviewState(attempt) ?? '')) : [];
  const corregir = (id: string) => { setGrading(id); setSelected(null); setReopening(null); };
  const verEntrega = () => { if (latestSubmitted) void run(() => inspect(latestSubmitted.id)); };
  const datosEntrega = activityPreview && { activity: activityPreview, situacion, cierra,
    entregadaEl: latestSubmitted?.submittedAt, archivada: room.archived, acciones: actions, ocupado: busy, onVer: verEntrega };
  const entrega = teacher || !datosEntrega || (!data && !actions) ? null
    : cuestionario ? inicioCuestionario({ ...datosEntrega, sinResponder: unansweredCount }) : tuEntrega(datosEntrega);
  const consigna = Boolean(activityPreview) && (view === 'overview' || privateDraft);
  // La actividad: consigna, entregas o intentos. Corregir y consultar un intento ocupan su lugar.
  const vista = (
    <section className="fmr-act" data-angosta={cuestionario && consigna ? '' : undefined} aria-label={label} hidden={Boolean(grading || selected)}>
      {cabeceraActividad({ tipo: activityPreview?.type, titulo, estado, tono, onVolver: onClose,
        cierra: activityPreview ? cierra : data?.activity.deadlineAt, zone: activityPreview?.zone ?? data?.activity.zone,
        unidad: activityPreview ? unidadesActividad(room, activityPreview) : null,
        acciones: teacher ? <>
          {porCorregir.length && !room.archived ? <Boton variante="primario" disabled={busy} onClick={() => corregir(porCorregir[0]!.id)}>
            Corregir {porCorregir.length} {porCorregir.length === 1 ? 'entrega' : 'entregas'}</Boton> : null}
          {actions}
        </> : null })}
      {error ? <Nota tono="error">{error} Actualizá el historial antes de volver a intentar.</Nota> : null}
      {activityPreview && !privateDraft && (teacher || latestSubmitted || view === 'history') ? (
        <Segmentado etiqueta="Vista de la actividad" clase="fmr-act-pest" valor={view} onElegir={setView} opciones={[
          { valor: 'overview', contenido: <><FoxmindIcon name="book" />Consigna</> },
          { valor: 'history', contenido: <><FoxmindIcon name={teacher ? 'users' : 'history'} />{teacher ? 'Entregas' : 'Mis intentos'}
            {(teacher ? latestDeliveries.size : visibleAttempts.length) ? <span>{teacher ? latestDeliveries.size : visibleAttempts.length}</span> : null}</> }]} />
      ) : null}
      {activityPreview && consigna ? (
        <ActivityPreview api={api} activity={activityPreview} teacher={teacher} room={room}
          effectiveDeadlineAt={effectiveDeadlineAt} instructionsLocked={instructionsLocked} entrega={entrega} />
      ) : null}
      {privateDraft ? (
        <EstadoVacio foxy="libros" titulo="Solo vos podés ver este borrador."
          accion={onReview ? <Boton variante="primario" onClick={onReview}>Revisar para asignar</Boton> : undefined}>Revisá la consigna antes de compartirla con el aula.</EstadoVacio>
      ) : consigna ? null : !data ? (
        error ? null : <Nota tono="neutro">Cargando historial…</Nota>
      ) : (
        entregas()
      )}
    </section>
  );
  function entregas() {
    if (!data) return null;
    const persona = historyStudent ? data.attempts.find(attempt => attempt.studentId === historyStudent) : undefined;
    const pendientes = teacher && !allAttempts && deliveryFilter === 'all' && !filter ? data.waitingStudents ?? [] : [];
    return <div className="fmr-act-entregas">
      {allAttempts ? <div className="fmr-act-entregas-cab">
        <h2>Historial de intentos{persona ? ` de ${persona.firstName} ${persona.lastName}` : ''}</h2>
        <Boton tamano="ch" onClick={() => setHistoryStudent(null)}><FoxmindIcon name="arrow-left" />Volver a entregas</Boton>
      </div> : <h2 className="fmr-solo-lector">{teacher ? 'Entregas' : 'Mis intentos'}</h2>}
      {teacher && !allAttempts && data.expectedStudentCount ? (
        <Semaforo publicadas={[...latestDeliveries.values()].filter(attempt => reviewState(attempt) === 'published').length}
          entregadas={latestDeliveries.size} esperadas={data.expectedStudentCount} />
      ) : null}
      {teacher && !allAttempts ? (
        <Segmentado etiqueta="Filtrar entregas" clase="fmr-acts-filtros" valor={deliveryFilter} onElegir={setDeliveryFilter}
          opciones={([['all', 'Todas'], ['pending', 'Sin corregir'], ['saved', 'Guardadas'], ['published', 'Publicadas']] as const).map(([valor, contenido]) => ({ valor, contenido }))} />
      ) : null}
      {!teacher && data.delivered ? <Nota tono="neutro">Actividad entregada. Abrí un intento para ver tus respuestas y la devolución del docente.</Nota> : null}
      {data.pendingResubmission ? <EstadoVista estado="reentrega">Reentrega pendiente: todavía no es una nueva entrega recibida.</EstadoVista> : null}
      {filter === 'unpublished' ? <Nota tono="neutro">Entregas con corrección todavía no publicada.</Nota> : null}
      {!visibleAttempts.length && !pendientes.length ? (
        <EstadoVacio foxy="libros" titulo={teacher
          ? filter === 'unpublished' ? 'No hay entregas pendientes de publicación.'
            : allAttempts ? 'No hay intentos registrados.'
              : deliveryFilter === 'all' ? 'Todavía no hay entregas' : 'No hay entregas en este estado'
          : 'Todavía no hiciste una entrega'}>
          {teacher ? null : 'Cuando confirmes una entrega, vas a encontrar su comprobante y devolución acá.'}
        </EstadoVacio>
      ) : (
        <div className="fmr-act-tarjeta">{tablaEntregas({ teacher, conIntento: allAttempts, zone: room.timezone, filas: visibleAttempts.map(fila), pendientes })}</div>
      )}
    </div>;
  }
  function fila(attempt: AttemptHistoryRow) {
    const situacionFila = teacher ? reviewState(attempt) : attempt.gradePublished ? 'published' : undefined;
    const [estadoFila, tonoFila]: [string, 'ok' | 'info' | 'aviso' | undefined] = attempt.status !== 'SUBMITTED'
      ? [attempt.number > 1 ? 'Reentrega pendiente' : 'Borrador', undefined]
      : situacionFila === 'published' ? ['Devolución publicada', 'ok']
        : !teacher ? ['Entregado', 'ok'] : situacionFila === 'saved' ? ['Guardada, sin publicar', 'info'] : ['Sin corregir', 'aviso'];
    const publicada = attempt.gradePublished;
    return { attempt, estado: estadoFila, tono: tonoFila, reentrega: teacher && !allAttempts && pendingResubmissions.has(attempt.studentId), acciones: <>
      {!teacher || (allAttempts && attempt.status === 'SUBMITTED') ? (
        <Boton tamano="ch" disabled={busy} onClick={() => void run(() => inspect(attempt.id))}>Consultar intento {attempt.number}</Boton>
      ) : null}
      {!teacher && attempt.status === 'DRAFT' ? (
        <Boton tamano="ch" disabled={busy} onClick={() => void run(async () => {
          const session = await api.call<AttemptSessionData>(`${path}/session`);
          onClose();
          onResume(session);
        })}>Continuar borrador</Boton>
      ) : null}
      {allAttempts && canReopenAttempt(attempt) ? (
        <Boton tamano="ch" disabled={busy} onClick={() => openReopening(attempt)}>Habilitar otro intento</Boton>
      ) : null}
      {teacher && attempt.status === 'SUBMITTED' ? (
        <Boton tamano="ch" variante={publicada ? 'plano' : undefined} disabled={busy} onClick={() => corregir(attempt.id)}
          aria-label={allAttempts ? `Corregir intento ${attempt.number}` : `${publicada ? 'Ver devolución' : 'Corregir'} · Intento ${attempt.number}`}>
          {allAttempts ? `Corregir intento ${attempt.number}` : publicada ? 'Ver devolución' : 'Corregir'}
        </Boton>
      ) : null}
    </> };
  }
  // La corrección y el intento consultado se abren en el lugar de la actividad (7d), con el marco del rediseño.
  const foco = grading || selected ? <section className="fmr-h-b-activity-screen fmr-resolver" aria-label={label} data-focused>
      {grading ? (
        <GradingEditor
          key={grading}
          operations={gradingOperations.editing}
          publication={gradingOperations.publication}
          aiReview={gradingOperations.aiReview} aiAvailable={teacher && room.aiGradingAvailable === true}
          corrections={gradingOperations.corrections}
          roomId={room.id}
          attemptId={grading}
          posicion={posicionGrade >= 0 ? { actual: posicionGrade + 1, total: recorrido.length } : undefined}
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
        <section className="fmr-res-cuerpo" aria-label="Intento histórico confirmado">
          <div className="fmr-act-vueltas">
            <Boton tamano="ch" onClick={() => setSelected(null)}>
              <FoxmindIcon name="arrow-left" />{teacher ? 'Volver al historial' : view === 'history' ? 'Volver a mis intentos' : 'Volver a la actividad'}
            </Boton>
          </div>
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
    {reopening ? dialogoReapertura({
      intento: reopening, zone: room.timezone, local, resolucion: resolution, ocurrencia: offset, ocupado: busy, listo: Boolean(data), error,
      onLocal: valor => { setLocal(valor); setResolution(null); setOffset(null); },
      onOcurrencia: setOffset, onCerrar: () => setReopening(null),
      onVerificar: () => void run(async () => { await deadline(); }),
      onConfirmar: () => void run(async () => {
        await api.call(`${path}/reopen`, 'POST', { revision: data!.revision, studentId: reopening.studentId, deadline: await deadline(), confirm: true });
        setReopening(null);
        await Promise.all([load(), onChanged()]);
      }),
    }) : null}
    </>
  );
}
