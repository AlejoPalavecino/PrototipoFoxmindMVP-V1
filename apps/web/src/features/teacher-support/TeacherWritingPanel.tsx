'use client';
import { useEffect, useRef, useState } from 'react';
import type { TeacherWritingAnalysis, TeacherWritingFinding } from '../../../../../src/core/contracts/teacher-writing.ts';
import { Boton, FoxyTrabajando, Nota } from '../../../../shared-ui/rediseno/index.ts';
import { supportAccessEnded, type TeacherWritingReader } from './model.ts';
import { aiBudgetMessage } from '../../../../../src/core/contracts/ai-budget-copy.ts';

const states: Record<TeacherWritingAnalysis['state'],string> = {
  DISABLED:'El análisis de escritura no está disponible por el momento.',
  INSUFFICIENT:'Todavía no hay producción escrita suficiente para analizar.',
  AVAILABLE:'Podés pedir un análisis de las entregas escritas de esta aula.',
  RUNNING:'Foxy está analizando las entregas escritas…',
  READY:'Análisis disponible.',
  STALE:'Cambió la evidencia. Generá un análisis actualizado para ver los hallazgos.',
  FAILED:'No pudimos completar el análisis. Podés volver a intentarlo.',
};

export function TeacherWritingPanel({client,student,onEvidence,onRevoked,active=true,focusKey}: {
  client:TeacherWritingReader; student:{classroomId:string;studentId:string}; onEvidence:(attemptId:string,focusKey:string)=>void;
  onRevoked:()=>void; active?:boolean; focusKey?:string;
}) {
  const {classroomId, studentId} = student;
  const [result,setResult] = useState<TeacherWritingAnalysis|null>(null);
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [reload,setReload] = useState(0);
  const operation = useRef<AbortController|null>(null);
  const content = useRef<HTMLElement|null>(null);
  const revoked = useRef(onRevoked);
  revoked.current = onRevoked;
  const analizando = result?.state === 'RUNNING';
  const canGenerate = result && ['AVAILABLE','STALE','FAILED'].includes(result.state);

  function readFailure(error:unknown) {
    setResult(null);
    setFailed(true);
    if (supportAccessEnded(error)) revoked.current();
  }

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    operation.current = controller;
    setLoading(true);
    setFailed(false);
    void client.writing(classroomId,studentId,controller.signal).then(response => {
      if (!controller.signal.aborted) setResult(response);
    }).catch(error => {
      if (!controller.signal.aborted) readFailure(error);
    }).finally(() => {
      if (!controller.signal.aborted) { operation.current=null; setLoading(false); }
    });
    return () => { operation.current?.abort(); operation.current=null; };
  },[client,classroomId,studentId,reload,active]);

  useEffect(() => {
    if (!active || loading || result?.state !== 'RUNNING') return;
    const timer = setTimeout(() => setReload(value => value + 1),1800);
    return () => clearTimeout(timer);
  },[active,loading,result]);

  useEffect(() => {
    if (!active || loading || !focusKey) return;
    const buttons = content.current?.querySelectorAll<HTMLButtonElement>('button[data-support-return]');
    [...(buttons ?? [])].find(button=>button.dataset.supportReturn===focusKey)?.focus();
  },[active,loading,focusKey,result]);

  async function requestWriting() {
    if (operation.current || !canGenerate) return;
    const controller = new AbortController();
    operation.current = controller;
    setResult(null);
    setFailed(false);
    setLoading(true);
    try {
      const response = await client.requestWriting(classroomId,studentId,controller.signal);
      if (!controller.signal.aborted) setResult(response);
    } catch(error) {
      if (!controller.signal.aborted) readFailure(error);
    } finally {
      if (!controller.signal.aborted) { operation.current=null; setLoading(false); }
    }
  }

  return <section ref={content} className="fmr-fic-escritura" aria-busy={loading || analizando}>
    <p>Analizá la escritura de las entregas de esta aula. Generar un informe usa tu cuota de IA. Cada observación incluye entregas que podés leer.</p>
    {analizando ? <FoxyTrabajando compacta titulo="Foxy está leyendo sus entregas" detalle="Busca puntos fuertes y aspectos a reforzar." />
      : loading ? <p className="fmr-fic-tenue" role="status">Consultando análisis…</p> : null}
    {failed ? <Nota tono="error">No pudimos consultar el análisis.{' '}<Boton tamano="ch" onClick={() => setReload(value=>value+1)}>Reintentar</Boton></Nota> : null}
    {!loading && result && !analizando ? <Nota tono={result.state==='FAILED' ? 'error' : result.state==='STALE' ? 'aviso' : 'neutro'}>
      {aiBudgetMessage(result.error) ?? states[result.state]}
    </Nota> : null}
    {!loading && result?.state==='READY' && result.report ? <>
      <WritingFindings title="Puntos fuertes" items={result.report.strengths} onEvidence={onEvidence}/>
      <WritingFindings title="Aspectos a reforzar" items={result.report.improvements} onEvidence={onEvidence}/>
      {result.report.nextStep ? <WritingFindings title="Próximo paso" items={[result.report.nextStep]} onEvidence={onEvidence}/> : null}
    </> : null}
    {!loading && canGenerate ? <Boton variante="primario" onClick={() => void requestWriting()}>Generar análisis</Boton> : null}
  </section>;
}

function WritingFindings({title,items,onEvidence}: {title:string;items:TeacherWritingFinding[];onEvidence:(id:string,focusKey:string)=>void}) {
  if (!items.length) return null;
  return <section className="fmr-fic-pozo fmr-fic-hallazgos">
    <h3>{title}</h3>
    <ul>{items.map((item,index)=><li key={index}>
      <p>{item.text}</p>
      <div>{item.sources.map(source=>{
        const focusKey = `${title}:${index}:${source.attemptId}`;
        return <Boton key={source.attemptId} tamano="ch"
          aria-label={'Leer entrega · '+source.title} data-support-return={focusKey}
          onClick={()=>onEvidence(source.attemptId,focusKey)}>Leer entrega · {source.title}</Boton>;
      })}</div>
    </li>)}</ul>
  </section>;
}
