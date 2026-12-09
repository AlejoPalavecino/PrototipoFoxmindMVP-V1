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
  const invalido = !cuerpo.trim() || largo > 5000 || (conTitulo && (!titulo.trim() || largoTitulo > 120));
  return <form className="fmr-muro-form" aria-busy={ocupado} onSubmit={event => {
    event.preventDefault();
    if (ocupado || invalido) return;
    void onGuardar(cuerpo, titulo).then(limpiar => { if (limpiar) { setTitulo(''); setCuerpo(''); } });
  }}>
    {conTitulo ? <div className="fmr-campo">
      <label htmlFor={`${id}-titulo`}>Título</label>
      <input ref={tituloRef} id={`${id}-titulo`} className="fmr-entrada" name="title" required value={titulo} disabled={ocupado}
        aria-invalid={largoTitulo > 120 || undefined} onChange={event => setTitulo(event.target.value)} />
      {largoTitulo > 120 ? <p className="fmr-falla" role="alert">El título admite hasta 120 caracteres.</p> : null}
    </div> : null}
    <div className="fmr-campo">
      <label htmlFor={`${id}-cuerpo`}>{conTitulo ? 'Tu mensaje' : 'Tu respuesta'}</label>
      <textarea id={`${id}-cuerpo`} className="fmr-entrada fmr-muro-area" required rows={3} value={cuerpo} placeholder={placeholder} disabled={ocupado}
        aria-invalid={largo > 5000 || undefined} onChange={event => setCuerpo(event.target.value)} />
      {largo > 5000 ? <p className="fmr-falla" role="alert">El mensaje admite hasta 5.000 caracteres.</p> : null}
    </div>
    <div className="fmr-muro-fila-fin">
      {pie ? <span className="fmr-muro-tenue fmr-muro-alcance">{pie}</span> : null}
      {onCancelar ? <Boton variante="plano" disabled={ocupado} onClick={onCancelar}>Cancelar</Boton> : null}
      <Boton type="submit" variante="primario" ocupado={ocupado} disabled={invalido}>{accion}</Boton>
    </div>
  </form>;
}
