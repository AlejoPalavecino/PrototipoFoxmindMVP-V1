'use client';
import { Fragment, useId, useState, type ReactNode } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';
import type { IconKey } from '../foxmind-assets';
import { Desplegable, Dialogo, Menu, Panel, type MenuItem, type Opcion } from './capas';
import { EstadoCarga, EstadoError } from './controles';
import { Boton } from './formulario';
import { Segmentado } from './segmentado';
import { Escuchar } from '../lectura/escuchar';

// Tarjeta de resultado, fuentes, acciones e Historial del chat común (corte 8, parte 8c), tomados de FM.resultado,
// FM.fuentesHtml, FM.accionesMsg y los paneles de Historial de design/foxmind-rediseno/js/{chat,foxy,estudio}.js.

/**
 * Resultado de una herramienta: encabezado con su tipo y título, cuerpo y acciones al pie.
 * «Ver en grande» abre el mismo cuerpo en un diálogo ancho; `grande` permite dar otro cuerpo para esa vista.
 */
export function TarjetaResultado({ icono, tipo, titulo, meta = [], pie, grande, children }: {
  icono: IconKey; tipo: string; titulo: string; meta?: readonly string[]; pie?: ReactNode; grande?: ReactNode; children: ReactNode;
}) {
  const [ampliado, setAmpliado] = useState(false), tituloId = useId();
  return <article className="fmr-res" aria-labelledby={tituloId}>
    <header>
      <span className="fmr-res-ic" aria-hidden="true"><FoxmindIcon name={icono} /></span>
      <div className="fmr-res-cab">
        <span className="fmr-res-t">{tipo}</span>
        <h3 id={tituloId} data-leer="">{titulo}</h3>
        {meta.length > 0 && <p className="fmr-res-m">{meta.map(dato => <span key={dato}>{dato}</span>)}</p>}
      </div>
      <Boton tamano="ch" variante="plano" aria-label={`Ver en grande: ${titulo}`} aria-haspopup="dialog" onClick={() => setAmpliado(true)}>
        <FoxmindIcon name="eye" /><span className="fmr-chat-o" aria-hidden="true">Ver en grande</span>
      </Boton>
    </header>
    <div className="fmr-res-c" data-leer="">{children}</div>
    {pie && <footer>{pie}</footer>}
    {ampliado && <Dialogo muy titulo={titulo} sub={tipo} onClose={() => setAmpliado(false)}><div className="fmr-res-grande">{grande ?? children}</div></Dialogo>}
  </article>;
}

export type FuenteChat = { id: string; nombre: string; donde?: string; extracto: string };

/** Nombre corto de una fuente, sin la extensión del archivo. */
export const nombreFuente = (nombre: string) => nombre.replace(/\.[a-z0-9]{2,5}$/i, '');

/** «Se apoyó en»: las fuentes numeradas. Cada una abre su extracto, para comprobar de dónde salió la respuesta. */
export function FuentesChat({ fuentes }: { fuentes: readonly FuenteChat[] }) {
  const [abierta, setAbierta] = useState<number | null>(null);
  if (!fuentes.length) return null;
  const fuente = abierta === null ? null : fuentes[abierta];
  return <div className="fmr-fuentes" role="group" aria-label="Fuentes de la respuesta">
    <span>Se apoyó en</span>
    {fuentes.map((item, indice) => <button key={item.id} type="button" className="fmr-cita" aria-haspopup="dialog"
      aria-label={`Fuente ${indice + 1}: ${nombreFuente(item.nombre)}`} onClick={() => setAbierta(indice)}>
      <b aria-hidden="true">{indice + 1}</b><span aria-hidden="true">{nombreFuente(item.nombre)}</span>
    </button>)}
    {fuente && <Dialogo titulo={`Fuente ${abierta! + 1}`} sub={fuente.donde ? `${fuente.nombre}, ${fuente.donde}` : fuente.nombre} onClose={() => setAbierta(null)}>
      <blockquote className="fmr-extracto">{fuente.extracto}</blockquote>
    </Dialogo>}
  </div>;
}

/** Acciones de una respuesta de Foxy: Copiar, Escuchar y Otra versión, que avisa que usa saldo de IA, más las propias de cada pantalla. */
export function AccionesMensaje({ onCopiar, escuchar = false, onOtra, otraDeshabilitada = false, children }: {
  onCopiar?: () => void; /** Hay algo para leer en voz alta en el mensaje. */ escuchar?: boolean; onOtra?: () => void; otraDeshabilitada?: boolean; children?: ReactNode;
}) {
  return <div className="fmr-acc">
    {onCopiar && <Boton tamano="ch" variante="plano" onClick={onCopiar}><FoxmindIcon name="copy" />Copiar</Boton>}
    {escuchar && <Escuchar />}
    {onOtra && <Boton tamano="ch" variante="plano" disabled={otraDeshabilitada} onClick={onOtra}><FoxmindIcon name="refresh" />Otra versión</Boton>}
    {onOtra && <small className="fmr-acc-nota">Usa saldo de IA</small>}
    {children}
  </div>;
}

/* ---------- Historial: Conversaciones y Creaciones (FX-7) ---------- */

export type ConversacionHistorial = { id: string; titulo: string; contexto: string; contextoId: string; fecha: string; actual?: boolean;
  /** Título del día, para agrupar; con él, la fila no repite la fecha. */ dia?: string };
export type CreacionHistorial = {
  id: string; titulo: string; tipo: string; tipoId: string; contexto: string; contextoId: string; estado: string; estadoId: string;
  /** Aulas donde está la creación: el filtro por aula también la encuentra si se compartió ahí desde otra conversación. */
  aulas: readonly { id: string; nombre: string }[]; fecha: string; icono?: IconKey; dia?: string;
  /** Cómo quedó lo practicado: «Firme» o «Para repasar». */ etiqueta?: { texto: string; tipo: 'dado' | 'ahora' };
};
export type FiltrosHistorial = { texto: string; contexto: string; tipo: string; estado: string };
export const sinFiltros: FiltrosHistorial = { texto: '', contexto: '', tipo: '', estado: '' };

const plano = (valor: string) => valor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Aplica la búsqueda y los filtros. El texto busca en el título y, en las creaciones, también en el tipo; tipo y estado sólo filtran creaciones. */
export function filtrarHistorial(conversaciones: readonly ConversacionHistorial[], creaciones: readonly CreacionHistorial[], filtros: FiltrosHistorial) {
  const texto = plano(filtros.texto);
  const conTexto = (...campos: string[]) => !texto || campos.some(campo => plano(campo).includes(texto));
  return {
    conversaciones: conversaciones.filter(item => conTexto(item.titulo) && (!filtros.contexto || item.contextoId === filtros.contexto)),
    creaciones: creaciones.filter(item => conTexto(item.titulo, item.tipo)
      && (!filtros.contexto || item.contextoId === filtros.contexto || item.aulas.some(aula => aula.id === filtros.contexto))
      && (!filtros.tipo || item.tipoId === filtros.tipo) && (!filtros.estado || item.estadoId === filtros.estado)),
  };
}

/** Filtro con su rótulo visible. El desplegable ya se nombra con `aria-label`, así que el rótulo no se repite al lector. */
function Filtro({ id, label, opciones, value, onChange }: { id: string; label: string; opciones: readonly Opcion[]; value: string; onChange: (valor: string) => void }) {
  return <div className="fmr-campo">
    <span className="fmr-hist-rotulo" aria-hidden="true">{label}</span>
    <Desplegable id={id} label={label} options={[{ value: '', label: 'Todos' }, ...opciones]} value={value} onChange={onChange} />
  </div>;
}

type VistaHistorial = 'todo' | 'conversaciones' | 'creaciones';
const vistasHistorial = [['todo', 'Todo'], ['conversaciones', 'Conversaciones'], ['creaciones', 'Creaciones']] as const;

/** Un filtro con todas sus opciones a la vista. */
function FiltroVisible({ label, todos, opciones, value, onChange }: { label: string; todos: string; opciones: readonly Opcion[]; value: string; onChange: (valor: string) => void }) {
  return <Segmentado etiqueta={label} clase="fmr-hist-chips" valor={value} onElegir={onChange}
    opciones={[{ valor: '', contenido: todos }, ...opciones.map(opcion => ({ valor: opcion.value, contenido: opcion.label }))]} />;
}

/** Los renglones con su título de día cuando cambia; sin días, la lista corrida de siempre. */
function PorDia<T extends { id: string; dia?: string }>({ items, children }: { items: readonly T[]; children: (item: T) => ReactNode }) {
  return <ul>{items.map((item, i) => <Fragment key={item.id}>
    {item.dia && item.dia !== items[i - 1]?.dia && <li className="fmr-hist-dia">{item.dia}</li>}
    <li className="fmr-hist-fila">{children(item)}</li>
  </Fragment>)}</ul>;
}

/** Más resultados de una lista que se pide al servidor por páginas. */
export type MasHistorial = { onMas: () => void; cargando?: boolean };

/**
 * Panel de Historial: tus conversaciones y lo que creaste, con búsqueda y filtros por contexto, tipo y estado.
 * Los filtros que no tienen opciones no se muestran (por ejemplo, el contexto en una carpeta de estudio).
 * Con `filtros` y `onFiltros`, la búsqueda la hace quien llama (por ejemplo, el servidor): el panel muestra lo que recibe tal cual.
 * `aLaVista` muestra las opciones sin listas desplegables: qué ver (todo, conversaciones o creaciones), el contexto y, en las creaciones, el tipo.
 * `accionesConversacion` suma un menú por conversación (renombrar, borrar) y `onRepetir`, «Volver a preparar» por creación.
 */
export function PanelHistorial({ sub, conversaciones, creaciones, contextos = [], tipos = [], estados = [], cargando = false, error, onReintentar,
  onAbrirConversacion, onAbrirCreacion, onClose, filtros: controlados, onFiltros, mas, accionesConversacion, onRepetir, deshabilitado = false, pie, aLaVista = false }: {
  sub: string; conversaciones: readonly ConversacionHistorial[]; creaciones: readonly CreacionHistorial[];
  contextos?: readonly Opcion[]; tipos?: readonly Opcion[]; estados?: readonly Opcion[]; cargando?: boolean; error?: string; onReintentar?: () => void;
  onAbrirConversacion: (id: string) => void; onAbrirCreacion: (id: string) => void; onClose: () => void;
  filtros?: FiltrosHistorial; onFiltros?: (filtros: FiltrosHistorial) => void;
  mas?: { conversaciones?: MasHistorial; creaciones?: MasHistorial };
  accionesConversacion?: (item: ConversacionHistorial) => readonly MenuItem[]; onRepetir?: (id: string) => void; deshabilitado?: boolean; pie?: ReactNode; aLaVista?: boolean;
}) {
  const [propios, setPropios] = useState(sinFiltros), id = useId();
  const filtros = controlados ?? propios;
  // Si el tipo quedó elegido de antes, se abre donde ese filtro se ve.
  const [ver, setVer] = useState<VistaHistorial>(filtros.tipo ? 'creaciones' : 'todo');
  const poner = (campo: keyof FiltrosHistorial) => (valor: string) => {
    const siguiente = { ...filtros, [campo]: valor };
    if (onFiltros) onFiltros(siguiente); else setPropios(siguiente);
  };
  const vista = controlados ? { conversaciones, creaciones } : filtrarHistorial(conversaciones, creaciones, filtros);
  const filtrado = Object.values(filtros).some(Boolean);
  const verVista = (siguiente: VistaHistorial) => {
    setVer(siguiente);
    if (siguiente !== 'creaciones' && filtros.tipo) poner('tipo')('');
  };
  const masBoton = (extra: MasHistorial | undefined, texto: string) => extra &&
    <div className="fmr-acc"><Boton tamano="ch" variante="plano" ocupado={extra.cargando} disabled={deshabilitado} onClick={extra.onMas}>{texto}</Boton></div>;
  return <Panel titulo="Historial" sub={sub} onClose={onClose}>
    <div className="fmr-hist">
      <div className="fmr-hist-filtros">
        <div className="fmr-campo fmr-hist-buscar">
          <label htmlFor={`${id}-buscar`}>Buscar</label>
          <input id={`${id}-buscar`} className="fmr-entrada" type="search" maxLength={120} value={filtros.texto} placeholder={aLaVista ? 'Buscar por título' : 'Título o tipo'}
            onChange={event => poner('texto')(event.target.value)} />
        </div>
        {aLaVista ? <>
          <Segmentado etiqueta="Qué ver" clase="fmr-hist-vistas" valor={ver} onElegir={verVista} opciones={vistasHistorial.map(([valor, contenido]) => ({ valor, contenido }))} />
          {contextos.length > 1 && <FiltroVisible label="De qué aula" todos="Todas las aulas" opciones={contextos} value={filtros.contexto} onChange={poner('contexto')} />}
          {ver === 'creaciones' && tipos.length > 0 && <FiltroVisible label="Qué creaste" todos="Todo tipo" opciones={tipos} value={filtros.tipo} onChange={poner('tipo')} />}
        </> : <>
        {contextos.length > 0 && <Filtro id={`${id}-contexto`} label="Contexto" opciones={contextos} value={filtros.contexto} onChange={poner('contexto')} />}
        {tipos.length > 0 && <Filtro id={`${id}-tipo`} label="Tipo" opciones={tipos} value={filtros.tipo} onChange={poner('tipo')} />}
        {estados.length > 0 && <Filtro id={`${id}-estado`} label="Estado" opciones={estados} value={filtros.estado} onChange={poner('estado')} />}
        </>}
      </div>
      <p className="fmr-solo-lector" role="status">{cargando ? '' : `${vista.conversaciones.length} conversaciones y ${vista.creaciones.length} creaciones`}</p>
      {cargando ? <EstadoCarga texto="Cargando el historial" />
        : error ? <EstadoError titulo="No pudimos cargar el historial" onReintentar={onReintentar}>{error}</EstadoError>
          : <>
            {ver !== 'creaciones' && <section className="fmr-hist-sec" aria-labelledby={`${id}-conv`}>
              <h3 id={`${id}-conv`}>Conversaciones <span className="fmr-hist-n">{vista.conversaciones.length}</span></h3>
              {vista.conversaciones.length ? <PorDia items={vista.conversaciones}>{item => <>
                <button type="button" className="fmr-renglon" disabled={deshabilitado} aria-current={item.actual ? 'true' : undefined} onClick={() => onAbrirConversacion(item.id)}>
                  <span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name="chat" /></span>
                  <span className="fmr-renglon-t"><strong>{item.titulo}</strong><small>{[item.contexto, !item.dia && item.fecha].filter(Boolean).join(', ')}</small></span>
                </button>
                {accionesConversacion && !deshabilitado && <Menu label={`Más acciones de «${item.titulo}»`} items={accionesConversacion(item)}><FoxmindIcon name="more" /></Menu>}
              </>}</PorDia> : <p className="fmr-hist-vacio">{filtrado ? 'Ninguna conversación coincide con la búsqueda.' : 'Todavía no hay conversaciones.'}</p>}
              {masBoton(mas?.conversaciones, 'Más conversaciones')}
            </section>}
            {ver !== 'conversaciones' && <section className="fmr-hist-sec" aria-labelledby={`${id}-cre`}>
              <h3 id={`${id}-cre`}>Creaciones <span className="fmr-hist-n">{vista.creaciones.length}</span></h3>
              {vista.creaciones.length ? <PorDia items={vista.creaciones}>{item => <>
                <button type="button" className="fmr-renglon" disabled={deshabilitado} onClick={() => onAbrirCreacion(item.id)}>
                  <span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name={item.icono ?? 'file-text'} /></span>
                  <span className="fmr-renglon-t">
                    <strong>{item.titulo}</strong>
                    <small>{[item.tipo, item.estado, item.contexto, !item.dia && item.fecha].filter(Boolean).join(', ')}</small>
                    {item.aulas.length > 0 && <small>{`En ${item.aulas.map(aula => aula.nombre).join(', ')}`}</small>}
                  </span>
                  {item.etiqueta && <span className="fmr-etq" data-tipo={item.etiqueta.tipo}>{item.etiqueta.texto}</span>}
                </button>
                {onRepetir && <button type="button" className="fmr-icono" disabled={deshabilitado} aria-label={`Volver a preparar «${item.titulo}»`} title="Volver a preparar"
                  onClick={() => onRepetir(item.id)}><FoxmindIcon name="refresh" /></button>}
              </>}</PorDia> : <p className="fmr-hist-vacio">{filtrado ? 'Ninguna creación coincide con la búsqueda.' : 'Lo que prepares con las herramientas aparece acá.'}</p>}
              {masBoton(mas?.creaciones, 'Más creaciones')}
            </section>}
          </>}
      {pie}
    </div>
  </Panel>;
}
