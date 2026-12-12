'use client';
import { useEffect, useRef, useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Boton, Desplegable, Dialogo, EstadoCarga, EstadoVacio } from '../../../../../shared-ui/rediseno/index.ts';
import { materialSize } from '../model/material-presentation.ts';
import type { MaterialsOperations } from '../model/materials-operations.ts';
import { LectorMaterial } from '../reader/LectorMaterial.tsx';
import { filtrarBiblioteca, opcionesUbicacion, temasRelacionados, textoLugar, tipoMaterial, usoMaterial } from './biblioteca.ts';
import { RelacionarTemas } from './RelacionarTemas.tsx';
import { useRetiroDeMaterial } from './retiro-de-material.ts';

/**
 * La biblioteca del aula con el rediseño (odd/tasks/rediseno-aulas.md, parte 5d.2). Conserva las reglas de la biblioteca
 * anterior (MaterialCatalog): búsqueda y filtro, el material pedido desde afuera se enfoca y se abre si está listo, un borrado
 * o uno que no aprobó la revisión no se abre, y sólo el docente de un aula activa sube. Subir sigue con el diálogo de siempre,
 * que abre la pantalla (onUpload). Suma los temas relacionados (AU-5) y «Retirar» con «Deshacer»: el material sale de la lista
 * enseguida y el pedido de borrado se envía recién cuando el aviso se cierra sin deshacer (como el descarte de Mi estudio).
 */
export function BibliotecaRediseno({ api, room, reload, active = true, targetMaterialId, onUpload }: {
  api: MaterialsOperations; room: Detail; reload: () => Promise<void>; active?: boolean; targetMaterialId?: string; onUpload?: () => void;
}) {
  const raiz = useRef<HTMLElement>(null);
  const [lista, setLista] = useState<Material[] | null>(null);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [ubicacion, setUbicacion] = useState('all');
  const [abierto, setAbierto] = useState<string | null>(null);
  const [relacionando, setRelacionando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [reintento, setReintento] = useState(0);
  const devolverFoco = useRef<string | null>(null);
  const escribe = room.role === 'teacher' && !room.archived;
  const cerrar = () => { devolverFoco.current = abierto; setAbierto(null); setRelacionando(false); };
  const retiro = useRetiroDeMaterial({ api, room, reload, alRetirar: cerrar, alFallar: setError });
  const materiales = (lista ?? []).filter(material => !retiro.quitados.includes(material.id)), cargado = lista !== null;

  // La lista se vuelve a leer cuando cambia la revisión del aula: publicar, relacionar o borrar la avanzan.
  // El estado sólo cambia cuando responde la red.
  // Un material nuevo en la lectura del docente es el que se acaba de publicar: lo avisa, como la biblioteca anterior.
  const conocidos = useRef<{ aula: string; ids: Set<string> } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void api.list(room.id, controller.signal).then(leida => {
      if (controller.signal.aborted) return;
      const antes = conocidos.current;
      conocidos.current = { aula: room.id, ids: new Set(leida.map(item => item.id)) };
      if (room.role === 'teacher' && antes?.aula === room.id && leida.some(item => !antes.ids.has(item.id))) setAviso('Material publicado.');
      setLista(leida);
      setError('');
    }).catch((problema: Error) => { if (!controller.signal.aborted) setError(problema.message); });
    return () => controller.abort();
  }, [api, room.id, room.role, room.revision, reintento]);

  // Al dejar la pestaña se cierra lo abierto, como antes. El material pedido desde afuera (Inicio, la búsqueda) limpia
  // los filtros y, cuando la lista está cargada, se enfoca su fila y se abre si está listo. Se ajusta al renderizar.
  const destino = targetMaterialId && active ? targetMaterialId : null;
  const [previo, setPrevio] = useState<{ active: boolean; destino: string | null }>({ active, destino: null });
  const [pedido, setPedido] = useState<{ id: string; listo: boolean } | null>(null);
  if (previo.active !== active || previo.destino !== destino) {
    setPrevio({ active, destino });
    if (!active) { setAbierto(null); setRelacionando(false); }
    if (previo.destino !== destino) setPedido(destino ? { id: destino, listo: false } : null);
    if (destino) { setBusqueda(''); setUbicacion('all'); }
  }
  if (pedido && !pedido.listo && cargado) {
    const material = materiales.find(item => item.id === pedido.id);
    setPedido({ id: pedido.id, listo: true });
    if (material?.ready && !material.deleted) setAbierto(material.id);
  }
  useEffect(() => {
    if (pedido?.listo) raiz.current?.querySelector<HTMLElement>(`[data-material-id="${CSS.escape(pedido.id)}"]`)?.focus();
  }, [pedido]);

  // Al cerrar el lector, el foco vuelve al botón de su fila (o a la búsqueda, si la fila ya no está).
  useEffect(() => {
    const id = devolverFoco.current;
    if (abierto || !id) return;
    devolverFoco.current = null;
    const fila = raiz.current?.querySelector<HTMLElement>(`[data-material-id="${CSS.escape(id)}"]`);
    (fila?.querySelector<HTMLButtonElement>('button') ?? raiz.current?.querySelector<HTMLInputElement>('input[type=search]'))?.focus();
  }, [abierto]);

  const vigentes = materiales.filter(material => !material.supersededBy);
  const visibles = filtrarBiblioteca(materiales, room, busqueda, ubicacion);
  const filtrando = Boolean(busqueda.trim()) || ubicacion !== 'all';
  // Un material reemplazado por una revisión se sigue mostrando en su versión nueva.
  const lectura = vigentes.find(material => material.id === abierto && material.ready && !material.deleted)
    ?? vigentes.find(material => material.id === materiales.find(item => item.id === abierto)?.supersededBy);

  return <section ref={raiz} className="fmr-bib" aria-label="Biblioteca del aula">
    <div className="fmr-bib-herr">
      <label className="fmr-bib-buscar">
        <FoxmindIcon name="search" />
        <input className="fmr-entrada" type="search" aria-label="Buscar material o tema" placeholder="Buscar un material" value={busqueda}
          onChange={event => setBusqueda(event.target.value)} />
      </label>
      <Desplegable id="biblioteca-ubicacion" label="Unidad o tema" options={opcionesUbicacion(room)} value={ubicacion} onChange={setUbicacion} />
      {escribe && onUpload ? <Boton variante="primario" onClick={() => { setAbierto(null); onUpload(); }}><FoxmindIcon name="upload" />Subir material</Boton> : null}
    </div>
    {error ? <p className="fmr-bib-aviso" data-tipo="error" role="alert">{error} <Boton tamano="ch" onClick={() => setReintento(value => value + 1)}>Actualizar Biblioteca</Boton></p> : null}
    {aviso ? <p className="fmr-bib-aviso" data-tipo="ok" role="status">{aviso}</p> : null}
    {cargado && targetMaterialId && !materiales.some(item => item.id === targetMaterialId)
      ? <p className="fmr-bib-aviso" role="status">El material ya no está disponible para tu cuenta.</p> : null}
    {!cargado && !error ? <EstadoCarga texto="Cargando materiales" filas={3} /> : null}
    {cargado ? <p className="fmr-bib-cuenta" role="status">{visibles.length} {visibles.length === 1 ? 'material' : 'materiales'}</p> : null}
    {cargado && !visibles.length ? <EstadoVacio foxy="libros" titulo={filtrando ? 'Ningún material coincide' : 'La biblioteca está vacía'}
      accion={filtrando ? <Boton tamano="ch" onClick={() => { setBusqueda(''); setUbicacion('all'); }}>Ver todos los materiales</Boton> : undefined}>
      {filtrando ? 'Probá con otra palabra o mirá todas las unidades.'
        : escribe ? 'Subí apuntes, guías o presentaciones. Tu grupo los encuentra acá y en cada tema del plan.'
          : 'Cuando tu docente suba materiales, los vas a encontrar acá.'}
    </EstadoVacio> : null}
    {visibles.length ? <ul className="fmr-bib-lista">{visibles.map(material => {
      const relacionados = temasRelacionados(material, room).length;
      const vinculadas = material.activityIds?.length ?? 0;
      return <li key={material.id}>
        <article className="fmr-bib-fila" aria-label={material.title} data-material-id={material.id} data-actual={material.id === targetMaterialId || undefined}
          tabIndex={material.id === targetMaterialId ? -1 : undefined}>
          <span className="fmr-tipo" data-ext={material.extension?.toLowerCase()}>{tipoMaterial(material)}</span>
          <div className="fmr-bib-txt">
            <h3>{material.title}</h3>
            <p>{[textoLugar(material, room), material.contentKind === 'TEXT' ? 'Lectura' : materialSize(material.sizeBytes)].filter(Boolean).join(' · ')}</p>
            {material.description ? <p className="fmr-bib-desc">{material.description}</p> : null}
            <p className="fmr-bib-etqs">
              {material.resourceUse ? <span className="fmr-etq">{usoMaterial[material.resourceUse]}</span> : null}
              {relacionados ? <span className="fmr-etq">También en {relacionados} {relacionados === 1 ? 'tema' : 'temas'}</span> : null}
              {vinculadas ? <span className="fmr-etq">{vinculadas} {vinculadas === 1 ? 'actividad vinculada' : 'actividades vinculadas'}</span> : null}
            </p>
          </div>
          <div className="fmr-bib-fila-acc">
            {material.deleted
              ? <p className="fmr-bib-estado">{material.deletionPending
                ? 'Material eliminado. El borrado del archivo está pendiente; su espacio sigue reservado hasta confirmarlo.'
                : 'Material y archivo eliminados. El espacio fue liberado.'}</p>
              : material.ready
                ? <Boton tamano="ch" aria-label={`Abrir material: ${material.title}`} onClick={() => setAbierto(material.id)}><FoxmindIcon name="book" />Abrir</Boton>
                : <p className="fmr-bib-estado">Archivo no disponible: la revisión de seguridad no permite descargarlo.</p>}
          </div>
        </article>
      </li>;
    })}</ul> : null}
    {active && lectura && !relacionando ? <LectorMaterial api={api} room={room} material={lectura} onClose={cerrar}
      onRelate={escribe ? () => setRelacionando(true) : undefined} onRetirar={escribe ? () => retiro.retirar(lectura) : undefined} /> : null}
    {active && lectura && relacionando ? <RelacionarTemas api={api} room={room} material={lectura} onClose={() => setRelacionando(false)}
      onSaved={async cantidad => {
        setRelacionando(false);
        setAviso(cantidad ? `Guardamos ${cantidad === 1 ? '1 tema relacionado' : `${cantidad} temas relacionados`} para «${lectura.title}».`
          : `«${lectura.title}» ya no tiene temas relacionados.`);
        await reload();
      }} /> : null}
    {retiro.confirmando ? <Dialogo titulo="Eliminar material" sub={retiro.confirmando.title} onClose={retiro.cancelar}
      pie={<>
        <Boton variante="plano" disabled={retiro.ocupado} onClick={retiro.cancelar}>Cancelar</Boton>
        <Boton variante="primario" ocupado={retiro.ocupado} onClick={retiro.confirmar}>Confirmar eliminación del material</Boton>
      </>}>
      <p>¿Eliminar «{retiro.confirmando.title}»? Dejará de estar disponible. Sólo se elimina si no está vinculado a actividades ni comparte su archivo.
        El espacio se libera cuando se confirme el borrado del archivo.</p>
      {retiro.error ? <p className="fmr-bib-aviso" data-tipo="error" role="alert">{retiro.error}</p> : null}
    </Dialogo> : null}
  </section>;
}
