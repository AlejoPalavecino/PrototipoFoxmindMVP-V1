import { addScores, decimalScore, rational, roundHalfUp, type Rational } from './scoring.ts';

export const noExpectedActivities = 'Sin actividades pendientes de seguimiento';

/** Keep averages exact until the presentation boundary, including the mean of individual means. */
export function meanScore(values: Rational[]): Rational | null {
  if (!values.length) return null;
  const sum = values.reduce(addScores, rational(0n));
  return rational(sum.numerator, sum.denominator * BigInt(values.length));
}
export function gradeMean(grades: string[]): Rational | null { return meanScore(grades.map(decimalScore)); }
export function performance(grades: string[]) {
  const mean = gradeMean(grades);
  return { graded: grades.length, average: mean === null ? null : roundHalfUp(mean) };
}
export function completion(expected: number, delivered: number, onTime: number, late: number, pendingResubmissions: number) {
  return { expected, delivered, pending: expected - delivered, onTime, late, pendingResubmissions,
    percentage: expected === 0 ? null : roundHalfUp(rational(BigInt(delivered) * 100n, BigInt(expected))),
    emptyLabel: expected === 0 ? noExpectedActivities : null };
}
export function taughtProgress(total: number, taught: number) {
  return { total, taught, percentage: total === 0 ? null : roundHalfUp(rational(BigInt(taught) * 100n, BigInt(total))) };
}

/** Un tema del plan al que apunta una actividad, en el orden del plan. */
export interface TopicLink { activityId: string; topicId: string; name: string; position: number }
export interface TopicResult { topicId: string; name: string; average: string; graded: number }
const compare = (a: Rational, b: Rational) => a.numerator * b.denominator - b.numerator * a.denominator;
const atLeast = (score: Rational, value: number) => score.numerator >= BigInt(value) * score.denominator;
/**
 * AU-14: «Lo que mejor te sale» y «Para reforzar», sólo de notas publicadas (las que ya trae el progreso), por tema del plan.
 * Promedio del tema 8 o más: le sale bien; menos de 6: para reforzar. Hasta tres de cada uno; a igual promedio, el orden del plan.
 */
export function topicHighlights(activities: { id: string; grade: string | null }[], links: TopicLink[]) {
  const grades = new Map(activities.flatMap(row => row.grade === null ? [] : [[row.id, row.grade] as const]));
  const topics = new Map<string, { name: string; position: number; grades: string[] }>();
  for (const link of links) {
    const grade = grades.get(link.activityId);
    if (grade === undefined) continue;
    const topic = topics.get(link.topicId) ?? { name: link.name, position: link.position, grades: [] };
    topic.grades.push(grade); topics.set(link.topicId, topic);
  }
  const results = [...topics].map(([topicId, topic]) => ({ topicId, name: topic.name, position: topic.position,
    graded: topic.grades.length, mean: gradeMean(topic.grades)! }));
  const view = (rows: typeof results): TopicResult[] => rows.slice(0, 3).map(row =>
    ({ topicId: row.topicId, name: row.name, average: roundHalfUp(row.mean), graded: row.graded }));
  const order = (direction: 1 | -1) => (a: typeof results[number], b: typeof results[number]) =>
    Math.sign(Number(compare(a.mean, b.mean))) * direction || a.position - b.position;
  return { best: view(results.filter(row => atLeast(row.mean, 8)).sort(order(-1))),
    reinforce: view(results.filter(row => !atLeast(row.mean, 6)).sort(order(1))) };
}
