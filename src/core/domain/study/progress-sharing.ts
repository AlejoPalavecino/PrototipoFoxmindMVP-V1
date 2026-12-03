import { studyFail, studyId, studyObject } from './folders.ts';

/**
 * D5: el estudiante comparte con el docente del aula vinculada el estado de los temas de su carpeta.
 * Ver docs/product/foxy-estudio-herramientas-propuesta.md, sección 11. El texto tiene versión: si cambia,
 * cambia la versión y el consentimiento anterior deja de valer para compartir de nuevo.
 */
export const STUDY_PROGRESS_SHARING_CONSENT_VERSION = 'study-sharing-v1';
/** D5.2a: edad mínima para decidir. */
export const STUDY_PROGRESS_SHARING_MIN_AGE = 13;

export const studyProgressSharingConsent = {
  version: STUDY_PROGRESS_SHARING_CONSENT_VERSION,
  title: 'Compartir tu estudio con tu docente',
  benefit: 'Tu docente puede reforzar en clase el tema que te cuesta, ajustar los tiempos o acercarte material.',
  shared: [
    'el estado de cada tema del plan: sin practicar, en camino, lo tenés, para repasar o te está costando;',
    'los tipos de error más frecuentes por tema;',
    'cuántas prácticas hiciste y cuándo fue la última.',
  ],
  private: 'Tus chats, tus respuestas escritas, tus archivos y materiales, tus imágenes y tus creaciones no se comparten nunca.',
  audience: 'Lo ve sólo el docente del aula vinculada a esta carpeta, mientras sigas inscripto en esa aula.',
  priority: 'Lo que compartís puede cambiar tu prioridad en el semáforo de tu docente. Sólo cuenta un tema que te sigue costando en prácticas '
    + 'separadas por una semana o más, sube la prioridad como máximo un nivel y nunca la lleva a alta por sí solo. Practicar mucho nunca suma.',
  optional: 'Es opcional. No compartir no cambia tus notas, tu acceso ni el semáforo.',
  withdraw: 'Podés dejar de compartir cuando quieras y tu docente deja de verlo al instante. Lo que ya leyó no se puede borrar de su memoria.',
  age: `Tengo ${STUDY_PROGRESS_SHARING_MIN_AGE} años o más`,
} as const;

export type PutStudyProgressSharing = { classroomId: string; consentVersion: string; ageConfirmed: true };

export function parsePutStudyProgressSharing(input: unknown): PutStudyProgressSharing {
  const body = studyObject(input);
  const keys = Object.keys(body).sort().join(',');
  if (keys !== 'ageConfirmed,classroomId,consentVersion') return studyFail('INVALID_INPUT');
  // Sin la declaración de edad o con una versión vieja del texto no hay consentimiento válido.
  if (body.ageConfirmed !== true || body.consentVersion !== STUDY_PROGRESS_SHARING_CONSENT_VERSION) return studyFail('INVALID_INPUT');
  return { classroomId: studyId(body.classroomId).toLowerCase(), consentVersion: STUDY_PROGRESS_SHARING_CONSENT_VERSION, ageConfirmed: true };
}
