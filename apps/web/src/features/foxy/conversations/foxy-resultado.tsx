import { useEffect, useRef, useState } from 'react';
import { creationPresentation } from '../../../../../shared-ui/creation-presentation';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AccionesMensaje, Boton, claseBoton, FuentesChat, TarjetaResultado, useAvisosSiHay, type FuenteChat } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyMarkdown } from '../../../../../shared-ui/markdown';
import { DocumentDownloads } from '../../../../../shared-ui/document-downloads';
import { resourceBodyWithoutRepeatedTitle } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { teacherPlanningSheet } from '../resources/teacher-planning-sheet.ts';
import { foxyQuizComposition, readFoxyQuiz, type FoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import type { FoxyCitation, FoxyTurn } from '../api/foxy-client.ts';
import { formatFoxyModelMarkdown } from './foxy-markdown-format';
import { foxyPlanOptions } from '../../../../../../src/core/domain/foxy/foxy-tool-lines.ts';
import { SumarAgenda, type CitaAgenda, type ResultadoAgenda } from './foxy-agenda.tsx';

// Corte 9, parte 9f.1: el resultado de una herramienta se ve en una tarjeta ancha dentro del hilo (REQ-005),
// con «Ver en grande», «Copiar» y «Otra versión» (FX-9). El recurso editable se crea recién en la primera acción
// que lo necesita, «Editar y guardar» o el traspaso a Actividades (FX-12): leer, ampliar o copiar no lo crea.

type Answer = NonNullable<FoxyTurn['answer']>;
type Question = FoxyQuiz['questions'][number];
const esDesarrollo = (question: Question): question is Extract<Question, { criteria: string[] }> => 'criteria' in question;

/** Texto plano para el portapapeles: el título y el contenido, el quiz con sus respuestas marcadas. */
export function foxyResultadoTexto(titulo: string, markdown: string): string {
  const quiz = readFoxyQuiz(markdown);
  if (!quiz) return `${titulo}\n\n${markdown.trim()}`;
  const preguntas = quiz.questions.map((question, index) => {
    const cuerpo = esDesarrollo(question) ? question.criteria.map(item => `   - Criterio: ${item}`)
      : question.options.map(option => `   ${option.correct ? '[x]' : '[ ]'} ${option.text}`);
    return [`${index + 1}. ${question.prompt}`, ...cuerpo].join('\n');
  });
  return [titulo, `Objetivo: ${quiz.objective}`, `Consigna: ${quiz.instructions}`, ...preguntas].join('\n\n');
}

/** El quiz dentro de la tarjeta: cada pregunta con sus opciones y la correcta marcada, o los criterios de desarrollo. */
export function FoxyQuizCuerpo({ quiz }: { quiz: FoxyQuiz }) {
  return <>
    <p><strong>Objetivo.</strong> {quiz.objective}</p>
    <p><strong>Consigna.</strong> {quiz.instructions}</p>
    <ol className="fmr-foxy-quiz">
      {quiz.questions.map((question, index) => <li key={index}>
        <p>{question.prompt}</p>
        {esDesarrollo(question)
          ? <ul aria-label="Criterios de corrección">{question.criteria.map(item => <li key={item}>{item}</li>)}</ul>
          : <ul aria-label="Opciones">{question.options.map(option => <li key={option.text} data-correcta={option.correct || undefined}>
            {option.correct && <FoxmindIcon name="check" />}{option.text}{option.correct && <span className="fmr-solo-lector"> (correcta)</span>}
          </li>)}</ul>}
      </li>)}
    </ol>
  </>;
}

/** «Copiar» avisa si el portapapeles aceptó el texto: con un aviso emergente dentro del armazón, o en la tarjeta. */
function useCopiar(texto: string) {
  const avisar = useAvisosSiHay();
  const [aviso, setAvisoEnTarjeta] = useState(''), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const setAviso = (texto: string) => {
    if (avisar && texto) avisar({ tipo: texto.startsWith('No pudimos') ? 'error' : 'ok', titulo: texto });
    else setAvisoEnTarjeta(texto);
  };
  const copiar = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard?.writeText) { setAviso('No pudimos copiar. Abrí «Ver en grande» y seleccioná el texto.'); return; }
    void clipboard.writeText(texto).then(() => setAviso('Copiamos el resultado.'), () => setAviso('No pudimos copiar. Abrí «Ver en grande» y seleccioná el texto.'));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(''), 4000);
  };
  return { aviso, copiar };
}

/** Las citas del turno como fuentes numeradas del chat común, con el extracto de 9e cuando Foxy lo dio. */
export const fuentesDeCitas = (citas: readonly FoxyCitation[]): FuenteChat[] => citas.map(cita => ({
  id: cita.id, nombre: cita.sourceTitle ?? cita.documentTitle ?? 'Fuente',
  donde: [cita.sourceTitle ? cita.documentTitle : null, cita.page ? `página ${cita.page}` : null].filter(Boolean).join(' · ') || undefined,
  extracto: cita.excerpt ?? 'Foxy no citó un fragmento exacto de esta fuente.',
}));

export type SumarPlanAgenda = (plan: { titulo: string; minutos: number }, cita: CitaAgenda) => Promise<ResultadoAgenda>;

export function ResultadoFoxy({ turn, answer, titulo, destinos = [], fuentes, onCargarFuentes, onAbrir, onHandoff, onOtra, otraDeshabilitada = false, onAgenda, onIr, puedeActividad = false }: {
  turn: FoxyTurn; answer: Answer; titulo: string;
  /** Aulas donde ya está la creación, del catálogo de Creaciones. */
  destinos?: readonly string[];
  /** Citas del turno; sin cargar todavía, `undefined`. */
  fuentes?: readonly FoxyCitation[];
  /** Pide las citas una sola vez, al mostrarse la tarjeta. */
  onCargarFuentes?: () => void;
  onAbrir: () => void;
  onHandoff?: (mode: 'ACTIVITY' | 'RUBRIC') => void;
  onOtra?: () => void; otraDeshabilitada?: boolean;
  /** Sólo el plan de clase se suma a la agenda (FX-8). */
  onAgenda?: SumarPlanAgenda; onIr?: (href: string) => void;
  /** Hay un aula activa donde puede crear actividades (docente): sólo entonces se ofrece «Convertir en actividad». */
  puedeActividad?: boolean;
}) {
  const minutos = Number(foxyPlanOptions(turn.message)?.minutes ?? 60);
  const quiz = turn.purpose === 'ACTIVITY_IDEAS' ? readFoxyQuiz(answer.markdown) : null;
  const presentacion = quiz ? { label: 'Quiz', icon: 'list-checks' as const } : creationPresentation(turn.purpose);
  const meta = [...(quiz ? [foxyQuizComposition(quiz)] : []), ...destinos.map(nombre => `En ${nombre}`)];
  const { aviso, copiar } = useCopiar(foxyResultadoTexto(titulo, answer.markdown));
  const pedidas = useRef(false);
  useEffect(() => {
    if (fuentes || !onCargarFuentes || pedidas.current) return;
    pedidas.current = true; onCargarFuentes();
  }, [fuentes, onCargarFuentes]);
  const cuerpo = quiz ? <FoxyQuizCuerpo quiz={quiz} />
    : <div><FoxyMarkdown markdown={formatFoxyModelMarkdown(answer.markdown)} /></div>;
  return <>
    <TarjetaResultado icono={presentacion.icon} tipo={presentacion.label} titulo={titulo} meta={meta} pie={<>
      <Boton tamano="ch" variante="primario" onClick={onAbrir}><FoxmindIcon name="pencil" />Editar y guardar</Boton>
      {onHandoff && turn.purpose === 'RUBRIC' && <Boton tamano="ch" onClick={() => onHandoff('RUBRIC')}><FoxmindIcon name="edit" />Usar rúbrica en una actividad</Boton>}
      {onAgenda && turn.purpose === 'LESSON_PLAN' && <SumarAgenda titulo={titulo} minutos={minutos} onIr={onIr}
        onSumar={cita => onAgenda({ titulo, minutos }, cita)} />}
      {onHandoff && turn.purpose === 'ACTIVITY_IDEAS' && <Boton tamano="ch" onClick={() => onHandoff('ACTIVITY')}><FoxmindIcon name="edit" />Preparar en Actividades</Boton>}
      {/* Guarda el recurso si hace falta y abre el traspaso: el aula, la unidad y los criterios los elige quien enseña (FX-12). */}
      {onHandoff && puedeActividad && turn.purpose === 'LESSON_PLAN' && <Boton tamano="ch" onClick={() => onHandoff('ACTIVITY')}><FoxmindIcon name="edit" />Convertir en actividad</Boton>}
      {!quiz && <DocumentDownloads title={titulo} markdown={answer.markdown} kind={presentacion.label} botonClase={claseBoton({ tamano: 'ch' })}
        sheet={teacherPlanningSheet(turn.purpose, titulo, resourceBodyWithoutRepeatedTitle(titulo, answer.markdown))} />}
    </>}>{cuerpo}</TarjetaResultado>
    {fuentes && <FuentesChat fuentes={fuentesDeCitas(fuentes)} />}
    <AccionesMensaje onCopiar={copiar} onOtra={onOtra} otraDeshabilitada={otraDeshabilitada} />
    <p className="fmr-foxy-copiado" role="status" aria-live="polite">{aviso}</p>
  </>;
}
