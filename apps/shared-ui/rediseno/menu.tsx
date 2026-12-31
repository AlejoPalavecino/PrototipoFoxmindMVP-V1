'use client';
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { AccountAvatar } from '../AccountAvatar';
import { iniciales } from './avatar';
import { useAnfitrionAvisos } from './Avisos';
import { openDialog } from '../dialog-focus';
import { foxmindAssets } from '../foxmind-assets';
import { FoxmindIcon } from '../FoxmindIcon';
import { HomeReferenceIcon as Icono } from '../HomeReferenceIcon';

export type ItemMenu = { href: string; label: string; icono: 'home' | 'layers' | 'folder' | 'calendar' | 'foxy' | 'bell'; cuenta?: number };
export type AulaMenu = { id: string; href: string; nombre: string; grupo?: string; portada?: string };
export type PropsMenu = {
  items: readonly ItemMenu[]; actual?: string; aulas?: readonly AulaMenu[] | null; aulaActual?: string; inicio: string;
  persona: { nombre: string; rol: string; avatarKey?: string };
  /** La búsqueda y el saldo llegan armados: el menú no conoce clientes ni la red. */
  buscar?: ReactNode; saldo?: ReactNode;
  /** El acceso a «Accesibilidad»: siempre a la vista, en el pie del menú y en la barra del celular. */
  accesibilidad?: (lugar: 'menu' | 'barra') => ReactNode;
  onNavigate?: (href: string) => void; onCerrarSesion?: () => void; cerrando?: boolean;
  plegado?: boolean; onPlegar?: () => void;
};

// Misma clave que el menú anterior: plegar en una pantalla vale para todas mientras conviven.
const CLAVE_PLEGADO = 'foxmind.navigation.collapsed', EVENTO_PLEGADO = 'foxmind:navigation-collapsed';
let plegadoEnMemoria = false;
export function leerPlegado() {
  try { return window.localStorage.getItem(CLAVE_PLEGADO) === 'true'; } catch { return plegadoEnMemoria; }
}
/** Sin almacenamiento, el plegado dura lo que dura la pestaña. */
export function guardarPlegado(valor: boolean) {
  plegadoEnMemoria = valor;
  try { window.localStorage.setItem(CLAVE_PLEGADO, String(valor)); } catch { /* queda en memoria */ }
  window.dispatchEvent(new Event(EVENTO_PLEGADO));
}
function suscribirPlegado(aviso: () => void) {
  window.addEventListener(EVENTO_PLEGADO, aviso);
  window.addEventListener('storage', aviso);
  return () => { window.removeEventListener(EVENTO_PLEGADO, aviso); window.removeEventListener('storage', aviso); };
}
// Por encima de 1000 px, barra lateral; por debajo, barra superior con el menú en un diálogo.
const ESCRITORIO = '(min-width: 1001px)';
function suscribirAncho(aviso: () => void) {
  const consulta = window.matchMedia?.(ESCRITORIO);
  consulta?.addEventListener('change', aviso);
  return () => consulta?.removeEventListener('change', aviso);
}
const esEscritorio = () => window.matchMedia?.(ESCRITORIO).matches ?? true;


/** Contenido del menú. Sin estado propio: el plegado y el ancho los decide `Armazon`. */
export function MenuPrincipal({ items, actual, aulas, aulaActual, inicio, persona, buscar, saldo, accesibilidad, onNavigate, onCerrarSesion, cerrando, plegado = false, onPlegar }: PropsMenu) {
  const { mark, wordmark } = foxmindAssets.sidebarBrand;
  const seguir = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!onNavigate || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(href);
  };
  return <>
    <div className="fmr-nav-marca">
      <a className="fmr-nav-logo" href={inicio} aria-label="FoxMind, ir a Inicio" onClick={event => seguir(event, inicio)}>
        <img src={mark.src} width={mark.width} height={mark.height} alt="" />
        <img className="fmr-nav-wm" src={wordmark.src} width={wordmark.width} height={wordmark.height} alt="" />
      </a>
      {onPlegar && <button type="button" className="fmr-nav-plegar" aria-label={plegado ? 'Expandir menú' : 'Plegar menú'} aria-expanded={!plegado} onClick={onPlegar}>
        <Icono name={plegado ? 'chevron-right' : 'chevron-left'} />
      </button>}
    </div>
    {buscar}
    <nav className="fmr-nav-principal" aria-label="Navegación principal"><ul>{items.map(item => <li key={item.href}>
      <a className="fmr-nav-item" href={item.href} aria-current={item.href === actual ? 'page' : undefined} title={item.label} onClick={event => seguir(event, item.href)}>
        <span className="fmr-nav-parada" aria-hidden="true">{item.icono === 'foxy' ? <img src={mark.src} alt="" /> : <Icono name={item.icono} />}</span>
        <span className="fmr-nav-txt">{item.label}</span>
        {item.cuenta ? <span className="fmr-nav-cuenta"><span aria-hidden="true">{item.cuenta}</span><span className="fmr-solo-lector">{`, ${item.cuenta} sin leer`}</span></span> : null}
      </a>
    </li>)}</ul></nav>
    {!plegado && aulas?.length ? <nav className="fmr-nav-aulas" aria-labelledby="fmr-nav-aulas-titulo">
      <h2 id="fmr-nav-aulas-titulo">Tus aulas</h2>
      <ul>{aulas.map(aula => <li key={aula.id}>
        <a className="fmr-nav-aula" href={aula.href} aria-current={aula.id === aulaActual ? 'page' : undefined} title={aula.nombre} onClick={event => seguir(event, aula.href)}>
          <i data-portada={aula.portada} aria-hidden="true" /><span>{aula.nombre}{aula.grupo && <small>{aula.grupo}</small>}</span>
        </a>
      </li>)}</ul>
    </nav> : null}
    <div className="fmr-nav-pie">
      {accesibilidad?.('menu')}{saldo}
      <div className="fmr-nav-cuenta-fila">
        <a className="fmr-nav-yo" href="/profile" aria-label={`Mi perfil de ${persona.nombre}`} aria-describedby="fmr-nav-rol" title="Mi perfil" onClick={event => seguir(event, '/profile')}>
          <AccountAvatar className="fmr-nav-av" avatarKey={persona.avatarKey} initials={iniciales(persona.nombre) || 'F'} />
          <span className="fmr-nav-txt">{persona.nombre}<small id="fmr-nav-rol">{persona.rol}</small></span>
        </a>
        {onCerrarSesion && <button type="button" className="fmr-nav-salir" aria-label="Cerrar sesión" title="Cerrar sesión" disabled={cerrando} onClick={onCerrarSesion}>
          <FoxmindIcon name="logout" />
        </button>}
      </div>
    </div>
  </>;
}

/**
 * Pantalla con el menú. En escritorio el menú va al costado y se puede plegar; en el celular, una barra abre el menú
 * en un diálogo. Hay un solo menú montado a la vez: así el atajo de búsqueda y los avisos del saldo no se duplican.
 * `avisosSaldo` es un saldo sin botón para que, con el menú cerrado, el aviso del 80 % y la ventana del 100 % lleguen igual.
 */
export function Armazon({ menu, principalId, avisosSaldo, children }: { menu: PropsMenu; principalId: string; avisosSaldo?: ReactNode; children: ReactNode }) {
  const escritorio = useSyncExternalStore(suscribirAncho, esEscritorio, () => true);
  const plegado = useSyncExternalStore(suscribirPlegado, leerPlegado, () => false);
  const [abierto, setAbierto] = useState(false);
  if (escritorio && abierto) setAbierto(false);
  const { wordmark } = foxmindAssets.sidebarBrand;
  return <div className="fmr-app" data-plegado={escritorio && plegado}>
    <a className="fmr-saltar" href={`#${principalId}`}>Saltar al contenido</a>
    {escritorio
      ? <aside className="fmr-nav fmr-oscuro"><MenuPrincipal {...menu} plegado={plegado} onPlegar={() => guardarPlegado(!plegado)} /></aside>
      : <header className="fmr-tapa fmr-oscuro">
        <button type="button" className="fmr-tapa-menu" aria-label="Abrir menú" aria-haspopup="dialog" aria-expanded={abierto} onClick={() => setAbierto(true)}><Icono name="menu" /></button>
        <img src={wordmark.src} width={wordmark.width} height={wordmark.height} alt="FoxMind" />
        {avisosSaldo}{menu.accesibilidad?.('barra')}
      </header>}
    {!escritorio && abierto && <MenuMovil menu={{ ...menu, onNavigate: href => { setAbierto(false); menu.onNavigate?.(href); } }} onClose={() => setAbierto(false)} />}
    <div className="fmr-app-principal">{children}</div>
  </div>;
}

/** Menú del celular en un diálogo nativo: atrapa el foco, cierra con Escape o tocando afuera, y devuelve el foco al botón. */
function MenuMovil({ menu, onClose }: { menu: PropsMenu; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), recibirAvisos = useAnfitrionAvisos();
  useEffect(() => openDialog(ref.current!), []);
  // Con el menú abierto, lo de afuera queda inerte: los avisos se dibujan adentro para poder tocarlos.
  useEffect(() => recibirAvisos?.(ref.current!), [recibirAvisos]);
  return <dialog ref={ref} className="fmr-nav fmr-nav-movil fmr-oscuro" aria-label="Menú"
    onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); onClose(); }}
    onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <button type="button" className="fmr-nav-cerrar" aria-label="Cerrar menú" onClick={onClose}><FoxmindIcon name="close" /></button>
    <MenuPrincipal {...menu} />
  </dialog>;
}
