import type { StudyPractice } from './study-contracts.ts';

/** F1: opciones de configuración de la práctica y lectura de la devolución por niveles. */

export const studyQuestionTypeOptions = [
  { value: 'SINGLE', label: 'Opción única' },
  { value: 'MULTIPLE', label: 'Selección múltiple' },
  { value: 'TRUE_FALSE', label: 'Verdadero o falso' },
  { value: 'DEVELOPMENT_SHORT', label: 'Desarrollo corto' },
  { value: 'DEVELOPMENT_LONG', label: 'Desarrollo extenso' },
] as const;

export const studyDifficultyOptions = [
  { value: 'EASY', label: 'Inicial' },
  { value: 'MEDIUM', label: 'Intermedia' },
  { value: 'HARD', label: 'Desafiante' },
  { value: 'ADAPTIVE', label: 'Adaptativa' },
];

export const studyCorrectionModeOptions = [
  { value: 'IMMEDIATE', label: 'Al momento' },
  { value: 'END', label: 'Al final' },
] as const;

export const studyQuestionCounts = [5, 10, 15, 20];

/** F4: también guarda el tipo de esquema de Conectar ideas; sin valor, Foxy elige. */
export type StudyPracticeChoice = { difficulty: string; questionTypes?: string[]; correctionMode?: 'IMMEDIATE' | 'END'; diagramType?: string;
  /** ES-9 (11h): estilo de «Explicame un tema» y tema de la imagen. */
  explanationStyle?: string; imageTopicId?: string };

/** QUIZ corrige al momento por defecto; el simulacro, siempre al final. */
export function studyDefaultCorrectionMode(kind: string): 'IMMEDIATE' | 'END' {
  return kind === 'QUIZ' ? 'IMMEDIATE' : 'END';
}
export function studyEffectiveCorrectionMode(kind: string, chosen?: 'IMMEDIATE' | 'END'): 'IMMEDIATE' | 'END' {
  return kind === 'MOCK_EXAM' ? 'END' : chosen ?? studyDefaultCorrectionMode(kind);
}

/** Alterna un tipo; sin ninguno elegido, Foxy elige entre los tipos de siempre (undefined). */
export function toggleStudyQuestionType(current: readonly string[] | undefined, value: string): string[] | undefined {
  const next = current?.includes(value) ? current.filter(item => item !== value) : [...(current ?? []), value];
  const ordered = studyQuestionTypeOptions.map(option => option.value).filter(item => next.includes(item));
  return ordered.length ? ordered : undefined;
}

/** Prácticas anteriores a F1 conservan la regla por tipo: sólo QUIZ corrige al momento. */
export function practiceCorrectsImmediately(practice: Pick<StudyPractice, 'kind' | 'settings'>): boolean {
  return practice.settings ? practice.settings.correctionMode === 'IMMEDIATE' : practice.kind === 'QUIZ';
}

export const developmentLevelLabels = { ACHIEVED: 'Logrado', PARTIAL: 'Parcial', REVIEW: 'Para revisar' } as const;
export const developmentErrorLabels = {
  CONCEPT: 'Concepto', PROCEDURE: 'Procedimiento', PROMPT_READING: 'Lectura de la consigna',
  VOCABULARY: 'Vocabulario', INCOMPLETE: 'Respuesta incompleta',
} as const;
export type DevelopmentLevel = keyof typeof developmentLevelLabels;
export type DevelopmentErrorType = keyof typeof developmentErrorLabels;
export type StudyDevelopmentEvaluation = {
  questionId: string; level: DevelopmentLevel; errorType: DevelopmentErrorType | null;
  strengths: string; missing: string; nextTime: string; sourceRef: { id: string; version: string }; sourceQuote: string;
};

/** Evaluaciones válidas de una devolución COMPLETE; descarta lo que no reconoce en lugar de mostrarlo. */
export function practiceEvaluations(feedback: unknown): Map<string, StudyDevelopmentEvaluation> {
  const result = new Map<string, StudyDevelopmentEvaluation>();
  if (!feedback || typeof feedback !== 'object' || (feedback as { status?: unknown }).status !== 'COMPLETE') return result;
  const list = (feedback as { evaluations?: unknown }).evaluations;
  if (!Array.isArray(list)) return result;
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    if (typeof e.questionId !== 'string' || !(typeof e.level === 'string' && e.level in developmentLevelLabels)) continue;
    if (e.errorType !== null && !(typeof e.errorType === 'string' && e.errorType in developmentErrorLabels)) continue;
    const ref = e.sourceRef as { id?: unknown; version?: unknown } | undefined;
    if (!ref || typeof ref.id !== 'string' || typeof ref.version !== 'string') continue;
    const text = (value: unknown) => typeof value === 'string' ? value : '';
    result.set(e.questionId, { questionId: e.questionId, level: e.level as DevelopmentLevel, errorType: e.errorType as DevelopmentErrorType | null,
      strengths: text(e.strengths), missing: text(e.missing), nextTime: text(e.nextTime), sourceRef: { id: ref.id, version: ref.version },
      sourceQuote: text(e.sourceQuote) });
  }
  return result;
}

/** Props del panel de herramientas para tipos y modo, desde el estado de la elección de práctica. */
export function studyDockPracticeProps(choice: StudyPracticeChoice, set: (update: (current: StudyPracticeChoice) => StudyPracticeChoice) => void) {
  return {
    questionTypes: choice.questionTypes, correctionMode: choice.correctionMode,
    onQuestionTypes: (questionTypes: string[] | undefined) => set(current => ({ ...current, questionTypes })),
    onCorrectionMode: (correctionMode: 'IMMEDIATE' | 'END') => set(current => ({ ...current, correctionMode })),
    diagramType: choice.diagramType ?? 'AUTO',
    onDiagramType: (diagramType: string) => set(current => ({ ...current, diagramType })),
  };
}
