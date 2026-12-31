'use client';
import { useState, type RefObject } from 'react';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';

/**
 * Título y mensaje de una publicación: la regla vigente pide los dos (wall.md). Sirve para publicar, en línea arriba del
 * muro, y para editar, dentro de un diálogo. Un error del servidor conserva lo escrito.
 */
export function FormularioPublicacion({ id, inicial, placeholder, pie, accion, ocupado, onGuardar, onCancelar, conTitulo = true, tituloRef }: {
  id: string; inicial?: { titulo: string; cuerpo: string }; placeholder?: string; pie?: string; accion: string; ocupado: boolean;
  onGuardar: (cuerpo: string, titulo: string) => Promise<boolean>; onCancelar?: () => void; conTitulo?: boolean; tituloRef?: RefObject<HTMLInputElement | null>;
}) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? ''), [cuerpo, setCuerpo] = useState(inicial?.cuerpo ?? '');
  const largoTitulo = [...titulo].length, largo = [...cuerpo].length;
  const [falta, setFalta] = useState(false);
  const vacio = !cuerpo.trim() || (conTitulo && !titulo.trim());
  const invalido = vacio || largo > 5000 || (conTitulo && largoTitulo > 120);
  return <form className="fmr-muro-form" aria-busy={ocupado} onSubmit={event => {
    event.preventDefault();
    // «Publicar» queda siempre a la vista, como en la maqueta: si falta algo, lo dice en vez de apagarse.
    setFalta(vacio);
    if (ocupado || invalido) return;
    void onGuardar(cuerpo, titulo).then(limpiar => { if (limpiar) { setTitulo(''); setCuerpo(''); } });
  }}>
    {conTitulo ? <div className="fmr-campo">
      <label htmlFor={`${id}-titulo`}>Título</label>
      <input ref={tituloRef} id={`${id}-titulo`} className="fmr-entrada" name="title" required value={titulo} disabled={ocupado}
        aria-invalid={largoTitulo > 120 || undefined} aria-describedby={largoTitulo > 120 ? `${id}-titulo-error` : undefined}
        onChange={event => setTitulo(event.target.value)} />
      {largoTitulo > 120 ? <p id={`${id}-titulo-error`} className="fmr-falla" role="alert">El título admite hasta 120 caracteres.</p> : null}
    </div> : null}
    <div className="fmr-campo">
      <label htmlFor={`${id}-cuerpo`}>{conTitulo ? 'Tu mensaje' : 'Tu respuesta'}</label>
      <textarea id={`${id}-cuerpo`} className="fmr-entrada fmr-muro-area" required rows={3} value={cuerpo} placeholder={placeholder} disabled={ocupado}
        aria-invalid={largo > 5000 || undefined} aria-describedby={largo > 5000 ? `${id}-cuerpo-error` : undefined}
        onChange={event => setCuerpo(event.target.value)} />
      {largo > 5000 ? <p id={`${id}-cuerpo-error`} className="fmr-falla" role="alert">El mensaje admite hasta 5.000 caracteres.</p> : null}
    </div>
    {falta && vacio ? <p className="fmr-falla" role="alert">{conTitulo ? 'Escribí el título y el mensaje.' : 'Escribí tu respuesta.'}</p> : null}
    <div className="fmr-muro-fila-fin">
      {pie ? <span className="fmr-muro-tenue fmr-muro-alcance">{pie}</span> : null}
      {onCancelar ? <Boton variante="plano" disabled={ocupado} onClick={onCancelar}>Cancelar</Boton> : null}
      <Boton type="submit" variante={onCancelar ? 'primario' : 'oscuro'} ocupado={ocupado} disabled={invalido && !vacio}>{accion}</Boton>
    </div>
  </form>;
}
