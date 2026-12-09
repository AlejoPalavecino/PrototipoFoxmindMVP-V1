import { useState } from 'react';
import type { GradingProgressOperations, StudentSummaryOperations } from '../model/grading-operations.ts';
import type { Summary } from '../../../../../../src/core/contracts/grading.ts';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { initials } from '../../../../../shared-ui/academic-cover.tsx';
import { Progress } from './Progress.tsx';
import { StudentAiSummary } from './StudentAiSummary.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';

export function StudentRecord({ progressOperations, summaryOperations, classroomId, summary, onBack, onOpenActivity, onRemove }: {
  progressOperations: GradingProgressOperations; summaryOperations: StudentSummaryOperations; classroomId: string; summary: Summary & { studentId: string; email?: string; division?: string; progress?: boolean };
  onBack: () => void; onOpenActivity?: (activityId: string, attemptId?: string) => void; onRemove?: () => void;
}) {
  const [progress, setProgress] = useState(Boolean(summary.progress)), [analysis,setAnalysis] = useState(false);
  const name=`${summary.firstName} ${summary.lastName}`;
  const submitted = new Set(summary.attempts.map(item=>item.activityId ?? item.title)).size;
  const published = summary.attempts.filter(item=>item.published && item.grade!==null).length;
  const closeProgress = () => summary.progress ? onBack() : setProgress(false);
  const plano = claseBoton({ variante: 'plano', tamano: 'ch' });
  return <section className="brujula-student-record fmr-prog-reg">
    {!progress ? <button type="button" className={plano} onClick={onBack}><FoxmindIcon name="arrow-left"/>Volver a Estudiantes</button> : null}
    {progress ? <Dialogo titulo={`El recorrido de ${name}`} onClose={closeProgress}
      pie={<button type="button" className={claseBoton({ variante: 'plano' })} onClick={closeProgress}>{summary.progress ? 'Volver al progreso' : 'Volver a la ficha'}</button>}>
      <Progress operations={progressOperations} classroomId={classroomId} studentId={summary.studentId} onReview={onOpenActivity} onOpenActivity={activityId=>{
        const latest=summary.attempts.filter(item=>item.activityId===activityId).sort((a,b)=>b.number-a.number)[0];
        onOpenActivity?.(activityId,latest?.id);
      }}/></Dialogo> : <>
      <section className="fmr-act-tarjeta fmr-prog-reg-tarjeta"><span className="fmr-cor-iniciales" aria-hidden="true">{initials(summary.firstName,summary.lastName)}</span>
        <small>Estudiante{summary.division ? ` · ${summary.division}` : ''}</small><h2>{name}</h2>{summary.email ? <p>{summary.email}</p> : null}
        <dl className="fmr-prog-reg-datos"><div><dt>Actividades entregadas</dt><dd>{submitted}</dd></div><div><dt>Resultados publicados</dt><dd>{published}</dd></div></dl>
        <div className="fmr-res-acciones"><button type="button" className={claseBoton({ variante: 'primario', tamano: 'ch' })} onClick={()=>setProgress(true)}><FoxmindIcon name="progress"/>Ver progreso individual</button>
          <button type="button" className={plano} onClick={()=>setAnalysis(true)}><FoxmindIcon name="spark"/>Análisis con IA</button></div>
      </section>{onRemove ? <button type="button" className={plano} onClick={onRemove}>Dar de baja del aula</button> : null}
    </>}
    {analysis ? <Dialogo titulo="Análisis individual" onClose={()=>setAnalysis(false)}
      pie={<button type="button" className={claseBoton({ variante: 'plano' })} onClick={()=>{setAnalysis(false);setProgress(true);}}>Ver progreso</button>}>
      <StudentAiSummary operations={summaryOperations} classroomId={classroomId} studentId={summary.studentId}/></Dialogo> : null}
  </section>;
}
