import { AsyncFeedback } from '../../../../../shared-ui/AsyncFeedback.tsx';

export function ClassroomLoading({ title = 'Estamos abriendo tu aula', compact = false }: { title?: string; compact?: boolean }) {
  return <div className={compact ? 'classroom-loading classroom-loading--compact' : 'classroom-loading'}>
    <AsyncFeedback title={title} compact={compact} showDelay />
  </div>;
}
