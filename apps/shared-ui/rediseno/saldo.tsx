'use client';
import { useEffect, useEffectEvent, useState } from 'react';
import type { AvisoDatos } from './Avisos';
import { Dialogo, Panel } from './capas';
import { Boton } from './formulario';
import { rediseñoFoxy } from './assets';

/** Lo que el saldo necesita del contrato `AiQuotaSnapshot`: los montos llegan en microdólares y acá se muestran sólo como porcentaje. */
export type SaldoSnapshot = {
  subjectId: string; limitMicrousd: number; consumedMicrousd: number; reservedMicrousd: number; remainingMicrousd: number;
  periodStart: string; renewsAt: string; tools: readonly { capability: string; consumedMicrousd: number; reservedMicrousd: number }[];
};
export type EstadoSaldo = { snapshot: SaldoSnapshot | null; connected: boolean; unavailable?: true };
type Memoria = Pick<Storage, 'getItem' | 'setItem'>;
export type UsoHerramienta = { id: string; nombre: string; texto: string; ancho: number };

const fecha = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' });
const renueva = (s: SaldoSnapshot) => fecha.format(new Date(s.renewsAt));
/** Día y mes en que se renueva el saldo, en la hora de Buenos Aires. */
export const fechaRenovacion = renueva;
/** Fecha de renovación de un saldo agotado que trae un FAILED (P3), que no es un saldo completo. */
export const fechaDeRenovacion = (renewsAt: string) => fecha.format(new Date(renewsAt));
const parte = (micro: number, limite: number) => (limite > 0 ? Math.floor(micro * 100 / limite) : 0);
const textoParte = (micro: number, limite: number) => { const p = parte(micro, limite); return p === 0 && micro > 0 ? 'menos de 1 %' : `${p} %`; };

/** Consumido más reservado sobre el límite. Muestra 100 % sólo cuando no queda saldo: antes, como mucho 99 %. */
export function porcentajeUsado(s: SaldoSnapshot) {
  if (s.remainingMicrousd <= 0 || s.limitMicrousd <= 0) return 100;
  return Math.min(99, parte(s.consumedMicrousd + s.reservedMicrousd, s.limitMicrousd));
}
export const nivelSaldo = (p: number) => (p >= 100 ? 'tope' : p >= 80 ? 'alta' : '');
const conNivel = (clase: string, p: number) => (nivelSaldo(p) ? `${clase} fmr-saldo-${nivelSaldo(p)}` : clase);
export function fraseSaldo(p: number) {
  if (p >= 100) return 'No te queda saldo este mes. Las funciones con IA vuelven cuando se renueve.';
  return p >= 80 ? `Te queda el ${100 - p} %. Conviene guardarlo para lo más importante.` : `Te queda el ${100 - p} % para este mes.`;
}

/** Uso por herramienta en porcentaje del mes, de mayor a menor. La barra compara las herramientas entre sí. */
export function usoPorHerramienta(s: SaldoSnapshot, nombre: (capacidad: string) => string): UsoHerramienta[] {
  const usadas = s.tools.map(tool => ({ id: tool.capability, micro: tool.consumedMicrousd + tool.reservedMicrousd })).filter(tool => tool.micro > 0);
  const total = usadas.reduce((suma, tool) => suma + tool.micro, 0);
  return usadas.sort((a, b) => b.micro - a.micro)
    .map(tool => ({ id: tool.id, nombre: nombre(tool.id), texto: textoParte(tool.micro, s.limitMicrousd), ancho: Math.round(tool.micro * 100 / total) }));
}

/** Decide si toca avisar y lo recuerda en el navegador: una vez por mes y por cuenta al 80 % y otra al 100 % (AR-6). Sin memoria no avisa, para no repetirlo en cada pantalla. */
export function tomarAviso(s: SaldoSnapshot, memoria: Memoria | null): 80 | 100 | null {
  const nivel = avisoPendiente(s, memoria);
  try { if (nivel) memoria!.setItem(claveAviso(s), `${s.periodStart}|${nivel}`); } catch { return null; }
  return nivel;
}
const claveAviso = (s: SaldoSnapshot) => `foxmind.saldo-ia.aviso.${s.subjectId}`;
/** Sólo lee: sirve durante el render, antes de que el efecto lo recuerde. */
function avisoPendiente(s: SaldoSnapshot, memoria: Memoria | null): 80 | 100 | null {
  const p = porcentajeUsado(s);
  if (p < 80 || !memoria) return null;
  const nivel = p >= 100 ? 100 : 80;
  try {
    const [periodo, dado] = (memoria.getItem(claveAviso(s)) ?? '').split('|');
    return periodo === s.periodStart && Number(dado) >= nivel ? null : nivel;
  } catch { return null; }
}
function memoriaNavegador(): Memoria | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

/** Saldo de IA del pie del menú: botón con el porcentaje usado, panel con el detalle, aviso al 80 % y ventana al 100 %. */
export function SaldoIA({ estado, nombreHerramienta = capacidad => capacidad, avisar, memoria, boton = true }: {
  estado: EstadoSaldo; nombreHerramienta?: (capacidad: string) => string; avisar?: (aviso: Omit<AvisoDatos, 'id'>) => void; memoria?: Memoria | null;
  /** Sin botón sólo avisa: lo usa la barra del celular mientras el menú está cerrado. */
  boton?: boolean;
}) {
  const [panel, setPanel] = useState(false), [tope, setTope] = useState(false), [revisada, setRevisada] = useState<string | null>(null);
  const s = estado.snapshot, p = s ? porcentajeUsado(s) : 0, mem = memoria === undefined ? memoriaNavegador() : memoria;
  // Cada cambio de cuenta, mes o nivel se revisa una vez. La ventana del 100 % se decide acá, al dibujar; el efecto lo recuerda y avisa al 80 %.
  const clave = s && nivelSaldo(p) ? `${s.subjectId}|${s.periodStart}|${nivelSaldo(p)}` : null;
  if (clave !== revisada) {
    setRevisada(clave);
    if (s && avisoPendiente(s, mem) === 100) setTope(true);
  }
  const recordar = useEffectEvent(() => {
    if (s && tomarAviso(s, mem) === 80) {
      avisar?.({ tipo: 'info', titulo: `Ya usaste el ${p} % de tu saldo de IA`, texto: `Se renueva el ${renueva(s)}.`, accion: { label: 'Ver detalle', fn: () => setPanel(true) } });
    }
  });
  useEffect(() => { if (clave) recordar(); }, [clave]);
  const valor = s ? `${p} % usado` : estado.unavailable ? 'No disponible' : '…';
  const etiqueta = s ? `Saldo de IA: ${p} % usado${estado.connected ? '' : '. Actualizando saldo'}` : `Saldo de IA: ${estado.unavailable ? 'no disponible' : 'actualizando'}`;
  return <>
    {boton && <button type="button" className={conNivel('fmr-saldo', p)} aria-haspopup="dialog" aria-label={etiqueta} onClick={() => setPanel(true)}>
      <span className="fmr-saldo-fila"><span>Saldo de IA</span><span className="fmr-saldo-num">{valor}</span></span>
      {s && <span className="fmr-saldo-barra" aria-hidden="true"><i style={{ width: `${p}%` }} /></span>}
    </button>}
    {panel && <PanelSaldo estado={estado} nombreHerramienta={nombreHerramienta} onClose={() => setPanel(false)} />}
    {tope && s && <Dialogo titulo="Usaste todo tu saldo de IA de este mes" onClose={() => setTope(false)}
      pie={<><Boton variante="plano" onClick={() => { setTope(false); setPanel(true); }}>Ver en qué lo usé</Boton><Boton variante="primario" onClick={() => setTope(false)}>Entendido</Boton></>}>
      <div className="fmr-saldo-tope-cuerpo">
        <img src={rediseñoFoxy.puf.src} width={rediseñoFoxy.puf.width} height={rediseñoFoxy.puf.height} alt="" />
        <p>{`Las funciones con IA vuelven el ${renueva(s)}. Mientras tanto podés seguir con tus aulas, materiales y actividades.`}</p>
      </div>
    </Dialogo>}
  </>;
}

/** El detalle del panel del menú, para mostrarlo también en Mi perfil (D-P7) con la misma consulta. */
export function DetalleSaldoIA({ s, nombre }: { s: SaldoSnapshot; nombre: (capacidad: string) => string }) {
  return <DetalleSaldo s={s} p={porcentajeUsado(s)} nombre={nombre} />;
}

/** Detalle del saldo en un panel: lo abre el botón del menú y también el chip del chat. */
export function PanelSaldo({ estado, nombreHerramienta = capacidad => capacidad, onClose }: {
  estado: EstadoSaldo; nombreHerramienta?: (capacidad: string) => string; onClose: () => void;
}) {
  const s = estado.snapshot;
  return <Panel titulo="Tu saldo de IA" sub={s ? `Se renueva el ${renueva(s)}, a medianoche de Buenos Aires.` : undefined} onClose={onClose}>
    {s ? <DetalleSaldo s={s} p={porcentajeUsado(s)} nombre={nombreHerramienta} />
      : <p role="status">{estado.unavailable ? 'No pudimos consultar tu saldo. Probá de nuevo en un rato.' : 'Estamos actualizando tu saldo.'}</p>}
  </Panel>;
}

function DetalleSaldo({ s, p, nombre }: { s: SaldoSnapshot; p: number; nombre: (capacidad: string) => string }) {
  const usos = usoPorHerramienta(s, nombre);
  return <div className="fmr-saldo-detalle">
    <div>
      <div className="fmr-saldo-gr"><b>{`${p} %`}</b><span>usado este mes</span></div>
      <div className={conNivel('fmr-saldo-barra fmr-saldo-barra-gruesa', p)} role="progressbar" aria-label="Saldo de IA usado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
        <i style={{ width: `${p}%` }} />
      </div>
      <p>{fraseSaldo(p)}</p>
      {s.reservedMicrousd > 0 && <p>{`Incluye ${textoParte(s.reservedMicrousd, s.limitMicrousd)} reservado para pedidos en curso.`}</p>}
    </div>
    <section>
      <h3>En qué lo usaste</h3>
      {usos.length ? usos.map(uso => <div key={uso.id} className="fmr-saldo-uso">
        <strong>{uso.nombre}</strong><span className="fmr-saldo-barra" aria-hidden="true"><i style={{ width: `${uso.ancho}%` }} /></span><b>{uso.texto}</b>
      </div>) : <p>Todavía no usaste IA este mes.</p>}
    </section>
    <div className="fmr-saldo-pozo">
      <h3>Qué pasa si llegás al 100 %</h3>
      <p>Las funciones con IA dejan de responder hasta la renovación. Tus aulas, materiales y actividades siguen funcionando igual. Te avisamos al llegar al 80 %.</p>
    </div>
  </div>;
}
