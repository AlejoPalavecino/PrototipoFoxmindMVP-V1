import { Plan as CurriculumPlan, PlanRecorrido as CurriculumRecorrido } from '../../../features/curriculum/index.ts';
import { canPreviewMaterial } from '../../../features/materials/index.ts';
import { activityTypeLabels } from '../../../features/activity-authoring/index.ts';
import type { ComponentProps } from 'react';

export function Plan(props: Omit<ComponentProps<typeof CurriculumPlan>, 'canPreviewMaterial' | 'activityTypeLabels'>) {
  return CurriculumPlan({ ...props, canPreviewMaterial, activityTypeLabels });
}

/** El plan como recorrido, para el aula con el rediseño (parte 5c.2). */
export function PlanRecorrido(props: Omit<ComponentProps<typeof CurriculumRecorrido>, 'canPreviewMaterial' | 'activityTypeLabels'>) {
  return CurriculumRecorrido({ ...props, canPreviewMaterial, activityTypeLabels });
}
