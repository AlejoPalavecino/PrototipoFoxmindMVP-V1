import type { StudyPracticeSettings } from '../model/study-contracts.ts';
import type { StudyPracticeChoice } from '../model/study-practice-options.ts';
import type { StudyRecoveryStep } from '../workspace/study-struggles.tsx';

/** F2: herramienta que abre cada paso del circuito de recuperación, salvo agendar. */
const recoveryTools: Record<Exclude<StudyRecoveryStep, 'SCHEDULE'>, { kind: string; title: string }> = {
  EXPLAIN: { kind: 'EXPLANATION', title: 'Entender un tema' },
  PRACTICE: { kind: 'EXERCISE', title: 'Crear ejercicios' },
  CHECK: { kind: 'QUIZ', title: 'Practicar' },
};

/**
 * F1: las tres acciones del informe de la práctica y, desde F2, el circuito
 * de recuperación de «Qué me está costando». Ninguna genera por sí sola: abren la
 * herramienta o el plan con los temas elegidos y el estudiante confirma desde ahí.
 */
export function studyPracticeNextSteps({ known, settings, close, select, chooseTool, choose, plan }: {
  /** Temas que siguen en la carpeta; los borrados se descartan. */
  known: readonly { id: string }[];
  settings?: StudyPracticeSettings;
  /** Cierra la práctica. Si no pudo cerrarla ahora (pregunta antes), correrá `despues` cuando se confirme. */
  close: (despues: () => void) => boolean;
  select: (topicIds: string[]) => void;
  chooseTool: (tool: { kind: string; title: string }) => void;
  /** Deja la próxima práctica con la configuración de ésta. */
  choose: (settings: Partial<StudyPracticeChoice>) => void;
  plan: (topicIds: string[]) => void;
}) {
  const cerrando = (paso: () => void) => { if (close(paso)) paso(); };
  const present = (topicIds: readonly string[]) => topicIds.filter((id) => known.some((topic) => topic.id === id));
  return {
    /** Repasar este tema: una explicación paso a paso del tema. */
    onReviewTopic: (topicId: string) => {
      cerrando(() => {
        select(present([topicId]));
        chooseTool({ kind: 'EXPLANATION', title: 'Entender un tema' });
      });
    },
    /** Practicar lo que falló: una práctica nueva con esos temas y la misma configuración. */
    onPracticeMissed: (topicIds: string[]) => {
      cerrando(() => {
        select(present(topicIds));
        if (settings) choose(settings);
        chooseTool({ kind: 'QUIZ', title: 'Practicar' });
      });
    },
    /** Organizar mi repaso: el plan de repaso con esos temas; fechas y horarios los elige el estudiante. */
    onPlanReview: (topicIds: string[]) => {
      cerrando(() => plan(present(topicIds)));
    },
    /** F2: el circuito de «Qué me está costando» para un tema. */
    onRecover: (step: StudyRecoveryStep, topicId: string) => {
      cerrando(() => {
        if (step === 'SCHEDULE') return plan(present([topicId]));
        select(present([topicId]));
        chooseTool(recoveryTools[step]);
      });
    },
  };
}
