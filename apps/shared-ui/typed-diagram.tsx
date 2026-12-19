import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramLayout } from '../../src/core/domain/foxy/diagram-layout.ts';
import { diagramTypeLabels, diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { checkPractice, diagramPractice, type DiagramPractice } from '../../src/core/domain/foxy/diagram-practice.ts';
import { cellKey, DiagramCanvas, nodeKey, type DiagramSelection, type MaskedSlot } from './typed-diagram-canvas';
import styles from './typed-diagram.module.css';
import { Dialogo } from './rediseno/capas';
import { VistaPreviaPdf } from './rediseno/vista-previa-pdf';
import { useSubjectColor } from './subject-color-context';

/** F4 (D1): lector de los esquemas v3. Explorar, «Ponete a prueba» y Presentar usan el mismo dibujo. */
type Mode = 'explore' | 'practice';

export function DiagramChallenge({ challenge, teacher, revealed, onToggle, className, revealClass, secondaryClass }: {
  challenge: NonNullable<FoxyDiagram['challenge']>;
  teacher: boolean;
  revealed: boolean;
  onToggle(): void;
  className?: string;
  revealClass?: string;
  secondaryClass?: string;
}) {
  const answerId = useId();
  return <section className={className}>
    <img src="/foxmind/foxy.webp" alt="" width={44} height={44} />
    <div>
      <strong>{teacher ? 'Pregunta para el aula' : 'Pregunta de repaso'}</strong>
      <h4>{challenge.question}</h4>
      <p id={answerId} hidden={!revealed}>{challenge.answer}</p>
    </div>
    <button type="button" className={revealed ? secondaryClass : revealClass}
      aria-expanded={revealed} aria-controls={answerId} onClick={onToggle}>
      {revealed ? 'Ocultar respuesta' : 'Ver respuesta'}
    </button>
  </section>;
}

function NodeDetail({ diagram, index, position }: { diagram: FoxyDiagram; index: number; position: string }) {
  const node = diagram.nodes[index]!;
  return <>
    <small>{node.when ? `${node.when} · ${position}` : position}</small>
    <h4>{node.label}</h4>
    {node.explanation && <p>{node.explanation}</p>}
    {node.example && <p className={styles.example}><strong>Ejemplo.</strong> {node.example}</p>}
    {node.source && <p className={styles.source}>Fuente: {node.source}</p>}
  </>;
}

/** Texto del elemento elegido: concepto, relación o fila de un cuadro comparativo. */
export function DiagramDetail({ diagram, selection }: { diagram: FoxyDiagram; selection: DiagramSelection }) {
  const label = (id: string) => diagram.nodes.find(node => node.id === id)?.label ?? '';
  if (selection.kind === 'edge') {
    const edge = diagram.edges[selection.index]!;
    return <>
      <small>Relación</small>
      <h4>{edge.label || 'Relación'}</h4>
      <p className={styles.path}>{label(edge.from)} → {label(edge.to)}</p>
      {edge.explanation && <p>{edge.explanation}</p>}
    </>;
  }
  if (selection.kind === 'row') {
    const criterion = diagram.criteria![selection.index]!;
    return <>
      <small>Criterio {selection.index + 1} de {diagram.criteria!.length}</small>
      <h4>{criterion.label}</h4>
      {criterion.explanation && <p>{criterion.explanation}</p>}
      <dl className={styles.values}>
        {diagram.nodes.map((node, column) => <div key={node.id}><dt>{node.label}</dt><dd>{criterion.values[column]}</dd></div>)}
      </dl>
    </>;
  }
  const noun = diagramTypeOf(diagram) === 'TIMELINE' ? 'Hecho' : diagramTypeOf(diagram) === 'PROCESS' || diagramTypeOf(diagram) === 'CYCLE' ? 'Paso' : 'Concepto';
  return <NodeDetail diagram={diagram} index={selection.index} position={`${noun} ${selection.index + 1} de ${diagram.nodes.length}`} />;
}

const comparing = (diagram: FoxyDiagram) => diagramTypeOf(diagram) === 'COMPARISON';
const slotKey = (slot: DiagramPractice['slots'][number]) => slot.node !== undefined ? nodeKey(slot.node) : cellKey(slot.row!, slot.column!);
function slotContext(diagram: FoxyDiagram, slot: DiagramPractice['slots'][number]): string {
  if (slot.row !== undefined) return `${diagram.criteria![slot.row]!.label} · ${diagram.nodes[slot.column!]!.label}`;
  return diagram.nodes[slot.node!]!.when ?? '';
}

/** 10f (DO-7): cuántas veces se puede usar cada opción del banco (una por casillero que la pide). */
export function bankUses(practice: DiagramPractice, picks: readonly (string | undefined)[]) {
  const norm = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('es');
  const count = (values: readonly (string | undefined)[], option: string) => values.filter(value => value && norm(value) === norm(option)).length;
  return practice.bank.map(option => ({ option, left: count(practice.slots.map(slot => slot.answer), option) - count(picks, option) }));
}

/** 10f: se toca un casillero y después la opción que va ahí; tocar uno lleno lo vacía. */
function Practice({ diagram, practice, picks, active, checked, onSlot, onPick, onCheck, onAgain }: {
  diagram: FoxyDiagram;
  practice: DiagramPractice;
  picks: (string | undefined)[];
  active: number;
  checked: boolean;
  onSlot(index: number): void;
  onPick(value: string): void;
  onCheck(): void;
  onAgain(): void;
}) {
  const result = checkPractice(practice, picks);
  return <form className={styles.practice} aria-label="Ponete a prueba" onSubmit={event => { event.preventDefault(); onCheck(); }}>
    <p>Tocá un casillero y después la opción que va ahí. Algunas respuestas se parecen: fijate en las relaciones.</p>
    <ol className={styles.slots}>
      {practice.slots.map((slot, index) => {
        const context = slotContext(diagram, slot), state = checked ? result.correct[index] ? styles.rightSlot : styles.wrongSlot : '';
        return <li key={slotKey(slot)}>
          <span>Casillero {index + 1}{context && <small> · {context}</small>}</span>
          <button type="button" className={`${styles.hole} ${state}`} aria-pressed={!checked && index === active}
            aria-label={`Casillero ${index + 1}: ${picks[index] ?? 'vacío'}`} onClick={() => onSlot(index)}>{picks[index] ?? '¿?'}</button>
          {checked && <span className={result.correct[index] ? styles.rightText : styles.wrongText}>
            {result.correct[index] ? 'Correcto' : `Era: ${slot.answer}`}
          </span>}
        </li>;
      })}
    </ol>
    <div className={styles.bank} role="group" aria-label="Banco de opciones">
      {bankUses(practice, picks).map(({ option, left }) =>
        <button key={option} type="button" disabled={checked || left <= 0} onClick={() => onPick(option)}>{option}</button>)}
    </div>
    <p role="status" className={styles.score}>{checked ? `Acertaste ${result.score} de ${practice.slots.length}.` : ''}</p>
    <div className={styles.actions}>
      <button type="submit" className={styles.primary} disabled={!result.complete || checked}>Comprobar</button>
      <button type="button" onClick={onAgain}>Otra ronda</button>
    </div>
  </form>;
}

export function DiagramPresentation({ diagram, onClose }: { diagram: FoxyDiagram; onClose(): void }) {
  const layout = useMemo(() => diagramLayout(diagram), [diagram]);
  const rows = comparing(diagram), total = rows ? diagram.criteria?.length ?? 0 : diagram.nodes.length;
  const [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const move = (value: number) => setStep(Math.max(0, Math.min(total - 1, value)));
  useEffect(() => stage.current?.focus({ preventScroll: true }), []);
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    const next = { ArrowRight: step + 1, ArrowDown: step + 1, PageDown: step + 1, ArrowLeft: step - 1, ArrowUp: step - 1, PageUp: step - 1, Home: 0, End: total - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  }
  return <Dialogo clase={styles.presenting} titulo={diagram.title} onClose={onClose}>
    <div ref={stage} className={styles.stage} tabIndex={-1} onKeyDown={keys} aria-roledescription="presentación">
      <DiagramCanvas diagram={diagram} layout={layout} label={diagram.title}
        shown={(kind, index) => (kind === 'row') === rows ? index <= step : true} />
      <div className={styles.caption} aria-live="polite" aria-atomic="true">
        {total > 0 && <DiagramDetail diagram={diagram} selection={{ kind: rows ? 'row' : 'node', index: step }} />}
      </div>
      <nav className={styles.actions} aria-label="Pasos de la presentación">
        <span>Paso {Math.min(step + 1, total)} de {total}</span>
        <button type="button" onClick={() => move(step - 1)} disabled={step === 0}>Anterior</button>
        <button type="button" className={styles.primary} onClick={() => move(step + 1)} disabled={step >= total - 1}>Siguiente</button>
        <button type="button" onClick={() => move(total - 1)} disabled={step >= total - 1}>Mostrar todo</button>
        {typeof document !== 'undefined' && document.fullscreenEnabled && <button type="button"
          onClick={() => void stage.current?.closest('dialog')?.requestFullscreen().catch(() => undefined)}>Pantalla completa</button>}
        <button type="button" onClick={onClose}>Salir de la presentación</button>
      </nav>
    </div>
  </Dialogo>;
}

/** Descarga la imagen o abre «Así queda el PDF» (10e); el módulo de exportación se carga sólo al pedirlo. */
function ExportButtons({ diagram }: { diagram: FoxyDiagram }) {
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  async function downloadPng() {
    setPending(true);
    setError('');
    try {
      const files = await import('./diagram-export');
      await files.downloadDiagramPng(diagram);
    } catch {
      setError('No pudimos descargar la imagen. Volvé a intentarlo.');
    } finally {
      setPending(false);
    }
  }
  const subjectColor = useSubjectColor();
  const pdfBytes = async () => (await import('./diagram-export')).createDiagramPdfBytes(diagram, subjectColor);
  return <>
    <button type="button" disabled={pending} onClick={() => void downloadPng()}>{pending ? 'Preparando…' : 'Descargar imagen'}</button>
    <button type="button" aria-haspopup="dialog" onClick={() => { setError(''); setPreview(true); }}>Ver el PDF</button>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {preview && <VistaPreviaPdf titulo={diagram.title} nombre={diagram.title} crear={pdfBytes} onClose={() => setPreview(false)} />}
  </>;
}

export function TypedDiagram({ diagram, teacher = false, challenge }: {
  diagram: FoxyDiagram;
  teacher?: boolean;
  /** La pregunta de repaso, ya armada por el lector que la muestra. */
  challenge?: ReactNode;
}) {
  const layout = useMemo(() => diagramLayout(diagram), [diagram]);
  const detailId = useId();
  const rows = comparing(diagram) && (diagram.criteria?.length ?? 0) > 0;
  const [mode, setMode] = useState<Mode>('explore');
  const [selection, setSelection] = useState<DiagramSelection>({ kind: rows ? 'row' : 'node', index: 0 });
  const [round, setRound] = useState(0);
  // Lo elegido en «Ponete a prueba», el casillero activo y si ya se comprobó.
  const [answers, setAnswers] = useState<{ picks: (string | undefined)[]; active: number; checked?: boolean }>({ picks: [], active: 0 });
  const { picks, active, checked = false } = answers;
  const [presenting, setPresenting] = useState(false);
  const [diferencias, setDiferencias] = useState(false);
  const practice = useMemo(() => diagramPractice(diagram, round), [diagram, round]);
  const result = checkPractice(practice, picks);
  const masked = new Map<string, MaskedSlot>(mode === 'practice' ? practice.slots.map((slot, index) => [slotKey(slot), {
    number: index + 1, pick: picks[index], active: !checked && index === active, ...(checked ? { correct: result.correct[index] } : {}),
  }]) : []);
  function tapSlot(index: number) {
    setAnswers({ picks: Object.assign([...picks], { [index]: undefined }), active: index });
  }
  function pick(value: string) {
    const next = Object.assign([...picks], { [active]: value });
    const empty = practice.slots.findIndex((_, index) => next[index] === undefined);
    setAnswers({ picks: next, active: empty < 0 ? active : empty });
  }
  const type = diagramTypeLabels[diagramTypeOf(diagram)];
  // «Explorar» paso a paso: recorre los conceptos (o las filas del cuadro) en orden, como la maqueta.
  const pasos = selection.kind === 'row' ? diagram.criteria?.length ?? 0 : diagram.nodes.length;
  const paso = selection.kind === 'edge' ? undefined : selection.index;
  const mover = (delta: number) => setSelection(current => {
    const kind = current.kind === 'edge' ? rows ? 'row' : 'node' : current.kind;
    const base = current.kind === 'edge' ? -1 : current.index;
    return { kind, index: Math.max(0, Math.min(pasos - 1, base + delta)) };
  });
  return <div className={styles.reader}>
    <section className={styles.board} aria-label={`Esquema: ${type}`}>
      <div className={styles.toolbar}>
        <div role="radiogroup" aria-label="Modo del esquema" className={styles.modes}>
          {([['explore', 'Explorar'], ['practice', 'Ponete a prueba']] as const).map(([value, label]) =>
            <button key={value} type="button" role="radio" aria-checked={mode === value} onClick={() => setMode(value)}>{label}</button>)}
        </div>
        <span className={styles.type}>{type}</span>
        {mode === 'explore' && pasos > 1 && <div className={styles.nav} role="group" aria-label="Recorrer el esquema">
          <button type="button" aria-label="Anterior" disabled={paso === 0} onClick={() => mover(-1)}>‹</button>
          <span>{paso === undefined ? 'Relación' : `${paso + 1} de ${pasos}`}</span>
          <button type="button" aria-label="Siguiente" disabled={paso === pasos - 1} onClick={() => mover(1)}>›</button>
        </div>}
        {mode === 'explore' && rows && <button type="button" aria-pressed={diferencias} onClick={() => setDiferencias(value => !value)}>
          Resaltar diferencias</button>}
        <ExportButtons diagram={diagram} />
        {teacher && <button type="button" onClick={() => setPresenting(true)}>Presentar</button>}
      </div>
      <div className={styles.scroll}>
        <DiagramCanvas diagram={diagram} layout={layout} label={`${type}: ${diagram.title}`} masked={masked}
          selection={mode === 'explore' ? selection : undefined} onSelect={mode === 'explore' ? setSelection : undefined}
          onSlot={mode === 'practice' ? tapSlot : undefined} diferencias={mode === 'explore' && diferencias} />
      </div>
      {mode === 'explore' ? <div className={styles.caption} id={detailId} aria-live="polite" aria-atomic="true">
        {diagram.nodes.length > 0 && <DiagramDetail diagram={diagram} selection={selection} />}
      </div> : <Practice diagram={diagram} practice={practice} picks={picks} active={active} checked={checked}
        onSlot={tapSlot} onPick={pick} onCheck={() => setAnswers(current => ({ ...current, checked: true }))}
        onAgain={() => { setRound(value => value + 1); setAnswers({ picks: [], active: 0 }); }} />}
    </section>
    {challenge}
    {presenting && <DiagramPresentation diagram={diagram} onClose={() => setPresenting(false)} />}
  </div>;
}
