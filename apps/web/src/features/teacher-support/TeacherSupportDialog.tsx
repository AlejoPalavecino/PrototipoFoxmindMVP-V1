'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TeacherSupportEvidence, TeacherSupportRecord } from '../../../../../src/core/contracts/teacher-support.ts';
import { Notice } from '../../../../shared-ui/feedback.tsx';
import { Dialogo, GraficoNotas, TiraEntregas, claseBoton, iniciales } from '../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../shared-ui/FoxmindIcon.tsx';
import { supportAccessEnded, type SupportStudent, type TeacherSupportReader, type TeacherWritingReader } from './model.ts';
import { formatSupportDate, priorityTone, supportReason, SupportPriority } from './SupportPriority.tsx';
import { SharedStudyBlock, SharedStudySignalNote } from './SharedStudyBlock.tsx';
import styles from './teacher-support.module.css';
import { TeacherWritingPanel } from './TeacherWritingPanel.tsx';

/**
 * La ficha del estudiante. En Inicio es un diálogo; dentro del aula (`presentation="page"`, parte 5f.3) es una página con su
 * propia dirección: volver a Estudiantes queda arriba, en el aula, y la ficha no repite «Cerrar ficha». Por dentro sigue la
 * maqueta (corte 8 de la revisión de fidelidad): indicadores, notas publicadas, tira de entregas y, al final, «Lectura de Foxy»
 * como sección propia (`analysis`), que sólo pide una lectura cuando el docente aprieta «Pedir lectura» (AU-10).
 */
export function TeacherSupportDialog({ client,student,onClose,onRevoked,onRemove,progress,analysis,presentation='dialog' }: {
  client: TeacherSupportReader; student: SupportStudent; onClose: () => void; onRevoked: () => void;
  onRemove?: () => void; progress?: ReactNode; analysis?: ReactNode; presentation?: 'dialog'|'page';
}) {
  const {classroomId,studentId,firstName,lastName} = student;
  const name = `${firstName} ${lastName}`;
  const [record,setRecord] = useState<TeacherSupportRecord|null>(null);
  const [source,setSource] = useState<string|null>(null);
  const [reading,setReading] = useState<TeacherSupportEvidence|null>(null);
  const [panel,setPanel] = useState<'progress'|'writing'|null>(null);
  const [failure,setFailure] = useState<'load'|'access'|null>(null);
  const [recordRetry,setRecordRetry] = useState(0);
  const [evidenceRetry,setEvidenceRetry] = useState(0);
  const writingClient = client.writing && client.requestWriting && client.writingEvidence ? client as TeacherSupportReader & TeacherWritingReader : null;
  const onRevokedRef = useRef(onRevoked);
  onRevokedRef.current = onRevoked;
  const returnTo = useRef<string|null>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let request: AbortController;
    let mounted = true;
    let refreshQueued = false;
    let loaded = false;
    function read(refresh = false) {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const keepRecord = refresh && loaded;
      if (keepRecord) setRecord(previous => previous && {...previous, sharedStrategies:[]});
      else { setRecord(null); setFailure(null); }
      void client.record(classroomId,studentId,controller.signal).then(value => {
        if (!controller.signal.aborted) {
          loaded = true;
          setRecord(value);
        }
      }).catch(error => {
        if (controller.signal.aborted) return;
        if (supportAccessEnded(error)) {
          loaded = false;
          setRecord(null);
          setReading(null);
          setFailure('access');
          onRevokedRef.current();
        } else if (!keepRecord) setFailure('load');
      });
    }
    function resume() {
      if (refreshQueued || (typeof document!=='undefined' && document.visibilityState==='hidden')) return;
      refreshQueued = true;
      queueMicrotask(() => {
        refreshQueued = false;
        if (mounted) read(true);
      });
    }
    read();
    if (typeof window!=='undefined') window.addEventListener('focus',resume);
    if (typeof document!=='undefined') document.addEventListener('visibilitychange',resume);
    return () => {
      mounted = false;
      request?.abort();
      if (typeof window!=='undefined') window.removeEventListener('focus',resume);
      if (typeof document!=='undefined') document.removeEventListener('visibilitychange',resume);
    };
  }, [client,classroomId,studentId,recordRetry]);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    setFailure(null);
    setReading(null);
    const read = panel === 'writing' && client.writingEvidence ? client.writingEvidence : client.evidence;
    void read(classroomId,studentId,source,controller.signal).then(value => {
      if (!controller.signal.aborted) setReading(value);
    }).catch(error => {
      if (controller.signal.aborted) return;
      const denied = supportAccessEnded(error);
      setFailure(denied ? 'access' : 'load');
      if (denied) {
        setRecord(null);
        onRevokedRef.current();
      }
    });
    return () => controller.abort();
  }, [client,classroomId,studentId,source,panel,evidenceRetry]);

  useEffect(() => {
    if (source || panel || returnTo.current) {
      const dialog = content.current?.closest('dialog, [data-support-page]');
      const title = dialog?.querySelector<HTMLHeadingElement>('h2');
      if (title) { title.tabIndex = -1; title.focus(); }
    }
  }, [source,panel]);

  useEffect(() => {
    if (!source && !panel && record && returnTo.current) {
      const target = [...(content.current?.querySelectorAll<HTMLButtonElement>('button[data-support-return]') ?? [])]
        .find(button => button.dataset.supportReturn === returnTo.current);
      if (target) { target.focus(); returnTo.current = null; }
    }
  }, [source,panel,record]);

  function openEvidence(attemptId: string, focusKey = attemptId) {
    setReading(null);
    setFailure(null);
    setSource(attemptId);
    returnTo.current = focusKey;
  }
  function back() {
    setSource(null);
    setReading(null);
    setFailure(null);
    if (source && panel === 'writing') return;
    if (panel === 'writing') returnTo.current = 'writing';
    setPanel(null);
    setRecord(null);
    setRecordRetry(value => value + 1);
  }

  const detached = !!source || !!panel;
  const title = failure === 'access' ? 'Ficha no disponible' : source ? reading?.title ?? 'Leer entrega'
    : panel === 'progress' ? `El recorrido de ${name}` : panel === 'writing' ? 'Análisis de escritura' : name;
  const body = <div ref={content} className={`${styles.detail} fmr-fic`}>
      {failure === 'access' ? <Notice error>La ficha o la entrega ya no está disponible para tu cuenta.</Notice>
        : failure === 'load' ? <Notice error>No pudimos cargar {source ? 'la entrega' : 'la ficha'}. <button type="button" className={claseBoton({ tamano: 'ch' })}
          onClick={() => (source ? setEvidenceRetry : setRecordRetry)(value => value + 1)}>Reintentar</button></Notice>
        : source ? reading ? <SupportEvidence evidence={reading} name={name} initialsLabel={iniciales(firstName, lastName)} classroom={record?.classroomName} />
          : <p role="status">Cargando la entrega…</p>
        : panel ? panel === 'progress' ? progress : null
        : record ? <SupportRecordContent record={record} onEvidence={openEvidence} division={student.division} email={student.email}/> : <p role="status">Cargando la ficha…</p>}
      {record && !detached && analysis && failure !== 'access' ? <div className="fmr-fic-lectura">{analysis}</div> : null}
      {record && panel==='writing' && writingClient && failure!=='access' ? <div hidden={!!source}>
        <TeacherWritingPanel client={writingClient} student={student} onEvidence={openEvidence} focusKey={source?undefined:returnTo.current??undefined} active={!source} onRevoked={() => {
          setRecord(null);
          setFailure('access');
          onRevokedRef.current();
        }}/>
      </div> : null}
      <footer className={`${styles.dialogActions} fmr-fic-pie`}>
        {detached && failure !== 'access' ? <button type="button" className={claseBoton({ variante: 'primario' })} onClick={back}>
          {source && panel==='writing' ? 'Volver al análisis' : 'Volver a la ficha'}</button> : null}
        {!detached && record && progress ? <button type="button" className={claseBoton({ variante: 'primario' })} data-support-return="progress"
          onClick={() => { returnTo.current='progress'; setPanel('progress'); }}>Ver progreso individual</button> : null}
        {!detached && record && writingClient ? <button type="button" className={claseBoton({})} data-support-return="writing"
          onClick={() => setPanel('writing')}>Análisis de escritura</button> : null}
        {!detached && record && onRemove ? <button type="button" className={`${claseBoton({ variante: 'plano' })} ${styles.remove}`} onClick={onRemove}>Dar de baja del aula</button> : null}
        {presentation === 'dialog' ? <button type="button" className={claseBoton({ variante: 'plano' })} onClick={onClose}>Cerrar ficha</button> : null}
      </footer>
    </div>;
  if (presentation === 'page') return <section data-support-page className={`${styles.page} fmr-fic-pagina`} aria-labelledby="ficha-estudiante-titulo">
    <h2 id="ficha-estudiante-titulo">{title}</h2>{body}
  </section>;
  return <Dialogo titulo={title} ancho onClose={onClose}><div className={`${styles.dialog} fmr-ficha`}>{body}</div></Dialogo>;
}

const formatGrade = (grade: string) => Number(grade).toLocaleString('es-AR', {maximumFractionDigits: 2});
function SupportRecordContent({ record,onEvidence,division,email }: { record:TeacherSupportRecord; onEvidence:(id:string)=>void; division?:string; email?:string }) {
  const {completion,performance,grades,observations,pending,priority} = record;
  const accentText = performance.average === null ? 'Sin notas' : formatGrade(performance.average);
  const next = observations.find(observation => observation.nextStep)?.nextStep;
  return <>
    <div className="fmr-fic-aula">{record.classroomName}{division ? ` · ${division}` : null}{email ? <small>{email}</small> : null}</div>
    <section className={`${styles.signal} ${priorityTone(priority)} fmr-fic-senal`}>
      <SupportPriority value={priority}/>
      <p>{supportReason(record)}</p>
      {pending.length > 1 ? <ul>{pending.slice(1).map(item => <li key={item.activityId}>{item.title}</li>)}</ul> : null}
      <SharedStudySignalNote record={record}/>
    </section>
    <div className="fmr-fic-kpis">
      <section><span>Promedio publicado</span><b>{accentText}</b>
        <small>{performance.graded === 1 ? '1 actividad con nota' : `${performance.graded} actividades con nota`}</small>
        {grades.length === 1 ? <small>{grades[0].title}</small> : null}
      </section>
      <section><span>Entregas al cierre</span><b>{completion.expected ? `${completion.delivered} de ${completion.expected}` : 'Sin plazos'}</b>
        <small>Al {formatSupportDate(record.evaluatedAt,record.timeZone)}</small>
      </section>
    </div>
    {grades.length > 1 ? <section className="fmr-fic-bloque" aria-label="Notas por actividad">
      <header><h3>Notas publicadas</h3><small>Escala de 0 a 10</small></header>
      <GraficoNotas leyenda titulo="Notas por actividad" puntos={grades.map(grade => ({ rotulo: grade.title, nota: Number(grade.grade) }))}/>
    </section> : null}
    {completion.expected ? <section className="fmr-fic-bloque">
      <header><h3>Entregas</h3><small>Obligatorias con plazo cumplido</small></header>
      <TiraEntregas hechas={completion.delivered} total={completion.expected} rotulos
        etiqueta={`${completion.delivered} de ${completion.expected} entregas obligatorias con plazo cumplido`}/>
    </section> : null}
    {!observations.length ? <div className="fmr-fic-dos"><PointList title="Puntos fuertes" items={[]}/><PointList title="Aspectos a reforzar" items={[]} reforzar/></div> : null}
    {observations.map(observation => <section key={observation.attemptId} className="fmr-fic-obs">
      <header>
        <div><small>Observaciones sobre la entrega</small><h3>{observation.title}</h3></div>
        <button type="button" className={claseBoton({ tamano: 'ch' })} data-support-return={observation.attemptId} onClick={() => onEvidence(observation.attemptId)}>
          Leer entrega <FoxmindIcon name="chevron-right"/></button>
      </header>
      <div className="fmr-fic-dos"><PointList title="Puntos fuertes" items={observation.strengths}/><PointList title="Aspectos a reforzar" items={observation.improvements} reforzar/></div>
      {observation.feedback ? <p className="fmr-fic-devolucion"><strong>Devolución publicada</strong>{observation.feedback}</p> : null}
    </section>)}
    {record.sharedStrategies?.length ? <section className="fmr-fic-pozo">
      <h3>Estrategia compartida por el estudiante</h3>
      {record.sharedStrategies.map(strategy => <blockquote key={strategy.id}>{strategy.text}</blockquote>)}
    </section> : null}
    <SharedStudyBlock record={record}/>
    {next || pending.length ? <aside className="fmr-fic-sugerencia"><h3><FoxmindIcon name="chat"/> Qué podés probar</h3>
      <p>{next ?? `Preguntale cómo viene con «${pending[0].title}» y acuerden un primer paso para completarla.`}</p>
    </aside> : null}
  </>;
}

function PointList({ title,items,reforzar=false }: {title:string; items:string[]; reforzar?:boolean}) {
  return <section><h3>{title}</h3>{items.length
    ? <ul className="fmr-fic-puntos" data-reforzar={reforzar ? '' : undefined}>{items.map((item,index)=><li key={index}>{item}</li>)}</ul>
    : <p className="fmr-fic-tenue">Todavía falta evidencia.</p>}</section>;
}

function SupportEvidence({ evidence,name,initialsLabel,classroom }: {evidence:TeacherSupportEvidence; name:string; initialsLabel:string; classroom?:string}) {
  return <article className={styles.reader}>
    <header><span className={styles.avatar} aria-hidden="true">{initialsLabel}</span>
      <div><strong>{name}</strong><small>{classroom ? `${classroom} · ` : ''}Entrega del {formatSupportDate(evidence.submittedAt,evidence.timeZone)}</small></div>
      {evidence.grade !== null ? <p className={styles.result}>Nota publicada <b>{formatGrade(evidence.grade)} / 10</b></p> : null}
    </header>
    {evidence.instructions ? <section><h3>Consigna</h3><p>{evidence.instructions}</p></section> : null}
    <section className={styles.answer}><h3>Texto entregado</h3>
      {evidence.texts.length ? evidence.texts.map(({prompt,text},index) => <div key={index}>
        {prompt ? <h4>{prompt}</h4> : null}<blockquote>{text}</blockquote>
      </div>) : <p>Esta entrega no tiene respuestas escritas para mostrar acá.</p>}
    </section>
    {evidence.feedback ? <section><h3>Devolución publicada</h3><p>{evidence.feedback}</p></section> : null}
  </article>;
}
