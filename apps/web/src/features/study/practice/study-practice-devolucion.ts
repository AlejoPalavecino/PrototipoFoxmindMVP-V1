import type { StudyRun } from '../model/study-commands.ts';
import { clearChatTiming, startChatTiming, trackChatTiming } from '../../../shared/chat-timing.ts';

/** Foxy lee lo que el estudiante escribió en un intento terminado (usa saldo de IA). Devuelve por qué no se pudo, si falla. */
export async function pedirDevolucion(run: StudyRun, practiceId: string): Promise<string | undefined> {
  trackChatTiming('study.feedback', practiceId, startChatTiming());
  try {
    const response = await run('RETRY_FEEDBACK', { practiceId });
    const feedback = response.result?.practice?.feedback as { status?: unknown } | undefined;
    if (feedback?.status !== 'COMPLETE') clearChatTiming('study.feedback', practiceId);
    return undefined;
  } catch (failure) {
    clearChatTiming('study.feedback', practiceId);
    return `${failure instanceof Error ? failure.message : 'No pudimos completar la devolución.'} Tus respuestas siguen guardadas.`;
  }
}
