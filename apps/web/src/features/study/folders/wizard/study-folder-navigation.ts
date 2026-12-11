import { useState } from 'react';
import type { StudyUnit } from '../../model/study-contracts.ts';
import { requireStudyPlan } from '../../model/study-file-policy';
import { validateStudyPlan } from '../../model/study-transitions.ts';

export type StudyFolderStepState = {
  name: string; subject: string; year: string; units: StudyUnit[]; method: 'manual' | 'ai' | 'classroom' | null; linked: string;
  /** Aula de la que se copió el plan y archivo que se analizó: lo que «Continuar» deja hecho antes de pasar al recorrido. */
  importedFrom?: string; analyzedFile?: string | null; planId: string | null; fileReady: boolean; analysisFailed: boolean;
};

/** Si un paso ya está completo con las mismas reglas de «Continuar», pero sin sus efectos: acá nada se sube, se analiza ni se copia. */
export function studyFolderStepValid(paso: number, state: StudyFolderStepState) {
  const { name, subject, year, units, method, linked, importedFrom, analyzedFile, planId, fileReady, analysisFailed } = state;
  if (paso === 0)
    return !!subject.trim() && !validateStudyPlan(name, year, units, false);
  if (paso === 1) {
    if (method === 'classroom')
      return !!linked && importedFrom === linked;
    if (method === 'ai')
      return !requireStudyPlan(fileReady ? planId : null) && analyzedFile === planId && units.length > 0 && !analysisFailed;
    return method === 'manual' && units.length > 0;
  }
  return !validateStudyPlan(name, year, units) && !(method === 'ai' && analysisFailed);
}

/** Hacia atrás siempre; hacia adelante, sólo si todos los pasos intermedios siguen siendo válidos. */
export function studyFolderCanGo(step: number, destino: number, state: StudyFolderStepState) {
  for (let paso = step; paso < destino; paso++)
    if (!studyFolderStepValid(paso, state))
      return false;
  return true;
}

/** El paso actual y el más lejano al que se llegó: el riel deja ir a cualquiera de ellos, como el del asistente de aulas. */
export function useStudyFolderSteps(inicial: number) {
  const [{ paso: step, alcanzado }, setNavegacion] = useState(() => ({ paso: inicial, alcanzado: inicial }));
  return {
    step, alcanzado,
    setStep: (paso: number) => setNavegacion(actual => ({ paso, alcanzado: Math.max(actual.alcanzado, paso) })),
    // Cambiar de origen o de aula cambia el recorrido: lo que venía después hay que volver a confirmarlo.
    olvidarPasos: () => setNavegacion(actual => ({ ...actual, alcanzado: Math.min(actual.alcanzado, 1) })),
  };
}
