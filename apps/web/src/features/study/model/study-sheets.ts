import type { FoxMindSheetBlock, FoxMindSheetDocument, FoxMindSheetSection } from '../../../../../shared-ui/foxmind-pdf';
import type { StudyExam, StudyPractice, StudyQuestion } from './study-contracts.ts';

// Corte 10, parte 10d (REQ-004, DO-8): el plan de repaso y la práctica de Mi estudio en la hoja FoxMind, para imprimir.
// Se arman con lo que la pantalla ya muestra, sin IA. Sólo PDF.

const base = (title: string): Omit<FoxMindSheetDocument, 'sections' | 'facts'> => ({ title, dek: '', objectives: [], checks: [], sources: [] });
type Topic = { id: string; title: string };

/** El plan de repaso: una fila por sesión con su casilla para tachar, cuándo, temas, actividad y minutos. */
export function studyReviewSheet(exam: StudyExam, sessions: StudyExam['sessions'], topics: readonly Topic[],
  activities: ReadonlyMap<string, string>): FoxMindSheetDocument {
  const day = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: exam.timeZone });
  const hour = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: exam.timeZone });
  const when = (session: StudyExam['sessions'][number]) => `${day.format(new Date(session.startAt))}, ${hour.format(new Date(session.startAt))}–${hour.format(new Date(session.endAt))}`;
  const names = (ids: readonly string[]) => topics.filter(topic => ids.includes(topic.id)).map(topic => topic.title).join(' · ');
  const total = sessions.reduce((sum, session) => sum + session.minutes, 0);
  const sections: FoxMindSheetSection[] = [{ heading: 'Sesiones', notes: [], blocks: [{ type: 'table', check: true,
    columns: ['Sesión', 'Cuándo', 'Temas y actividad', 'Min'], widths: [1.5, 1.6, 2.6, 0.6],
    rows: sessions.map(session => [session.title, when(session),
      [names(session.topicIds), activities.get(session.id) ?? session.activity].filter(Boolean).join('. '), String(session.minutes)]) }] }];
  if (exam.guidance) sections.push({ heading: 'Un poco, con intención', notes: [], blocks: [{ type: 'paragraph', text: exam.guidance.replace(/\s*\n+\s*/gu, ' ') }] });
  return { ...base(exam.title ?? 'Mi repaso'), ...(exam.examAt ? { dek: `Evaluación: ${day.format(new Date(exam.examAt))}.` } : {}), sections,
    facts: [['Sesiones', String(sessions.length)], ['En total', `${total} min`]] };
}

const letter = (question: StudyQuestion, at: number) => question.options?.[at]?.label ?? String.fromCharCode(65 + at);
const choice = (question: StudyQuestion) => ['SINGLE', 'MULTIPLE', 'TRUE_FALSE'].includes(question.type) && !!question.options?.length;

/** La práctica en papel: preguntas con casillas o renglones y, en una hoja aparte, las respuestas que ya se conocen. */
export function studyPracticeSheet(practice: StudyPractice, topics: readonly Topic[] = []): FoxMindSheetDocument {
  const blocks: FoxMindSheetBlock[] = [];
  const answers: string[] = [];
  practice.questions.forEach((question, index) => {
    const multiple = question.type === 'MULTIPLE' ? ' *(Marcá todas las que correspondan.)*' : '';
    blocks.push({ type: 'paragraph', text: `**${index + 1}.** ${question.prompt}${multiple}` });
    const optionText = (option: { text: string }, at: number) => question.type === 'TRUE_FALSE' ? option.text : `${letter(question, at)}) ${option.text}`;
    if (choice(question)) blocks.push({ type: 'choices', items: question.options!.map(optionText) });
    else blocks.push({ type: 'lines', count: question.length === 'LONG' ? 10 : 4 });
    if (choice(question) && question.correctOptionIds?.length) {
      const right = question.options!.flatMap((option, at) => question.correctOptionIds!.includes(option.id) ? [optionText(option, at)] : []);
      answers.push(`**${index + 1}.** ${right.join(' · ')}${question.explanation ? `. ${question.explanation}` : ''}`);
    } else if (!choice(question) && question.criteria?.length) answers.push(`**${index + 1}.** Para revisar: ${question.criteria.join('; ')}.`);
  });
  const sections: FoxMindSheetSection[] = [{ heading: 'Preguntas', notes: [], blocks }];
  const answerBlock: FoxMindSheetBlock = answers.length > 1 ? { type: 'list', ordered: false, items: answers } : { type: 'paragraph', text: answers[0] ?? '' };
  if (answers.length) sections.push({ heading: 'Respuestas', breakBefore: true, notes: [], blocks: [answerBlock] });
  const topicNames = topics.filter(topic => practice.questions.some(question => question.topicId === topic.id)).map(topic => topic.title);
  return { ...base(practice.title ?? 'Práctica personal'), ...(topicNames.length ? { dek: `Temas: ${topicNames.join(', ')}.` } : {}), sections,
    facts: [['Preguntas', String(practice.questions.length)], ['Respuestas', answers.length ? 'Al final, aparte' : 'Al corregir en FoxMind']] };
}
