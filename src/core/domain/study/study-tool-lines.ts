/**
 * Lo que se elige en una herramienta de Mi estudio y el contrato no guarda aparte (cómo venís con el tema, el largo y el
 * contenido del apunte, el estilo de la imagen) viaja escrito en el pedido, en una última línea que se lee de vuelta.
 * Es el mismo recurso de las herramientas docentes (src/core/domain/foxy/foxy-tool-lines.ts) y no cambia el contrato.
 */
export const studyToolDetails = {
  venis: {
    nuevo: 'el tema es nuevo para mí, arrancá de cero', cuesta: 'ya vi el tema y me cuesta, con más pasos y despacio',
    hondo: 'quiero ir más lejos, con un caso difícil',
  },
  extension: { 1: 'ocupa una hoja, sólo con lo central', 2: 'ocupa dos hojas, para estudiar a fondo' },
  trae: {
    ejemplo: 'trae un ejemplo resuelto paso a paso', errores: 'trae los errores comunes y cómo evitarlos',
    glosario: 'trae las palabras del tema con su significado', preguntas: 'trae preguntas para comprobar si lo sé',
  },
  estilo: {
    dibujo: 'es un dibujo a color, como de libro escolar', pizarron: 'está dibujada con tiza en un pizarrón',
    cuaderno: 'está dibujada con lapicera en una hoja de cuaderno',
  },
} as const satisfies Record<string, Readonly<Record<string, string>>>;
export type StudyDetailField = keyof typeof studyToolDetails;
export type StudyToolDetails = Partial<Record<StudyDetailField, readonly string[]>>;

const prefix = 'Cómo tiene que quedar: ';
const line = new RegExp(`(?:^|\\n)${prefix}([^\\n]+)\\.\\s*$`, 'u');
const fields = Object.keys(studyToolDetails) as StudyDetailField[];

/** El pedido completo: lo escrito y, al final, lo elegido. */
export function studyRequest(brief: string, details: StudyToolDetails) {
  const phrases = fields.flatMap(field => {
    const options: Readonly<Record<string, string>> = studyToolDetails[field];
    return Object.keys(options).filter(key => details[field]?.includes(key)).map(key => options[key]);
  });
  return [brief.trim(), phrases.length ? `${prefix}${phrases.join('; ')}.` : ''].filter(Boolean).join('\n');
}

/** Lo escrito, sin la línea de lo elegido: es lo que se muestra y lo que da nombre a la conversación y a la imagen. */
export const studyRequestBrief = (message: string) => message.replace(line, '').trim();

export function studyRequestDetails(message: string): StudyToolDetails {
  const phrases = line.exec(message)?.[1]?.split('; ');
  if (!phrases) return {};
  const found: StudyToolDetails = {};
  for (const field of fields) {
    const options: Readonly<Record<string, string>> = studyToolDetails[field], keys = Object.keys(options).filter(key => phrases.includes(options[key]));
    if (keys.length) found[field] = keys;
  }
  return found;
}

/** El texto que se manda cuando no se escribió nada. `{tema}` se reemplaza por los temas elegidos. */
const starters = {
  EXPLANATION: ['Ayudame a entender {tema} y cerrá con una pregunta para ver si lo entendí.',
    'Ayudame a entender {tema} paso a paso, con un ejemplo y una pregunta para ver si lo entendí.'],
  NOTE: ['Prepará un apunte sobre {tema} con las ideas principales de mis materiales.',
    'Prepará un apunte sobre {tema} con las ideas principales de mis materiales y un ejemplo para repasar.'],
  OUTLINE: ['Mostrame cómo se relacionan los conceptos principales de {tema}. Explicá qué significa cada flecha.'],
  QUIZ: ['Prepará preguntas sobre {tema} que me ayuden a distinguir las ideas que se suelen confundir.'],
  EXERCISE: ['Dame ejercicios sobre {tema} para aplicar lo que aprendí en situaciones distintas.'],
  MOCK_EXAM: ['Armá un simulacro sobre {tema} con preguntas de aplicación para resolver por mi cuenta.'],
} as const satisfies Record<string, readonly string[]>;
export type StudyStarterKind = keyof typeof starters;

export const studyStarter = (kind: StudyStarterKind, topics: string) => starters[kind][0].replace('{tema}', topics);

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
/** Si nadie escribió nada, el pedido lleva sólo el texto de siempre: al volver a prepararlo, el campo queda vacío. */
export function studyRequestNote(kind: string, message: string) {
  const brief = studyRequestBrief(message), templates: readonly string[] = Object.hasOwn(starters, kind) ? starters[kind as StudyStarterKind] : [];
  return templates.some(template => new RegExp(`^${escaped(template).replace('\\{tema\\}', '.+')}$`, 'u').test(brief)) ? '' : brief;
}
