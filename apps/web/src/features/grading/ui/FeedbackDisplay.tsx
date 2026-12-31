import { ConEscuchar } from '../../../../../shared-ui/rediseno/index.ts';
import { feedbackSections, parseFeedback } from './overall-feedback.ts';

/** La nota publicada en su renglón. Nula en una devolución sin nota (AT-12): «Sin nota», nunca un cero. */
export function FeedbackGrade({ grade, title, detalle }: { grade: string | null; title: string; detalle?: string }) {
  return <div className="fmr-cor-nota-final fmr-cor-nota-fila"><div><span>{title}</span>{detalle ? <small>{detalle}</small> : null}</div>
    {grade === null ? <strong>Sin nota</strong> : <strong>{grade.replace('.', ',')} <small>/ 10</small></strong>}</div>;
}

/** La devolución por secciones: cada una en su pozo, con su título. */
export function FeedbackSections({ value }: { value: string | null }) {
  const feedback = parseFeedback(value);
  const sections = feedbackSections.filter(([key]) => feedback[key].trim());
  if (!sections.length) return <p>La nota no incluye comentarios generales.</p>;
  return <ConEscuchar que="la devolución"><div className="fmr-cor-secciones">
    {sections.map(([key, label]) => <section key={key} data-tone={key}><h3>{label}</h3><p className="fmr-multilinea">{feedback[key]}</p></section>)}
  </div></ConEscuchar>;
}

export function QuestionFeedback({ feedback }: { feedback: string }) {
  return <div className="fmr-cor-porque"><strong>Para seguir aprendiendo</strong><p className="fmr-multilinea">{feedback}</p></div>;
}
