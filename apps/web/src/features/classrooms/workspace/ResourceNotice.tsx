import { FoxyTrabajando } from '../../../../../shared-ui/rediseno/index.ts';

export function ClassroomLoading({ title = 'Estamos abriendo tu aula', compact = false }: { title?: string; compact?: boolean }) {
  return <div className={compact ? 'classroom-loading classroom-loading--compact' : 'classroom-loading'}>
    <FoxyTrabajando titulo={title} compacta={compact} demora />
  </div>;
}
