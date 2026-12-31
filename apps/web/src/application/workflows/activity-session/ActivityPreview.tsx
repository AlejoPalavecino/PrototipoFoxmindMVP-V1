'use client';
import { FoxyLinea } from '../../../../../shared-ui/markdown';
import { readableText } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { useState, type ReactNode } from 'react';
import { BarraEscuchar, Boton, ConsignaLegible, Dialogo, FilaArchivo, seVeEnPantalla } from '../../../../../shared-ui/rediseno/index.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { ActivityDetail } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { activityTypeLabels, EvaluationRubric, RubricaCorta } from '../../../features/activity-authoring/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { ActivityCurriculum } from './ActivityCurriculum.tsx';
import { diaHora } from './fechas-actividad.ts';

const modoDe = (activity: ActivityDetail) => activity.gradingMode ?? (activity.evaluationRubric?.length ? 'RUBRIC' : 'GRADE');
const sinRubrica = (activity: ActivityDetail) => modoDe(activity) === 'UNGRADED' ? 'Sin nota: la entrega recibe una devolución escrita.'
  : activity.type === 'ASSIGNMENT' ? 'Con una nota y una devolución escrita.' : 'Con el puntaje de cada pregunta.';

/** La actividad abierta: la consigna y, al costado, cómo se evalúa y la entrega. El estudiante ve ahí «Tu entrega». */
export function ActivityPreview({ api, activity, teacher, room, effectiveDeadlineAt, instructionsLocked = false, entrega }: {
  api: ClassroomClient; activity: ActivityDetail; teacher: boolean; room?: Detail; effectiveDeadlineAt?: string | null; instructionsLocked?: boolean; entrega?: ReactNode;
}) {
  // El cuestionario del estudiante va en una columna: «Antes de empezar» y, debajo, lo que necesita saber.
  if (!teacher && activity.type !== 'ASSIGNMENT') return <section className="fmr-act-col" aria-label="Consulta de actividad">
    {entrega}
    {activity.instructions || activity.objective || activity.teacherComment ? <HojaConsigna activity={activity} /> : null}
    <ActivityCurriculum room={room} activity={activity} />
    {activity.evaluationRubric?.length ? <ComoSeEvalua activity={activity} /> : null}
    <ActivityMaterials api={api} activity={activity} />
  </section>;
  return <section className="fmr-act-dos" data-lado={teacher ? undefined : 'ancho'} aria-label={teacher ? 'Vista previa docente' : 'Consulta de actividad'}>
    <div className="fmr-act-col">
      <HojaConsigna activity={activity} teacher={teacher} instructionsLocked={instructionsLocked} />
      <ActivityCurriculum room={room} activity={activity} />
      {teacher ? null : <ComoSeEvalua activity={activity} />}
      <ActivityMaterials api={api} activity={activity} teacher={teacher} />
      {teacher && activity.questions.length ? <PreguntasDocente activity={activity} /> : null}
    </div>
    <aside className="fmr-act-lado">
      {teacher ? <><ComoSeEvalua activity={activity} corta /><DatosEntrega activity={activity} effectiveDeadlineAt={effectiveDeadlineAt} /></> : entrega}
    </aside>
  </section>;
}

export function HojaConsigna({ activity, teacher = false, instructionsLocked = false }: { activity: ActivityDetail; teacher?: boolean; instructionsLocked?: boolean }) {
  const hayTexto = Boolean(activity.objective || activity.instructions?.trim() || activity.teacherComment);
  return <section className="fmr-act-hoja" aria-label="Consigna" data-lectura="">
    <h2 className="fmr-solo-lector">Consigna</h2>
    <small className="fmr-solo-lector">{activityTypeLabels[activity.type]}</small>
    {hayTexto ? <BarraEscuchar que="la consigna" /> : null}
    {activity.objective ? <p className="fmr-act-objetivo fmr-multilinea" data-leer=""><strong>{teacher ? 'Objetivo.' : 'Qué vas a lograr.'}</strong> {readableText(activity.objective)}</p> : null}
    {activity.instructions?.trim() ? <ConsignaLegible clase="fmr-act-lectura" texto={activity.instructions} /> : <p className="fmr-act-lectura">{instructionsLocked
      ? 'Al abrir la consigna completa se inicia tu borrador. Podés volver más tarde y confirmar la entrega cuando esté lista.'
      : 'Sin consigna adicional.'}</p>}
    {activity.teacherComment ? <p className="fmr-act-comentario fmr-multilinea" data-leer=""><strong>Comentario para el aula.</strong> {activity.teacherComment}</p> : null}
  </section>;
}

/** El docente la ve corta, con la rúbrica completa a un toque; el estudiante, entera. */
export function ComoSeEvalua({ activity, corta = false }: { activity: ActivityDetail; corta?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const rubrica = modoDe(activity) === 'RUBRIC' && activity.evaluationRubric?.length ? activity.evaluationRubric : null;
  return <section className="fmr-act-tarjeta">
    <h3>{corta ? 'Cómo se evalúa' : 'Cómo te van a evaluar'}</h3>
    {!rubrica ? <p>{sinRubrica(activity)}</p> : corta ? <>
      <RubricaCorta criteria={rubrica} />
      <button type="button" className="fmr-enlace" aria-haspopup="dialog" onClick={() => setAbierta(true)}>Ver rúbrica completa</button>
    </> : <EvaluationRubric criteria={rubrica} />}
    {abierta && rubrica ? <Dialogo titulo="Rúbrica" sub={activity.title ?? undefined} ancho onClose={() => setAbierta(false)}
      pie={<Boton variante="primario" onClick={() => setAbierta(false)}>Listo</Boton>}><EvaluationRubric criteria={rubrica} /></Dialogo> : null}
  </section>;
}

export function DatosEntrega({ activity, effectiveDeadlineAt }: { activity: ActivityDetail; effectiveDeadlineAt?: string | null }) {
  const cierra = effectiveDeadlineAt === undefined ? activity.deadlineAt : effectiveDeadlineAt;
  return <section className="fmr-act-tarjeta">
    <h3>Entrega</h3>
    <dl className="fmr-datos">
      <div><dt>Cierra</dt><dd title={activity.zone}>{cierra ? diaHora(cierra, activity.zone) : 'Sin fecha límite'}</dd></div>
      <div><dt>Después del cierre</dt><dd>{activity.allowLate ? 'Se aceptan, como tardías' : 'No se aceptan entregas'}</dd></div>
      <div><dt>Forma</dt><dd>{activity.type !== 'ASSIGNMENT' ? 'Se resuelve en FoxMind' : activity.attachmentRequired ? 'Con un archivo' : 'Texto o archivos'}</dd></div>
    </dl>
  </section>;
}

function PreguntasDocente({ activity }: { activity: ActivityDetail }) {
  return <section className="fmr-act-tarjeta fmr-act-preguntas" aria-label="Preguntas de la actividad">
    <h3>Preguntas</h3>
    <p className="fmr-act-privado"><FoxmindIcon name="lock"/>Las respuestas correctas sólo las ves vos.</p>
    <ol className="fmr-pasos">{activity.questions.map((question, index) => <li key={question.id ?? index}><div>
      <h4><FoxyLinea texto={question.prompt} /></h4>
      <p>{{DEVELOPMENT: 'Respuesta escrita', SINGLE_CHOICE: 'Una respuesta', MULTIPLE_CHOICE: 'Selección múltiple'}[question.type]} · {String(question.points).replace('.', ',')} {Number(question.points) === 1 ? 'punto' : 'puntos'}
        {question.scoringRule ? question.scoringRule === 'PARTIAL' ? ' · Puntaje parcial sin opciones incorrectas' : ' · Todas o nada' : ''}</p>
      {question.options.length ? <ul>{question.options.map((option, position) => <li key={option.id ?? position} data-correct={option.correct || undefined}>
        <FoxmindIcon name={option.correct ? 'check' : 'minus'}/><span><FoxyLinea texto={option.text} /></span>{option.correct ? <b>Correcta</b> : null}</li>)}</ul> : null}
    </div></li>)}</ol>
  </section>;
}

/** Los archivos de la consigna y los materiales vinculados, listados en la página. Sin ninguno no ocupa lugar. */
export function ActivityMaterials({ api, activity, teacher = false }: { api: ClassroomClient; activity: ActivityDetail; teacher?: boolean }) {
  if (!activity.instructionFiles.length && !activity.materials.length) return null;
  return <section className="fmr-act-tarjeta" aria-label="Materiales de la actividad">
    <h3>{teacher ? 'Materiales que les sirven' : 'Materiales que te sirven'}</h3>
    <ul className="fmr-archivos">
      {activity.instructionFiles.map(file => <FilaArchivo key={file.id} nombre={file.name} extension={file.extension}
        detalle={file.ready ? 'Archivo de la consigna' : 'No disponible: falta la revisión de seguridad'}
        href={file.ready ? api.fileUrl(file.id) : undefined} vista={file.ready && seVeEnPantalla(file.extension) ? api.fileUrl(file.id, true) : undefined} />)}
      {activity.materials.map(material => <FilaArchivo key={material.id} nombre={material.title} extension={material.extension}
        href={api.fileUrl(material.fileId)} vista={seVeEnPantalla(material.extension) ? api.fileUrl(material.fileId, true) : undefined} />)}
    </ul>
  </section>;
}
