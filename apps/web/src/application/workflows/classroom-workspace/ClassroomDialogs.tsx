import { useMemo, type Dispatch, type SetStateAction } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { StudentRecord } from '../../../features/grading/index.ts';
import { createGradingProgressApi, createStudentSummaryApi } from '../../../features/grading/api.ts';
import { InvitationBatchDialog } from '../../../features/classrooms/index.ts';
import type { Summary } from '../../../../../../src/core/contracts/grading.ts';
type Confirmation = { title: string; text: string; run: () => Promise<void>; scope?: string; confirmLabel?: string } | null;
type Props = {
  api: ClassroomClient; id: string; tab: string; inviting: boolean; setInviting: Dispatch<SetStateAction<boolean>>;
  onInvitationsChanged: () => Promise<void>; actionStates: Record<string, { busy: boolean; error: string }>;
  confirm: Confirmation; setConfirm: Dispatch<SetStateAction<Confirmation>>; isCurrentRoom: () => boolean;
  summary: (Summary & { studentId: string }) | null; setSummary: Dispatch<SetStateAction<(Summary & { studentId: string }) | null>>;
  action: (task: () => Promise<void>, section?: string) => Promise<void>;
  onOpenActivity?: (activityId: string, attemptId?: string) => void;
  onRemoveStudent?: () => void;
};
export function ClassroomDialogs({ api, id, tab, inviting, setInviting, onInvitationsChanged,
  actionStates, confirm, setConfirm, isCurrentRoom, summary, setSummary, action, onOpenActivity, onRemoveStudent }: Props) {
  const progressOperations = useMemo(() => createGradingProgressApi(api, id), [api, id]);
  const summaryOperations = useMemo(() => createStudentSummaryApi(api, id, summary?.studentId ?? ''), [api, id, summary?.studentId]);
  return <>
      {inviting ? <InvitationBatchDialog key={id} api={api} classroomId={id} onClose={() => setInviting(false)} onChanged={onInvitationsChanged} /> : null}
      {confirm ? (() => {
        const estado = actionStates[confirm.scope ?? tab];
        return <Dialogo titulo={confirm.title} onClose={() => { if (!estado?.busy) setConfirm(null); }} pie={<>
          <button type="button" className={claseBoton({ variante: 'plano' })} disabled={estado?.busy} onClick={() => setConfirm(null)}>Cancelar</button>
          <button type="button" className={claseBoton({ variante: 'primario' })} disabled={estado?.busy} onClick={() => void action(async () => {
            await confirm.run();
            if (isCurrentRoom()) setConfirm(previous => previous === confirm ? null : previous);
          }, confirm.scope)}>{estado?.busy ? 'Procesando…' : confirm.confirmLabel ?? 'Confirmar'}</button>
        </>}>
          <p>{confirm.text}</p>
          {estado?.error ? <p className="fmr-aula-aviso" data-tipo="error" role="alert">{estado.error}</p> : null}
        </Dialogo>;
      })() : null}
      {summary ? <StudentRecord key={summary.studentId} progressOperations={progressOperations} summaryOperations={summaryOperations} classroomId={id} summary={summary}
        onBack={()=>setSummary(null)} onOpenActivity={onOpenActivity} onRemove={onRemoveStudent}/> : null}
  </>;
}
