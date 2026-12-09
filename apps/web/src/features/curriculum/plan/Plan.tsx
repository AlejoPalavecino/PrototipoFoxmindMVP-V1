'use client';
import styles from './plan.module.css';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Notice } from '../../../../../shared-ui/feedback.tsx';
import { PlanWorkspace, type ResourcePresentation } from './PlanWorkspace.tsx';
import { usePlanProgress } from './use-plan-progress.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';

export function Plan({ api, room, reload, onOpenActivity, onOpenMaterial, selectedTopicId, onSelectTopic, onCreateActivity, onAddMaterial, canPreviewMaterial, activityTypeLabels }: ResourcePresentation & { api: ClassroomClient; room: Detail; reload: () => Promise<void>; onOpenActivity?: (id: string) => void; onOpenMaterial?: (id:string)=>void;
  selectedTopicId?: string; onSelectTopic?: (id: string) => void; onCreateActivity?: (context: ClassroomCreationContext) => void; onAddMaterial?: (context: ClassroomCreationContext) => void }) {
  const { busy, error, notice, undo, reloadNeeded, writable, setTopicState, undoChange, retryReload } = usePlanProgress(api, room, reload);
  return <section className={`folder-plan ${styles.plan}`} aria-label="Plan de estudio">
    <header className="p5-section-head cl-section"><div><h2>Plan de estudio</h2><p>Elegí un tema para consultar sus materiales y actividades.</p></div>
      <span className={`parity-plan-summary ${styles.summary}`}><FoxmindIcon name="check"/>{room.units.flatMap(unit => unit.topics).filter(topic => topic.status === 'TAUGHT').length} de {room.units.flatMap(unit => unit.topics).length} temas dados</span></header>
    {room.role === 'student' && room.units.some(unit => unit.topics.length > 0) && (
      <a className={styles.studyEntry} href={`/carpetas-de-estudio?crear=1&aula=${encodeURIComponent(room.id)}`}>
        <FoxmindIcon name="book"/> Crear carpeta de estudio
      </a>
    )}
    {error && <Notice error>{error}{reloadNeeded ? <button type="button" disabled={busy} onClick={() => void retryReload()}>Actualizar Plan</button> : null}</Notice>}
    {busy ? <p role="status">Guardando avance…</p> : null}
    {notice || undo && writable ? <div className={styles.feedback}>
      {notice ? <div role="status"><span>{notice}</span>{undo ? <strong>{undo.name}</strong> : null}</div> : null}
      {undo && writable ? <button type="button" className="classroom-plan-undo" disabled={busy}
        onClick={() => undoChange()}>Deshacer avance</button> : null}
    </div> : null}
    <PlanWorkspace canPreviewMaterial={canPreviewMaterial} activityTypeLabels={activityTypeLabels} recentTopicId={undo?.id} api={api} room={room} onOpenActivity={onOpenActivity ?? (() => {})} busy={busy || reloadNeeded}
      selectedTopicId={selectedTopicId} onSelectTopic={onSelectTopic} onCreateActivity={onCreateActivity} onAddMaterial={onAddMaterial} onOpenMaterial={onOpenMaterial}
      onTopicState={setTopicState} />

  </section>;
}
