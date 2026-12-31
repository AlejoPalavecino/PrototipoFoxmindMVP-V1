import type { StudyRun as Run } from '../../model/study-commands.ts';
import { useEffect, useRef, useState } from 'react';
import type { StudyPractice, StudySource } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { FoxyCapa, PapelFoxy } from '../../../../../../shared-ui/rediseno/herramientas/index.ts';
import { Boton, Nota, claseBoton, rediseñoFoxy } from '../../../../../../shared-ui/rediseno/index.ts';
import { SheetPdfButton } from '../../../../../../shared-ui/document-downloads';
import { commitChatTiming, clearChatTiming } from '../../../../shared/chat-timing.ts';
import { studyPracticeSheet } from '../../model/study-sheets.ts';
import { practiceCorrectsImmediately } from '../../model/study-practice-options.ts';
import { fichaEstudio } from '../../tools/study-tool-catalog.ts';
import { StudyReferencedMaterialsDialog } from '../../ui/study-referenced-materials-dialog';
import { pedirDevolucion } from '../study-practice-devolucion.ts';
import { renderStudyPracticeFooter } from './study-practice-footer.tsx';
import { estadoDePregunta, etiquetaDePregunta, HojaDePractica } from './study-practice-hoja.tsx';
import { AccionesInforme, InformePractica, type AccionesPractica } from './study-practice-informe.tsx';
import { conMayuscula, nombrePractica } from './study-practice-nombres.ts';
import { renderStudyPracticeQuestion } from './study-practice-question.tsx';
import { renderStudyPracticeReview } from './study-practice-review.tsx';

/** F1: justificación de verdadero o falso y preguntas marcadas «no estoy seguro»; se guardan con las respuestas. */
type PracticeMarks = { justifications: Record<string, string>; unsure: string[] };
type Avisos = { guardar?: string; confirmar?: string; devolucion?: string; falta?: string };
const seGuarda = 'Se guarda solo. Podés cerrar y seguir después.';

/**
 * Resolver una práctica, tomado de design/estudio-herramientas/js/practica.js: una pregunta por vez y, al lado, la misma hoja que se
 * armó en la ventana, llenándose. Con la corrección después de cada una se confirma y se ve el porqué; al final, se responde todo y
 * se revisa antes de terminar. Un intento terminado muestra su informe.
 */
export function StudyPracticeView({ practice, practices = [], busy, run, onDirtyChange, onClose, onTerminada, onDevolucion, sources, topics = [], ...acciones }: AccionesPractica & {
  practice: StudyPractice; practices?: readonly StudyPractice[]; busy: boolean; run: Run;
  onDirtyChange: (v: boolean) => void; /** `true`: Foxy está leyendo lo que se escribió; se puede cerrar igual. */ onClose?: (leyendo?: boolean) => void;
  /** Se terminó y ya está el informe: quien la abrió decide dónde se ve. */ onTerminada?: (id: string) => void;
  /** Pide que Foxy lea lo escrito; devuelve por qué no se pudo. */ onDevolucion?: (id: string) => Promise<string | undefined>;
  sources?: { folderId: string; items: StudySource[] }; topics?: readonly { id: string; title: string }[];
}) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(practice.answers ?? {});
  const [marks, setMarks] = useState<PracticeMarks>(() => ({ justifications: { ...practice.justifications }, unsure: [...(practice.unsureQuestionIds ?? [])] }));
  const total = practice.questions.length, guided = practiceCorrectsImmediately(practice), finished = practice.status === 'FINALIZED';
  const checked = new Set(practice.confirmedQuestionIds ?? []);
  const answeredIn = (value: typeof answers, id: string) => { const dada = value[id]; return Array.isArray(dada) ? dada.length > 0 : typeof dada === 'string' && !!dada.trim(); };
  const answered = (id: string) => answeredIn(answers, id);
  const completa = (item: StudyPractice['questions'][number]) => (guided && item.type !== 'DEVELOPMENT' ? checked.has(item.id) : answered(item.id));
  // Al volver, se sigue donde se dejó.
  const [index, setIndex] = useState(() => Math.max(0, practice.questions.findIndex(item => !completa(item)))), [review, setReview] = useState(false);
  const [estado, setEstado] = useState(seGuarda), [avisos, setAvisos] = useState<Avisos>({}), [leyendo, setLeyendo] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const answersRef = useRef(answers), marksRef = useRef(marks);
  answersRef.current = answers;
  marksRef.current = marks;
  const changed = useRef(false), saving = useRef<Promise<boolean> | null>(null), ocupada = useRef(false), abierta = useRef(true),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null), heading = useRef<HTMLElement>(null);
  const avisar = (cambio: Avisos) => setAvisos(actual => ({ ...actual, ...cambio }));
  const nombre = nombrePractica(practice.kind), ficha = fichaEstudio(practice.kind ?? 'QUIZ') ?? fichaEstudio('QUIZ')!, unidad = conMayuscula(nombre.unidad);
  const question = practice.questions[index], faltan = practice.questions.flatMap((item, i) => (completa(item) ? [] : [i]));
  const requiresCheck = guided && !!question && question.type !== 'DEVELOPMENT' && !checked.has(question.id);
  const conTexto = practice.questions.some(item => (item.type === 'DEVELOPMENT' && answered(item.id)) || (item.type === 'TRUE_FALSE' && !!marks.justifications[item.id]?.trim()));
  const feedbackComplete = !!practice.feedback && typeof practice.feedback === 'object' && 'status' in practice.feedback && practice.feedback.status === 'COMPLETE';
  useEffect(() => {
    if (finished && conTexto && feedbackComplete) {
      commitChatTiming('study.feedback', practice.id, 'first_text');
      commitChatTiming('study.feedback', practice.id, 'final');
    }
  }, [finished, conTexto, feedbackComplete, practice.id]);
  useEffect(() => () => clearChatTiming('study.feedback', practice.id), [practice.id]);
  useEffect(() => { heading.current?.focus(); }, [index, review, finished, leyendo]);
  useEffect(() => {
    abierta.current = true;
    const before = (event: BeforeUnloadEvent) => { if (changed.current) event.preventDefault(); };
    window.addEventListener('beforeunload', before);
    return () => { abierta.current = false; if (timer.current) clearTimeout(timer.current); window.removeEventListener('beforeunload', before); };
  }, []);

  function save(force = false) {
    if (saving.current) return saving.current;
    if (!force && !changed.current) return Promise.resolve(true);
    setEstado('Guardando…');
    const request = async () => {
      try {
        let value: typeof answers, marked: PracticeMarks;
        do {
          value = answersRef.current;
          marked = marksRef.current;
          await run('SAVE_ANSWERS', { practiceId: practice.id, answers: value,
            ...(Object.keys(marked.justifications).length ? { justifications: marked.justifications } : {}),
            ...(marked.unsure.length ? { unsureQuestionIds: marked.unsure } : {}) });
        } while (value !== answersRef.current || marked !== marksRef.current);
        changed.current = false;
        onDirtyChange(false);
        setEstado('Guardado. Podés cerrar y seguir después.');
        avisar({ guardar: undefined });
        return true;
      } catch {
        setEstado('Hay respuestas sin guardar.');
        avisar({ guardar: 'No pudimos guardar la respuesta. Tus respuestas se conservan; podés reintentar.' });
        return false;
      }
    };
    saving.current = request().finally(() => { saving.current = null; });
    return saving.current;
  }
  function scheduleSave() {
    changed.current = true;
    onDirtyChange(true);
    setEstado('Guardando…');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), 900);
  }
  function change(id: string, value: string | string[]) {
    answersRef.current = { ...answersRef.current, [id]: value };
    setAnswers(answersRef.current);
    avisar({ falta: undefined, confirmar: undefined });
    scheduleSave();
  }
  function changeMarks(update: (current: PracticeMarks) => PracticeMarks) {
    marksRef.current = update(marksRef.current);
    setMarks(marksRef.current);
    scheduleSave();
  }
  function irA(i: number) { avisar({ falta: undefined, confirmar: undefined }); setReview(false); setIndex(i); }
  async function devolucion() {
    avisar({ devolucion: undefined });
    avisar({ devolucion: await (onDevolucion ?? (id => pedirDevolucion(run, id)))(practice.id) });
  }
  async function confirmAnswer() {
    const optionIds = question && answersRef.current[question.id];
    if (ocupada.current || !question) return;
    if (!Array.isArray(optionIds) || !optionIds.length) return avisar({ falta: 'Elegí una respuesta para confirmar.' });
    ocupada.current = true;
    if (timer.current) clearTimeout(timer.current);
    avisar({ confirmar: undefined });
    try {
      if (!(await save())) return;
      await run('CONFIRM_PRACTICE_ANSWER', { practiceId: practice.id, questionId: question.id, optionIds });
    } catch {
      avisar({ confirmar: 'No pudimos confirmar la respuesta. Tu selección se conserva y podés reintentar.' });
    } finally {
      ocupada.current = false;
    }
  }
  async function finish() {
    if (ocupada.current) return;
    ocupada.current = true;
    if (timer.current) clearTimeout(timer.current);
    try {
      if (!(await save(true))) return;
      if (conTexto) setLeyendo(true);
      await run('FINALIZE_PRACTICE', { practiceId: practice.id, confirmedEmpty: false });
      if (conTexto) await devolucion();
      if (abierta.current) onTerminada?.(practice.id);
    } catch {
      avisar({ guardar: 'No pudimos terminar la práctica. Tus respuestas se conservan; podés reintentar.' });
    } finally {
      ocupada.current = false;
      setLeyendo(false);
    }
  }
  /** El paso que sigue. Lo que falta no lo apaga: al tocarlo, lleva a lo que falta. */
  function seguir(): { texto: string; onClick: () => void } {
    const listo = !faltan.length;
    if (review) return { texto: 'Ver cómo me fue', onClick: () => {
      if (listo) return void finish();
      irA(faltan[0]!);
      avisar({ falta: `Te falta responder ${nombre.unidad === 'ejercicio' ? 'este ejercicio' : 'esta pregunta'} para terminar.` });
    } };
    if (!guided) return index >= total - 1 ? { texto: 'Revisar todo', onClick: () => setReview(true) } : { texto: `Siguiente ${nombre.unidad}`, onClick: () => irA(index + 1) };
    if (requiresCheck) return { texto: 'Confirmar respuesta', onClick: () => void confirmAnswer() };
    if (listo) return { texto: 'Ver cómo me fue', onClick: () => void finish() };
    const otra = faltan.find(i => i > index) ?? faltan.find(i => i !== index);
    return { texto: `Siguiente ${nombre.unidad}`, onClick: () => (otra === undefined ? avisar({ falta: 'Escribí tu respuesta para terminar.' }) : irA(otra)) };
  }

  const hoja = { practice, answers, confirmadas: checked, alMomento: guided }, respondidas = total - faltan.length;
  const cerrar = () => onClose?.(leyendo);
  const notas = <>
    {avisos.guardar && <Nota tono="error" como="div">
      <p>{avisos.guardar}</p>
      <Boton tamano="ch" disabled={busy} onClick={() => void save()}>Reintentar guardado</Boton>
    </Nota>}
    {avisos.confirmar && <Nota tono="error">{avisos.confirmar}</Nota>}
    {avisos.devolucion && <Nota tono="error">{avisos.devolucion}</Nota>}
  </>;
  const capa = { titulo: practice.title ?? nombre.tipo, icono: ficha.icono, tono: ficha.tono, onClose: cerrar };
  if (finished && !leyendo) return <FoxyCapa {...capa} sub={`Informe ${nombre.de}`} clase="fmr-es-lectura" pie={<Boton onClick={cerrar}>Cerrar</Boton>}>
    {notas}
    <InformePractica practice={practice} practices={practices} topics={topics} leyendo={busy} onDevolucion={() => void devolucion()}
      pie={intento => <AccionesInforme practice={intento} topics={topics} deshabilitado={busy} {...acciones} />} />
  </FoxyCapa>;
  const final = !faltan.length && (guided || review), dudas = practice.questions.flatMap((item, i) => (marks.unsure.includes(item.id) ? [i] : []));
  const mesa = <>
    <div className="fmr-foxy-hojas"><PapelFoxy tipo={ficha.corto}>
      <HojaDePractica {...hoja} ir={{ actual: review ? -1 : index, dudas: marks.unsure, unidad, onIr: irA }} />
    </PapelFoxy></div>
    <div className="fmr-foxy-mesa-pie">
      <p><b>{respondidas ? `Respondiste ${respondidas} de ${total}.` : `Todavía no respondiste ${nombre.ninguna}.`}</b></p>
      {dudas.length > 0 && <p>{`En ${dudas.length === 1 ? nombre.una : dudas.length} no estás seguro.`}</p>}
    </div>
  </>;
  return <FoxyCapa {...capa} titulo={ficha.corto} sub={practice.title ?? 'Una pregunta por vez'} clase="fmr-es-resolver"
    parte={review ? total : index} mesaTitulo="Tu hoja" mesa={leyendo ? undefined : mesa}
    pie={renderStudyPracticeFooter({ busy, estado: leyendo ? 'Podés cerrar: el informe va a quedar en el chat.' : final && conTexto ? 'Foxy lee lo que escribiste. Usa saldo de IA.' : estado,
      volver: leyendo ? { texto: 'Cerrar', onClick: cerrar } : review ? { texto: 'Atrás', onClick: () => irA(total - 1) } : index > 0 ? { texto: 'Atrás', onClick: () => irA(index - 1) }
        : { texto: 'Seguir después', onClick: cerrar },
      seguir: leyendo ? undefined : seguir() })}>
    {leyendo ? <div className="fmr-es-leyendo">
      <img src={rediseñoFoxy.libros.src} width={rediseñoFoxy.libros.width} height={rediseñoFoxy.libros.height} alt="" />
      <h3 ref={heading as React.RefObject<HTMLHeadingElement>} tabIndex={-1} role="status">Foxy está leyendo lo que escribiste</h3>
      <p>Tus respuestas ya están guardadas.</p>
    </div> : <>
      <nav className="fmr-es-tira" aria-label={conMayuscula(nombre.unidades)}>
        {practice.questions.map((item, i) => { const como = estadoDePregunta(hoja, i), duda = marks.unsure.includes(item.id); return <button key={item.id} type="button"
          data-estado={como || undefined} data-duda={duda ? '' : undefined} aria-label={etiquetaDePregunta(unidad, i, como, duda)} aria-current={!review && i === index ? 'step' : undefined}
          onClick={() => irA(i)}>{como === 'bien' ? <FoxmindIcon name="check" /> : i + 1}</button>; })}
      </nav>
      {notas}
      {review ? renderStudyPracticeReview({ nombre, heading, faltan, dudas, busy, onIr: irA }) : question && renderStudyPracticeQuestion({
        question, index, total, unidad, busy, checked: checked.has(question.id), heading, answers, change, falta: avisos.falta,
        justification: marks.justifications[question.id] ?? '', unsure: marks.unsure.includes(question.id),
        onJustification: (value) => changeMarks((current) => ({ ...current, justifications: { ...current.justifications, [question.id]: value } })),
        onUnsure: (value) => changeMarks((current) => ({ ...current,
          unsure: value ? [...new Set([...current.unsure, question.id])] : current.unsure.filter((id) => id !== question.id) })),
      })}
      <div className="fmr-es-aparte">
        {!!sources?.items.length && <Boton tamano="ch" variante="plano" aria-haspopup="dialog" onClick={() => setSourcesOpen(true)}>
          <FoxmindIcon name="book" />{sources.items.length === 1 ? 'Ver el material' : 'Ver los materiales'}</Boton>}
        <SheetPdfButton botonClase={claseBoton({ tamano: 'ch', variante: 'plano' })} kind={practice.kind === 'MOCK_EXAM' ? 'Simulacro' : 'Práctica'}
          sheet={() => studyPracticeSheet(practice, topics)} />
      </div>
    </>}
    {sourcesOpen && sources && <StudyReferencedMaterialsDialog {...sources} onClose={() => setSourcesOpen(false)} />}
  </FoxyCapa>;
}
