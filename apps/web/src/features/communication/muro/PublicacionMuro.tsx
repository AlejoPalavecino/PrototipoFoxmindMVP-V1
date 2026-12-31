'use client';
import { useState, type ReactNode } from 'react';
import type { WallContent, WallPost } from '../../../../../../src/core/contracts/communication.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';
import { colorAvatar, cuandoMuro, primerNombre, textoRespuestas } from './muro.ts';

export type Respondiendo = { postId: string; a: { id: string; nombre: string } | null };
export type AccionMuro =
  | { tipo: 'editar' | 'borrar'; contenido: WallContent; respuesta: boolean }
  | { tipo: 'fijar' | 'desfijar'; contenido: WallPost; respuesta: false };

const chincheta = () => <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 3h6l-1 6 4 3v2H6v-2l4-3zM12 14v7" /></svg>;

/** Autor, «Docente», tipo, cuándo, «Editado» y «Fijado». */
function cabecera({ contenido, tipo, fijada }: { contenido: WallContent; tipo?: string; fijada?: boolean }) {
  return <div className="fmr-muro-cab">
    <strong>{contenido.authorName}</strong>
    {contenido.authorRole === 'teacher' ? <span className="fmr-etq">Docente</span> : null}
    {tipo ? <span className="fmr-muro-tenue">{tipo}</span> : null}
    <time dateTime={contenido.createdAt} title={new Date(contenido.createdAt).toLocaleString('es-AR')}>{cuandoMuro(contenido.createdAt)}</time>
    {contenido.editedAt && !contenido.removedAt ? <span className="fmr-muro-tenue">Editado</span> : null}
    {fijada ? <span className="fmr-etq fmr-muro-fijado">{chincheta()}Fijado</span> : null}
  </div>;
}

function avatar({ contenido, chico }: { contenido: WallContent; chico?: boolean }) {
  return <span className={`fmr-av${chico ? ' fmr-av-ch' : ''}`} data-color={colorAvatar(contenido)} aria-hidden="true">{contenido.initials}</span>;
}

/** Editar, borrar y, para el docente, fijar: sólo lo que el contrato permite. */
function acciones({ contenido, respuesta, post, ocupado, onAccion }: {
  contenido: WallContent; respuesta: boolean; post?: WallPost; ocupado: boolean; onAccion: (accion: AccionMuro) => void;
}) {
  if (contenido.removedAt) return null;
  const que = respuesta ? 'respuesta' : 'publicación';
  return <div className="fmr-muro-acc">
    {post?.canPin ? <button type="button" className="fmr-icono" disabled={ocupado} aria-pressed={Boolean(post.pinnedAt)}
      aria-label={post.pinnedAt ? 'Desfijar publicación' : 'Fijar publicación'} title={post.pinnedAt ? 'Desfijar' : 'Fijar arriba del muro'}
      onClick={() => onAccion({ tipo: post.pinnedAt ? 'desfijar' : 'fijar', contenido: post, respuesta: false })}>{chincheta()}</button> : null}
    {contenido.canEdit ? <button type="button" className="fmr-icono" disabled={ocupado} aria-label={`Editar ${que}`} title={`Editar ${que}`}
      onClick={() => onAccion({ tipo: 'editar', contenido, respuesta })}><FoxmindIcon name="edit" /></button> : null}
    {contenido.canRemove ? <button type="button" className="fmr-icono" disabled={ocupado} aria-label={`Eliminar ${que}`} title={`Eliminar ${que}`}
      onClick={() => onAccion({ tipo: 'borrar', contenido, respuesta })}><FoxmindIcon name="trash" /></button> : null}
  </div>;
}

/** La respuesta en línea, debajo del hilo, nombrando a quién se contesta. */
export function FormularioRespuesta({ nombre, ocupado, onCancelar, onEnviar }: {
  nombre: string; ocupado: boolean; onCancelar: () => void; onEnviar: (texto: string) => Promise<void>;
}) {
  const [texto, setTexto] = useState('');
  const largo = [...texto].length, invalido = !texto.trim() || largo > 5000;
  return <form className="fmr-muro-resp-form" aria-busy={ocupado} onSubmit={event => { event.preventDefault(); if (!ocupado && !invalido) void onEnviar(texto); }}>
    <label className="fmr-solo-lector" htmlFor="muro-respuesta">Tu respuesta a {nombre}</label>
    <textarea id="muro-respuesta" className="fmr-entrada fmr-muro-area" autoFocus required rows={2} value={texto} disabled={ocupado}
      placeholder={`Responderle a ${primerNombre(nombre)}…`} aria-invalid={largo > 5000 || undefined}
      aria-describedby={largo > 5000 ? 'muro-respuesta-error' : undefined} onChange={event => setTexto(event.target.value)}
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onCancelar(); } }} />
    {largo > 5000 ? <p id="muro-respuesta-error" className="fmr-falla" role="alert">La respuesta admite hasta 5.000 caracteres.</p> : null}
    <div className="fmr-muro-fila-fin">
      <Boton tamano="ch" variante="plano" disabled={ocupado} onClick={onCancelar}>Cancelar</Boton>
      <Boton tamano="ch" type="submit" variante="oscuro" ocupado={ocupado} disabled={largo > 5000}>Responder</Boton>
    </div>
  </form>;
}

function cuerpo({ contenido, titulo, aQuien }: { contenido: WallContent; titulo?: string | null; aQuien?: string | null }) {
  if (contenido.removedAt) return <p className="fmr-muro-borrado">Contenido eliminado</p>;
  return <>
    {titulo ? <h3 className="fmr-muro-titulo">{titulo}</h3> : null}
    <p className="fmr-muro-cuerpo">
      {aQuien ? <span className="fmr-muro-a" title={`Responde a ${aQuien}`}><FoxmindIcon name="arrow-right" />{primerNombre(aQuien)}</span> : null}
      {aQuien ? ' ' : null}{contenido.body}
    </p>
  </>;
}

/** Una publicación del muro con sus respuestas colgando de una línea, y la respuesta en línea al final del hilo. */
export function PublicacionMuro({ post, fijada, archivada, ocupado, seleccion, respondiendo, onResponder, onCancelarRespuesta, onEnviarRespuesta, onAccion, onMas }: {
  post: WallPost; fijada: boolean; archivada: boolean; ocupado: boolean; seleccion: string | null; respondiendo: Respondiendo | null;
  onResponder: (respondiendo: Respondiendo) => void; onCancelarRespuesta: () => void; onEnviarRespuesta: (texto: string) => Promise<void>;
  onAccion: (accion: AccionMuro) => void; onMas: (sentido: 'next' | 'previous') => void;
}) {
  const tipo = post.type === 'NOTICE' ? 'Aviso' : 'Consulta';
  const responde = !archivada && !post.removedAt;
  const aca = respondiendo?.postId === post.id ? respondiendo : null;
  const boton = (a: Respondiendo['a'], etiqueta: string): ReactNode => responde
    ? <button type="button" className="fmr-enlace fmr-muro-responder" data-reply-trigger={a?.id ?? post.id} aria-label={etiqueta} disabled={ocupado}
      onClick={() => onResponder({ postId: post.id, a })}>{a ? null : <FoxmindIcon name="chat-square" />}Responder</button>
    : null;
  return <article className="fmr-muro-post" data-wall-id={post.id} data-post-type={post.type} data-editable={post.canEdit} tabIndex={-1}
    aria-label={`${tipo} de ${post.authorName}`} data-seleccion={seleccion === post.id || undefined} data-fijada={fijada || undefined}>
    {avatar({ contenido: post })}
    <div className="fmr-muro-c">
      <div className="fmr-muro-linea">{cabecera({ contenido: post, tipo, fijada })}
        {archivada ? null : acciones({ contenido: post, respuesta: false, post, ocupado, onAccion })}</div>
      {cuerpo({ contenido: post, titulo: post.title })}
      <div className="fmr-muro-pie">
        {boton(null, 'Responder publicación')}
        {post.replyCount ? <span className="fmr-muro-tenue">{textoRespuestas(post.replyCount)}</span> : null}
      </div>
      {post.replies.length || aca || post.repliesPreviousCursor ? <section className="fmr-muro-resp" aria-label="Respuestas de la publicación">
        {post.repliesPreviousCursor ? <Boton tamano="ch" variante="plano" disabled={ocupado} onClick={() => onMas('previous')}>Respuestas anteriores</Boton> : null}
        {post.replies.map(reply => <article key={reply.id} className="fmr-muro-post fmr-muro-r" data-wall-id={reply.id} tabIndex={-1}
          aria-label={`Respuesta de ${reply.authorName}`} data-seleccion={seleccion === reply.id || undefined}>
          {avatar({ contenido: reply, chico: true })}
          <div className="fmr-muro-c">
            <div className="fmr-muro-linea">{cabecera({ contenido: reply })}
              {archivada ? null : acciones({ contenido: reply, respuesta: true, ocupado, onAccion })}</div>
            {cuerpo({ contenido: reply, aQuien: reply.replyToName })}
            {reply.removedAt ? null : <div className="fmr-muro-pie">{boton({ id: reply.id, nombre: reply.authorName }, `Responder a ${reply.authorName}`)}</div>}
          </div>
        </article>)}
        {post.repliesNextCursor ? <Boton tamano="ch" variante="plano" disabled={ocupado} onClick={() => onMas('next')}>Más respuestas</Boton> : null}
        {aca ? <FormularioRespuesta key={aca.a?.id ?? post.id} nombre={aca.a?.nombre ?? post.authorName} ocupado={ocupado}
          onCancelar={onCancelarRespuesta} onEnviar={onEnviarRespuesta} /> : null}
      </section> : null}
    </div>
  </article>;
}
