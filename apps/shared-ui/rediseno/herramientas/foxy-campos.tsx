import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { FoxmindIcon } from '../../FoxmindIcon';
import type { ValorCampo, ValoresHerramienta } from '../chat-herramienta';
import { Boton, Segmentado } from '../index.ts';
import { dibujoDe, FoxyDibujo } from './dibujo.tsx';
import { repartoDe } from './reparto.ts';
import type { CampoFoxy } from './tipos.ts';

/** Un campo con su título y, si falta, qué hay que elegir. `data-campo` permite llevar el foco ahí. */
export function CampoCaja({ k, rotulo, opcional, falta, children }: { k: string; rotulo: string; opcional?: boolean; falta?: string; children: ReactNode }) {
  return <fieldset className="fmr-foxy-campo" data-campo={k}>
    <legend>{rotulo}{opcional && <small>Opcional</small>}</legend>
    {children}
    {falta && <p className="fmr-foxy-falta" role="alert">{falta}</p>}
  </fieldset>;
}

/** Una opción a la vista, con su dibujo si lo tiene. Radio o casilla según cuántas se puedan elegir. */
export function OpcionDibujada({ tipo, name, campo, valor, label, desc, elegida, deshabilitada, onChange }: {
  tipo: 'radio' | 'checkbox'; name: string; campo: string; valor: string; label: string; desc?: string; elegida: boolean; deshabilitada?: boolean; onChange: () => void;
}) {
  const dibujo = dibujoDe(campo, valor);
  return <label className="fmr-foxy-op" data-dibujo={dibujo ? '' : undefined} data-no={deshabilitada ? '' : undefined}>
    <input type={tipo} name={name} value={valor} checked={elegida} disabled={deshabilitada} onChange={onChange} />
    {dibujo && <span className="fmr-foxy-lam"><FoxyDibujo id={dibujo} /></span>}
    <span className="fmr-foxy-op-t"><b>{label}</b>{desc && <small>{desc}</small>}</span>
    <em aria-hidden="true"><FoxmindIcon name="check" /></em>
  </label>;
}

const limitar = (n: number, min: number, max: number, paso: number) => Math.min(max, Math.max(min, Math.round(n / paso) * paso || min));

/** Un número con «menos» y «más». Lo escrito se acomoda al salir del campo. */
export function Contador({ rotulo, valor, min, max, paso = 1, onChange }: { rotulo: string; valor: number; min: number; max: number; paso?: number; onChange: (n: number) => void }) {
  return <div className="fmr-foxy-contador">
    <button type="button" aria-label={`Menos: ${rotulo}`} disabled={valor <= min} onClick={() => onChange(limitar(valor - paso, min, max, paso))}>−</button>
    <input key={valor} type="number" inputMode="numeric" min={min} max={max} step={paso} defaultValue={valor} aria-label={rotulo}
      onBlur={event => { const n = limitar(Number(event.target.value), min, max, paso); event.target.value = String(n); if (n !== valor) onChange(n); }} />
    <button type="button" aria-label={`Más: ${rotulo}`} disabled={valor >= max} onClick={() => onChange(limitar(valor + paso, min, max, paso))}>+</button>
  </div>;
}

const momentos = ['Inicio', 'Desarrollo', 'Cierre'] as const;
/** Mueve un borde del reparto en pasos de 5, con 5 minutos como mínimo por momento. */
export function moverReparto(t: readonly number[], borde: 0 | 1, minuto: number): number[] {
  const total = t[0] + t[1] + t[2], fin = t[0] + t[1], n = Math.round(minuto / 5) * 5;
  if (borde === 1) { const x = Math.min(total - 5, Math.max(t[0] + 5, n)); return [t[0], x - t[0], total - x]; }
  const x = Math.min(fin - 5, Math.max(5, n));
  return [x, fin - x, t[2]];
}

/** Los minutos de cada momento: se arrastran los bordes, o se mueven con las flechas. */
export function Reparto({ t, onChange }: { t: readonly number[]; onChange: (t: number[]) => void }) {
  const caja = useRef<HTMLDivElement>(null), total = t[0] + t[1] + t[2];
  const arrastrar = (borde: 0 | 1) => (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !caja.current) return;
    const marco = caja.current.getBoundingClientRect();
    const nuevo = moverReparto(t, borde, (event.clientX - marco.left) / marco.width * total);
    if (nuevo.some((n, i) => n !== t[i])) onChange(nuevo);
  };
  const teclear = (borde: 0 | 1, ahora: number) => (event: KeyboardEvent) => {
    const salto = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key];
    if (!salto) return;
    event.preventDefault(); onChange(moverReparto(t, borde, ahora + salto));
  };
  return <div ref={caja} className="fmr-foxy-reparto">{momentos.map((nombre, i) => {
    const borde = i as 0 | 1, ahora = i ? t[0] + t[1] : t[0];
    return <span key={nombre} className="fmr-foxy-reparto-par" style={{ flexGrow: t[i] }}>
      <span className="fmr-foxy-tramo" data-i={i}><b>{t[i]}<small> min</small></b><span>{nombre}</span></span>
      {i < 2 && <div className="fmr-foxy-tirador" role="slider" tabIndex={0} aria-label={i ? 'Fin del desarrollo' : 'Fin del inicio'} aria-valuemin={5} aria-valuemax={total - 5}
        aria-valuenow={ahora} aria-valuetext={`Minuto ${ahora}`} onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={arrastrar(borde)} onKeyDown={teclear(borde, ahora)}><i aria-hidden="true" /></div>}
    </span>;
  })}</div>;
}

/** El control que corresponde a cada campo de una herramienta. */
export function CampoFoxyControl({ campo, valores, name, falta, onCambio }: {
  campo: CampoFoxy; valores: ValoresHerramienta; name: string; falta?: string; onCambio: (cambio: Record<string, ValorCampo>) => void;
}) {
  const valor = valores[campo.k];
  const caja = (children: ReactNode) => <CampoCaja k={campo.k} rotulo={campo.rotulo} opcional={campo.opcional} falta={falta}>{children}</CampoCaja>;
  if (campo.tipo === 'una' || campo.tipo === 'varias') {
    const varias = campo.tipo === 'varias', elegidas = Array.isArray(valor) ? valor : [String(valor ?? '')], valoresCampo = campo.ops.map(([v]) => v);
    return caja(<div className="fmr-foxy-ops" data-n={campo.ops.length} data-desc={campo.ops.some(op => op[2]) ? '' : undefined}
      data-primero={campo.primero ? '' : undefined}>
      {campo.ops.map(([v, label, desc]) => <OpcionDibujada key={v} tipo={varias ? 'checkbox' : 'radio'} name={`${name}-${campo.k}`} campo={campo.k} valor={v} label={label} desc={desc}
        elegida={elegidas.includes(v)} onChange={() => onCambio({ [campo.k]: varias
          ? valoresCampo.filter(item => (item === v ? !elegidas.includes(v) : elegidas.includes(item))) : v })} />)}
    </div>);
  }
  if (campo.tipo === 'num') {
    const n = Number(valor);
    return caja(<div className="fmr-foxy-cuantas">
      <Contador rotulo={campo.rotulo} valor={n} min={campo.min} max={campo.max} paso={campo.paso} onChange={v => onCambio({ [campo.k]: v })} />
      <div className="fmr-foxy-fichitas" aria-hidden="true">{Array.from({ length: campo.max }, (_, i) => <i key={i} data-si={i < n ? '' : undefined} />)}</div>
    </div>);
  }
  if (campo.tipo === 'minutos') {
    const n = Number(valor);
    return caja(<>
      <Segmentado clase="fmr-foxy-atajos" etiqueta={campo.rotulo} valor={n} opciones={campo.atajos.map(m => ({ valor: m, contenido: <b>{m} min</b> }))}
        onElegir={m => onCambio({ [campo.k]: m })} />
      <div className="fmr-foxy-otra"><span>Otra duración, en minutos</span><Contador rotulo={campo.rotulo} valor={n} min={campo.min} max={campo.max} paso={5}
        onChange={v => onCambio({ [campo.k]: v })} /></div>
      {campo.reparto && <><Reparto t={repartoDe(valores)} onChange={t => onCambio({ reparto: t.map(String) })} /><p className="fmr-foxy-ayuda">Arrastrá los bordes para repartir el tiempo.</p></>}
    </>);
  }
  const ideas = campo.ideas ?? [];
  return caja(<>
    <textarea className="fmr-entrada" rows={2} maxLength={campo.maximo ?? 1500} value={String(valor ?? '')} aria-label={campo.rotulo} placeholder={campo.ejemplo}
      onChange={event => onCambio({ [campo.k]: event.target.value })} />
    {ideas.length > 0 && <div className="fmr-foxy-ideas"><span>Una idea:</span>{ideas.map(idea =>
      <Boton key={idea} tamano="ch" onClick={() => onCambio({ [campo.k]: idea })}>{idea}</Boton>)}</div>}
  </>);
}
