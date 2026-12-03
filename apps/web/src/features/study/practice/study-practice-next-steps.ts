import type { StudyPracticeSettings } from '../model/study-contracts.ts';
import type { StudyPracticeChoice } from '../model/study-practice-options.ts';

/**
 * F1: las tres acciones del informe de la práctica. Ninguna genera por sí sola: abren la
 * herramienta o el plan con los temas elegidos y el estudiante confirma desde ahí.
 */
export function studyPracticeNextSteps({ known, settings, close, select, chooseTool, choose, plan }: {
  /** Temas que siguen en la carpeta; los borrados se descartan. */
  known: readonly { id: string }[];
  settings?: StudyPracticeSettings;
  close: () => boolean;
  select: (topicIds: string[]) => void;
  chooseTool: (tool: { kind: string; title: string }) => void;
  choose: (update: (current: StudyPracticeChoice) => StudyPracticeChoice) => void;
  plan: (topicIds: string[]) => void;
}) {
  const present = (topicIds: readonly string[]) => topicIds.filter((id) => known.some((topic) => topic.id === id));
  return {
    /** Repasar este tema: una explicación paso a paso del tema. */
    onReviewTopic: (topicId: string) => {
      if (!close()) return;
      select(present([topicId]));
      chooseTool({ kind: 'EXPLANATION', title: 'Entender un tema' });
    },
    /** Practicar sólo lo que fallé: una práctica nueva con esos temas y la misma configuración. */
    onPracticeMissed: (topicIds: string[]) => {
      if (!close()) return;
      select(present(topicIds));
      if (settings) choose((current) => ({ ...current, ...settings }));
      chooseTool({ kind: 'QUIZ', title: 'Practicar' });
    },
    /** Agendar un repaso: el plan de repaso con esos temas; fechas y horarios los elige el estudiante. */
    onPlanReview: (topicIds: string[]) => {
      if (!close()) return;
      plan(present(topicIds));
    },
  };
}
