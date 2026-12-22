import { FoxyTrabajando } from '../../../../../shared-ui/rediseno/index.ts';

export function ClassroomLoading({ title = 'Estamos abriendo tu aula', compact = false }: { title?: string; compact?: boolean }) {
  return <div className={compact ? 'fmr-aula-carga fmr-aula-carga-ch' : 'fmr-aula-carga'}>
    <FoxyTrabajando titulo={title} compacta={compact} demora />
  </div>;
}
