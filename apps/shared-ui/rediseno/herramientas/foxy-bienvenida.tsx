import type { CSSProperties, ReactNode } from 'react';
import { Boton, rediseñoFoxy, type RediseñoFoxyKey } from '../index.ts';
import { FoxyDibujo } from './dibujo.tsx';
import type { GrupoHerramientas } from './tipos.ts';

/** El orden de entrada de cada pieza, para que lleguen una atrás de la otra. */
export const orden = (i: number, paso = 45): CSSProperties => ({ animationDelay: `${i * paso}ms` });

/**
 * La bienvenida de Foxy, tomada de `bienvenida` en design/foxy-herramientas/js/app.js: el saludo, las herramientas con su
 * dibujo en grupos de cuatro, preguntas para empezar y lo último que se creó. `useChatFollow` reconoce `fmr-chat-bienvenida`.
 */
export function FoxyBienvenida<Id extends string>({ titulo, sub, imagen = 'pizarron', primero, grupos, onHerramienta, sugerencias, onSugerencia, destacado }: {
  titulo: string; sub: string; imagen?: RediseñoFoxyKey; /** Va antes de las herramientas: la sugerencia de Mi estudio. */ primero?: ReactNode;
  grupos: readonly GrupoHerramientas<Id>[]; onHerramienta: (id: Id) => void;
  sugerencias: readonly string[]; onSugerencia: (texto: string) => void; destacado?: ReactNode;
}) {
  const foto = rediseñoFoxy[imagen];
  return <div className="fmr-chat-inicio fmr-foxy-inicio">
    <div className="fmr-chat-bienvenida"><img src={foto.src} width={foto.width} height={foto.height} alt="" /><div><h2>{titulo}</h2><p>{sub}</p></div></div>
    {primero}
    {grupos.map((grupo, g) => <section key={grupo.id} className="fmr-foxy-grupo" aria-label={grupo.label} style={orden(g + 1)}>
      <h3>{grupo.label}</h3>
      <div className="fmr-foxy-herrs">{grupo.items.map((item, i) => <button key={item.value} type="button" className="fmr-foxy-herr" data-tono={item.tono}
        style={orden(1 + i + g * 4)} onClick={() => onHerramienta(item.value)}>
        <span className="fmr-foxy-lam"><FoxyDibujo id={item.dibujo} /></span>
        <span className="fmr-foxy-herr-t"><strong>{item.label}</strong><small>{item.hint}</small></span>
      </button>)}</div>
    </section>)}
    {sugerencias.length > 0 && <div className="fmr-chat-sug" style={orden(4)}><span>O preguntá:</span>
      {sugerencias.map(texto => <Boton key={texto} tamano="ch" onClick={() => onSugerencia(texto)}>{texto}</Boton>)}
    </div>}
    {destacado}
  </div>;
}
