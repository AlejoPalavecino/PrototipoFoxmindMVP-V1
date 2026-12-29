import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { claseBoton, moverIndice } from '../../../../../shared-ui/rediseno/index.ts';
import type { FoxyToolId, FoxyToolItem } from '../tools/foxy-tool-groups.ts';
import { orden } from './foxy-bienvenida.tsx';

/** «Herramientas» en la barra: las mismas de la bienvenida, con el mismo orden y color (design/foxy-herramientas). */
export function FoxyMenu({ grupos, onHerramienta }: { grupos: readonly { id: string; label: string; items: readonly FoxyToolItem[] }[]; onHerramienta: (id: FoxyToolId) => void }) {
  const [abierto, setAbierto] = useState(false), id = useId();
  const raiz = useRef<HTMLDivElement>(null), boton = useRef<HTMLButtonElement>(null);
  const items = () => [...raiz.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []];
  useEffect(() => {
    if (!abierto) return;
    raiz.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const afuera = (event: PointerEvent) => { if (!raiz.current?.contains(event.target as Node)) setAbierto(false); };
    document.addEventListener('pointerdown', afuera);
    return () => document.removeEventListener('pointerdown', afuera);
  }, [abierto]);
  function teclear(event: KeyboardEvent) {
    if (event.key === 'Escape') { event.stopPropagation(); setAbierto(false); boton.current?.focus(); return; }
    if (event.key === 'Tab') return setAbierto(false);
    const tecla = { ArrowRight: 'ArrowDown', ArrowLeft: 'ArrowUp' }[event.key] ?? event.key, lista = items();
    const destino = moverIndice(lista.indexOf(document.activeElement as HTMLElement), lista.length, tecla);
    if (destino !== null) { event.preventDefault(); lista[destino]?.focus(); }
  }
  return <div ref={raiz} className="fmr-foxy-menu">
    <button ref={boton} type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="menu" aria-expanded={abierto} aria-controls={abierto ? id : undefined}
      onClick={() => setAbierto(!abierto)} onKeyDown={event => { if (event.key === 'ArrowDown' && !abierto) { event.preventDefault(); setAbierto(true); } }}>
      <FoxmindIcon name="wand-sparkles" />Herramientas<FoxmindIcon name="chevron-down" /></button>
    {abierto && <div id={id} className="fmr-foxy-menu-caja" role="menu" aria-label="Herramientas de Foxy" onKeyDown={teclear}>
      {grupos.map((grupo, g) => <div key={grupo.id} role="group" aria-label={grupo.label}>
        <span className="fmr-foxy-menu-t" aria-hidden="true">{grupo.label}</span>
        <div>{grupo.items.map((item, i) => <button key={item.value} type="button" role="menuitem" tabIndex={-1} className="fmr-foxy-mh" data-tono={item.tono} style={orden(i + g * 4, 28)}
          onClick={() => { setAbierto(false); boton.current?.focus(); onHerramienta(item.value); }}>
          <span className="fmr-foxy-sello" aria-hidden="true"><FoxmindIcon name={item.icon} /></span><span><strong>{item.label}</strong><small>{item.hint}</small></span>
        </button>)}</div>
      </div>)}
    </div>}
  </div>;
}
