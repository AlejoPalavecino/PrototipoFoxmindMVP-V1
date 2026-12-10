'use client';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { Boton } from '../../../../../../shared-ui/rediseno/formulario';
import { TarjetaResultado } from '../../../../../../shared-ui/rediseno/chat-resultado';
import { rediseñoFoxy } from '../../../../../../shared-ui/rediseno/assets';
import { practiceAttemptFamily } from '../../../../../../../src/core/domain/study/practice-attempts.ts';
import type { StudyPractice } from '../../model/study-contracts.ts';
import { practiceCorrectsImmediately, studyDifficultyOptions, studyQuestionTypeOptions } from '../../model/study-practice-options.ts';
import { buildPracticeReport, practiceReportOutcomeLabels } from './study-practice-report.ts';

// Parte 11j: la práctica en el chat, como en FM.practicar y FM.informe de design/foxmind-rediseno/js/chat.js.
// Antes de terminar, una tarjeta que la abre en una ventana; al terminar, el informe con los próximos pasos.

const nombres: Record<string, { tipo: string; articulo: string; unidad: string }> = {
  QUIZ: { tipo: 'Práctica', articulo: 'la práctica', unidad: 'preguntas' },
  MOCK_EXAM: { tipo: 'Simulacro', articulo: 'el simulacro', unidad: 'preguntas' },
  EXERCISE: { tipo: 'Ejercicios', articulo: 'los ejercicios', unidad: 'ejercicios' },
};
export const nombrePractica = (kind?: string) => nombres[kind ?? ''] ?? nombres.QUIZ!;

/** El intento más reciente de la familia: la tarjeta del chat sigue al estudiante entre intentos. */
export function ultimoIntento(practice: StudyPractice, practices: readonly StudyPractice[]) {
  return practiceAttemptFamily(practice, [...practices]).at(-1) ?? practice;
}

type Acciones = {
  deshabilitado: boolean;
  onAbrir: (id: string) => void;
  onPracticeMissed?: (topicIds: string[]) => void;
  onReviewTopic?: (topicId: string) => void;
  onPlanReview?: (topicIds: string[]) => void;
};

export function TarjetaPractica({ practice, practices, topics, ...acciones }: Acciones & {
  practice: StudyPractice; practices: readonly StudyPractice[]; topics: readonly { id: string; title: string }[];
}) {
  const intento = ultimoIntento(practice, practices);
  return intento.status === 'FINALIZED'
    ? <InformePractica practice={intento} topics={topics} {...acciones} />
    : <SesionPractica practice={intento} deshabilitado={acciones.deshabilitado} onAbrir={acciones.onAbrir} />;
}

function SesionPractica({ practice, deshabilitado, onAbrir }: { practice: StudyPractice; deshabilitado: boolean; onAbrir: (id: string) => void }) {
  const nombre = nombrePractica(practice.kind), alMomento = practiceCorrectsImmediately(practice);
  const dificultad = studyDifficultyOptions.find(option => option.value === practice.settings?.difficulty)?.label;
  const tipos = [...new Set(practice.questions.map(question => question.type === 'DEVELOPMENT' ? 'DEVELOPMENT_SHORT' : question.type))]
    .map(type => studyQuestionTypeOptions.find(option => option.value === type)?.label ?? (type === 'DEVELOPMENT_SHORT' ? 'Desarrollo' : ''))
    .filter(Boolean);
  const empezada = Object.keys(practice.answers ?? {}).length > 0 || !!practice.confirmedQuestionIds?.length;
  const meta = [`${practice.questions.length} ${nombre.unidad}`, ...(dificultad ? [dificultad] : []),
    alMomento ? 'Corrección al momento' : 'Corrección al final', ...(practice.attemptNumber && practice.attemptNumber > 1 ? [`Intento ${practice.attemptNumber}`] : [])];
  return <TarjetaResultado icono={practice.kind === 'MOCK_EXAM' ? 'clipboard' : 'edit'} tipo={nombre.tipo} titulo={practice.title ?? nombre.tipo} meta={meta}
    pie={<Boton variante="primario" disabled={deshabilitado} onClick={() => onAbrir(practice.id)}>
      <FoxmindIcon name="arrow-right" />{empezada ? `Seguir con ${nombre.articulo}` : `Empezar ${nombre.articulo}`}
    </Boton>}>
    <div className="fmr-practica-ses">
      <img src={rediseñoFoxy.warm.src} width={rediseñoFoxy.warm.width} height={rediseñoFoxy.warm.height} alt="" aria-hidden="true" />
      <div>
        <p><strong>{empezada ? 'Tus respuestas están guardadas.' : 'Ya está lista.'}</strong> Se abre en una ventana aparte, una pregunta por vez.
          {' '}{alMomento ? 'Después de cada respuesta ves si está bien y por qué.' : 'Respondés todo y al final ves el informe, como en una prueba.'}</p>
        {tipos.length > 0 && <p className="fmr-practica-tipos">{tipos.map(tipo => <span key={tipo}>{tipo}</span>)}</p>}
      </div>
    </div>
  </TarjetaResultado>;
}

function InformePractica({ practice, topics, deshabilitado, onAbrir, onPracticeMissed, onReviewTopic, onPlanReview }: Acciones & {
  practice: StudyPractice; topics: readonly { id: string; title: string }[];
}) {
  const nombre = nombrePractica(practice.kind);
  const informe = buildPracticeReport(practice, Object.fromEntries(topics.map(topic => [topic.id, topic.title])));
  const total = informe.items.length, bien = informe.counts.ACHIEVED, pendientes = informe.counts.PENDING;
  const repasar = informe.missed.length;
  const conocidos = (ids: readonly string[]) => ids.filter(id => topics.some(topic => topic.id === id));
  const fallados = conocidos(informe.missedTopicIds);
  const temaRepaso = fallados[0] ?? conocidos(informe.topics.map(topic => topic.topicId))[0];
  const mensaje = pendientes && !repasar ? 'La devolución de tus desarrollos todavía no llegó. Abrí tus respuestas para verla o reintentarla.'
    : !repasar ? 'Todo bien: lo que practicaste queda firme.'
      : bien >= total / 2 ? 'Vas en camino. Con otra práctica queda firme.'
        : 'Todavía cuesta. Conviene repasar el tema antes de volver a practicar.';
  const foxy = !repasar && !pendientes ? rediseñoFoxy.exito : rediseñoFoxy.libros;
  const meta = [`${informe.topics.length} ${informe.topics.length === 1 ? 'tema' : 'temas'}`,
    repasar ? `${repasar} para repasar` : 'Nada para repasar', ...(pendientes ? [`${pendientes} sin devolución`] : [])];
  const dudas = informe.unsureRight.length + informe.unsureWrong.length;
  return <TarjetaResultado icono="progress" tipo={`Informe de ${nombre.articulo}`} titulo={`${bien} de ${total} bien`} meta={meta}
    pie={<>
      {fallados.length > 0 && onPracticeMissed && <Boton variante="primario" disabled={deshabilitado} onClick={() => onPracticeMissed(fallados)}>
        <FoxmindIcon name="refresh" />Practicar sólo lo que fallé</Boton>}
      {temaRepaso && onReviewTopic && <Boton variante={fallados.length ? undefined : 'primario'} disabled={deshabilitado} onClick={() => onReviewTopic(temaRepaso)}>
        <FoxmindIcon name="lightbulb" />Repasar este tema</Boton>}
      {onPlanReview && <Boton disabled={deshabilitado} onClick={() => onPlanReview(fallados.length ? fallados : conocidos(informe.topics.map(topic => topic.topicId)))}>
        <FoxmindIcon name="calendar" />Agendar un repaso</Boton>}
      <Boton variante="plano" disabled={deshabilitado} onClick={() => onAbrir(practice.id)}><FoxmindIcon name="eye" />Ver tus respuestas</Boton>
    </>}>
    <div className="fmr-informe">
      <div className="fmr-informe-nota">
        <img src={foxy.src} width={foxy.width} height={foxy.height} alt="" aria-hidden="true" />
        <div><p className="fmr-informe-num"><b>{bien}</b> de {total}</p><p>{mensaje}</p></div>
      </div>
      <div>
        <h4>Por tema</h4>
        {informe.topics.map(topic => <div key={topic.topicId} className="fmr-informe-tema">
          <span>{topic.title}</span>
          <span className="fmr-informe-barra" role="progressbar" aria-valuenow={topic.achieved} aria-valuemin={0} aria-valuemax={topic.total} aria-label={topic.title}>
            <i style={{ width: `${(topic.achieved / topic.total) * 100}%` }} />
          </span>
          <b>{topic.achieved} de {topic.total}</b>
        </div>)}
      </div>
      <div>
        <h4>Qué pasó en los errores</h4>
        {informe.errors.length || dudas ? <>
          {informe.errors.map(error => <div key={error.type} className="fmr-informe-error"><b>{error.numbers.length}</b><span>{error.label}</span></div>)}
          {informe.unsureWrong.length > 0 && <div className="fmr-informe-error"><b>{informe.unsureWrong.length}</b><span>Con duda y para repasar</span></div>}
          {informe.unsureRight.length > 0 && <div className="fmr-informe-error"><b>{informe.unsureRight.length}</b><span>Bien, pero con duda</span></div>}
        </> : <p className="fmr-informe-tenue">{repasar ? 'No hay un tipo de error que se repita.' : 'No hubo errores.'}</p>}
      </div>
    </div>
    {repasar > 0 && <details className="fmr-informe-det">
      <summary>{repasar === 1 ? 'Ver la pregunta para repasar' : `Ver las ${repasar} preguntas para repasar`}</summary>
      {informe.missed.map(item => <div key={item.question.id} className="fmr-informe-rep">
        <span aria-hidden="true"><FoxmindIcon name="close" /></span>
        <div><strong>{item.question.prompt}</strong>
          <small>{practiceReportOutcomeLabels[item.outcome]}.{item.unsure ? ' Marcaste «no estoy seguro».' : ''} {item.evaluation?.nextTime ?? item.question.explanation ?? ''}</small></div>
      </div>)}
    </details>}
  </TarjetaResultado>;
}
