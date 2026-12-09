'use client';
import { useEffect, useRef, useState } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { WallData, WallRepliesPage, WallTarget, WallThreadData } from '../../../../../../src/core/contracts/communication.ts';
import { parseWallData, parseWallRepliesPage, parseWallThreadData } from '../../../../../../src/core/domain/communication/wall.ts';
import { Boton, Dialogo, EstadoCarga, EstadoVacio } from '../../../../../shared-ui/rediseno/index.ts';
import { FormularioPublicacion } from './ComponerMuro.tsx';
import { publicacionesDelMuro, sumarPagina, sumarRespuestas, textosComposer } from './muro.ts';
import { PublicacionMuro, type AccionMuro, type Respondiendo } from './PublicacionMuro.tsx';

const GUARDADO_SIN_REFRESCO = 'La publicación se guardó, pero todavía no se pudo actualizar el Muro.';

/** Lee la primera página y, si se llega desde un aviso, trae ese hilo arriba. */
async function leerMuro(api: ClassroomClient, roomId: string, postId: string | undefined, replyId: string | null | undefined, signal: AbortSignal) {
  const data = parseWallData(await api.call<WallData>(`/${roomId}/wall`, 'GET', undefined, signal));
  if (!postId) return { data, error: '' };
  const suffix = replyId ? `?replyId=${encodeURIComponent(replyId)}` : '';
  try {
    const elegido = parseWallThreadData(await api.call<WallThreadData>(`/${roomId}/wall/${postId}${suffix}`, 'GET', undefined, signal));
    return { data: { ...data, revision: elegido.revision, posts: [elegido.post, ...data.posts.filter(post => post.id !== elegido.post.id)] }, error: '' };
  } catch (problema) {
    if (signal.aborted) throw problema;
    return { data, error: (problema as Error).message };
  }
}

/**
 * El muro del aula con el rediseño (odd/tasks/rediseno-aulas.md, parte 5e.3). Publicar y responder van en línea; editar y
 * borrar piden un diálogo. Se conservan título, tipo, editar y borrar (AU-8); el docente fija una publicación (AU-7).
 */
export function MuroRediseno({ api, room, reload, target, onChanged, openComposer = false, active = true }: {
  api: ClassroomClient; room: Detail; reload: () => Promise<void>; target?: WallTarget | null; onChanged?: () => void;
  openComposer?: boolean; active?: boolean;
}) {
  const [data, setData] = useState<WallData | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [accion, setAccion] = useState<AccionMuro | null>(null);
  const [respondiendo, setRespondiendo] = useState<Respondiendo | null>(null);
  const [lectura, setLectura] = useState({ n: 0, trasGuardar: false });
  const raiz = useRef<HTMLElement>(null), titulo = useRef<HTMLInputElement>(null), operando = useRef(false), enfocado = useRef('');
  const textos = textosComposer(room.role === 'teacher' ? 'teacher' : 'student');

  // Al cambiar de aula o de destino se empieza de cero. Se ajusta al renderizar, sin un efecto.
  const clave = `${room.id}|${target?.postId ?? ''}|${target?.replyId ?? ''}`;
  const [claveAntes, setClaveAntes] = useState(clave);
  if (clave !== claveAntes) {
    setClaveAntes(clave); setData(null); setError(''); setAviso(''); setAccion(null); setRespondiendo(null);
  }

  // El estado cambia sólo cuando responde la red. Una lectura después de guardar avisa distinto si falla.
  const postId = target?.postId, replyId = target?.replyId, seleccion = target ? replyId ?? postId ?? null : null;
  useEffect(() => {
    const controller = new AbortController();
    void leerMuro(api, room.id, postId, replyId, controller.signal).then(leido => {
      if (controller.signal.aborted) return;
      setData(leido.data);
      if (leido.error) setError(leido.error);
    }).catch((problema: Error) => {
      if (!controller.signal.aborted) setError(lectura.trasGuardar ? GUARDADO_SIN_REFRESCO : problema.message);
    });
    return () => controller.abort();
  }, [api, room.id, postId, replyId, lectura]);

  // Desde un aviso: se enfoca el mensaje elegido una vez. Desde Inicio, «Publicar aviso» enfoca el título.
  useEffect(() => {
    if (!data || !seleccion || enfocado.current === clave) return;
    enfocado.current = clave;
    const elemento = Array.from(raiz.current?.querySelectorAll<HTMLElement>('[data-wall-id]') ?? []).find(item => item.dataset.wallId === seleccion);
    elemento?.scrollIntoView({ block: 'center', behavior: 'auto' });
    elemento?.focus({ preventScroll: true });
  }, [data, seleccion, clave]);
  useEffect(() => { if (openComposer && active && data) titulo.current?.focus(); }, [openComposer, active, data]);

  async function operar(tarea: () => Promise<void>) {
    if (operando.current) return false;
    operando.current = true; setOcupado(true); setError(''); setAviso('');
    try { await tarea(); return true; } catch (problema) { setError((problema as Error).message); return false; } finally { operando.current = false; setOcupado(false); }
  }
  /** Guarda con la revisión leída; después relee el muro y el aula. */
  async function cambiar(operacion: Record<string, unknown>, listo: string, despues?: () => void) {
    if (!data) return false;
    const ok = await operar(async () => { await api.call(`/${room.id}/wall`, 'POST', { revision: data.revision, operation: operacion }); });
    if (!ok) return false;
    despues?.(); setAviso(listo); onChanged?.();
    setLectura(actual => ({ n: actual.n + 1, trasGuardar: true }));
    void reload().catch(() => setError(GUARDADO_SIN_REFRESCO));
    return true;
  }
  const volverAlBoton = (id: string) => requestAnimationFrame(() => Array.from(raiz.current?.querySelectorAll<HTMLButtonElement>('[data-reply-trigger]') ?? [])
    .find(boton => boton.dataset.replyTrigger === id)?.focus());
  const terminarRespuesta = () => { const id = respondiendo?.a?.id ?? respondiendo?.postId; setRespondiendo(null); if (id) volverAlBoton(id); };
  async function masPublicaciones() {
    if (!data?.nextCursor) return;
    await operar(async () => {
      const pagina = parseWallData(await api.call<WallData>(`/${room.id}/wall?cursor=${encodeURIComponent(data.nextCursor!)}`));
      setData(actual => actual ? sumarPagina(actual, pagina) : pagina);
    });
  }
  async function masRespuestas(postId: string, cursor: string | null, sentido: 'next' | 'previous') {
    if (!cursor) return;
    await operar(async () => {
      const pagina = parseWallRepliesPage(await api.call<WallRepliesPage>(`/${room.id}/wall/${postId}/replies?cursor=${encodeURIComponent(cursor)}`));
      setData(actual => actual ? sumarRespuestas(actual, postId, pagina, sentido) : actual);
    });
  }
  function alAccionar(nueva: AccionMuro) {
    if (nueva.tipo === 'editar' || nueva.tipo === 'borrar') return setAccion(nueva);
    const otra = nueva.tipo === 'fijar' && data?.pinned && data.pinned.id !== nueva.contenido.id;
    void cambiar({ action: nueva.tipo === 'fijar' ? 'pin' : 'unpin', id: nueva.contenido.id },
      nueva.tipo === 'desfijar' ? 'La publicación dejó de estar fijada.'
        : otra ? 'Fijamos la publicación arriba del muro; la anterior dejó de estar fijada.' : 'Fijamos la publicación arriba del muro.');
  }

  const publicaciones = data ? publicacionesDelMuro(data) : [];
  const editar = accion?.tipo === 'editar' ? accion : null, borrar = accion?.tipo === 'borrar' ? accion : null;
  return <section ref={raiz} className="fmr-muro" aria-label="Muro del aula">
    {!room.archived && data ? <div className="fmr-muro-composer">
      <h2 className="fmr-solo-lector">Escribir en el muro</h2>
      <FormularioPublicacion id="muro-publicar" placeholder={textos.placeholder} pie={textos.alcance} accion="Publicar" ocupado={ocupado} tituloRef={titulo}
        onGuardar={(cuerpo, tituloNuevo) => cambiar({ action: 'publish', title: tituloNuevo, body: cuerpo }, textos.listo)} />
    </div> : null}
    {room.archived ? <p className="fmr-muro-nota">El aula está archivada: el muro queda para leer.</p> : null}
    {error ? <p className="fmr-muro-nota" data-tipo="error" role="alert">{error} Actualizá el Muro antes de volver a intentar.{' '}
      <Boton tamano="ch" disabled={ocupado} onClick={() => { setError(''); setLectura(actual => ({ n: actual.n + 1, trasGuardar: false })); }}>Actualizar Muro</Boton></p> : null}
    {aviso ? <p className="fmr-muro-nota" data-tipo="ok" role="status">{aviso}</p> : null}
    {!data && !error ? <EstadoCarga texto="Cargando el muro" filas={3} /> : null}
    {data && target && !data.posts.some(post => post.id === target.postId)
      ? <p className="fmr-muro-nota" role="status">La publicación ya no está disponible para tu cuenta.</p> : null}
    {data && !publicaciones.length ? <EstadoVacio foxy="celu" titulo="Todavía no hay conversaciones">
      {room.role === 'teacher' ? 'Escribile a tu grupo: los avisos y las consultas van a aparecer acá.' : 'Los avisos de tu docente y las consultas del grupo van a aparecer acá.'}
    </EstadoVacio> : null}
    {publicaciones.length ? <div className="fmr-muro-lista">
      {publicaciones.map(post => <PublicacionMuro key={post.id} post={post} fijada={post.id === data?.pinned?.id || Boolean(post.pinnedAt)}
        archivada={room.archived} ocupado={ocupado} seleccion={seleccion} respondiendo={respondiendo}
        onResponder={nuevo => { setAviso(''); setRespondiendo(nuevo); }} onCancelarRespuesta={terminarRespuesta}
        onEnviarRespuesta={async texto => {
          if (!respondiendo) return;
          await cambiar({ action: 'reply', postId: post.id, body: texto, ...(respondiendo.a ? { replyToId: respondiendo.a.id } : {}) }, 'Respuesta publicada.', terminarRespuesta);
        }}
        onAccion={alAccionar} onMas={sentido => void masRespuestas(post.id, sentido === 'next' ? post.repliesNextCursor : post.repliesPreviousCursor, sentido)} />)}
    </div> : null}
    {data?.nextCursor ? <Boton disabled={ocupado} onClick={() => void masPublicaciones()}>Más publicaciones</Boton> : null}
    {editar ? <Dialogo titulo={editar.respuesta ? 'Editar respuesta' : 'Editar publicación'} onClose={() => { if (!ocupado) setAccion(null); }}>
      {error ? <p className="fmr-muro-nota" data-tipo="error" role="alert">{error}</p> : null}
      <FormularioPublicacion id="muro-editar" conTitulo={!editar.respuesta} accion="Guardar cambios" ocupado={ocupado} onCancelar={() => setAccion(null)}
        inicial={{ titulo: 'title' in editar.contenido && typeof editar.contenido.title === 'string' ? editar.contenido.title : '', cuerpo: editar.contenido.body ?? '' }}
        onGuardar={(cuerpo, tituloNuevo) => cambiar({ action: editar.respuesta ? 'editReply' : 'editPost', id: editar.contenido.id, body: cuerpo,
          ...(editar.respuesta ? {} : { title: tituloNuevo }) }, 'Cambios guardados.', () => setAccion(null))} />
    </Dialogo> : null}
    {borrar ? <Dialogo titulo={borrar.respuesta ? 'Eliminar respuesta' : 'Eliminar publicación'} onClose={() => { if (!ocupado) setAccion(null); }}
      pie={<>
        <Boton variante="plano" disabled={ocupado} onClick={() => setAccion(null)}>Cancelar</Boton>
        <Boton variante="primario" ocupado={ocupado} onClick={() => void cambiar({ action: borrar.respuesta ? 'removeReply' : 'removePost', id: borrar.contenido.id, confirm: true },
          'Contenido eliminado.', () => setAccion(null))}>Confirmar eliminación</Boton>
      </>}>
      <p>Se reemplazará el texto por una marca de contenido eliminado. Las respuestas de otras personas se conservarán. Esta acción no se puede deshacer.</p>
      {error ? <p className="fmr-muro-nota" data-tipo="error" role="alert">{error}</p> : null}
    </Dialogo> : null}
  </section>;
}
