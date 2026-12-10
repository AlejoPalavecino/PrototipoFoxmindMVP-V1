import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramLayout } from '../../src/core/domain/foxy/diagram-layout.ts';
import { diagramTypeLabels, diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { checkPractice, diagramPractice, type DiagramPractice } from '../../src/core/domain/foxy/diagram-practice.ts';
import { Dialog } from './feedback';
import { cellKey, DiagramCanvas, nodeKey, type DiagramSelection, type MaskedSlot } from './typed-diagram-canvas';
import styles from './typed-diagram.module.css';
import { VistaPreviaPdf } from './rediseno/vista-previa-pdf';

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

function Practice({ diagram, practice, picks, checked, onPick, onCheck, onAgain }: {
  diagram: FoxyDiagram;
  practice: DiagramPractice;
  picks: (string | undefined)[];
  checked: boolean;
  onPick(index: number, value: string): void;
  onCheck(): void;
  onAgain(): void;
}) {
  const result = checkPractice(practice, picks);
  return <form className={styles.practice} aria-label="Ponete a prueba" onSubmit={event => { event.preventDefault(); onCheck(); }}>
    <p>Completá cada casillero con una opción del banco. Algunas respuestas se parecen: fijate en las relaciones.</p>
    <ol>
      {practice.slots.map((slot, index) => {
        const context = slotContext(diagram, slot);
        return <li key={slotKey(slot)}>
          <label>
            <span>Casillero {index + 1}{context && <small> · {context}</small>}</span>
            <select value={picks[index] ?? ''} onChange={event => onPick(index, event.target.value)}>
              <option value="" disabled>Elegí una opción</option>
              {practice.bank.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          {checked && <span className={result.correct[index] ? styles.rightText : styles.wrongText}>
            {result.correct[index] ? 'Correcto' : `Era: ${slot.answer}`}
          </span>}
        </li>;
      })}
    </ol>
    <p role="status" className={styles.score}>{checked ? `Acertaste ${result.score} de ${practice.slots.length}.` : ''}</p>
    <div className={styles.actions}>
      <button type="submit" className={styles.primary} disabled={!result.complete}>Comprobar</button>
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
  return <Dialog className={styles.presenting} title={diagram.title} onClose={onClose}>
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
  </Dialog>;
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
  const pdfBytes = async () => (await import('./diagram-export')).createDiagramPdfBytes(diagram);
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
  const [picks, setPicks] = useState<(string | undefined)[]>([]);
  const [checked, setChecked] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const practice = useMemo(() => diagramPractice(diagram, round), [diagram, round]);
  const result = checkPractice(practice, picks);
  const masked = new Map<string, MaskedSlot>(mode === 'practice' ? practice.slots.map((slot, index) => [slotKey(slot), {
    number: index + 1, ...(checked ? { pick: picks[index], correct: result.correct[index] } : {}),
  }]) : []);
  const type = diagramTypeLabels[diagramTypeOf(diagram)];
  return <div className={styles.reader}>
    <section className={styles.board} aria-label={`Esquema: ${type}`}>
      <div className={styles.toolbar}>
        <div role="radiogroup" aria-label="Modo del esquema" className={styles.modes}>
          {([['explore', 'Explorar'], ['practice', 'Ponete a prueba']] as const).map(([value, label]) =>
            <button key={value} type="button" role="radio" aria-checked={mode === value} onClick={() => setMode(value)}>{label}</button>)}
        </div>
        <span className={styles.type}>{type}</span>
        <ExportButtons diagram={diagram} />
        {teacher && <button type="button" onClick={() => setPresenting(true)}>Presentar</button>}
      </div>
      <div className={styles.scroll}>
        <DiagramCanvas diagram={diagram} layout={layout} label={`${type}: ${diagram.title}`} masked={masked}
          selection={mode === 'explore' ? selection : undefined} onSelect={mode === 'explore' ? setSelection : undefined} />
      </div>
      {mode === 'explore' ? <div className={styles.caption} id={detailId} aria-live="polite" aria-atomic="true">
        {diagram.nodes.length > 0 && <DiagramDetail diagram={diagram} selection={selection} />}
      </div> : <Practice diagram={diagram} practice={practice} picks={picks} checked={checked}
        onPick={(index, value) => { setPicks(current => Object.assign([...current], { [index]: value })); setChecked(false); }}
        onCheck={() => setChecked(true)}
        onAgain={() => { setRound(value => value + 1); setPicks([]); setChecked(false); }} />}
    </section>
    {challenge}
    {presenting && <DiagramPresentation diagram={diagram} onClose={() => setPresenting(false)} />}
  </div>;
}
