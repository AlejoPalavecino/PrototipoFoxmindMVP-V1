import { useState } from 'react';
import type { StudyCommand, StudyRun } from '../model/study-commands.ts';
import { pedirDevolucion } from './study-practice-devolucion.ts';

export function useStudyPractice(command: StudyCommand, clearDirty: () => void, run: StudyRun) {
  const [practice, setPractice] = useState('');
  /** El intento que Foxy está leyendo: se ve en su ventana y en su tarjeta, aunque se cierre la ventana. */
  const [leyendo, setLeyendo] = useState('');
  async function newAttempt(practiceId: string) {
    const response = await command('NEW_ATTEMPT', { practiceId });
    const next = response && response.result?.practice;
    if (next) {
      setPractice(next.id);
      clearDirty();
    }
  }
  async function devolucion(practiceId: string) {
    setLeyendo(practiceId);
    try { return await pedirDevolucion(run, practiceId); } finally { setLeyendo(''); }
  }
  return { practice, setPractice, newAttempt, leyendo, devolucion };
}
