import { useEffect, useRef } from 'react';
import { creationPresentation } from '../../../../../shared-ui/creation-presentation';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AccionesRespuesta, Boton, claseBoton, CuerpoApunte, FuentesChat, TarjetaResultado, type FuenteChat } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyMarkdown } from '../../../../../shared-ui/markdown';
import { DocumentDownloads } from '../../../../../shared-ui/document-downloads';
import { readableLine, readableText, resourceBodyWithoutRepeatedTitle } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { teacherPlanningSheet } from '../resources/teacher-planning-sheet.ts';
import { foxyQuizComposition, readFoxyQuiz, type FoxyQuiz } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import type { FoxyCitation, FoxyTurn } from '../api/foxy-client.ts';
import { formatFoxyModelMarkdown } from './foxy-markdown-format';
import { PlanCuerpo, QuizCuerpo, RubricaCuerpo } from './foxy-resultado-cuerpo.tsx';
import { foxyPlanOptions } from '../../../../../../src/core/domain/foxy/foxy-tool-lines.ts';
import { ajustesPedido, foxyVentanas, herramientaDePedido } from '../tools/foxy-ventanas.ts';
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
  if (!quiz) return `${readableLine(titulo)}\n\n${readableText(resourceBodyWithoutRepeatedTitle(titulo, formatFoxyModelMarkdown(markdown)))}`;
  const preguntas = quiz.questions.map((question, index) => {
    const cuerpo = esDesarrollo(question) ? question.criteria.map(item => `   • Criterio: ${readableLine(item)}`)
      : question.options.map((option, i) => `   ${String.fromCharCode(97 + i)}) ${readableLine(option.text)}${option.correct ? ' (correcta)' : ''}`);
    return [`${index + 1}. ${readableLine(question.prompt)}`, ...cuerpo].join('\n');
  });
  return [titulo, `Objetivo: ${readableLine(quiz.objective)}`, `Consigna: ${readableLine(quiz.instructions)}`, ...preguntas].join('\n\n');
}

const COPIADO = { listo: 'Copiamos el resultado.', fallo: 'No pudimos copiar. Abrí «Ver en grande» y seleccioná el texto.' };

/** Las citas del turno como fuentes numeradas del chat común, con el extracto de 9e cuando Foxy lo dio. */
export const fuentesDeCitas = (citas: readonly FoxyCitation[]): FuenteChat[] => citas.map(cita => ({
  id: cita.id, nombre: cita.sourceTitle ?? cita.documentTitle ?? 'Fuente',
  donde: [cita.sourceTitle ? cita.documentTitle : null, cita.page ? `página ${cita.page}` : null].filter(Boolean).join(' · ') || undefined,
  extracto: cita.excerpt ?? 'Foxy no citó un fragmento exacto de esta fuente.',
}));

/** El cuerpo según lo que creó Foxy (corte 6 de fidelidad): plan, rúbrica o apunte en bloques; el resto, como texto. */
function CuerpoTexto({ purpose, markdown }: { purpose?: string; markdown: string }) {
  if (purpose === 'LESSON_PLAN') return <PlanCuerpo markdown={markdown} />;
  if (purpose === 'RUBRIC') return <RubricaCuerpo markdown={markdown} />;
  if (purpose && ['NOTE', 'STUDY_MATERIAL', 'SUMMARY', 'REVIEW'].includes(purpose)) return <CuerpoApunte markdown={markdown} />;
  return <div><FoxyMarkdown markdown={markdown} /></div>;
}

/** La herramienta de un pedido sin línea propia, para darle su color. */
const creacionDe: Readonly<Record<string, string>> = { LESSON_PLAN: 'PLAN', RUBRIC: 'RUBRIC', ACTIVITY_IDEAS: 'ACTIVITY', STUDY_MATERIAL: 'NOTE', SUMMARY: 'NOTE', REVIEW: 'NOTE' };

export type SumarPlanAgenda = (plan: { titulo: string; minutos: number }, cita: CitaAgenda) => Promise<ResultadoAgenda>;

export function ResultadoFoxy({ turn, answer, titulo, destinos = [], fuentes, onCargarFuentes, onAbrir, onLlevar, onOtra, onAjuste, onCambiar, otraDeshabilitada = false, onAgenda, onIr }: {
  turn: FoxyTurn; answer: Answer; titulo: string;
  /** Aulas donde ya está la creación, del catálogo de Creaciones. */
  destinos?: readonly string[];
  /** Citas del turno; sin cargar todavía, `undefined`. */
  fuentes?: readonly FoxyCitation[];
  /** Pide las citas una sola vez, al mostrarse la tarjeta. */
  onCargarFuentes?: () => void;
  onAbrir: () => void;
  /** «Llevar al aula»: guarda el recurso si hace falta y abre su ventana (FX-12). Sin un aula activa no se ofrece. */
  onLlevar?: () => void;
  onOtra?: () => void; otraDeshabilitada?: boolean;
  /** Un ajuste corto sobre el mismo pedido, y volver a abrir su ventana. */
  onAjuste?: (pedido: string) => void; onCambiar?: () => void;
  /** Sólo el plan de clase se suma a la agenda (FX-8). */
  onAgenda?: SumarPlanAgenda; onIr?: (href: string) => void;
}) {
  const minutos = Number(foxyPlanOptions(turn.message)?.minutes ?? 60);
  const quiz = turn.purpose === 'ACTIVITY_IDEAS' ? readFoxyQuiz(answer.markdown) : null;
  const presentacion = quiz ? { label: 'Quiz', icon: 'list-checks' as const } : creationPresentation(turn.purpose);
  const meta = [...(quiz ? [foxyQuizComposition(quiz)] : []), ...destinos.map(nombre => `En ${nombre}`)];
  const herramienta = herramientaDePedido(turn.message, quiz ? 'QUIZ' : creacionDe[turn.purpose]), ajustes = onAjuste ? ajustesPedido(turn.message) : [];
  const pedidas = useRef(false);
  useEffect(() => {
    if (fuentes || !onCargarFuentes || pedidas.current) return;
    pedidas.current = true; onCargarFuentes();
  }, [fuentes, onCargarFuentes]);
  const cuerpo = quiz ? <QuizCuerpo quiz={quiz} /> : <CuerpoTexto purpose={turn.purpose} markdown={resourceBodyWithoutRepeatedTitle(titulo, formatFoxyModelMarkdown(answer.markdown))} />;
  return <div className="fmr-foxy-creacion" data-tono={herramienta ? foxyVentanas[herramienta].tono : 'lago'}>
    <TarjetaResultado icono={presentacion.icon} tipo={quiz || !herramienta ? presentacion.label : foxyVentanas[herramienta].corto} titulo={titulo} meta={meta} pie={<>
      {onLlevar && <Boton tamano="ch" variante="primario" onClick={onLlevar}><FoxmindIcon name="school" />Llevar al aula</Boton>}
      <Boton tamano="ch" variante={onLlevar ? undefined : 'primario'} onClick={onAbrir}><FoxmindIcon name="pencil" />Editar y guardar</Boton>
      {onCambiar && <Boton tamano="ch" disabled={otraDeshabilitada} onClick={onCambiar}><FoxmindIcon name="sliders-horizontal" />Cambiar el pedido</Boton>}
      {onAgenda && turn.purpose === 'LESSON_PLAN' && <SumarAgenda titulo={titulo} minutos={minutos} onIr={onIr}
        onSumar={cita => onAgenda({ titulo, minutos }, cita)} />}
      {!quiz && <DocumentDownloads title={titulo} markdown={answer.markdown} kind={presentacion.label} botonClase={claseBoton({ tamano: 'ch' })}
        sheet={teacherPlanningSheet(turn.purpose, titulo, resourceBodyWithoutRepeatedTitle(titulo, answer.markdown))} />}
    </>}>{cuerpo}</TarjetaResultado>
    {fuentes && <FuentesChat fuentes={fuentesDeCitas(fuentes)} />}
    <AccionesRespuesta texto={foxyResultadoTexto(titulo, answer.markdown)} textos={COPIADO} onOtra={onOtra} otraDeshabilitada={otraDeshabilitada} />
    {ajustes.length > 0 && <div className="fmr-foxy-ajustes" role="group" aria-label="Pedile un ajuste">
      <span>Pedile un ajuste. Cada uno usa saldo de IA.</span>
      {ajustes.map(ajuste => <Boton key={ajuste.texto} tamano="ch" disabled={otraDeshabilitada} onClick={() => onAjuste!(ajuste.pedido)}>{ajuste.texto}</Boton>)}
    </div>}
  </div>;
}
