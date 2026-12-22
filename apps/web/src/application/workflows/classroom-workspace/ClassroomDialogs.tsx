import { useMemo, type Dispatch, type SetStateAction } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import { Boton, Dialogo, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { StudentRecord } from '../../../features/grading/index.ts';
import { createGradingProgressApi, createStudentSummaryApi } from '../../../features/grading/api.ts';
import { InvitationBatchDialog, type ConfirmacionAula } from '../../../features/classrooms/index.ts';
import type { Summary } from '../../../../../../src/core/contracts/grading.ts';
type Props = {
  api: ClassroomClient; id: string; aula: string; codigo: string | null; tab: string; inviting: boolean; setInviting: Dispatch<SetStateAction<boolean>>;
  onInvitationsChanged: () => Promise<void>; actionStates: Record<string, { busy: boolean; error: string }>;
  confirm: ConfirmacionAula; setConfirm: Dispatch<SetStateAction<ConfirmacionAula>>; isCurrentRoom: () => boolean;
  summary: (Summary & { studentId: string }) | null; setSummary: Dispatch<SetStateAction<(Summary & { studentId: string }) | null>>;
  action: (task: () => Promise<void>, section?: string) => Promise<void>;
  onOpenActivity?: (activityId: string, attemptId?: string) => void;
  onRemoveStudent?: () => void;
};
export function ClassroomDialogs({ api, id, aula, codigo, tab, inviting, setInviting, onInvitationsChanged,
  actionStates, confirm, setConfirm, isCurrentRoom, summary, setSummary, action, onOpenActivity, onRemoveStudent }: Props) {
  const progressOperations = useMemo(() => createGradingProgressApi(api, id), [api, id]);
  const summaryOperations = useMemo(() => createStudentSummaryApi(api, id, summary?.studentId ?? ''), [api, id, summary?.studentId]);
  return <>
      {inviting ? <InvitationBatchDialog key={id} api={api} classroomId={id} aula={aula} codigo={codigo} onClose={() => setInviting(false)} onChanged={onInvitationsChanged} /> : null}
      {confirm ? (() => {
        const estado = actionStates[confirm.scope ?? tab];
        return <Dialogo alerta={confirm.foxy ?? 'pensando'} titulo={confirm.title} onClose={() => { if (!estado?.busy) setConfirm(null); }} pie={<>
          <Boton disabled={estado?.busy} onClick={() => setConfirm(null)}>Cancelar</Boton>
          <Boton variante="primario" disabled={estado?.busy} onClick={() => void action(async () => {
            await confirm.run();
            if (isCurrentRoom()) setConfirm(previous => previous === confirm ? null : previous);
          }, confirm.scope)}>{estado?.busy ? 'Procesando…' : confirm.confirmLabel ?? 'Confirmar'}</Boton>
        </>}>
          <p>{confirm.text}</p>
          {estado?.error ? <Nota tono="error">{estado.error}</Nota> : null}
        </Dialogo>;
      })() : null}
      {summary ? <StudentRecord key={summary.studentId} progressOperations={progressOperations} summaryOperations={summaryOperations} classroomId={id} summary={summary}
        onBack={()=>setSummary(null)} onOpenActivity={onOpenActivity} onRemove={onRemoveStudent}/> : null}
  </>;
}
