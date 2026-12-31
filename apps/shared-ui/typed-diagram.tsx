import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { FoxyDiagram, FoxyDiagramType } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeLabels, diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { checkPractice, diagramPractice, type DiagramPractice } from '../../src/core/domain/foxy/diagram-practice.ts';
import { FoxmindIcon } from './FoxmindIcon';
import { branches, cellKey, nodeKey, type DiagramSelection } from './diagram-figure.ts';
import { DiagramCanvas, type MaskedSlot } from './rediseno/esquema-figuras';
import { DiagramDetail } from './typed-diagram-detail';
import { DiagramList } from './typed-diagram-list';
import { ExportButtons } from './typed-diagram-export';
import { DiagramPresentation } from './typed-diagram-presentation';
import { Boton } from './rediseno/formulario';
import { Segmentado } from './rediseno/segmentado';

/** F4 (D1): lector de los esquemas v3, como la maqueta. Explorar, «Ponete a prueba» y Presentar usan el mismo dibujo. */
type Mode = 'explore' | 'practice';

const ayuda: Record<FoxyDiagramType, string> = {
  CONCEPT_MAP: 'Tocá una idea para ver con qué se relaciona, o una relación para leerla completa.',
  TREE: 'Tocá una rama para abrirla o cerrarla. Cada parte tiene su explicación.',
  PROCESS: 'Avanzá paso por paso.', CYCLE: 'Avanzá paso por paso.',
  TIMELINE: 'Recorré los hitos de izquierda a derecha. Tocá uno para ver qué cambió.',
  COMPARISON: 'Tocá una columna o un criterio para resaltarlo. «Resaltar diferencias» marca en qué se distinguen.',
  CAUSE_EFFECT: 'Tocá cualquier parte para seguir su cadena de punta a punta.',
};

export function DiagramChallenge({ challenge, teacher, revealed, onToggle }: {
  challenge: NonNullable<FoxyDiagram['challenge']>; teacher: boolean; revealed: boolean; onToggle(): void;
}) {
  const answerId = useId();
  return <section className="fmr-esq-pregunta" aria-label={teacher ? 'Pregunta para el aula' : 'Pregunta de repaso'}>
    <img src="/foxmind/foxy.webp" alt="" width={44} height={44} />
    <div>
      <b>{teacher ? 'Pregunta para el aula' : 'Pregunta de repaso'}</b>
      <strong>{challenge.question}</strong>
      <p id={answerId} hidden={!revealed}>{challenge.answer}</p>
    </div>
    <Boton tamano="ch" aria-expanded={revealed} aria-controls={answerId} onClick={onToggle}>
      <FoxmindIcon name={revealed ? 'eye-off' : 'eye'} />{revealed ? 'Ocultar respuesta' : 'Ver respuesta'}
    </Boton>
  </section>;
}

const slotKey = (slot: DiagramPractice['slots'][number]) => slot.node !== undefined ? nodeKey(slot.node) : cellKey(slot.row!, slot.column!);

/** 10f (DO-7): cuántas veces se puede usar cada opción del banco (una por casillero que la pide). */
export function bankUses(practice: DiagramPractice, picks: readonly (string | undefined)[]) {
  const norm = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('es');
  const count = (values: readonly (string | undefined)[], option: string) => values.filter(value => value && norm(value) === norm(option)).length;
  return practice.bank.map(option => ({ option, left: count(practice.slots.map(slot => slot.answer), option) - count(picks, option) }));
}

/** El banco y el pie de «Ponete a prueba»: se toca un casillero del dibujo y después la opción que va ahí. */
function Practice({ practice, picks, checked, onPick, onCheck, onAgain }: {
  practice: DiagramPractice;
  picks: (string | undefined)[];
  checked: boolean;
  onPick(value: string): void;
  onCheck(): void;
  onAgain(): void;
}) {
  const result = checkPractice(practice, picks);
  return <form className="fmr-esq-practica" aria-label="Ponete a prueba" onSubmit={event => { event.preventDefault(); onCheck(); }}>
    <div className="fmr-esq-banco" role="group" aria-label="Banco de opciones">
      {bankUses(practice, picks).map(({ option, left }) =>
        <button key={option} type="button" data-b="" disabled={checked || left <= 0} onClick={() => onPick(option)}>{option}</button>)}
    </div>
    <div className="fmr-esq-pie">
      <p role="status">{checked ? <strong>Acertaste {result.score} de {practice.slots.length}</strong> : 'Tocá un casillero y después la opción que va ahí.'}</p>
      {checked ? <Boton tamano="ch" data-ronda="" onClick={onAgain}><FoxmindIcon name="refresh" />Otra ronda</Boton>
        : <Boton tamano="ch" variante="primario" type="submit" data-comprobar="" disabled={!result.complete}>Comprobar</Boton>}
    </div>
  </form>;
}

/** Avanzar y volver en un proceso o en una línea de tiempo. */
function Recorrido({ paso, total, tiempo, onMover }: { paso: number; total: number; tiempo: boolean; onMover(delta: number): void }) {
  const cuenta = tiempo ? paso < 0 ? `${total} hitos` : `Hito ${paso + 1} de ${total}` : `Paso ${paso + 1} de ${total}`;
  return <div className="fmr-esq-nav" role="group" aria-label="Recorrer el esquema">
    <Boton tamano="ch" data-paso="-1" disabled={paso <= 0} onClick={() => onMover(-1)}><FoxmindIcon name="arrow-left" />Anterior</Boton>
    <span className="fmr-esq-cuenta" aria-live="polite">{cuenta}</span>
    <Boton tamano="ch" variante="primario" data-paso="1" disabled={paso >= total - 1} onClick={() => onMover(1)}>{paso < 0 ? 'Empezar' : 'Siguiente'}<FoxmindIcon name="arrow-right" /></Boton>
  </div>;
}

/** Lleva el foco a donde sigue la acción, cuando el botón usado se apaga o se reemplaza. */
function useFocoSiguiente() {
  const raiz = useRef<HTMLDivElement>(null), destino = useRef<string | undefined>(undefined);
  useEffect(() => {
    const selector = destino.current;
    destino.current = undefined;
    if (selector) raiz.current?.querySelector<HTMLElement>(selector)?.focus();
  });
  return { raiz, llevar: (selector: string) => { destino.current = selector; } };
}

type Answers = { picks: (string | undefined)[]; active: number; checked?: boolean };
const sinResponder: Answers = { picks: [], active: 0 };

export function TypedDiagram({ diagram, teacher = false }: { diagram: FoxyDiagram; teacher?: boolean }) {
  const type = diagramTypeOf(diagram), label = diagramTypeLabels[type], tiempo = type === 'TIMELINE', proceso = type === 'PROCESS' || type === 'CYCLE';
  const inicial = (): DiagramSelection | undefined => proceso ? { kind: 'node', index: 0 } : undefined;
  const [mode, setMode] = useState<Mode>('explore');
  const [selection, setSelection] = useState(inicial);
  const [round, setRound] = useState(0);
  const [{ picks, active, checked = false }, setAnswers] = useState(sinResponder);
  const [revealed, setRevealed] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [diferencias, setDiferencias] = useState(false);
  const ramas = useMemo(() => type === 'TREE' ? branches(diagram) : [], [diagram, type]);
  const [abiertas, setAbiertas] = useState<ReadonlySet<string>>(() => new Set(ramas.slice(0, 1)));
  const { raiz, llevar } = useFocoSiguiente();
  const practice = useMemo(() => diagramPractice(diagram, round), [diagram, round]);
  const result = checkPractice(practice, picks), explorando = mode === 'explore';
  const masked = new Map<string, MaskedSlot>(explorando ? [] : practice.slots.map((slot, index) => [slotKey(slot), {
    number: index + 1, pick: picks[index], active: !checked && index === active, ...(checked ? { correct: result.correct[index], answer: slot.answer } : {}),
  }]));
  function pick(value: string) {
    const next = Object.assign([...picks], { [active]: value });
    const empty = practice.slots.findIndex((_, index) => next[index] === undefined);
    setAnswers({ picks: next, active: empty < 0 ? active : empty });
    llevar(empty < 0 ? '[data-comprobar]' : `[data-h="${empty + 1}"]`);
  }
  function elegir(next: DiagramSelection) {
    // Tocar lo elegido lo suelta, salvo en un proceso (siempre hay un paso) y en una rama (se abre o se cierra).
    setSelection(current => current?.kind === next.kind && current.index === next.index && !proceso && type !== 'TREE' ? undefined : next);
  }
  const total = diagram.nodes.length, paso = selection?.kind === 'node' ? selection.index : -1;
  const mover = (delta: number) => setSelection({ kind: 'node', index: Math.max(0, Math.min(total - 1, paso + delta)) });
  function flechas(event: KeyboardEvent<HTMLDivElement>) {
    if (!explorando || (!proceso && !tiempo) || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(total - 1, paso + (event.key === 'ArrowRight' ? 1 : -1)));
    if (next === paso) return;
    setSelection({ kind: 'node', index: next });
    llevar(`[data-i="${next}"]`);
  }
  return <div className="fmr-esq" ref={raiz}>
    <section className="fmr-esq-tablero" aria-label={`Esquema: ${label}`} onKeyDown={flechas}>
      <div className="fmr-esq-arriba">
        <Segmentado etiqueta="Modo del esquema" clase="fmr-esq-modo" valor={mode} onElegir={setMode} opciones={[
          { valor: 'explore', contenido: <><FoxmindIcon name="eye" />Explorar</> },
          { valor: 'practice', contenido: <><FoxmindIcon name="target" />Ponete a prueba</> }]} />
        {explorando && (proceso || tiempo) && <Recorrido paso={paso} total={total} tiempo={tiempo}
          onMover={delta => { mover(delta); llevar(`[data-paso="${delta}"]:not(:disabled), [data-paso]:not(:disabled)`); }} />}
        {explorando && ramas.length > 0 && <div className="fmr-esq-nav" role="group" aria-label="Ramas del árbol">
          <Boton tamano="ch" data-todo="" disabled={abiertas.size === ramas.length} onClick={() => { setAbiertas(new Set(ramas)); llevar('[data-todo]:not(:disabled)'); }}>
            <FoxmindIcon name="chevron-down" />Abrir todo</Boton>
          <Boton tamano="ch" data-todo="" disabled={abiertas.size === 0} onClick={() => { setAbiertas(new Set()); setSelection(undefined); llevar('[data-todo]:not(:disabled)'); }}>
            <FoxmindIcon name="chevron-up" />Cerrar todo</Boton>
        </div>}
        {explorando && type === 'COMPARISON' && <div className="fmr-esq-nav"><Boton tamano="ch" aria-pressed={diferencias} onClick={() => setDiferencias(value => !value)}>
          <FoxmindIcon name={diferencias ? 'check' : 'filter'} />Resaltar diferencias</Boton></div>}
      </div>
      <DiagramCanvas diagram={diagram} label={`${label}: ${diagram.title}`} masked={masked} selection={explorando ? selection : undefined}
        onSelect={explorando ? elegir : undefined} onSlot={explorando ? undefined : index => setAnswers({ picks: Object.assign([...picks], { [index]: undefined }), active: index })}
        diferencias={explorando && diferencias} abiertas={explorando && ramas.length ? abiertas : undefined}
        onBranch={id => setAbiertas(current => { const next = new Set(current); if (!next.delete(id)) next.add(id); return next; })} />
      {explorando ? <div role="status" aria-atomic="true">
        {selection ? <DiagramDetail diagram={diagram} selection={selection} /> : <p className="fmr-esq-ayuda"><FoxmindIcon name="pointer" />{ayuda[type]}</p>}
      </div> : <Practice practice={practice} picks={picks} checked={checked} onPick={pick}
        onCheck={() => { setAnswers(current => ({ ...current, checked: true })); llevar('[data-ronda]'); }}
        onAgain={() => { setRound(value => value + 1); setAnswers(sinResponder); llevar('[data-h="1"]'); }} />}
    </section>
    {explorando && <DiagramList diagram={diagram} />}
    {diagram.challenge && <DiagramChallenge challenge={diagram.challenge} teacher={teacher} revealed={revealed} onToggle={() => setRevealed(value => !value)} />}
    <div className="fmr-esq-acciones">
      {teacher && <Boton variante="primario" onClick={() => setPresenting(true)}><FoxmindIcon name="presentation" />Presentar</Boton>}
      <ExportButtons diagram={diagram} />
    </div>
    {presenting && <DiagramPresentation diagram={diagram} onClose={() => setPresenting(false)} />}
  </div>;
}
