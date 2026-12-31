'use client';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';
import type { IconKey } from '../foxmind-assets';
import { rediseñoFoxy } from './assets';
import { Dialogo } from './capas';
import { Boton } from './formulario';
import { nivelSaldo, porcentajeUsado, type EstadoSaldo, type SaldoSnapshot } from './saldo';
import { diaRenovacion, tiempoEspera } from './texto';

// Chat común del rediseño (corte 8, odd/tasks/rediseno-chat.md), tomado de design/foxmind-rediseno/js/chat.js.
// Foxy AI (corte 9) y la carpeta de Mi estudio (corte 11) lo adoptan; estos componentes no piden datos ni llaman a la IA.

/** Imagen redonda de Foxy que firma sus mensajes y la cabecera. */
export const marcaFoxy = { src: '/brand/foxy-mark-128.webp', width: 36, height: 36 };

/**
 * Cáscara del chat: cabecera con el título, el contexto y la barra; el hilo con su propio desplazamiento; el redactor al pie.
 * `volver` y `junto` (una etiqueta al lado del título) son opcionales.
 */
export function ChatCascara({ titulo, volver, junto, contexto, barra, redactor, desplazamiento, children }: {
  titulo: string; volver?: ReactNode; junto?: ReactNode; contexto?: ReactNode; barra: ReactNode; redactor: ReactNode; children: ReactNode;
  /** Dónde queda la vista mientras llega la respuesta (`useChatFollow`). */
  desplazamiento?: { ref: Ref<HTMLDivElement>; onScroll: () => void };
}) {
  return <div className="fmr-chat">
    <header className="fmr-chat-cab">
      <div className="fmr-chat-cab-a">
        {volver}
        <img src={marcaFoxy.src} width={marcaFoxy.width} height={marcaFoxy.height} alt="" />
        <div className="fmr-chat-cab-t">
          <div className="fmr-chat-tit-f"><h1 className="fmr-chat-tit">{titulo}</h1>{junto}</div>
          {contexto}
        </div>
      </div>
      <div className="fmr-chat-cab-b">{barra}</div>
    </header>
    {/* Recibe el foco para desplazarse con las flechas aunque no haya nada que tocar adentro. */}
    <div className="fmr-chat-scroll" role="region" aria-label="Conversación" tabIndex={0} ref={desplazamiento?.ref} onScroll={desplazamiento?.onScroll}>
      <div className="fmr-chat-hilo">{children}</div>
    </div>
    {redactor}
  </div>;
}

/** Chip «Contexto · …» de la cabecera: abre donde se elige el aula o la carpeta. */
export function ContextoChat({ texto, ayuda, onClick, deshabilitado = false }: { texto: string; ayuda: string; onClick: () => void; deshabilitado?: boolean }) {
  return <button type="button" className="fmr-chat-ctx" title={ayuda} aria-label={`Contexto: ${texto}. ${ayuda}`} aria-haspopup="dialog" disabled={deshabilitado} onClick={onClick}>
    <span className="fmr-chat-ctx-r" aria-hidden="true">Contexto</span><b aria-hidden="true">{texto}</b><FoxmindIcon name="chevron-down" />
  </button>;
}

/**
 * Barra del chat (FX-7): Historial y Nueva conversación. Las creaciones viven en el Historial y las fuentes, en el redactor.
 * `antes` lleva el menú Herramientas de cada pantalla (`FoxyMenu`) y `despues`, lo propio, sin otros botones fijos.
 */
export function BarraChat({ onHistorial, onNueva, antes, despues }: { onHistorial: () => void; onNueva: () => void; antes?: ReactNode; despues?: ReactNode }) {
  return <>
    {antes}
    <BotonBarra texto="Historial" icono="history" onClick={onHistorial} />
    <BotonBarra texto="Nueva conversación" icono="plus" onClick={onNueva} />
    {despues}
  </>;
}

/** En pantallas angostas el texto se oculta y queda el ícono: el nombre sigue en `aria-label`. */
function BotonBarra({ texto, icono, onClick }: { texto: string; icono: IconKey; onClick: () => void }) {
  return <Boton tamano="ch" aria-label={texto} title={texto} onClick={onClick}><FoxmindIcon name={icono} /><span className="fmr-chat-o" aria-hidden="true">{texto}</span></Boton>;
}

/** Mensaje de quien escribe. El de una herramienta ocupa una línea: su nombre y lo elegido. */
export function MensajePropio({ texto, herramienta }: { texto: string; herramienta?: { nombre: string; icono?: IconKey } }) {
  return <div className="fmr-chat-msg fmr-chat-yo">
    {herramienta
      ? <div className="fmr-chat-burbuja fmr-chat-una">
        <span className="fmr-chat-b-h">{herramienta.icono && <FoxmindIcon name={herramienta.icono} />}{herramienta.nombre}</span><span className="fmr-chat-corta">{texto}</span>
      </div>
      : <div className="fmr-chat-burbuja">{texto}</div>}
  </div>;
}

/** Mensaje de Foxy: su marca y, al lado, lo que la pantalla ponga (texto, resultado, fuentes y acciones). */
export function MensajeFoxy({ children }: { children: ReactNode }) {
  return <div className="fmr-chat-msg">
    <img className="fmr-chat-marca" src={marcaFoxy.src} width={marcaFoxy.width} height={marcaFoxy.height} alt="" />
    <div className="fmr-chat-cuerpo" data-lectura=""><h2 className="fmr-solo-lector">Foxy:</h2>{children}</div>
  </div>;
}


/**
 * Espera de Foxy (FX-5): lista sólo las etapas que el servidor confirma, sin porcentajes ni pasos inventados.
 * `actual` es la etapa en curso; las anteriores quedan hechas y las que faltan aparecen recién cuando llegan. Sin etapas, muestra sólo el título.
 */
export function EsperaChat({ titulo, etapas = [], actual = 0, desde, onDetener, deteniendo = false, lado, tono }: {
  /** Al lado de las etapas, un dibujo de lo que se está preparando, con el color de su herramienta. */
  lado?: ReactNode; tono?: string;
  titulo: string; etapas?: readonly string[]; actual?: number; desde?: number; onDetener?: () => void; deteniendo?: boolean;
}) {
  const [inicio] = useState(() => desde ?? Date.now()), [ahora, setAhora] = useState(() => Date.now()), [demora, setDemora] = useState(false);
  useEffect(() => { const reloj = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(reloj); }, []);
  useEffect(() => { const espera = setTimeout(() => setDemora(true), 12000); return () => clearTimeout(espera); }, []);
  const tiempo = tiempoEspera(desde ?? inicio, ahora);
  return <MensajeFoxy>
    <div className="fmr-chat-espera" data-tono={tono}>
      {lado}
      <div role="status" aria-live="polite">
        <p className="fmr-chat-piensa"><span className="fmr-chat-puntos" aria-hidden="true"><i /><i /><i /></span><span>{titulo}</span></p>
        {etapas.length > 0 && <ol className="fmr-chat-etapas" aria-label="Etapas">
          {etapas.slice(0, actual + 1).map((etapa, indice) => <li key={etapa} data-estado={indice < actual ? 'hecha' : 'ahora'} aria-current={indice === actual ? 'step' : undefined}>
            {indice < actual && <FoxmindIcon name="check" />}{etapa}
          </li>)}
        </ol>}
        {demora && <p className="fmr-chat-demora">Está tardando más de lo habitual. Seguimos esperando la respuesta.</p>}
      </div>
      <div className="fmr-chat-espera-pie">
        {tiempo && <span className="fmr-chat-tiempo">{tiempo}</span>}
        {onDetener && <Boton tamano="ch" variante="plano" ocupado={deteniendo} onClick={onDetener}>Detener</Boton>}
      </div>
    </div>
  </MensajeFoxy>;
}

/**
 * Lo que el lector de pantalla oye de una respuesta: que Foxy empezó a escribir y que terminó, una vez cada uno. El texto
 * que llega de a poco no se anuncia. La zona está siempre en la página, vacía: un aviso que nace con su texto suele perderse.
 */
export function AnuncioRespuesta({ conversacion, trabajando, escribiendo = false, lista }: {
  conversacion?: string; trabajando: boolean; escribiendo?: boolean;
  /** Lo último del hilo es una respuesta de Foxy completa: ni detenida ni fallida. */
  lista: boolean;
}) {
  // `debe`: hubo un trabajo y todavía no se avisó cómo terminó.
  const [previo, setPrevio] = useState({ conversacion, trabajando: false, escribiendo: false, lista, debe: false, texto: '' });
  if (previo.conversacion !== conversacion || previo.trabajando !== trabajando || previo.escribiendo !== escribiendo || previo.lista !== lista) {
    // Abrir otra conversación no es terminar una respuesta; que la nueva reciba su identificador, sí es la misma.
    const otra = previo.conversacion !== undefined && previo.conversacion !== conversacion, debe = previo.debe && !otra;
    const texto = trabajando ? (escribiendo ? 'Foxy está escribiendo…' : '') : debe && lista ? 'Respuesta de Foxy lista para leer.' : debe || otra ? '' : previo.texto;
    setPrevio({ conversacion, trabajando, escribiendo, lista, debe: trabajando || (debe && !lista), texto });
  }
  return <p className="fmr-solo-lector" role="status">{previo.texto}</p>;
}

/** Qué hace el redactor al enviar: nada si está vacío, avisa si no queda saldo y, si no, envía. Sin saldo conocido envía: el servidor decide. */
export function decidirEnvio(texto: string, saldo: SaldoSnapshot | null | undefined): 'vacio' | 'sin-saldo' | 'enviar' {
  if (!texto.trim()) return 'vacio';
  return saldo && porcentajeUsado(saldo) >= 100 ? 'sin-saldo' : 'enviar';
}

/** Enter envía; Shift+Enter, o mientras se compone una letra con tilde, agrega una línea. */
export const enviaConTecla = (tecla: { key: string; shiftKey: boolean; isComposing?: boolean }) => tecla.key === 'Enter' && !tecla.shiftKey && !tecla.isComposing;


/** Chip del saldo usado. Lleva al detalle, que vive en el menú principal. */
export function SaldoChat({ estado, onVer }: { estado: EstadoSaldo | null | undefined; onVer: () => void }) {
  const s = estado?.snapshot;
  if (!s) return null;
  const p = porcentajeUsado(s), nivel = nivelSaldo(p);
  const clase = nivel ? `fmr-chat-saldo fmr-saldo-${nivel}` : 'fmr-chat-saldo';
  return <button type="button" className={clase} aria-label={`Saldo de IA: ${p} % usado`} title="Tu saldo de IA de este mes" onClick={onVer}>
    <span className="fmr-chat-saldo-r">Saldo de IA</span><span className="fmr-saldo-barra" aria-hidden="true"><i style={{ width: `${p}%` }} /></span><b>{`${p} %`}</b>
  </button>;
}

/**
 * Redactor del chat. El texto es de la pantalla (`valor`), así queda en su lugar si no se envía.
 * Sin saldo, avisa antes de enviar con la fecha de renovación; el rechazo del servidor sigue siendo la última palabra.
 * `fuentes` muestra el botón de fuentes con su cantidad (FX-7); `izquierda` suma lo propio de cada pantalla.
 */
export function RedactorChat({
  valor, onCambio, onEnviar, saldo, onVerSaldo, fuentes, izquierda, ocupado = false, deshabilitado = false, etiqueta = 'Mensaje para Foxy', placeholder = 'Escribile a Foxy',
}: {
  valor: string; onCambio: (valor: string) => void; onEnviar: (texto: string) => void;
  saldo?: EstadoSaldo | null; onVerSaldo: () => void; fuentes?: { cantidad: number; onAbrir: (boton: HTMLButtonElement) => void }; izquierda?: ReactNode;
  ocupado?: boolean; deshabilitado?: boolean; etiqueta?: string; placeholder?: string;
}) {
  const area = useRef<HTMLTextAreaElement>(null), [aviso, setAviso] = useState(false);
  useLayoutEffect(() => {
    const t = area.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${Math.min(t.scrollHeight, 180)}px`;
  }, [valor]);
  function enviar(event?: FormEvent) {
    event?.preventDefault();
    if (ocupado || deshabilitado) return;
    const decision = decidirEnvio(valor, saldo?.snapshot);
    if (decision === 'sin-saldo') return setAviso(true);
    if (decision === 'enviar') onEnviar(valor.trim());
  }
  function alTeclear(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!enviaConTecla({ key: event.key, shiftKey: event.shiftKey, isComposing: event.nativeEvent.isComposing })) return;
    event.preventDefault();
    enviar();
  }
  const s = saldo?.snapshot;
  return <form className="fmr-chat-redactor" onSubmit={enviar}>
    <div className="fmr-chat-caja">
      <textarea ref={area} rows={1} value={valor} placeholder={placeholder} aria-label={etiqueta} disabled={deshabilitado}
        onChange={event => onCambio(event.target.value)} onKeyDown={alTeclear} />
      <div className="fmr-chat-fila">
        {fuentes && <Boton tamano="ch" variante="plano" aria-haspopup="dialog" aria-label={fuentes.cantidad > 0 ? `Fuentes: ${fuentes.cantidad} elegidas` : 'Fuentes'}
          onClick={event => fuentes.onAbrir(event.currentTarget)}>
          <FoxmindIcon name="book" /><span>{fuentes.cantidad > 0 ? `Fuentes (${fuentes.cantidad})` : 'Fuentes'}</span>
        </Boton>}
        {izquierda}
        <span className="fmr-chat-crece" />
        <SaldoChat estado={saldo} onVer={onVerSaldo} />
        <button type="submit" className="fmr-chat-enviar" aria-label="Enviar mensaje" disabled={deshabilitado || ocupado || !valor.trim()} aria-busy={ocupado || undefined}>
          <FoxmindIcon name="arrow-right" />
        </button>
      </div>
    </div>
    <p className="fmr-chat-nota">Foxy puede equivocarse. Revisá lo que te propone antes de usarlo.</p>
    {aviso && s && <Dialogo titulo="Usaste todo tu saldo de IA de este mes" onClose={() => setAviso(false)}
      pie={<><Boton variante="plano" onClick={() => { setAviso(false); onVerSaldo(); }}>Ver en qué lo usé</Boton><Boton variante="primario" onClick={() => setAviso(false)}>Entendido</Boton></>}>
      <div className="fmr-saldo-tope-cuerpo">
        <img src={rediseñoFoxy.puf.src} width={rediseñoFoxy.puf.width} height={rediseñoFoxy.puf.height} alt="" />
        <p>{`Foxy vuelve a responder el ${diaRenovacion(s.renewsAt)}. Lo que tenías escrito queda en su lugar.`}</p>
      </div>
    </Dialogo>}
  </form>;
}
