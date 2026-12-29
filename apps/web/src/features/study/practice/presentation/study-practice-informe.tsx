import { useState, type ReactNode } from 'react';
import { readableLine } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import { studyTopicStateLabels, type StudyTopicState } from '../../../../../../../src/core/domain/study/topic-map.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { DocumentDownloads } from '../../../../../../shared-ui/document-downloads';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { Boton, claseBoton, plural, rediseñoFoxy, Segmentado } from '../../../../../../shared-ui/rediseno/index.ts';
import type { StudyPractice } from '../../model/study-contracts.ts';
import { developmentErrorLabels, developmentLevelLabels } from '../../model/study-practice-options.ts';
import type { EstadoPregunta } from '../../tools/study-hoja-preguntas.tsx';
import { listaTexto } from '../../tools/study-ventanas.ts';
import { textoDeDevolucion } from './study-practice-feedback.ts';
import { HojaDePractica } from './study-practice-hoja.tsx';
import { nombrePractica, respuestaTexto } from './study-practice-nombres.ts';
import { buildPracticeReport, practiceInQuestions, practiceQuestionList, practiceReportMarkdown, type PracticeReport, type PracticeReportItem } from './study-practice-report.ts';
import { completedPracticeAttempts } from './study-practice-results.ts';
import { cambiosDeTemas } from './study-practice-temas.ts';

type Temas = readonly { id: string; title: string }[];
export type AccionesPractica = {
  onPracticeMissed?: (topicIds: string[]) => void; onReviewTopic?: (topicId: string) => void; onPlanReview?: (topicIds: string[]) => void;
  /** Un intento nuevo con las mismas preguntas. */ onNewAttempt?: (id: string) => Promise<void> | void;
};
const titulos = (topics: Temas) => Object.fromEntries(topics.map(topic => [topic.id, topic.title]));
const estados: Readonly<Record<PracticeReportItem['outcome'], EstadoPregunta>> = { ACHIEVED: 'bien', PARTIAL: 'parcial', REVIEW: 'mal', PENDING: 'res' };

/** Es una orientación para seguir: nunca una nota académica (D2). */
function mensaje(informe: PracticeReport, firme: boolean, leida: boolean) {
  const { ACHIEVED: bien, PARTIAL: parcial, PENDING: pendientes } = informe.counts, corregidas = informe.items.length - pendientes, parte = corregidas ? (bien + parcial / 2) / corregidas : 0;
  if (!corregidas) return [leida ? 'Foxy ya leyó lo que escribiste.' : 'Falta que Foxy lea lo que escribiste.', rediseñoFoxy.libros] as const;
  if (parte >= .8) return [firme ? 'Lo que practicaste queda firme.' : 'Te salió muy bien. Una práctica más y queda firme.', rediseñoFoxy.exito] as const;
  return parte >= .5 ? ['Vas en camino. Con otra práctica queda firme.', rediseñoFoxy.warm] as const
    : ['Todavía cuesta. Conviene repasar el tema antes de volver a practicar.', rediseñoFoxy.pensando] as const;
}
const Etiqueta = ({ estado }: { estado: StudyTopicState }) => <span className="fmr-es-etq" data-estado={estado}>{studyTopicStateLabels[estado]}</span>;

/** Una pregunta del informe: cómo salió, qué respondió, cuál era la correcta y, en lo escrito, la devolución de Foxy con su cita. */
function Pregunta({ item, practice, leida }: { item: PracticeReportItem; practice: StudyPractice; leida: boolean }) {
  const { question, evaluation, outcome } = item, desarrollo = question.type === 'DEVELOPMENT';
  const nivel = desarrollo ? outcome === 'PENDING' ? leida ? 'Foxy la leyó' : 'Todavía sin leer' : developmentLevelLabels[outcome]
    : outcome === 'ACHIEVED' ? 'Correcta' : outcome === 'PARTIAL' ? 'Parcialmente correcta' : outcome === 'REVIEW' ? 'Para repasar' : 'Sin corregir';
  const correctas = question.options?.filter(option => question.correctOptionIds?.includes(option.id)).map(option => readableLine(option.text)) ?? [];
  const justificacion = question.type === 'TRUE_FALSE' ? practice.justifications?.[question.id] : undefined;
  return <li className="fmr-es-fila" data-estado={estados[outcome]}>
    <i aria-hidden="true">{outcome === 'ACHIEVED' ? <FoxmindIcon name="check" /> : item.number}</i>
    <div>
      <h5>{readableLine(question.prompt)}</h5>
      <p className="fmr-es-linea"><b>{nivel}</b>{item.unsure && <span>No estabas seguro</span>}
        {evaluation?.errorType && <span>{`Tipo de error: ${developmentErrorLabels[evaluation.errorType]}`}</span>}</p>
      <p><b>Respondiste:</b> {respuestaTexto(practice, question.id)}</p>
      {justificacion && <p><b>Tu explicación:</b> {justificacion}</p>}
      {outcome !== 'ACHIEVED' && correctas.length > 0 && <p><b>{correctas.length > 1 ? 'Las correctas:' : 'La correcta:'}</b> {listaTexto(correctas)}</p>}
      {question.explanation && <FoxyMarkdown markdown={question.explanation} />}
      {evaluation?.strengths && <p><b>Lo que estuvo bien:</b> {evaluation.strengths}</p>}
      {evaluation?.missing && <p><b>Lo que faltó:</b> {evaluation.missing}</p>}
      {evaluation?.sourceQuote && <blockquote className="fmr-extracto">«{evaluation.sourceQuote}»</blockquote>}
      {evaluation?.nextTime && <p><b>La próxima vez:</b> {evaluation.nextTime}</p>}
      {!!question.criteria?.length && <><p><b>Para que esté completa:</b></p><ul>{question.criteria.map((criterio, i) => <li key={i}>{criterio}</li>)}</ul></>}
    </div>
  </li>;
}

/** El informe de un intento, tomado de `informe` en design/estudio-herramientas/js/resultados.js. Se arma sin IA, con lo que ya tiene la práctica. */
export function InformePractica({ practice, practices, topics, leyendo, onDevolucion, pie }: {
  practice: StudyPractice; practices: readonly StudyPractice[]; topics: Temas;
  /** Foxy está leyendo lo escrito. */ leyendo?: boolean; onDevolucion?: () => void;
  /** Los próximos pasos, para el intento que se está viendo. */ pie?: (intento: StudyPractice) => ReactNode;
}) {
  const intentos = completedPracticeAttempts(practice, [...practices]), [visto, setVisto] = useState(practice.id);
  const intento = intentos.find(item => item.id === visto) ?? practice, nombre = nombrePractica(intento.kind);
  const informe = buildPracticeReport(intento, titulos(topics)), total = informe.items.length, repasar = informe.missed.length;
  const [ver, setVer] = useState<'repasar' | 'todas'>(), vista = ver ?? (repasar ? 'repasar' : 'todas');
  const cambios = cambiosDeTemas(intento, practices, topics), leida = (intento.feedback as { status?: unknown } | undefined)?.status === 'COMPLETE' || typeof intento.feedback === 'string';
  const [texto, foxy] = mensaje(informe, cambios.every(cambio => cambio.despues === 'MASTERED'), leida), corregidas = total - informe.counts.PENDING;
  const lista = vista === 'todas' ? informe.items : informe.missed, resumen = textoDeDevolucion(intento, informe);
  const hayTexto = intento.questions.some(question => (question.type === 'DEVELOPMENT' && typeof intento.answers?.[question.id] === 'string' && !!String(intento.answers[question.id]).trim())
    || (question.type === 'TRUE_FALSE' && !!intento.justifications?.[question.id]?.trim()));
  const falta = hayTexto && !leida;
  return <div className="fmr-es-informe">
    {intentos.length > 1 && <Segmentado clase="fmr-acts-filtros" etiqueta="Qué intento ver" valor={intento.id} onElegir={setVisto}
      opciones={intentos.map(item => ({ valor: item.id, contenido: `Intento ${item.attemptNumber ?? 1}` }))} />}
    <div className="fmr-es-inf-cab">
      <div>
        <p className="fmr-es-inf-num"><b>{corregidas ? informe.counts.ACHIEVED : total}</b>
          <span>{corregidas ? `de ${total}` : total === 1 ? nombre.unidad : nombre.unidades}</span></p>
        <p className="fmr-es-inf-t">{texto}</p>
        {intento.kind === 'MOCK_EXAM' && <p>Es un simulacro: no lleva nota.</p>}
      </div>
      <img src={foxy.src} width={foxy.width} height={foxy.height} alt="" />
    </div>
    <div className="fmr-es-inf-hoja" aria-hidden="true"><HojaDePractica practice={intento} answers={intento.answers ?? {}} resultado={informe.items.map(item => estados[item.outcome])} fila /></div>
    {falta && <div className="fmr-es-lee">
      {leyendo ? <p role="status">Foxy está leyendo lo que escribiste.</p> : <>
        <p>Falta la devolución de lo que escribiste.</p>
        {onDevolucion && <Boton tamano="ch" onClick={onDevolucion}>Pedir la devolución</Boton>}
      </>}
    </div>}
    {resumen && <div className="fmr-es-lee"><FoxyMarkdown markdown={resumen} /></div>}
    {cambios.length > 0 && <section>
      <h4>Cómo quedó cada tema</h4>
      <ul className="fmr-es-cambios">{cambios.map(({ topicId, title, antes, despues }) => <li key={topicId} className="fmr-es-fila">
        <b>{title}</b>
        <span>{antes === despues ? <>Sigue <Etiqueta estado={antes} /></>
          : <><Etiqueta estado={antes} /><span className="fmr-solo-lector"> pasó a </span><FoxmindIcon name="arrow-right" /><Etiqueta estado={despues} /></>}</span>
      </li>)}</ul>
    </section>}
    {(informe.errors.length > 0 || informe.unsureRight.length + informe.unsureWrong.length > 0) && <section>
      <h4>Qué mirar</h4>
      <ul className="fmr-es-mirar">
        {informe.errors.map(error => <li key={error.type}><b>{error.label}:</b> {practiceQuestionList(error.numbers)}.</li>)}
        {informe.unsureRight.length > 0 && <li>Acertaste con duda {practiceInQuestions(informe.unsureRight)}. Conviene repasar ese contenido para afirmarlo.</li>}
        {informe.unsureWrong.length > 0 && <li>Fallaste con duda {practiceInQuestions(informe.unsureWrong)}. Tu duda era una buena señal.</li>}
      </ul>
    </section>}
    <section>
      <div className="fmr-es-filtro">
        <h4>{`Tus ${nombre.unidades}`}</h4>
        <Segmentado clase="fmr-acts-filtros" etiqueta="Qué ver" valor={vista} onElegir={setVer}
          opciones={[{ valor: 'repasar', contenido: `Para repasar (${repasar})` }, { valor: 'todas', contenido: `${nombre.todas === 'todos' ? 'Todos' : 'Todas'} (${total})` }]} />
      </div>
      {lista.length ? <ol className="fmr-es-revisa">{lista.map(item => <Pregunta key={item.question.id} item={item} practice={intento} leida={leida} />)}</ol> : <p>No quedó nada para repasar.</p>}
    </section>
    {pie?.(intento)}
  </div>;
}

/** Los próximos pasos del informe: practicar lo que falló, repasar, organizar el repaso, volver a hacerla y descargarla. */
export function AccionesInforme({ practice, topics, deshabilitado, onPracticeMissed, onReviewTopic, onPlanReview, onNewAttempt, children }: AccionesPractica & {
  practice: StudyPractice; topics: Temas; deshabilitado: boolean; children?: ReactNode;
}) {
  const informe = buildPracticeReport(practice, titulos(topics)), nombre = nombrePractica(practice.kind), temas = informe.topics.map(topic => topic.topicId);
  const conocidos = (ids: readonly string[]) => ids.filter(id => topics.some(topic => topic.id === id));
  const fallados = conocidos(informe.missedTopicIds), practicar = fallados.length > 0 && !!onPracticeMissed;
  return <div className="fmr-acc">
    {practicar && <Boton tamano="ch" variante="primario" disabled={deshabilitado} onClick={() => onPracticeMissed(fallados)}><FoxmindIcon name="pencil" />Practicar lo que falló</Boton>}
    {fallados.length > 0 && onReviewTopic && <Boton tamano="ch" disabled={deshabilitado} onClick={() => onReviewTopic(fallados[0]!)}>
      <FoxmindIcon name="lightbulb" />{fallados.length > 1 ? 'Repasar un tema' : 'Repasar este tema'}</Boton>}
    {onPlanReview && <Boton tamano="ch" variante={practicar ? undefined : 'primario'} disabled={deshabilitado} onClick={() => onPlanReview(fallados.length ? fallados : conocidos(temas))}>
      <FoxmindIcon name="calendar" />Organizar mi repaso</Boton>}
    {onNewAttempt && <Boton tamano="ch" disabled={deshabilitado} onClick={() => void onNewAttempt(practice.id)}>
      <FoxmindIcon name="refresh" />{nombre.unidad === 'ejercicio' ? 'Volver a hacerlos' : 'Volver a responder'}</Boton>}
    <DocumentDownloads title={`Informe: ${practice.title ?? nombre.tipo}`} kind="Informe de práctica" botonClase={claseBoton({ tamano: 'ch' })}
      markdown={practiceReportMarkdown(practice, informe, id => respuestaTexto(practice, id))} />
    {children}
  </div>;
}
export const resumenInforme = (practice: StudyPractice) => plural(practice.questions.length, nombrePractica(practice.kind).unidad, nombrePractica(practice.kind).unidades);
