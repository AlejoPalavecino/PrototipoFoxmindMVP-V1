import { useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Segmentado } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyLinea, FoxyMarkdown } from '../../../../../shared-ui/markdown';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { FoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { readTeacherLessonPhase, readTeacherLessonTime, readTeacherRubric, teacherTextSections } from '../resources/teacher-planning-model';

// Corte 6 de fidelidad: el cuerpo de las tarjetas de Foxy como la maqueta (flujos.css: .pl-*, .rb-*, .ap-*).
// Se lee el mismo Markdown que guarda Foxy: no cambia lo que pide ni lo que devuelve la IA. Si no se puede leer
// con su forma, queda el texto como antes.

type Question = FoxyQuiz['questions'][number];
const esDesarrollo = (question: Question): question is Extract<Question, { criteria: string[] }> => 'criteria' in question;

/** Plan de clase: barra de tiempos, momentos con sus minutos y el resto de las secciones en bloques. */
export function PlanCuerpo({ markdown }: { markdown: string }) {
  const tiempo = readTeacherLessonTime(markdown), partes = teacherTextSections(markdown);
  if (!partes.some(parte => parte.heading)) return <FoxyMarkdown markdown={markdown} />;
  const momentos = partes.flatMap(parte => { const fase = parte.heading && readTeacherLessonPhase(parte.heading); return fase ? [{ ...fase, cuerpo: parte.body }] : []; });
  const esMomento = (parte: (typeof partes)[number]) => !!parte.heading && !!readTeacherLessonPhase(parte.heading), primero = partes.findIndex(esMomento);
  // El objetivo y lo que hace falta antes de empezar se leen antes de los momentos; la ficha y el ticket, después.
  const antes = primero > 0 ? partes.slice(0, primero) : [], despues = partes.slice(Math.max(0, primero)).filter(parte => !esMomento(parte));
  const secciones = (lista: typeof partes) => lista.length > 0 && <div className="fmr-foxy-plan-secciones">
    {lista.map((parte, indice) => parte.heading
      ? <section key={indice} className="fmr-foxy-plan-seccion"><h4><FoxyLinea texto={parte.heading} /></h4>{parte.body && <FoxyMarkdown markdown={parte.body} />}</section>
      : parte.body ? <div key={indice} className="fmr-foxy-plan-intro"><FoxyMarkdown markdown={parte.body} /></div> : null)}
  </div>;
  return <div className="fmr-foxy-plan">
    {tiempo && <div className="fmr-foxy-plan-barra" role="img" aria-label={`Clase de ${tiempo.total} minutos: ${tiempo.segments.map(s => `${s.label}, ${s.minutes}`).join('; ')}`}>
      {tiempo.segments.map((segmento, indice) => <span key={indice} style={{ flexGrow: segmento.minutes }}><b>{segmento.minutes}'</b>{readableLine(segmento.label)}</span>)}
    </div>}
    {secciones(antes)}
    {momentos.length > 0 && <ol className="fmr-foxy-plan-momentos" aria-label="Momentos de la clase">
      {momentos.map((momento, indice) => <li key={indice}><b>{momento.minutes.replace(/\s*(?:minutos?|min\.?)$/iu, ' min')}</b><div><strong><FoxyLinea texto={momento.title} /></strong>
        {momento.cuerpo && <FoxyMarkdown markdown={momento.cuerpo} />}</div></li>)}
    </ol>}
    {secciones(despues)}
  </div>;
}

/** Rúbrica en grilla: una fila por criterio y una columna por nivel, cuando todos los criterios usan los mismos niveles. */
export function RubricaCuerpo({ markdown }: { markdown: string }) {
  const rubrica = readTeacherRubric(markdown);
  const niveles = rubrica?.criteria[0]?.levels.map(nivel => nivel.label) ?? [];
  const parejos = !!rubrica?.criteria.length && rubrica.criteria.every(criterio => criterio.levels.length === niveles.length
    && criterio.levels.every((nivel, i) => nivel.label.toLocaleLowerCase('es') === niveles[i]!.toLocaleLowerCase('es')));
  if (!rubrica || !parejos) return <FoxyMarkdown markdown={markdown} />;
  return <div className="fmr-foxy-rubrica">
    {rubrica.introduction && <FoxyMarkdown markdown={rubrica.introduction} />}
    <table>
      <caption className="fmr-solo-lector">Rúbrica: criterios y niveles</caption>
      <thead><tr><th scope="col">Criterio</th>{niveles.map(nivel => <th key={nivel} scope="col"><FoxyLinea texto={nivel} /></th>)}</tr></thead>
      <tbody>{rubrica.criteria.map((criterio, indice) => <tr key={indice}>
        <th scope="row"><FoxyLinea texto={criterio.title} /></th>
        {criterio.levels.map((nivel, j) => <td key={j} data-nivel={nivel.label}><FoxyMarkdown markdown={nivel.description} /></td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

/** El quiz con «Revisión docente» (correctas y criterios) o «Vista estudiante» (lo que ve quien lo responde). */
export function QuizCuerpo({ quiz }: { quiz: FoxyQuiz }) {
  const [vista, setVista] = useState<'docente' | 'estudiante'>('docente');
  const docente = vista === 'docente';
  return <>
    <Segmentado etiqueta="Cómo ver el quiz" clase="fmr-foxy-quiz-vista" valor={vista} onElegir={setVista}
      opciones={[{ valor: 'docente', contenido: 'Revisión docente' }, { valor: 'estudiante', contenido: 'Vista estudiante' }]} />
    <p><strong>Objetivo.</strong> <FoxyLinea texto={quiz.objective} /></p>
    <p><strong>Consigna.</strong> <FoxyLinea texto={quiz.instructions} /></p>
    <ol className="fmr-foxy-quiz" data-vista={vista}>
      {quiz.questions.map((question, index) => <li key={index}>
        <p><FoxyLinea texto={question.prompt} /></p>
        {esDesarrollo(question)
          ? docente ? <ul aria-label="Criterios de corrección">{question.criteria.map(item => <li key={item}><FoxyLinea texto={item} /></li>)}</ul>
            : <p className="fmr-foxy-quiz-renglon" aria-label="Espacio para responder">Respuesta de desarrollo</p>
          : <ul aria-label="Opciones">{question.options.map((option, i) => {
            const correcta = docente && option.correct;
            return <li key={option.text} data-correcta={correcta || undefined}>
              <span className="fmr-foxy-quiz-letra" aria-hidden="true">{correcta ? <FoxmindIcon name="check" /> : String.fromCharCode(65 + i)}</span>
              <FoxyLinea texto={option.text} />{correcta && <span className="fmr-solo-lector"> (correcta)</span>}
            </li>;
          })}</ul>}
      </li>)}
    </ol>
  </>;
}
