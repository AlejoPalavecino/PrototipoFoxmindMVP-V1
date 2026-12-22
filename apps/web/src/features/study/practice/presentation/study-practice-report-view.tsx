import type { StudyPractice } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { DocumentDownloads } from '../../../../../../shared-ui/document-downloads';
import { practiceInQuestions, practiceQuestionList, practiceReportMarkdown, practiceTopicSummary, type PracticeReport } from './study-practice-report.ts';
import { Boton, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';

/** F1: informe de la práctica con resultado por tema, errores por tipo, dudas y los próximos pasos. */
export function renderStudyPracticeReport({ practice, report, answerText, busy, missedTopics, onReviewTopic, onPracticeMissed, onPlanReview }: {
  practice: StudyPractice;
  report: PracticeReport;
  answerText: (id: string) => string;
  busy: boolean;
  missedTopics: string[];
  onReviewTopic?: (topicId: string) => void;
  onPracticeMissed?: (topicIds: string[]) => void;
  onPlanReview?: (topicIds: string[]) => void;
}) {
  const { counts } = report;
  return <>
    {report.items.length > 0 && <section className="fmr-practica-informe" aria-label="Informe de la práctica">
      <h3>Informe de la práctica</h3>
      <p>
        Lograste {counts.ACHIEVED} de {report.items.length}.
        {counts.PARTIAL > 0 && ` ${counts.PARTIAL} ${counts.PARTIAL === 1 ? 'quedó parcial' : 'quedaron parciales'}.`}
        {counts.REVIEW > 0 && ` ${counts.REVIEW} ${counts.REVIEW === 1 ? 'quedó' : 'quedaron'} para revisar.`}
      </p>
      <ul className="fmr-practica-temas">
        {report.topics.map(topic => <li key={topic.topicId || 'otros'}>
          <div><strong>{topic.title}</strong><span>{practiceTopicSummary(topic)}</span></div>
          {onReviewTopic && topic.topicId && topic.partial + topic.review > 0 && <Boton tamano="ch" disabled={busy}
            aria-label={`Repasar este tema: ${topic.title}`} onClick={() => onReviewTopic(topic.topicId)}>
            <FoxmindIcon name="book" />Repasar este tema
          </Boton>}
        </li>)}
      </ul>
      {report.errors.length > 0 && <div className="fmr-practica-bloque">
        <h4>Errores por tipo</h4>
        <ul>{report.errors.map(error => <li key={error.type}><strong>{error.label}</strong>: {practiceQuestionList(error.numbers)}</li>)}</ul>
      </div>}
      {(report.unsureRight.length > 0 || report.unsureWrong.length > 0) && <div className="fmr-practica-bloque">
        <h4>Marcaste «no estoy seguro»</h4>
        {report.unsureRight.length > 0 && <p>Acertaste con duda {practiceInQuestions(report.unsureRight)}. Conviene repasar ese contenido para afirmarlo.</p>}
        {report.unsureWrong.length > 0 && <p>Fallaste con duda {practiceInQuestions(report.unsureWrong)}. Tu duda era una buena señal.</p>}
      </div>}
      <div className="fmr-acc"><DocumentDownloads botonClase={claseBoton({ tamano: 'ch' })} title={`Informe: ${practice.title ?? 'Práctica personal'}`} kind="Informe de práctica"
        markdown={practiceReportMarkdown(practice, report, answerText)} /></div>
    </section>}
    {(onPracticeMissed || onPlanReview) && <div className="fmr-practica-sigue">
      <h3>¿Y ahora?</h3>
      <p>{missedTopics.length ? 'Volvé sobre lo que falló mientras está fresco, o agendá un repaso antes de tu evaluación.'
        : 'Respondiste todo bien. Podés agendar un repaso antes de tu evaluación.'}</p>
      <div className="fmr-acc">
        {onPracticeMissed && missedTopics.length > 0 && <Boton variante="primario" disabled={busy} onClick={() => onPracticeMissed(missedTopics)}>
          <FoxmindIcon name="refresh" />Practicar sólo lo que fallé
        </Boton>}
        {onPlanReview && <Boton disabled={busy} onClick={() => onPlanReview(missedTopics)}>
          <FoxmindIcon name="calendar" />Agendar un repaso
        </Boton>}
      </div>
    </div>}
  </>;
}
