export type AiExecutionTask = 'curriculum' | 'activities' | 'analysis' | 'grading' | 'foxy' | 'study';
/** `study_chat` es el perfil propio del chat de Mi estudio; si falta, el chat usa `study`. Su tarea sigue siendo `study`. */
export type AiProfileName = AiExecutionTask | 'study_chat';
export interface AiExecutionSnapshot {
  format: 'ai-execution-v1';
  task: AiExecutionTask;
  provider: 'gemini' | 'anthropic';
  model: string;
  profileId: string;
  profileVersion: string;
  promptVersion: string;
  responseVersion: string;
  maxInputTokens: number;
  maxOutputTokens: number;
  deadlineMs: number;
  maxDocumentBytes: number;
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
}
export interface AiExecutionSettings {
  executionProfiles?: Partial<Record<AiProfileName, AiExecutionSnapshot>>;
  legacyExecutionProfiles?: Partial<Record<AiExecutionTask, AiExecutionSnapshot>>;
  executionProfile?: AiExecutionSnapshot;
}
