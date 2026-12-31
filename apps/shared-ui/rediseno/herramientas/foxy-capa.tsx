import { useEffect, useId, useRef, type ReactNode } from 'react';
import { FoxmindIcon } from '../../FoxmindIcon';
import type { IconKey } from '../../foxmind-assets.ts';
import { openDialog } from '../../dialog-focus';
import { useAnfitrionAvisos } from '../Avisos';
import type { FoxyTono } from './tipos.ts';

/** Una de las partes de la ventana: se toca para ir y muestra lo elegido. */
export type ParteFoxy = { titulo: string; resumen: string };

/**
 * La ventana grande de Foxy (design/foxy-herramientas/css/ventana.css): a la izquierda lo que se pide, en partes; a la
 * derecha, en la mesa, cómo va a quedar. La usan las herramientas docentes, «Llevar al aula» y las de Mi estudio.
 */
export function FoxyCapa({ titulo, sub, icono, tono, partes, parte, onParte, mesa, mesaTitulo, pie, bloqueada = false, clase, children, onClose }: {
  titulo: string; sub: string; icono: IconKey; tono: FoxyTono;
  partes?: readonly ParteFoxy[]; parte?: number; onParte?: (parte: number) => void;
  mesa?: ReactNode; mesaTitulo?: string; pie?: ReactNode;
  /** Mientras se envía no se cierra. */
  bloqueada?: boolean; clase?: string; children: ReactNode; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null), cuerpo = useRef<HTMLDivElement>(null), tituloId = useId(), recibirAvisos = useAnfitrionAvisos();
  useEffect(() => (ref.current ? openDialog(ref.current) : undefined), []);
  useEffect(() => (ref.current ? recibirAvisos?.(ref.current) : undefined), [recibirAvisos]);
  // En pantallas chicas se desplaza la ventana entera y no sólo el pedido.
  useEffect(() => { for (const caja of [cuerpo.current, cuerpo.current?.closest('.fmr-foxy-v-cuerpo')]) if (caja) caja.scrollTop = 0; }, [parte]);
  const cerrar = () => { if (!bloqueada) onClose(); };
  return <dialog ref={ref} className={`fmr-foxy-v${clase ? ` ${clase}` : ''}`} data-tono={tono} aria-labelledby={tituloId}
    onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); cerrar(); }}>
    <div className="fmr-foxy-v-caja">
      <header className="fmr-foxy-v-cab">
        <span className="fmr-foxy-sello" aria-hidden="true"><FoxmindIcon name={icono} /></span>
        <div><h2 id={tituloId}>{titulo}</h2><p>{sub}</p></div>
        <button type="button" className="fmr-icono" aria-label="Cerrar" disabled={bloqueada} onClick={cerrar}><FoxmindIcon name="close" /></button>
      </header>
      <div className="fmr-foxy-v-cuerpo" data-sola={mesa ? undefined : ''}>
        <div className="fmr-foxy-v-lado">
          {partes && <div className="fmr-foxy-partes" data-n={partes.length} role="group" aria-label="Partes del pedido">
            {partes.map((item, i) => <button key={item.titulo} type="button" aria-current={i === parte ? 'step' : undefined} disabled={bloqueada} onClick={() => onParte?.(i)}>
              <i aria-hidden="true">{i + 1}</i><span><b>{item.titulo}</b><small key={item.resumen}>{item.resumen}</small></span>
            </button>)}
          </div>}
          <div ref={cuerpo} className="fmr-foxy-pedido">{children}</div>
        </div>
        {mesa && <aside className="fmr-foxy-mesa" aria-label={mesaTitulo}><h3>{mesaTitulo}</h3>{mesa}</aside>}
      </div>
      {pie && <footer className="fmr-foxy-v-pie">{pie}</footer>}
    </div>
  </dialog>;
}
