import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeLabels, diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { FoxmindIcon } from './FoxmindIcon';
import { DiagramCanvas } from './rediseno/esquema-figuras';
import { DiagramDetail } from './typed-diagram-detail';
import { Dialogo } from './rediseno/capas';
import { Boton } from './rediseno/formulario';

/** «Presentar» (DO-6): el mismo dibujo, paso a paso y a pantalla completa, con las flechas del teclado, Inicio y Fin. */
export function DiagramPresentation({ diagram, onClose }: { diagram: FoxyDiagram; onClose(): void }) {
  const type = diagramTypeOf(diagram), rows = type === 'COMPARISON', total = rows ? diagram.criteria?.length ?? 0 : diagram.nodes.length;
  const [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const move = (value: number) => setStep(Math.max(0, Math.min(total - 1, value)));
  useEffect(() => { stage.current?.focus({ preventScroll: true }); }, []);
  // Con el dibujo más grande que la pantalla, el paso actual queda a la vista.
  useEffect(() => { stage.current?.querySelector('.fmr-esq-n.fmr-esq-on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [step]);
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    const next = { ArrowRight: step + 1, ArrowDown: step + 1, PageDown: step + 1, ArrowLeft: step - 1, ArrowUp: step - 1, PageUp: step - 1, Home: 0, End: total - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  }
  const current = { kind: rows ? 'row' as const : 'node' as const, index: step };
  // La explicación nombra sólo lo que ya se mostró: no adelanta los pasos que faltan.
  const vistos = new Set(diagram.nodes.slice(0, step + 1).map(node => node.id));
  const hasta = rows ? diagram : { ...diagram, nodes: diagram.nodes.slice(0, step + 1), edges: diagram.edges.filter(edge => vistos.has(edge.from) && vistos.has(edge.to)) };
  return <Dialogo muy clase="fmr-esq-presenta" titulo={diagram.title} sub={`${diagramTypeLabels[type]} · para proyectar en el aula`} onClose={onClose}>
    <div ref={stage} className="fmr-esq fmr-esq-escena" tabIndex={-1} onKeyDown={keys} aria-roledescription="presentación" role="group" aria-label={diagram.title}>
      <DiagramCanvas diagram={diagram} label={diagram.title} selection={current}
        shown={(kind, index) => (kind === 'row') === rows ? index <= step : true} />
      <div aria-live="polite" aria-atomic="true">{total > 0 && <DiagramDetail diagram={hasta} selection={current} />}</div>
      <nav className="fmr-esq-pasos" aria-label="Pasos de la presentación">
        <Boton disabled={step === 0} onClick={() => move(step - 1)}><FoxmindIcon name="arrow-left" />Anterior</Boton>
        <span className="fmr-esq-cuenta">Paso {Math.min(step + 1, total)} de {total}</span>
        <Boton variante="primario" disabled={step >= total - 1} onClick={() => move(step + 1)}>Siguiente<FoxmindIcon name="arrow-right" /></Boton>
        <Boton variante="plano" disabled={step >= total - 1} onClick={() => move(total - 1)}>Mostrar todo</Boton>
        <span className="fmr-esq-crece" />
        {typeof document !== 'undefined' && document.fullscreenEnabled && <Boton variante="plano" className="fmr-esq-completa"
          onClick={() => void stage.current?.closest('dialog')?.requestFullscreen().catch(() => undefined)}>Pantalla completa</Boton>}
        <Boton onClick={onClose}>Terminar la presentación</Boton>
      </nav>
    </div>
  </Dialogo>;
}
