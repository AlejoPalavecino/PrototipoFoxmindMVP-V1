'use client';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AttemptEditor, AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { PracticalAttempt } from '../../../features/participation/index.ts';
import { QuestionnaireAttempt } from '../../../features/participation/index.ts';
import { createQuestionnaireAttemptApi, createPracticalAttemptApi, createAttemptAttachmentsApi, createAttemptReadingApi } from '../../../features/participation/api.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import type { AttemptExitRef } from '../../../features/participation/index.ts';
import { unidadesActividad } from './ActivityCurriculum.tsx';
import { ActivityMaterials, ComoSeEvalua, HojaConsigna } from './ActivityPreview.tsx';
import { cabeceraActividad } from './cabecera-actividad.tsx';
import { cierre, despuesDelCierre } from './fechas-actividad.ts';
import { Boton, Dialogo, EstadoVista, Nota } from '../../../../../shared-ui/rediseno/index.ts';

/** Capabilities live only in this mounted tab's memory, never URLs, cookies or shared storage. */
export function AttemptSession({ api, room, initial, onClose, onChanged, onViewResult, active = true }: {
  api: ClassroomClient; room: Detail; initial: AttemptSessionData; onClose: () => void; onChanged: () => Promise<void>;
  onViewResult?: (attemptId: string) => void; active?: boolean;
}) {
  const [data, setData] = useState(initial), [editor, setEditor] = useState<AttemptEditor | null>(initial.editor ?? null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [confirm, setConfirm] = useState(false);
  const [controlWarning, setControlWarning] = useState(false), previousEpoch = useRef(initial.attempt?.epoch);
  const previousAttempt = useRef(initial.attempt?.id);
  const exitRef: AttemptExitRef = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const [tool, setTool] = useState<'guide' | 'materials' | null>(null);
  const path = `/${room.id}/activities/${initial.activity.id}`;
  const accept = useCallback((next: AttemptSessionData) => {
    // A focus read started before takeover must not replace the newer editor capability/session.
    if (next.attempt?.id === previousAttempt.current && next.attempt?.epoch !== undefined && previousEpoch.current !== undefined
      && BigInt(next.attempt.epoch) < BigInt(previousEpoch.current)) return;
    if (previousEpoch.current !== undefined && next.attempt?.epoch !== previousEpoch.current && next.attempt?.status === 'DRAFT' && !next.editor) setControlWarning(true);
    previousEpoch.current = next.attempt?.epoch;
    previousAttempt.current = next.attempt?.id;
    setData(next);
    setEditor(previous => next.editor ?? (previous && next.attempt?.epoch === previous.epoch ? previous : null));
  }, []);
  const refresh = useCallback(async () => {
    accept(await api.call<AttemptSessionData>(`${path}/session`)); await onChanged();
  }, [api, path, accept, onChanged]);
  useEffect(() => {
    if (!active) return;
    const focus = () => { void refresh().catch(e => setError(e.message)); };
    window.addEventListener('focus', focus);
    return () => window.removeEventListener('focus', focus);
  }, [active, refresh]);
  async function run(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const ownsEditor = !!editor && data.attempt?.epoch === editor.epoch && data.canTransfer;
  // Operations follow the editor capability (token and epoch), not each refreshed copy of it.
  const editorToken = ownsEditor ? editor.token : undefined, editorEpoch = ownsEditor ? editor.epoch : undefined;
  const activeEditor = useMemo(() => editorToken !== undefined && editorEpoch !== undefined ? { token: editorToken, epoch: editorEpoch } : null, [editorToken, editorEpoch]);
  const attemptId = data.attempt?.id ?? null;
  const readingOperations = useMemo(() => createAttemptReadingApi(api), [api]);
  const attemptOperations = useMemo(() => ({
    questionnaire: createQuestionnaireAttemptApi(api, room.id, attemptId, activeEditor),
    practical: createPracticalAttemptApi(api, room.id, attemptId, activeEditor),
    attachments: createAttemptAttachmentsApi(api, room.id, attemptId, activeEditor),
  }), [api, room.id, attemptId, activeEditor]);
  const { activity, attempt } = data;
  function requestClose() {
    if (exitRef.current?.busy) return;
    if (exitRef.current?.dirty) { setError(''); setLeaving(true); }
    else onClose();
  }
  const trabajo = activity.type === 'ASSIGNMENT', entregado = attempt?.status === 'SUBMITTED';
  const guide = <><HojaConsigna activity={activity} />{trabajo || activity.evaluationRubric?.length ? <ComoSeEvalua activity={activity} /> : null}</>;
  const hayGuia = Boolean(activity.instructions || activity.objective || activity.teacherComment || activity.evaluationRubric?.length);
  const hayMateriales = Boolean(activity.materials.length || activity.instructionFiles.length);
  const tools = <div className="fmr-res-herramientas">
    {!trabajo && hayGuia ? <Boton variante="plano" tamano="ch" onClick={() => setTool('guide')}><FoxmindIcon name="book"/>Consigna y criterios</Boton> : null}
    {!trabajo && hayMateriales ? <Boton variante="plano" tamano="ch" onClick={() => setTool('materials')}><FoxmindIcon name="folder"/>Materiales</Boton> : null}
    <Boton variante="plano" tamano="ch" disabled={busy} aria-label="Actualizar estado confirmado" onClick={() => {
      if (!exitRef.current?.busy) void run(refresh);
    }}><FoxmindIcon name="refresh"/>Actualizar</Boton>
  </div>;
  const aviso = (texto: ReactNode, tipo?: 'error') => <Nota tono={tipo ? 'error' : 'neutro'}>{texto}</Nota>;
  const estado = entregado ? 'Entrega recibida' : attempt ? 'Borrador guardado' : data.canStart ? 'Para empezar' : 'Sólo consulta';
  // Los avisos y pasos previos del intento: van arriba del cuestionario o dentro de «Tu entrega».
  const sesion = <>
      {entregado && onViewResult ? <Boton onClick={() => onViewResult(attempt.id)}>Consultar devolución</Boton> : null}
      {error ? aviso(<>{error} No se confirmaron cambios. Volvé a consultar el estado antes de continuar.</>, 'error') : null}
      {controlWarning && attempt?.status === 'DRAFT' ? aviso('Recuperamos tus respuestas guardadas. Los cambios sin guardar de otra pestaña no se transfieren.') : null}
      {!data.expected ? <EstadoVista estado="consulta">Sólo consulta: esta actividad no forma parte de tus entregas esperadas. Tu docente puede habilitarte la primera entrega con un plazo propio.</EstadoVista> : null}
      {data.archived ? <EstadoVista estado="archivada">Aula archivada: solo consulta.</EstadoVista> : !data.reception.open
        ? <EstadoVista estado="cerrado">La recepción ya cerró. Podés consultar el estado confirmado; haber empezado antes no reserva una entrega a tiempo.</EstadoVista> : null}
      {attempt ? <><p className="fmr-solo-lector">Intento {attempt.number} · {entregado ? 'Entregado · solo consulta' : 'Borrador · todavía sin entregar'}</p>
        {attempt.status === 'DRAFT' && !ownsEditor && data.canTransfer && !confirm ? <div className="fmr-res-retomar"><p>Tu borrador guardado está listo. Para seguir trabajando, activá la edición en esta pestaña.</p>
          <Boton variante="primario" disabled={busy} onClick={() => setConfirm(true)}>Continuar en esta pestaña</Boton></div> : null}
      </> : data.canStart ? <p className="fmr-ayuda">{trabajo ? 'Abrir las instrucciones inicia tu primer intento.' : 'Leer no inicia un intento. Tocá Comenzar cuando quieras iniciarlo.'}</p> : null}
      {confirm && attempt ? <section className="fmr-res-transferir" aria-label="Confirmar transferencia de edición">
        <h4>Seguí con tus respuestas guardadas</h4><p>La otra pestaña o el otro dispositivo dejan de poder guardar y entregar. Recuperás el último borrador guardado; lo que no se guardó en la otra sesión no se transfiere.</p>
        <div className="fmr-res-acciones"><Boton variante="primario" disabled={busy} onClick={() => void run(async () => {
            if (!api.attempt) throw new Error('El flujo de intentos no está disponible.');
            accept(await api.attempt<AttemptSessionData>(`/${room.id}/attempts/${attempt.id}/transfer`, { revision: attempt.revision }));
            setControlWarning(false);
            setConfirm(false);
          })}>Confirmar transferencia</Boton>
          <Boton disabled={busy} onClick={() => setConfirm(false)}>Cancelar transferencia</Boton></div>
      </section> : null}
      {data.canStart ? <Boton variante="primario" tamano="gr" disabled={busy} onClick={() => void run(async () => {
        if (!api.attempt) throw new Error('El flujo de intentos no está disponible.');
        accept(await api.attempt<AttemptSessionData>(`${path}/start`, {})); await onChanged();
      })}>{trabajo ? 'Abrir instrucciones e iniciar intento' : 'Comenzar'}<FoxmindIcon name="arrow-right"/></Boton> : null}
      {!attempt && error ? <Boton disabled={busy} onClick={() => void run(refresh)}>Actualizar estado confirmado</Boton> : null}
  </>;
  // Resolver una actividad ocupa el lugar del aula: el trabajo práctico con su entrega al lado; el cuestionario, angosto y al centro.
  return <section className="fmr-h-b-activity-screen fmr-resolver" data-angosta={trabajo ? undefined : ''}
    data-resolviendo={!trabajo && attempt?.status === 'DRAFT' && ownsEditor ? '' : undefined} aria-label={activity.title ?? 'Actividad'} data-focused>
    {cabeceraActividad({ tipo: activity.type, titulo: activity.title ?? 'Actividad', estado, tono: entregado ? 'ok' : estado === 'Sólo consulta' ? undefined : 'aviso',
      cierra: data.reception.deadlineAt, zone: activity.zone, unidad: unidadesActividad(room, activity), onVolver: requestClose, herramientas: tools })}
    {trabajo ? <div className="fmr-act-dos" data-lado="ancho">
      <div className="fmr-act-col">{guide}<ActivityMaterials api={api} activity={activity} /></div>
      <aside className="fmr-act-lado"><section className={entregado ? 'fmr-h-attempt fmr-act-entrega' : 'fmr-h-attempt fmr-act-tarjeta fmr-act-entrega'} aria-label="Sesión de actividad">
        {entregado ? null : <><header><h3>Tu entrega</h3><span className="fmr-act-etq" data-tono="aviso"><i />Sin entregar</span></header>
          <p className="fmr-act-linea" title={activity.zone}><FoxmindIcon name="clock"/>{cierre(data.reception.deadlineAt, activity.zone)}</p>
          {data.reception.deadlineAt ? <p className="fmr-ayuda">{despuesDelCierre(data.reception.deadlineAt, activity.allowLate)}</p> : null}</>}
        {sesion}
        <PracticalAttempt key={`${attempt?.id}:${attempt?.epoch}`} operations={attemptOperations.practical} attachments={attemptOperations.attachments} data={data} editor={activeEditor} refresh={refresh} exitRef={exitRef} onClose={onClose} />
      </section></aside>
    </div> : <section className="fmr-h-attempt fmr-res-trabajo" aria-label={activity.type === 'EVALUATION' ? 'Evaluación · sesión reducida' : 'Sesión de actividad'}>
      {!attempt ? guide : null}
      {sesion}
      {!attempt ? activity.questions.map((question, index) => <article key={question.id ?? index} className="fmr-res-pregunta-previa">
        <h4>Pregunta {index + 1} · {String(question.points).replace('.', ',')} {Number(question.points) === 1 ? 'punto' : 'puntos'}</h4><p className="fmr-multilinea">{readableLine(question.prompt)}</p>
        <ul>{question.options.map(option => <li key={option.id ?? option.text}>{readableLine(option.text)}</li>)}</ul>
      </article>)
        : <QuestionnaireAttempt key={`${attempt.id}:${attempt.epoch}:${ownsEditor ? 'edit' : 'view'}`} operations={attemptOperations.questionnaire} reading={readingOperations}
          data={data} editor={ownsEditor ? editor : null} refresh={refresh} exitRef={exitRef} onClose={onClose} />}
    </section>}
    {tool ? <Dialogo titulo={tool === 'guide' ? 'Consigna y criterios' : 'Materiales de la actividad'} onClose={() => setTool(null)}
      pie={<Boton variante="primario" onClick={() => setTool(null)}>Listo</Boton>}>
      <div className="fmr-res-consulta">{tool === 'guide' ? guide : <ActivityMaterials api={api} activity={activity}/>}</div>
    </Dialogo> : null}
    {leaving ? <Dialogo titulo="Volver a Actividades" onClose={() => { if (!busy) setLeaving(false); }} pie={<>
      <Boton variante="plano" disabled={busy} onClick={() => setLeaving(false)}>Seguir trabajando</Boton>
      <Boton disabled={busy} onClick={onClose}>Descartar cambios</Boton>
      {exitRef.current?.save ? <Boton variante="primario" disabled={busy} onClick={() => void run(async () => {
        await exitRef.current?.save?.(); onClose();
      })}>Guardar borrador y salir</Boton> : null}
    </>}>
      <p>Hay cambios sin guardar. Podés seguir trabajando o salir con el último borrador guardado.</p>
      {error ? aviso(error, 'error') : null}
    </Dialogo> : null}
  </section>;
}
