'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { openDialog } from '../dialog-focus';
import { HomeReferenceIcon as Icono } from '../HomeReferenceIcon';
import { brujulaSearchHref, type BrujulaSearchClient, type BrujulaSearchItem, type BrujulaSearchPage } from '../../../src/core/domain/classrooms/brujula-search.ts';
import { EstadoError, EstadoVacio } from './controles';
import { Boton } from './formulario';

export type DestinoBusqueda = { href: string; label: string };
export type OpcionBusqueda = { id: string; titulo: string; sub: string; href: string; icono: 'layers' | 'book' | 'edit' | 'file' | 'arrow-right' };
export type GrupoBusqueda = { grupo: string; opciones: OpcionBusqueda[] };
type PropsBusqueda = { search?: BrujulaSearchClient; destinos: readonly DestinoBusqueda[]; onNavigate: (href: string) => void };

const GRUPOS = [['classroom', 'Aulas', 'layers'], ['topic', 'Temas', 'book'], ['activity', 'Actividades', 'edit'], ['material', 'Materiales', 'file']] as const;
const sinTildes = (valor: string) => valor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Resultados en un orden fijo por tipo y, al final, los destinos de navegación. Los enlaces se arman sólo con destinos admitidos. */
export function agruparResultados(items: readonly BrujulaSearchItem[], destinos: readonly DestinoBusqueda[]): GrupoBusqueda[] {
  const grupos: GrupoBusqueda[] = GRUPOS.map(([kind, grupo, icono]) => ({ grupo, opciones: items.filter(item => item.kind === kind)
    .map(item => ({ id: `${item.kind}:${item.id}`, titulo: item.title, sub: `${item.classroomName} · ${item.division}`, href: brujulaSearchHref(item.target), icono })) }));
  grupos.push({ grupo: 'Ir a', opciones: destinos.map(destino => ({ id: `ir:${destino.href}`, titulo: destino.label, sub: '', href: destino.href, icono: 'arrow-right' })) });
  return grupos.filter(grupo => grupo.opciones.length > 0);
}

/** Parte el texto alrededor de lo buscado, sin distinguir tildes ni mayúsculas. */
export function resaltar(texto: string, query: string): [string, string, string] | null {
  const buscado = sinTildes(query.trim());
  const desde = buscado ? sinTildes(texto).indexOf(buscado) : -1;
  return desde < 0 ? null : [texto.slice(0, desde), texto.slice(desde, desde + buscado.length), texto.slice(desde + buscado.length)];
}

function Resaltado({ texto, query }: { texto: string; query: string }) {
  const partes = resaltar(texto, query);
  return partes ? <>{partes[0]}<mark>{partes[1]}</mark>{partes[2]}</> : <>{texto}</>;
}

/** Botón «Buscar» del menú. Ctrl K o ⌘ K abren la paleta desde cualquier lugar de la pantalla. */
export function BotonBuscar({ atajo = true, ...props }: PropsBusqueda & { atajo?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    if (!atajo) return;
    const alTeclear = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') { event.preventDefault(); setAbierta(true); }
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [atajo]);
  return <>
    <button type="button" className="fmr-buscar" aria-label="Buscar en FoxMind" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" onClick={() => setAbierta(true)}>
      <Icono name="search" /><span className="fmr-buscar-txt">Buscar</span><kbd aria-hidden="true">Ctrl K</kbd>
    </button>
    {abierta && <PaletaBusqueda {...props} onClose={() => setAbierta(false)} />}
  </>;
}

type Resultado = BrujulaSearchPage & { query: string; cargando: boolean; error: boolean };
const vacio = (query: string, cargando: boolean): Resultado => ({ query, items: [], nextCursor: null, cargando, error: false });

/** Paleta de búsqueda: un combobox que controla una lista de opciones. La consulta es la vigente (`GET /classrooms/search`). */
export function PaletaBusqueda({ search, destinos, onNavigate, onClose }: PropsBusqueda & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), campo = useRef<HTMLInputElement>(null), pagina = useRef<AbortController | null>(null), base = useId();
  const [query, setQuery] = useState(''), [reintento, setReintento] = useState(0), [activa, setActiva] = useState(0);
  const [resultado, setResultado] = useState<Resultado>(vacio('', Boolean(search)));
  useEffect(() => {
    if (!ref.current) return;
    const restaurar = openDialog(ref.current);
    campo.current?.focus();
    return restaurar;
  }, []);
  useEffect(() => {
    const control = new AbortController();
    pagina.current?.abort(); pagina.current = null;
    // Mientras se escribe se espera un poco: así no se consulta cada letra.
    const espera = setTimeout(() => {
      if (search) void search(query, null, control.signal)
        .then(page => { if (!control.signal.aborted) setResultado({ ...page, query, cargando: false, error: false }); })
        .catch(() => { if (!control.signal.aborted) setResultado({ ...vacio(query, false), error: true }); });
    }, query ? 180 : 0);
    return () => { clearTimeout(espera); control.abort(); pagina.current?.abort(); pagina.current = null; };
  }, [query, search, reintento]);

  const actual = resultado.query === query ? resultado : vacio(query, Boolean(search));
  async function verMas() {
    if (!search || !actual.nextCursor || pagina.current || actual.cargando) return;
    const control = new AbortController(); pagina.current = control;
    setResultado(previo => ({ ...previo, cargando: true, error: false }));
    try {
      const page = await search(query, actual.nextCursor, control.signal);
      if (!control.signal.aborted) setResultado(previo => ({ ...page, query, cargando: false, error: false, items: [
        ...previo.items, ...page.items.filter(item => !previo.items.some(otro => otro.kind === item.kind && otro.id === item.id)),
      ] }));
    } catch { if (!control.signal.aborted) setResultado(previo => ({ ...previo, cargando: false, error: true })); }
    finally { if (pagina.current === control) pagina.current = null; }
  }

  const buscado = sinTildes(query.trim());
  // Sin texto se muestra lo que propone la consulta; los destinos de navegación aparecen al escribir (o si no hay consulta).
  const grupos = agruparResultados(actual.items, buscado || !search ? destinos.filter(destino => sinTildes(destino.label).includes(buscado)) : []);
  const opciones = grupos.flatMap(grupo => grupo.opciones);
  const indice = Math.min(activa, Math.max(opciones.length - 1, 0)), elegida = opciones[indice];
  const idOpcion = (opcion: OpcionBusqueda) => `${base}-op-${opciones.indexOf(opcion)}`;
  // Reintentar vuelve a mostrar la carga desde el evento: un efecto no debe cambiar el estado de forma sincrónica.
  const reintentar = () => { setResultado(vacio(query, true)); setReintento(valor => valor + 1); };
  const abrir = (opcion?: OpcionBusqueda) => { if (!opcion) return; onNavigate(opcion.href); onClose(); };
  function alTeclear(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActiva(Math.min(Math.max(indice + (event.key === 'ArrowDown' ? 1 : -1), 0), Math.max(opciones.length - 1, 0)));
    } else if (event.key === 'Enter') { event.preventDefault(); abrir(elegida); }
  }

  return <dialog ref={ref} className="fmr-paleta" aria-label="Buscar en FoxMind"
    onCancel={event => { event.preventDefault(); onClose(); }} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="fmr-paleta-campo">
      <Icono name="search" />
      <input ref={campo} type="text" role="combobox" aria-label="Buscar en FoxMind" aria-autocomplete="list" aria-expanded="true"
        aria-controls={`${base}-lista`} aria-activedescendant={elegida ? idOpcion(elegida) : undefined} maxLength={120} autoComplete="off" spellCheck={false}
        placeholder="Buscá un aula, tema, actividad o material" value={query} onChange={event => { setQuery(event.target.value); setActiva(0); }} onKeyDown={alTeclear} />
      <button type="button" className="fmr-icono" aria-label="Cerrar búsqueda" onClick={onClose}><Icono name="close" /></button>
    </div>
    <div className="fmr-paleta-res">
      <div role="listbox" id={`${base}-lista`} aria-label="Resultados" aria-busy={actual.cargando}>
        {grupos.map(grupo => <div key={grupo.grupo} role="group" aria-label={grupo.grupo}>
          <div className="fmr-paleta-grupo" aria-hidden="true">{grupo.grupo}</div>
          {grupo.opciones.map(opcion => <div key={opcion.id} id={idOpcion(opcion)} role="option" aria-selected={opcion === elegida} className="fmr-paleta-op"
            onMouseMove={() => setActiva(opciones.indexOf(opcion))} onClick={() => abrir(opcion)}>
            <Icono name={opcion.icono} /><span className="fmr-paleta-titulo"><Resaltado texto={opcion.titulo} query={query} /></span>{opcion.sub && <small>{opcion.sub}</small>}
          </div>)}
        </div>)}
      </div>
      {actual.cargando && <p className="fmr-paleta-estado" role="status">Buscando en tu espacio…</p>}
      {actual.error && <EstadoError titulo="No pudimos completar la búsqueda" onReintentar={reintentar}>Revisá tu conexión y volvé a intentar.</EstadoError>}
      {!actual.cargando && !actual.error && opciones.length === 0 && <EstadoVacio foxy="pensando" titulo={query.trim() ? `No encontramos «${query.trim()}»` : 'Todavía no hay nada para mostrar'}>
        Probá con otra palabra o con menos letras. Buscamos en tus aulas, temas, actividades y materiales.</EstadoVacio>}
      {actual.nextCursor && <Boton variante="plano" ancho disabled={actual.cargando} onClick={verMas}>Ver más resultados</Boton>}
    </div>
    <div className="fmr-paleta-pie" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> para moverte</span><span><kbd>Enter</kbd> para abrir</span><span><kbd>Esc</kbd> para cerrar</span></div>
  </dialog>;
}
